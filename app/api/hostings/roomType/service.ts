import { RoomPhoto } from "@prisma/client";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { RoomTypeFormData, RoomTypeServiceInput } from "@/types/hosting";
import { fileUtils } from "@/lib/utils/fileUtils";
import { photoUtils } from "@/lib/utils/photoUtils";

export const TO_DELETE = "TO_DELETE";

/**
 * Classe de service pour les types de chambres
 * Cette classe est un wrapper autour du service RoomTypeServiceImpl
 * pour maintenir la compatibilité avec le code existant
 */
export class RoomTypeService {
  constructor() {}

  /**
   * Duplique un type de chambre existant avec toutes ses données et fichiers
   */
  async duplicateRoomType(roomTypeId: string, userId: string) {
    try {
      const originalRoomType = await db.roomType.findUnique({
        where: { id: roomTypeId },
        include: {
          regularBeds: true,
          extraBeds: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
          photos: true,
          sections: {
            include: {
              regularBeds: true,
              extraBeds: true,
            },
          },
        },
      });

      if (!originalRoomType) {
        throw new Error("Type de chambre original non trouvé");
      }

      const hostingId = originalRoomType.hostingId;

      const newRoomTypeData = {
        name: `${originalRoomType.name} (copie)`,
        type: originalRoomType.type,
        totalRooms: originalRoomType.totalRooms,
        numberOfRoomsAllocated: originalRoomType.numberOfRoomsAllocated,
        size: originalRoomType.size,
        maxOccupancy: originalRoomType.maxOccupancy,
        adults: originalRoomType.adults,
        children: originalRoomType.children,
        infants: originalRoomType.infants,
        cleaningTimeStart: originalRoomType.cleaningTimeStart,
        cleaningTimeEnd: originalRoomType.cleaningTimeEnd,
        description: originalRoomType.description,
        arrivalTime: originalRoomType.arrivalTime,
        minStay: originalRoomType.minStay,
        maxStay: originalRoomType.maxStay,
        departureTime: originalRoomType.departureTime,
        babyBed: originalRoomType.babyBed,
        hosting: {
          connect: { id: hostingId },
        },
      };

      const newRoomType = await db.roomType.create({
        data: newRoomTypeData,
      });

      if (originalRoomType.photo) {
        await this.duplicateMainPhoto(
          originalRoomType.photo,
          newRoomType.id,
          userId,
          "photo"
        );
      }

      if (originalRoomType.roomPlanPhoto) {
        await this.duplicateMainPhoto(
          originalRoomType.roomPlanPhoto,
          newRoomType.id,
          userId,
          "roomPlanPhoto"
        );
      }

      for (const photo of originalRoomType.photos) {
        await this.duplicateAdditionalPhoto(photo, newRoomType.id, userId);
      }

      if (originalRoomType.regularBeds.length > 0) {
        await db.bed.createMany({
          data: originalRoomType.regularBeds.map((bed) => ({
            bedType: bed.bedType,
            bedCount: bed.bedCount,
            adultCount: bed.adultCount ?? 0,
            childCount: bed.childCount ?? 0,
            roomTypeRegularId: newRoomType.id,
          })),
        });
      }

      if (originalRoomType.extraBeds.length > 0) {
        await db.bed.createMany({
          data: originalRoomType.extraBeds.map((bed: any) => ({
            bedType: bed.bedType,
            bedCount: bed.bedCount,
            adultCount: bed.adultCount ?? bed.persons,
            childCount: bed.childCount ?? 0,
            roomTypeExtraId: newRoomType.id,
          })),
        });
      }

      if (originalRoomType.equipmentOptions.length > 0) {
        await db.equipmentOption.createMany({
          data: originalRoomType.equipmentOptions.map((option) => ({
            name: option.name,
            value: option.value,
            roomTypeId: newRoomType.id,
          })),
        });
      }

      if (originalRoomType.options.length > 0) {
        await db.option.createMany({
          data: originalRoomType.options.map((option) => ({
            label: option.label,
            roomTypeId: newRoomType.id,
          })),
        });
      }

      if (originalRoomType.supplyEquipment.length > 0) {
        await db.supplyEquipment.createMany({
          data: originalRoomType.supplyEquipment.map((equipment) => ({
            label: equipment.label,
            roomTypeId: newRoomType.id,
          })),
        });
      }

      // Duplicate sections if they exist
      if (originalRoomType.sections && originalRoomType.sections.length > 0) {
        for (const section of originalRoomType.sections) {
          const newSection = await db.roomSection.create({
            data: {
              roomTypeId: newRoomType.id,
              sectionType: section.sectionType,
              view: section.view,
            },
          });

          // Duplicate section regular beds
          if (section.regularBeds && section.regularBeds.length > 0) {
            await db.bed.createMany({
              data: section.regularBeds.map((bed: any) => ({
                bedType: bed.bedType,
                bedCount: bed.bedCount,
                adultCount: bed.adultCount ?? 0,
                childCount: bed.childCount ?? 0,
                roomSectionRegularId: newSection.id,
              })),
            });
          }

          // Duplicate section extra beds
          if (section.extraBeds && section.extraBeds.length > 0) {
            await db.bed.createMany({
              data: section.extraBeds.map((bed: any) => ({
                bedType: bed.bedType,
                bedCount: bed.bedCount,
                adultCount: bed.adultCount ?? 0,
                childCount: bed.childCount ?? 0,
                roomSectionExtraId: newSection.id,
              })),
            });
          }
        }
      }

      return await db.roomType.findUnique({
        where: { id: newRoomType.id },
        include: {
          regularBeds: true,
          extraBeds: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
          photos: true,
          sections: {
            include: {
              regularBeds: true,
              extraBeds: true,
            },
          },
        },
      });
    } catch (error) {
      logger({
        message: "Erreur lors de la duplication du type de chambre",
        context: error,
      }).error();
      throw error;
    }
  }

