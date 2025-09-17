import { TripRepository } from "@/repository/trip";
import { TripFormDataWithPhoto } from "@/types/trip";
import formatTripData from "@/lib/trip/helpers";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import {
  uploadPhoto,
  deleteAndUploadPhoto,
} from "@/lib/storageUtilities/photo";
import { documentService } from "@/lib/services/documentService";
import { PrismaClient } from "@prisma/client";

export class TripService {
  private repository: TripRepository;

  constructor() {
    this.repository = new TripRepository();
  }

  async createTrip(data: TripFormDataWithPhoto) {
    const user = await getCurrentUser();

    if (!user || !user.organizationId) {
      throw new Error("User not found");
    }

    // Utiliser une transaction pour créer tout en une seule opération atomique
    return await db.$transaction(async (tx) => {
      // Créer le voyage principal via le repository
      const trip = await this.repository.createTrip({
        data: {
          ...data.trip,
          startDate: new Date(data.trip.startDate),
          endDate: new Date(data.trip.endDate),
        },
        tx,
        organizationId: user.organizationId,
        flights: data.flights,
        transfers: data.transfers,
        accommodations: data.accommodations,
      });

      // Gérer l'upload de la photo après création du trip
      if (data.photoFile) {
        const photoUrl = await uploadPhoto({
          photoFile: data.photoFile,
          entityId: trip.id,
          entityType: "trip",
          createdBy: user.id,
        });

        // Mettre à jour le trip avec l'URL de la photo
        await tx.trip.update({
          where: { id: trip.id },
          data: { photo: photoUrl },
        });

        trip.photo = photoUrl;
      }

      // Gérer l'upload des documents après création du trip
      if (data.documents?.length) {
        await documentService.uploadDocuments(data.documents, trip.id, "trip");
      }

      return trip;
    });
  }

  async getAllTrips() {
    const trips = await this.repository.findAllTrips();

    return trips.map((trip) =>
      formatTripData({
        trip,
      })
    );
  }

  async getTripById(id: string) {
    const trip = await this.repository.findTripById(id);

    if (!trip) {
      throw new Error(`Voyage avec l'ID ${id} non trouvé`);
    }

    return formatTripData({
      trip,
      flights: trip.flights,
      transfers: trip.transfers,
      accommodations: trip.accommodations,
      documents: trip.documents,
    });
  }

  async getTripsByPage(skip: number, take: number) {
    return this.repository.findTripsByPage(skip, take);
  }

  async getTotalTripsCount() {
    return this.repository.countTrips();
  }

  async searchTrips(query: string) {
    const trips = await this.repository.searchTrips(query);

    return trips.map((trip) =>
      formatTripData({ trip, flights: [], transfers: [], accommodations: [] })
    );
  }

  async updateTrip(id: string, data: TripFormDataWithPhoto) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error("User not found");
    }

    // Utiliser une transaction pour mettre à jour tout en une seule opération atomique
    return await db.$transaction(async (tx) => {
      // Récupérer le voyage existant avec ses relations
      const existingTrip = await this.repository.findTripById(id);

      if (!existingTrip) {
        throw new Error(`Voyage avec l'ID ${id} non trouvé`);
      }

      // Gérer la photo
      let photoUrl = existingTrip.photo;

      // Si on doit gérer la photo (suppression ou upload)
      if (data.photoToRemove || data.photoFile) {
        const photoFileToProcess =
          data.photoToRemove && !data.photoFile ? "TO_DELETE" : data.photoFile;

        if (photoFileToProcess) {
          const result = await deleteAndUploadPhoto({
            photoFile: photoFileToProcess,
            entityId: id,
            entityType: "trip",
            createdBy: user.id,
            prisma: tx as PrismaClient,
          });

          photoUrl = result || null;
        }
      }

      // Mettre à jour le voyage principal via le repository
      const updatedTrip = await this.repository.updateTrip(
        id,
        {
          ...data.trip,
          startDate: new Date(data.trip.startDate),
          endDate: new Date(data.trip.endDate),
          photo: photoUrl,
        },
        tx,
        data.flights,
        data.transfers,
        data.accommodations
      );

      // Gérer la suppression des documents
      if (data.documentsToDelete?.length) {
        await documentService.deleteDocuments(data.documentsToDelete, "trip");
      }

      // Gérer l'upload des nouveaux documents
      if (data.documents?.length) {
        await documentService.uploadDocuments(data.documents, id, "trip");
      }

      return updatedTrip;
    });
  }
}

// Wrap avec le gestionnaire d'erreurs
export const tripService = new TripService();
