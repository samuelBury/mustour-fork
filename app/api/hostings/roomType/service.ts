import { PrismaClient } from "@prisma/client";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { logger } from "@/utils/logger";
import { RoomTypeFormData } from "@/types/hosting";

// Constantes
export const TO_DELETE = "TO_DELETE";

// Types
export interface FileData {
  file: File;
  description?: string;
  id?: string;
  toDelete?: boolean;
}

export interface RoomTypeServiceInput {
  formData: RoomTypeFormData;
  roomPhoto: File | string | null;
  roomPlanPhoto: File | string | null;
  photos: FileData[];
  hostingId: string;
  userId: string;
}

// Type pour la transaction Prisma
type TransactionClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
> & {
  roomType: PrismaClient["roomType"] ;
  bed: PrismaClient["bed"];
  equipmentOption: PrismaClient["equipmentOption"];
  option: PrismaClient["option"];
  supplyEquipment: PrismaClient["supplyEquipment"];
  roomPhoto: PrismaClient["roomPhoto"];
};

// Service pour gérer les types de chambres
export class RoomTypeService {
  private prisma: PrismaClient;
  private storageService: FirebaseStorageService;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.storageService = new FirebaseStorageService();
  }

  // Créer ou mettre à jour un type de chambre
  async saveRoomType({
    formData,
    roomPhoto,
    roomPlanPhoto,
    photos,
    hostingId,
    userId,
  }: RoomTypeServiceInput) {
    const isUpdate = !!formData.id;

    try {
      // Stocker les fichiers à uploader après la transaction
      const filesToUpload = {
        mainPhoto: roomPhoto instanceof File ? roomPhoto : null,
        planPhoto: roomPlanPhoto instanceof File ? roomPlanPhoto : null,
        additionalPhotos: photos.filter(
          (photo) => photo.file instanceof File && !photo.toDelete
        ),
      };

      // 1. Créer ou mettre à jour les données dans la base avec une transaction
      const roomType = await this.prisma.$transaction(
        async (tx) => {
          // Créer ou mettre à jour le type de chambre (sans les photos)
          const roomTypeData = await this.createOrUpdateRoomType(
            tx as any,
            formData,
            hostingId,
            isUpdate
          );

          // Gérer les suppressions de photos
          if (roomPhoto === TO_DELETE) {
            await this.deletePhoto(tx as any, roomTypeData.id, "photo");
          }

          if (roomPlanPhoto === TO_DELETE) {
            await this.deletePhoto(tx as any, roomTypeData.id, "roomPlanPhoto");
          }

          // Gérer les lits réguliers et supplémentaires
          await this.handleBeds(tx as any, roomTypeData.id, formData);

          // Gérer les options d'équipement
          await this.handleEquipmentOptions(
            tx as any,
            roomTypeData.id,
            formData
          );

          // Gérer les options génériques
          await this.handleOptions(tx as any, roomTypeData.id, formData);

          // Gérer les équipements supplémentaires
          await this.handleSupplyEquipment(
            tx as any,
            roomTypeData.id,
            formData
          );

          // Traiter les photos à supprimer
          const photosToDelete = photos.filter(
            (photo) => photo.toDelete && photo.id
          );
          if (photosToDelete.length > 0) {
            const photoIds = photosToDelete.map((photo) => photo.id);

            const existingPhotos = await tx.roomPhoto.findMany({
              where: {
                id: {
                  in: photoIds as string[],
                },
              },
              select: {
                id: true,
                fileUrl: true,
              },
            });

            // Supprimer les fichiers de Firebase
            for (const photo of existingPhotos) {
              await this.storageService.deleteFile(photo.fileUrl);
            }

            // Supprimer les enregistrements de la base de données
            await tx.roomPhoto.deleteMany({
              where: {
                id: {
                  in: photoIds as string[],
                },
              },
            });
          }

          return roomTypeData;
        },
        {
          timeout: 15000, // Délai d'expiration de 15 secondes
        }
      );

      // 2. Uploader les fichiers après la transaction réussie
      const updatedFields: Record<string, string> = {};

      // Uploader la photo principale si nécessaire
      if (filesToUpload.mainPhoto) {
        try {
          const photoUrl = await this.uploadPhoto(
            filesToUpload.mainPhoto,
            roomType.id,
            "roomType",
            userId
          );
          updatedFields.photo = photoUrl;
        } catch (error) {
          logger({
            message: "Error uploading main photo",
            context: error,
          }).error();
        }
      }

      // Uploader la photo du plan si nécessaire
      if (filesToUpload.planPhoto) {
        try {
          const photoUrl = await this.uploadPhoto(
            filesToUpload.planPhoto,
            roomType.id,
            "roomType",
            userId
          );
          updatedFields.roomPlanPhoto = photoUrl;
        } catch (error) {
          logger({
            message: "Error uploading room plan photo",
            context: error,
          }).error();
        }
      }

      // 3. Mettre à jour le type de chambre avec les URLs des photos
      if (Object.keys(updatedFields).length > 0) {
        await this.prisma.roomType.update({
          where: { id: roomType.id },
          data: updatedFields,
        });
      }

      // 4. Uploader et créer les photos additionnelles
      if (filesToUpload.additionalPhotos.length > 0) {
        for (const photo of filesToUpload.additionalPhotos) {
          try {
            const result = await this.storageService.uploadFile(
              photo.file as File,
              {
                entityId: roomType.id,
                entityType: "roomType",
                createdBy: userId,
              },
              "photos"
            );

            await this.prisma.roomPhoto.create({
              data: {
                fileUrl: result.url,
                description: photo.description || "",
                roomType: {
                  connect: { id: roomType.id },
                },
              },
            });
          } catch (error) {
            logger({
              message: "Error uploading additional photo",
              context: error,
            }).error();
          }
        }
      }

      // 5. Récupérer et retourner le type de chambre mis à jour avec toutes les relations
      return await this.prisma.roomType.findUnique({
        where: { id: roomType.id },
        include: {
          regularBeds: true,
          extraBeds: true,
          photos: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
        },
      });
    } catch (error) {
      logger({
        message: `Error ${isUpdate ? "updating" : "creating"} room type`,
        context: error,
      }).error();
      throw error;
    }
  }

  // Supprimer un type de chambre
  async deleteRoomType(roomTypeId: string) {
    try {
      // Récupérer les URLs des photos à supprimer
      const roomType = await this.prisma.roomType.findUnique({
        where: { id: roomTypeId },
        select: {
          photo: true,
          roomPlanPhoto: true,
          photos: {
            select: {
              fileUrl: true,
            },
          },
        },
      });

      if (!roomType) {
        throw new Error("Room type not found");
      }

      // Supprimer les fichiers de Firebase
      await this.deleteRoomTypeFiles(roomType);

      // Supprimer le type de chambre et toutes ses relations (cascade)
      await this.prisma.roomType.delete({
        where: { id: roomTypeId },
      });

      return { success: true };
    } catch (error) {
      logger({
        message: "Error deleting room type",
        context: error,
      }).error();
      throw error;
    }
  }

  // Méthodes privées
  private async createOrUpdateRoomType(
    tx: TransactionClient,
    formData: RoomTypeFormData,
    hostingId: string,
    isUpdate: boolean
  ) {
    const roomTypeData = {
      name: formData.name,
      type: formData.type,
      numberOfRooms: formData.numberOfRooms,
      size: formData.size,
      cleaningTimeStart: formData.cleaningTimeStart,
      cleaningTimeEnd: formData.cleaningTimeEnd,
      maxOccupancy: formData.maxOccupancy,
      adults: formData.adults,
      children: formData.children,
      infants: formData.infants,
      arrivalTime: formData.arrivalTime,
      departureTime: formData.departureTime,
      minStay: formData.minStay,
      maxStay: formData.maxStay,
      description: formData.description,
      price: formData.price,
      capacity: formData.capacity,
    };

    if (isUpdate) {
      return await tx.roomType.update({
        where: { id: formData.id },
        data: roomTypeData,
      });
    } else {
      return await tx.roomType.create({
        data: {
          ...roomTypeData,
          hosting: {
            connect: { id: hostingId },
          },
        },
      });
    }
  }

  private async handleBeds(
    tx: TransactionClient,
    roomTypeId: string,
    formData: RoomTypeFormData
  ) {
    // Supprimer les lits existants
    await tx.bed.deleteMany({
      where: {
        OR: [
          { roomTypeRegularId: roomTypeId },
          { roomTypeExtraId: roomTypeId },
        ],
      },
    });

    // Créer les lits réguliers
    if (formData.regularBeds && formData.regularBeds.length > 0) {
      await Promise.all(
        formData.regularBeds.map((bed) =>
          tx.bed.create({
            data: {
              bedType: bed.bedType,
              bedCount: bed.bedCount,
              persons: bed.persons,
              roomTypeRegular: {
                connect: { id: roomTypeId },
              },
            },
          })
        )
      );
    }

    // Créer les lits supplémentaires
    if (formData.extraBeds && formData.extraBeds.length > 0) {
      await Promise.all(
        formData.extraBeds.map((bed) =>
          tx.bed.create({
            data: {
              bedType: bed.bedType,
              bedCount: bed.bedCount,
              persons: bed.persons,
              roomTypeExtra: {
                connect: { id: roomTypeId },
              },
            },
          })
        )
      );
    }
  }

  private async handleEquipmentOptions(
    tx: TransactionClient,
    roomTypeId: string,
    formData: RoomTypeFormData
  ) {
    // Supprimer les options d'équipement existantes
    await tx.equipmentOption.deleteMany({
      where: { roomTypeId },
    });

    // Créer les nouvelles options d'équipement
    if (formData.equipmentOptions) {
      const options = Object.entries(formData.equipmentOptions).map(
        ([name, value]) => ({
          name,
          value,
          roomTypeId,
        })
      );

      await tx.equipmentOption.createMany({
        data: options,
      });
    }
  }

  private async handleOptions(
    tx: TransactionClient,
    roomTypeId: string,
    formData: RoomTypeFormData
  ) {
    // Supprimer les options existantes
    await tx.option.deleteMany({
      where: { roomTypeId },
    });

    // Créer les nouvelles options
    if (formData.options && formData.options.length > 0) {
      await tx.option.createMany({
        data: formData.options.map((option) => ({
          label: option.label,
          roomTypeId,
        })),
      });
    }
  }

  private async handleSupplyEquipment(
    tx: TransactionClient,
    roomTypeId: string,
    formData: RoomTypeFormData
  ) {
    // Supprimer les équipements supplémentaires existants
    await tx.supplyEquipment.deleteMany({
      where: { roomTypeId },
    });

    // Créer les nouveaux équipements supplémentaires
    if (formData.supplyEquipment && formData.supplyEquipment.length > 0) {
      await tx.supplyEquipment.createMany({
        data: formData.supplyEquipment.map((equipment) => ({
          label: equipment.label,
          roomTypeId,
        })),
      });
    }
  }

  private async uploadPhoto(
    file: File,
    entityId: string,
    entityType: string,
    createdBy: string
  ) {
    const result = await this.storageService.uploadFile(
      file,
      {
        entityId,
        entityType,
        createdBy,
      },
      "photos"
    );

    return result.url;
  }

  private async deletePhoto(
    tx: TransactionClient,
    roomTypeId: string,
    field: "photo" | "roomPlanPhoto"
  ) {
    const roomType = await tx.roomType.findUnique({
      where: { id: roomTypeId },
      select: { [field]: true },
    });

    const photoUrl = roomType?.[field];

    if (photoUrl) {
      await this.storageService.deleteFile(photoUrl);
      await tx.roomType.update({
        where: { id: roomTypeId },
        data: { [field]: null },
      });
    }
  }

  private async deleteRoomTypeFiles(roomType: {
    photo: string | null;
    roomPlanPhoto: string | null;
    photos: { fileUrl: string }[];
  }) {
    // Supprimer la photo principale
    if (roomType.photo) {
      await this.storageService.deleteFile(roomType.photo);
    }

    // Supprimer la photo du plan
    if (roomType.roomPlanPhoto) {
      await this.storageService.deleteFile(roomType.roomPlanPhoto);
    }

    // Supprimer les photos additionnelles
    await Promise.all(
      roomType.photos.map(async (photo) => {
        await this.storageService.deleteFile(photo.fileUrl);
      })
    );
  }
}

