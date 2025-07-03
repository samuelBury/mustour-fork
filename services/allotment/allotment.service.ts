import { AllotmentData } from "@/types/hostingPricing";
import { PricingType, PrismaClient } from "@prisma/client";
import { logger } from "@/utils/logger";
import { MutationManager } from "@/lib/database/mutation-manager";
import { computeCrudOperations } from "@/lib/utils/crud-operations";
import { db } from "@/lib/database/db";

// Type pour représenter une RoomAvailability avec son ID
interface RoomAvailabilityWithId {
  id?: string;
  periodId: string | null;
  subPeriodId: string | null;
  roomTypeId: string;
  quantity: number;
  pricingType: PricingType;
  allotmentCompanyId?: string;
  price?: number;
  startDate: Date;
  endDate: Date;
}

export class AllotmentService {
  private mutationManager: MutationManager;

  constructor() {
    this.mutationManager = new MutationManager();
  }

  // async saveAllotments(
  //   hostingId: string,
  //   periodId: string | null,
  //   subPeriodId: string | null,
  //   allotments: AllotmentData[]
  // ): Promise<AllotmentData[]> {
  //   // Récupérer les données existantes
  //   const existingAllotments = await this.getAllotmentsByPeriod(
  //     hostingId,
  //     periodId,
  //     subPeriodId
  //   );

  //   // Utiliser computeCrudOperations pour déterminer les opérations
  //   const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
  //     existingItems: existingAllotments,
  //     newItems: allotments,
  //     getExistingId: (item) => item.id!,
  //     getNewId: (item) => item.id,
  //   });

  //   // Exécuter dans une transaction
  //   const results = await db.$transaction(async (tx: PrismaClient) => {
  //     const txMutationManager = new MutationManager(tx as PrismaClient);
  //     const savedAllotments: AllotmentData[] = [];

  //     // 1. Supprimer les allotments qui ne sont plus présents
  //     for (const idToDelete of idsToDelete) {
  //       await this.deleteCompanyAndAvailabilities(
  //         txMutationManager,
  //         idToDelete
  //       );
  //     }

  //     // 2. Créer les nouveaux allotments
  //     for (const newAllotment of toCreate) {
  //       const createdCompany = await txMutationManager.execute({
  //         tableName: "AllotmentCompany",
  //         operation: "create",
  //         data: {
  //           name: newAllotment.companyName,
  //           companyId: newAllotment.companyId,
  //           hosting: { connect: { id: hostingId } },
  //           period: periodId ? { connect: { id: periodId } } : undefined,
  //           subPeriod: subPeriodId
  //             ? { connect: { id: subPeriodId } }
  //             : undefined,
  //         },
  //       });

  //       // Créer les availabilities pour cette compagnie
  //       await this.createCompanyAvailabilities(
  //         txMutationManager,
  //         createdCompany!.id,
  //         periodId,
  //         subPeriodId,
  //         newAllotment.subPeriods
  //       );

  //       savedAllotments.push({
  //         ...newAllotment,
  //         id: createdCompany!.id,
  //       });
  //     }

  //     // 3. Mettre à jour les allotments existants
  //     for (const updatedAllotment of toUpdate) {
  //       if (!updatedAllotment.id) continue;

  //       // Mettre à jour la compagnie
  //       await txMutationManager.execute({
  //         tableName: "AllotmentCompany",
  //         operation: "update",
  //         where: { id: updatedAllotment.id },
  //         data: {
  //           name: updatedAllotment.companyName,
  //           companyId: updatedAllotment.companyId,
  //         },
  //       });

  //       // Supprimer les anciennes availabilities
  //       await this.deleteCompanyAvailabilities(
  //         txMutationManager,
  //         updatedAllotment.id
  //       );

  //       // Créer les nouvelles availabilities
  //       await this.createCompanyAvailabilities(
  //         txMutationManager,
  //         updatedAllotment.id,
  //         periodId,
  //         subPeriodId,
  //         updatedAllotment.subPeriods
  //       );

  //       savedAllotments.push(updatedAllotment);
  //     }

  //     // 4. Ajouter les allotments inchangés (ceux qui n'ont pas été modifiés)
  //     const unchangedAllotments = existingAllotments.filter(
  //       (existing) =>
  //         !idsToDelete.includes(existing.id!) &&
  //         !toUpdate.some((updated) => updated.id === existing.id)
  //     );

  //     savedAllotments.push(...unchangedAllotments);

  //     return savedAllotments;
  //   });

  //   return results;
  // }