  /**
   * Duplique une photo principale (photo ou roomPlanPhoto)
   */
  private async duplicateMainPhoto(
    originalUrl: string,
    newRoomTypeId: string,
    userId: string,
    field: "photo" | "roomPlanPhoto"
  ) {
    try {
      await fetch(originalUrl)
        .then((response) => response.blob())
        .then(async (blob) => {
          const fileName =
            originalUrl.split("/").pop() || `${field}-${Date.now()}.jpg`;
          const file = new File([blob], fileName, {
            type: blob.type || "image/jpeg",
          });

          await photoUtils.uploadMainPhoto(db, file, newRoomTypeId, userId, {
            entityType: "roomType",
            field: field,
            folder: "rooms",
            modelName: "roomType",
          });
        });
    } catch (error) {
      logger({
        message: `Erreur lors de la duplication de la photo principale (${field})`,
        context: error,
      }).error();
    }
  }

  /**
   * Duplique une photo additionnelle
   */
  private async duplicateAdditionalPhoto(
    originalPhoto: RoomPhoto,
    newRoomTypeId: string,
    userId: string
  ) {
    try {
      await fetch(originalPhoto.fileUrl)
        .then((response) => response.blob())
        .then(async (blob) => {
          const fileName =
            originalPhoto.fileUrl.split("/").pop() || `photo-${Date.now()}.jpg`;
          const file = new File([blob], fileName, {
            type: blob.type || "image/jpeg",
          });

          await photoUtils.uploadAdditionalPhoto(
            db,
            file,
            newRoomTypeId,
            userId,
            {
              entityType: "roomType",
              folder: "rooms",
              description: originalPhoto.description || "",
              relationField: "roomTypeId",
              photoModel: "roomPhoto",
            }
          );
        });
    } catch (error) {
      logger({
        message: "Erreur lors de la duplication d'une photo additionnelle",
        context: error,
      }).error();
    }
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
      const roomTypeData = await this.createOrUpdateRoomType(
        formData,
        hostingId,
        isUpdate
      );

      if (roomPhoto instanceof File) {
        await photoUtils.uploadMainPhoto(
          db,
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
        await photoUtils.deleteMainPhoto(db, roomTypeData.id, {
          field: "photo",
          modelName: "roomType",
        });
      }

      if (roomPlanPhoto instanceof File) {
        await photoUtils.uploadMainPhoto(
          db,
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
        await photoUtils.deleteMainPhoto(db, roomTypeData.id, {
          field: "roomPlanPhoto",
          modelName: "roomType",
        });
      }

      const photosToDelete = photos
        .filter((photo) => photo.toDelete && photo.id)
        .map((photo) => photo.id)
        .filter(Boolean) as string[];

      for (const photoId of photosToDelete) {
        await photoUtils.deleteAdditionalPhoto(db, photoId, {
          photoModel: "roomPhoto",
        });
      }

      const newPhotos = photos.filter(
        (photo) => photo.file instanceof File && !photo.toDelete
      );

      for (const photo of newPhotos) {
        if (photo.file instanceof File) {
          try {
            await photoUtils.uploadAdditionalPhoto(
              db,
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
          }
        }
      }

      await this.handleSections(roomTypeData.id, formData);
      await this.handleBeds(roomTypeData.id, formData);
      await this.handleEquipmentOptions(roomTypeData.id, formData);
      await this.handleOptions(roomTypeData.id, formData);
      await this.handleSupplyEquipment(roomTypeData.id, formData);

      return await db.roomType.findUnique({
        where: { id: roomTypeData.id },
        include: {
          regularBeds: true,
          extraBeds: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
          photos: true,
          sections: {
            include: {
              regularBeds: true,
              extraBeds: true,
            },
          },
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
      const roomType = await db.roomType.findUnique({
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

      if (roomType.photo) {
        await fileUtils.deleteFile(roomType.photo);
      }

      console.log("roomType.roomPlanPhoto", roomType.roomPlanPhoto);

      if (roomType.roomPlanPhoto) {
        await fileUtils.deleteFile(roomType.roomPlanPhoto);
      }

      console.log("roomType.roomPlanPhoto", roomType.roomPlanPhoto);

      await photoUtils.deleteAllAdditionalPhotos(db, roomTypeId, {
        photoModel: "roomPhoto",
        relationField: "roomTypeId",
      });

      await db.roomType.delete({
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
      allocatedRooms,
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
      babyBed,
    } = formData;

    const data = {
      name,
      type,
      totalRooms,
      numberOfRoomsAllocated: allocatedRooms,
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
      babyBed,
      hosting: {
        connect: { id: hostingId },
      },
    };

    if (isUpdate) {
      return await db.roomType.update({
        where: { id },
        data,
      });
    } else {
      return await db.roomType.create({
        data,
      });
    }
  }

  /**
   * Gère les sections (chambres/salons imbriqués)
   */
  private async handleSections(
    roomTypeId: string,
    formData: RoomTypeFormData
  ): Promise<void> {
    // Récupérer les sections existantes
    const existingSections = await db.roomSection.findMany({
      where: { roomTypeId },
      include: {
        regularBeds: true,
        extraBeds: true,
      },
    });

    // Si on a des sections dans le formulaire
    if (formData.sections && formData.sections.length > 0) {
      // Supprimer les lits de la chambre parent car on a des sections
      await db.bed.deleteMany({
        where: {
          OR: [
            { roomTypeRegularId: roomTypeId },
            { roomTypeExtraId: roomTypeId },
          ],
        },
      });

      // Traiter les sections à supprimer
      const sectionsToDelete = formData.sections
        .filter((section) => section.toDelete && section.dbId)
        .map((section) => section.dbId!)
        .filter(Boolean);

      if (sectionsToDelete.length > 0) {
        await db.roomSection.deleteMany({
          where: {
            id: { in: sectionsToDelete },
          },
        });
      }

      // Traiter les sections à créer ou mettre à jour
      for (const section of formData.sections.filter((s) => !s.toDelete)) {
        if (section.dbId) {
          // Mettre à jour la section existante
          await db.roomSection.update({
            where: { id: section.dbId },
            data: {
              view: section.view,
              sectionType: section.sectionType,
            },
          });

          // Supprimer et recréer les lits de la section
          await db.bed.deleteMany({
            where: {
              OR: [
                { roomSectionRegularId: section.dbId },
                { roomSectionExtraId: section.dbId },
              ],
            },
          });

          // Créer les nouveaux lits réguliers
          if (section.regularBeds && section.regularBeds.length > 0) {
            const validRegularBeds = section.regularBeds.filter(
              (bed) => bed.bedType
            );
            if (validRegularBeds.length > 0) {
              await db.bed.createMany({
                data: validRegularBeds.map((bed) => ({
                  bedType: bed.bedType,
                  bedCount: bed.bedCount,
                  adultCount: bed.adultCount ?? 0,
                  childCount: bed.childCount ?? 0,
                  roomSectionRegularId: section.dbId,
                })),
              });
            }
          }

          // Créer les nouveaux lits supplémentaires
          if (section.extraBeds && section.extraBeds.length > 0) {
            const validExtraBeds = section.extraBeds.filter(
              (bed) => bed.bedType
            );
            if (validExtraBeds.length > 0) {
              await db.bed.createMany({
                data: validExtraBeds.map((bed) => ({
                  bedType: bed.bedType,
                  bedCount: bed.bedCount,
                  adultCount: bed.adultCount ?? 0,
                  childCount: bed.childCount ?? 0,
                  roomSectionExtraId: section.dbId,
                })),
              });
            }
          }
        } else {
          // Créer une nouvelle section
          const newSection = await db.roomSection.create({
            data: {
              roomTypeId,
              view: section.view,
              sectionType: section.sectionType,
            },
          });

          // Créer les lits réguliers de la nouvelle section
          if (section.regularBeds && section.regularBeds.length > 0) {
            const validRegularBeds = section.regularBeds.filter(
              (bed) => bed.bedType
            );
            if (validRegularBeds.length > 0) {
              await db.bed.createMany({
                data: validRegularBeds.map((bed) => ({
                  bedType: bed.bedType,
                  bedCount: bed.bedCount,
                  adultCount: bed.adultCount ?? 0,
                  childCount: bed.childCount ?? 0,
                  roomSectionRegularId: newSection.id,
                })),
              });
            }
          }

          // Créer les lits supplémentaires de la nouvelle section
          if (section.extraBeds && section.extraBeds.length > 0) {
            const validExtraBeds = section.extraBeds.filter(
              (bed) => bed.bedType
            );
            if (validExtraBeds.length > 0) {
              await db.bed.createMany({
                data: validExtraBeds.map((bed) => ({
                  bedType: bed.bedType,
                  bedCount: bed.bedCount,
                  adultCount: bed.adultCount ?? 0,
                  childCount: bed.childCount ?? 0,
                  roomSectionExtraId: newSection.id,
                })),
              });
            }
          }
        }
      }
    } else if (existingSections.length > 0) {
      // Si on n'a plus de sections mais qu'il y en avait avant, les supprimer
      await db.roomSection.deleteMany({
        where: { roomTypeId },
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
    // Ne gérer les lits du parent que s'il n'y a pas de sections
    const hasSections =
      formData.sections &&
      formData.sections.filter((s) => !s.toDelete).length > 0;

    if (!hasSections) {
      await db.bed.deleteMany({
        where: {
          roomTypeRegularId: roomTypeId,
        } as any,
      });

      await db.bed.deleteMany({
        where: {
          roomTypeExtraId: roomTypeId,
        } as any,
      });

      if (formData.regularBeds && formData.regularBeds.length > 0) {
        const validRegularBeds = formData.regularBeds.filter(
          (bed) => bed.bedType
        );

        if (validRegularBeds.length > 0) {
          await db.bed.createMany({
            data: validRegularBeds.map((bed) => ({
              bedType: bed.bedType,
              bedCount: bed.bedCount,
              adultCount: bed.adultCount ?? 0,
              childCount: bed.childCount ?? 0,
              roomTypeRegularId: roomTypeId,
            })),
          });
        }
      }

      if (formData.extraBeds && formData.extraBeds.length > 0) {
        const validExtraBeds = formData.extraBeds.filter((bed) => bed.bedType);

        if (validExtraBeds.length > 0) {
          await db.bed.createMany({
            data: validExtraBeds.map((bed) => ({
              bedType: bed.bedType,
              bedCount: bed.bedCount,
              adultCount: bed.adultCount ?? 0,
              childCount: bed.childCount ?? 0,
              roomTypeExtraId: roomTypeId,
            })),
          });
        }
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
    await db.equipmentOption.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    if (formData.equipmentOptions) {
      const options = Object.entries(formData.equipmentOptions).map(
        ([name, value]) => ({
          name,
          value,
          roomTypeId: roomTypeId,
        })
      );

      if (options.length > 0) {
        await db.equipmentOption.createMany({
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
    await db.option.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    if (formData.options && formData.options.length > 0) {
      const validOptions = formData.options.filter((option) => option.label);

      if (validOptions.length > 0) {
        await db.option.createMany({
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
    await db.supplyEquipment.deleteMany({
      where: {
        roomTypeId: roomTypeId,
      } as any,
    });

    if (formData.supplyEquipment && formData.supplyEquipment.length > 0) {
      const validSupplyEquipment = formData.supplyEquipment.filter(
        (equipment) => equipment.label
      );

      if (validSupplyEquipment.length > 0) {
        await db.supplyEquipment.createMany({
          data: validSupplyEquipment.map((equipment) => ({
            label: equipment.label,
            roomTypeId: roomTypeId,
          })),
        });
      }
    }
  }
}
