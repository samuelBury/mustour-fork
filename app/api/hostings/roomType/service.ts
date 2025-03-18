import { PrismaClient } from "@prisma/client";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { logger } from "@/utils/logger";
import { RoomTypeFormData, RoomTypeServiceInput } from "@/types/hosting";
import { fileUtils } from "@/lib/utils/fileUtils";
import { photoUtils } from "@/lib/utils/photoUtils";

// Constantes
export const TO_DELETE = "TO_DELETE";

/**
 * Classe de service pour les types de chambres
 * Cette classe est un wrapper autour du service RoomTypeServiceImpl
 * pour maintenir la compatibilité avec le code existant
 */
export class RoomTypeService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Crée ou met à jour un type de chambre
   */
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
      // 1. Créer ou mettre à jour le type de chambre (sans les photos)
      const roomTypeData = await this.createOrUpdateRoomType(
        formData,
        hostingId,
        isUpdate
      );

      // 2. Gérer les photos principales
      if (roomPhoto instanceof File) {
        await photoUtils.uploadMainPhoto(
          this.prisma,
          roomPhoto,
          roomTypeData.id,
          userId,
          {
            entityType: "roomType",
            field: "photo",
            folder: "rooms",
            modelName: "roomType",
          }
        );
      } else if (roomPhoto === TO_DELETE) {
        await photoUtils.deleteMainPhoto(this.prisma, roomTypeData.id, {
          field: "photo",
          modelName: "roomType",
        });
      }

      if (roomPlanPhoto instanceof File) {
        await photoUtils.uploadMainPhoto(
          this.prisma,
          roomPlanPhoto,
          roomTypeData.id,
          userId,
          {
            entityType: "roomType",
            field: "roomPlanPhoto",
            folder: "rooms",
            modelName: "roomType",
          }
        );
      } else if (roomPlanPhoto === TO_DELETE) {
        await photoUtils.deleteMainPhoto(this.prisma, roomTypeData.id, {
          field: "roomPlanPhoto",
          modelName: "roomType",
        });
      }

      // 3. Gérer les photos additionnelles
      // Supprimer les photos marquées pour suppression
      const photosToDelete = photos
        .filter((photo) => photo.toDelete && photo.id)
        .map((photo) => photo.id)
        .filter(Boolean) as string[];

      console.log(`Photos à supprimer: ${photosToDelete.length}`);

      for (const photoId of photosToDelete) {
        await photoUtils.deleteAdditionalPhoto(this.prisma, photoId, {
          photoModel: "roomPhoto",
        });
      }

      // Ajouter les nouvelles photos
      const newPhotos = photos.filter(
        (photo) => photo.file instanceof File && !photo.toDelete
      );

      console.log(`Nouvelles photos à ajouter: ${newPhotos.length}`);

      // Traiter les photos une par une pour éviter les problèmes
      for (const photo of newPhotos) {
        if (photo.file instanceof File) {
          try {
            await photoUtils.uploadAdditionalPhoto(
              this.prisma,
              photo.file,
              roomTypeData.id,
              userId,
              {
                entityType: "roomType",
                folder: "rooms",
                description: photo.description || "",
                relationField: "roomTypeId",
                photoModel: "roomPhoto",
              }
            );
          } catch (error) {
            logger({
              message: "Erreur lors de l'upload d'une photo additionnelle",
              context: error,
            }).error();
            // Continuer avec les autres photos même en cas d'erreur
          }
        }
      }

      // 4. Gérer les relations
      await this.handleBeds(roomTypeData.id, formData);
      await this.handleEquipmentOptions(roomTypeData.id, formData);
      await this.handleOptions(roomTypeData.id, formData);
      await this.handleSupplyEquipment(roomTypeData.id, formData);

      // 5. Récupérer et retourner le type de chambre mis à jour avec toutes les relations
      return await this.prisma.roomType.findUnique({
        where: { id: roomTypeData.id },
        include: {
          regularBeds: true,
          extraBeds: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
          photos: true,
        },
      });
    } catch (error) {
      logger({
        message: "Erreur lors de la sauvegarde du type de chambre",
        context: error,
      }).error();
      throw error;
    }
  }

  /**
   * Supprime un type de chambre
   */
  async deleteRoomType(roomTypeId: string) {
    try {
      // Récupérer le type de chambre
      const roomType = await this.prisma.roomType.findUnique({
        where: { id: roomTypeId },
        select: {
          id: true,
          photo: true,
          roomPlanPhoto: true,
        },
      });

      console.log("roomType", roomType);

      if (!roomType) {
        throw new Error("Type de chambre non trouvé");
      }

      // Supprimer les photos principales
      if (roomType.photo) {
        await fileUtils.deleteFile(roomType.photo);
      }

      console.log("roomType.roomPlanPhoto", roomType.roomPlanPhoto);

      if (roomType.roomPlanPhoto) {
        await fileUtils.deleteFile(roomType.roomPlanPhoto);
      }

      console.log("roomType.roomPlanPhoto", roomType.roomPlanPhoto);

      // Supprimer les photos additionnelles
      await photoUtils.deleteAllAdditionalPhotos(this.prisma, roomTypeId, {
        photoModel: "roomPhoto",
        relationField: "roomTypeId",
      });

      // Supprimer le type de chambre (les relations seront supprimées en cascade)
      await this.prisma.roomType.delete({
        where: { id: roomTypeId },
      });

      console.log("success");

      return { success: true };
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression du type de chambre",
        context: error,
      }).error();
      throw error;
    }
  }

  /**
   * Crée ou met à jour les données de base d'un type de chambre
   */
  private async createOrUpdateRoomType(
    formData: RoomTypeFormData,
    hostingId: string,
    isUpdate: boolean
  ) {
    const {
      id,
      name,
      type,
      totalRooms,
      numberOfRoomsAllocated,
      size,
      maxOccupancy,
      adults,
      children,
      infants,
      cleaningTimeStart,
      cleaningTimeEnd,
      description,
      arrivalTime,
      minStay,
      maxStay,
      departureTime,
    } = formData;

    const data = {
      name,
      type,
      totalRooms,
      numberOfRoomsAllocated,
      size,
      maxOccupancy,
      adults,
      children,
      infants,
      cleaningTimeStart,
      cleaningTimeEnd,
      description,
      arrivalTime,
      minStay,
      maxStay,
      departureTime,
      hosting: {
        connect: { id: hostingId },
      },
    };

    if (isUpdate) {
      return await this.prisma.roomType.update({
        where: { id },
        data,
      });
    } else {
      return await this.prisma.roomType.create({
        data,
      });
    }
  }

  /**
   * Gère les lits réguliers et supplémentaires
   */
  private async handleBeds(
    roomTypeId: string,
    formData: RoomTypeFormData
  ): Promise<void> {
    // Supprimer les lits existants (réguliers)
    await this.prisma.bed.deleteMany({
      where: {
        roomTypeRegularId: roomTypeId,
      } as any,
    });

    // Supprimer les lits existants (supplémentaires)
    await this.prisma.bed.deleteMany({
      where: {
        roomTypeExtraId: roomTypeId,
      } as any,
    });

    // Créer les nouveaux lits réguliers
    if (formData.regularBeds && formData.regularBeds.length > 0) {
      const validRegularBeds = formData.regularBeds.filter(
        (bed) => bed.bedType
      );

      if (validRegularBeds.length > 0) {
        await this.prisma.bed.createMany({
          data: validRegularBeds.map((bed) => ({
            bedType: bed.bedType,
            bedCount: bed.bedCount,
            persons: bed.persons,
            roomTypeRegularId: roomTypeId,
          })),
        });
      }
    }

    // Créer les nouveaux lits supplémentaires
    if (formData.extraBeds && formData.extraBeds.length > 0) {
      const validExtraBeds = formData.extraBeds.filter((bed) => bed.bedType);

      if (validExtraBeds.length > 0) {
        await this.prisma.bed.createMany({
          data: validExtraBeds.map((bed) => ({
            bedType: bed.bedType,
            bedCount: bed.bedCount,
            persons: bed.persons,
            roomTypeExtraId: roomTypeId,
          })),
        });
      }
    }
  }

  /**
   * Gère les options d'équipement
   */
  private async handleEquipmentOptions(
    roomTypeId: string,
    formData: RoomTypeFormData
  ): Promise<void> {
    // Supprimer les options d'équipement existantes
    await this.prisma.equipmentOption.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    // Créer les nouvelles options d'équipement
    if (formData.equipmentOptions) {
      const options = Object.entries(formData.equipmentOptions).map(
        ([name, value]) => ({
          name,
          value,
          roomTypeId: roomTypeId,
        })
      );

      if (options.length > 0) {
        await this.prisma.equipmentOption.createMany({
          data: options,
        });
      }
    }
  }

  /**
   * Gère les options génériques
   */
  private async handleOptions(
    roomTypeId: string,
    formData: RoomTypeFormData
  ): Promise<void> {
    // Supprimer les options existantes
    await this.prisma.option.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    // Créer les nouvelles options
    if (formData.options && formData.options.length > 0) {
      const validOptions = formData.options.filter((option) => option.label);

      if (validOptions.length > 0) {
        await this.prisma.option.createMany({
          data: validOptions.map((option) => ({
            label: option.label,
            roomTypeId: roomTypeId,
          })),
        });
      }
    }
  }

  /**
   * Gère les équipements supplémentaires
   */
  private async handleSupplyEquipment(
    roomTypeId: string,
    formData: RoomTypeFormData
  ): Promise<void> {
    // Supprimer les équipements supplémentaires existants
    await this.prisma.supplyEquipment.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    // Créer les nouveaux équipements supplémentaires
    if (formData.supplyEquipment && formData.supplyEquipment.length > 0) {
      const validSupplyEquipment = formData.supplyEquipment.filter(
        (equipment) => equipment.label
      );

      if (validSupplyEquipment.length > 0) {
        await this.prisma.supplyEquipment.createMany({
          data: validSupplyEquipment.map((equipment) => ({
            label: equipment.label,
            roomTypeId: roomTypeId,
          })),
        });
      }
    }
  }
}