  async saveAllotments(
    hostingId: string,
    periodId: string | null,
    subPeriodId: string | null,
    allotments: AllotmentData[]
  ) {
    const existingAllotments = await db.allotmentCompany.findMany({
      where: {
        hostingId,
        periodId,
        subPeriodId,
      },
    });

    const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
      existingItems: existingAllotments,
      newItems: allotments,
      getExistingId: (item) => item.id,
      getNewId: (item) => item.id,
    });

    console.log("toCreate", toCreate);
    console.log("toUpdate", toUpdate);
    console.log("idsToDelete", idsToDelete);

    await this.createAllotmentCompany({
      allotmentsNotInDatabase: toCreate,
      hostingId,
      periodId,
      subPeriodId,
    });

    // allotmentsInDatabase.forEach(async (allotment) => {
    //   const existingRoomAvailabilities = await db.roomAvailability.findMany({
    //     where: {
    //       allotmentCompanyId: allotment,
    //     },
    //   });

    //   console.log("existingRoomAvailabilities", existingRoomAvailabilities);
    // });
  }

  private async createAllotmentCompany({
    allotmentsNotInDatabase,
    hostingId,
    periodId,
    subPeriodId,
  }: {
    allotmentsNotInDatabase: AllotmentData[];
    hostingId: string;
    periodId: string | null;
    subPeriodId: string | null;
  }) {
    const allotementToCreate = [];

    allotmentsNotInDatabase.forEach(async (allotment) => {
      allotementToCreate.push(
        db.allotmentCompany.create({
          data: {
            name: allotment.companyName,
            companyId: allotment.companyId,
            hostingId,
            periodId,
            subPeriodId,
            roomAvailabilities: {
              create: allotment.subPeriods.flatMap((subPeriod) =>
                subPeriod.rooms.map((room) => ({
                  roomType: { connect: { id: room.roomTypeId } },
                  quantity: room.quantity,
                  startDate: new Date(subPeriod.startDate),
                  endDate: new Date(subPeriod.endDate),
                  pricingType: PricingType.ALLOTMENT,
                  ...(periodId && { period: { connect: { id: periodId } } }),
                  ...(subPeriodId && {
                    subPeriod: { connect: { id: subPeriodId } },
                  }),
                }))
              ),
            },
            RoomPrice: {
              create: allotment.subPeriods.flatMap((subPeriod) =>
                subPeriod.rooms.flatMap((room) =>
                  room.ageTypePrices.map((ageTypePrice) => ({
                    roomType: { connect: { id: room.roomTypeId } },
                    ageType: { connect: { id: ageTypePrice.ageTypeId } },
                    basePrice: room.basePrice,
                    sellingPrice: ageTypePrice.price,
                    minPrice: room.minimumPrice,
                    position: ageTypePrice.position,
                    // allotmentCompanyId: allotment.id,
                    pricingType: PricingType.ALLOTMENT,
                    ...(periodId && { period: { connect: { id: periodId } } }),
                    ...(subPeriodId && {
                      subPeriod: { connect: { id: subPeriodId } },
                    }),
                  }))
                )
              ),
            },
          },
        })
      );
    });

    await Promise.all(allotementToCreate);
  }

  private async deleteCompanyAndAvailabilities(
    mutationManager: MutationManager,
    companyId: string
  ) {
    // Récupérer les availabilities à supprimer d'abord
    const availabilities = await this.getRoomAvailabilitiesByCompany(companyId);

    // Supprimer les availabilities une par une
    for (const availability of availabilities) {
      if (availability.id) {
        await mutationManager.execute({
          tableName: "RoomAvailability",
          operation: "delete",
          where: { id: availability.id },
        });
      }
    }

    // Puis supprimer la compagnie
    await mutationManager.execute({
      tableName: "AllotmentCompany",
      operation: "delete",
      where: { id: companyId },
    });
  }

  private async deleteCompanyAvailabilities(
    mutationManager: MutationManager,
    companyId: string
  ) {
    // Récupérer les availabilities à supprimer
    const availabilities = await this.getRoomAvailabilitiesByCompany(companyId);

    // Supprimer les availabilities une par une
    for (const availability of availabilities) {
      if (availability.id) {
        await mutationManager.execute({
          tableName: "RoomAvailability",
          operation: "delete",
          where: { id: availability.id },
        });
      }
    }
  }

  private async createCompanyAvailabilities(
    mutationManager: MutationManager,
    companyId: string,
    periodId: string | null,
    subPeriodId: string | null,
    subPeriods: AllotmentData["subPeriods"]
  ) {
    for (const subPeriod of subPeriods) {
      for (const room of subPeriod.rooms) {
        await mutationManager.execute({
          tableName: "RoomAvailability",
          operation: "create",
          data: {
            period: periodId ? { connect: { id: periodId } } : undefined,
            subPeriod: subPeriodId
              ? { connect: { id: subPeriodId } }
              : undefined,
            roomType: { connect: { id: room.roomTypeId } },
            quantity: room.quantity,
            pricingType: PricingType.ALLOTMENT,
            price: room.price,
            startDate: subPeriod.startDate,
            endDate: subPeriod.endDate,
            allotmentCompany: { connect: { id: companyId } },
          },
        });
      }
    }
  }

  private async getRoomAvailabilitiesByCompany(
    companyId: string
  ): Promise<RoomAvailabilityWithId[]> {
    const db = await import("@/lib/database/db").then((m) => m.db);

    const availabilities = await (db as any).roomAvailability.findMany({
      where: {
        allotmentCompanyId: companyId,
        pricingType: PricingType.ALLOTMENT,
      },
    });

    return availabilities.map((a: any) => ({
      id: a.id,
      periodId: a.periodId,
      subPeriodId: a.subPeriodId,
      roomTypeId: a.roomTypeId,
      quantity: a.quantity,
      pricingType: a.pricingType,
      allotmentCompanyId: a.allotmentCompanyId,
      price: a.price,
      startDate: a.startDate,
      endDate: a.endDate,
    }));
  }

  async getAllotmentsByPeriod(
    hostingId: string,
    periodId: string | null,
    subPeriodId: string | null
  ): Promise<AllotmentData[]> {
    try {
      const allotmentCompanies = await db.allotmentCompany.findMany({
        where: {
          hostingId,
          periodId,
          subPeriodId,
        },
        include: {
          roomAvailabilities: {
            where: {
              pricingType: PricingType.ALLOTMENT,
            },
            include: {
              roomType: {
                include: {
                  RoomPrice: {
                    where: {
                      pricingType: PricingType.ALLOTMENT,
                      periodId,
                      subPeriodId,
                      allotmentCompanyId: { not: null },
                    },
                    orderBy: [{ position: "asc" }],
                  },
                },
              },
            },
          },
        },
      });

      return allotmentCompanies.map((company) => {
        // Grouper les disponibilités par dates
        const subPeriodsMap = new Map<
          string,
          {
            startDate: Date;
            endDate: Date;
            rooms: Map<
              string,
              {
                roomTypeId: string;
                quantity: number;
                price: number;
                basePrice: number;
                minimumPrice: number;
                ageTypePrices: {
                  ageTypeId: string;
                  price: number;
                  position: number;
                }[];
              }
            >;
          }
        >();

        company.roomAvailabilities.forEach((availability) => {
          const dateKey = `${availability.startDate?.toISOString()}-${availability.endDate?.toISOString()}`;

          if (!subPeriodsMap.has(dateKey)) {
            subPeriodsMap.set(dateKey, {
              startDate: availability.startDate || new Date(),
              endDate: availability.endDate || new Date(),
              rooms: new Map(),
            });
          }

          const subPeriod = subPeriodsMap.get(dateKey)!;

          // Récupérer les prix pour cette compagnie
          const roomPrices = availability.roomType.RoomPrice.filter(
            (rp) => rp.allotmentCompanyId === company.id
          );

          // Prix de base et prix principal
          const firstPrice = roomPrices.find((rp) => rp.position === 1);
          const basePrice = firstPrice?.basePrice || availability.price || 0;
          const mainPrice = firstPrice?.sellingPrice || availability.price || 0;
          const minimumPrice = firstPrice?.minPrice || 0;

          // Prix par type d'âge
          const ageTypePrices = roomPrices.map((rp) => ({
            ageTypeId: rp.ageTypeId,
            price: rp.sellingPrice,
            position: rp.position,
          }));

          // Utiliser roomTypeId comme clé pour éviter les doublons
          subPeriod.rooms.set(availability.roomTypeId, {
            roomTypeId: availability.roomTypeId,
            quantity: availability.quantity,
            price: mainPrice,
            basePrice: basePrice,
            minimumPrice: minimumPrice,
            ageTypePrices: ageTypePrices,
          });
        });

        // Transformer en structure finale
        return {
          id: company.id,
          companyName: company.name,
          companyId: company.companyId,
          subPeriods: Array.from(subPeriodsMap.values()).map((subPeriod) => {
            const roomsArray = Array.from(subPeriod.rooms.values());
            return {
              startDate: subPeriod.startDate,
              endDate: subPeriod.endDate,
              selectedRoomIds: roomsArray.map((room) => room.roomTypeId),
              rooms: roomsArray,
            };
          }),
        };
      });
    } catch (error) {
      logger({
        message: "Error getting allotments",
        context: {
          hostingId,
          periodId,
          subPeriodId,
          error,
        },
      }).error();

      throw new Error("Erreur lors de la récupération des allotements");
    }
  }

  async deleteAllotment(allotmentCompanyId: string) {
    try {
      const result = await db.$transaction(async (tx) => {
        const txMutationManager = new MutationManager(tx as PrismaClient);

        // Supprimer les availabilities et la compagnie
        await this.deleteCompanyAndAvailabilities(
          txMutationManager,
          allotmentCompanyId
        );

        // Retourner l'ID supprimé pour confirmation
        return { id: allotmentCompanyId };
      });

      logger({
        message: "Allotment company deleted successfully",
        context: { allotmentCompanyId },
      }).info();

      return result;
    } catch (error) {
      logger({
        message: "Error deleting allotment",
        context: { allotmentCompanyId, error },
      }).error();

      throw new Error("Erreur lors de la suppression de l'allotement");
    }
  }
}

export const allotmentService = new AllotmentService();