// Fonction utilitaire pour convertir les données du formulaire
export const formDataToRoomTypeInput = async (
  request: Request,
  hostingId: string,
  userId: string
): Promise<RoomTypeServiceInput> => {
  const formData = await request.formData();

  // Extraire les données de base
  const jsonData = formData.get("data")?.toString() || "{}";
  const parsedData: RoomTypeFormData = JSON.parse(jsonData);

  // Extraire les photos
  const roomPhoto = formData.get("roomPhoto") as File | null;
  const roomPlanPhoto = formData.get("roomPlanPhoto") as File | null;

  // Extraire les photos additionnelles
  const photosData = formData.getAll("photos");
  const photosJson = formData.get("photosData")?.toString() || "[]";
  const parsedPhotosData: Array<{
    id?: string;
    description?: string;
    toDelete?: boolean;
  }> = JSON.parse(photosJson);

  // Associer les fichiers avec leurs métadonnées
  const photos: FileData[] = parsedPhotosData.map((photoData, index) => {
    return {
      file: photosData[index] as File,
      description: photoData.description,
      id: photoData.id,
      toDelete: photoData.toDelete,
    };
  });

  return {
    formData: parsedData,
    roomPhoto: roomPhoto || (parsedData.deletePhoto ? TO_DELETE : null),
    roomPlanPhoto:
      roomPlanPhoto || (parsedData.deleteRoomPlanPhoto ? TO_DELETE : null),
    photos,
    hostingId,
    userId,
  };
};
