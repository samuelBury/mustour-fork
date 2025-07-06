import { AllotmentData } from "@/types/hostingPricing";
import { PricingType, PrismaClient } from "@prisma/client";
import { logger } from "@/utils/logger";
import { MutationManager } from "@/lib/database/mutation-manager";
import { computeCrudOperations } from "@/lib/utils/crud-operations";
import { db } from "@/lib/database/db";
import { isEmpty } from "@/utils/checker";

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
      },
    });

    const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
      existingItems: existingAllotments,
      newItems: allotments,
      getExistingId: (item) => item.id,
      getNewId: (item) => item.id,
    });

    console.log("toCreate", toCreate);
    console.log("toUpdate", JSON.stringify(toUpdate, null, 2));
    console.log("idsToDelete", idsToDelete);

    if (!isEmpty(toCreate)) {
      await this.createAllotmentCompany({
        allotmentsNotInDatabase: toCreate,
        hostingId,
        periodId,
        subPeriodId,
      });
    }
    try {
      await Promise.all(
        toUpdate.map(async (company) => {
          // 1) extraire simplement les listes d'ID reçues :
          const incomingSubPeriodIds = company.subPeriods
            .filter((sp) => typeof sp.id !== "undefined")
            .map((sp) => sp.id!);

          return db.allotmentCompany.update({
            where: { id: company.id },
            data: {
              name: company.companyName,
              subPeriods: {
                deleteMany: { id: { notIn: incomingSubPeriodIds } },
                update: company.subPeriods
                  .filter((sp) => !!sp.id)
                  .map((sp) => ({
                    where: { id: sp.id! },
                    data: {
                      startDate: new Date(sp.startDate),
                      endDate: new Date(sp.endDate),
                      roomsAvailable: {
                        deleteMany: {
                          id: {
                            notIn: sp.rooms
                              .filter((r) => r.id)
                              .map((r) => r.id!),
                          },
                        },
                        update: sp.rooms
                          .filter((r) => !!r.id)
                          .map((r) => ({
                            where: { id: r.id! },
                            data: {
                              quantity: r.quantity,
                              basePrice: r.basePrice,
                              minimumPrice: r.minimumPrice,
                              roomPrices: {
                                deleteMany: {
                                  id: {
                                    notIn: r.ageTypePrices
                                      .filter((p) => p.id)
                                      .map((p) => p.id!),
                                  },
                                },
                                update: r.ageTypePrices
                                  .filter((p) => !!p.id)
                                  .map((p) => ({
                                    where: { id: p.id! },
                                    data: {
                                      sellingPrice: p.price,
                                      position: p.position,
                                    },
                                  })),
                                create: r.ageTypePrices
                                  .filter((p) => !p.id)
                                  .map((p) => ({
                                    roomType: { connect: { id: r.roomTypeId } },
                                    ageType: { connect: { id: p.ageTypeId } },
                                    sellingPrice: p.price,
                                    position: p.position,
                                    pricingType: PricingType.ALLOTMENT,
                                    basePrice: r.basePrice,
                                    ...(periodId && {
                                      period: { connect: { id: periodId } },
                                    }),
                                    ...(subPeriodId && {
                                      subPeriod: {
                                        connect: { id: subPeriodId },
                                      },
                                    }),
                                    minPrice: r.minimumPrice,
                                  })),
                              },
                            },
                          })),
                        create: sp.rooms
                          .filter((r) => !r.id)
                          .map((r) => ({
                            roomType: { connect: { id: r.roomTypeId } },
                            quantity: r.quantity,
                            basePrice: r.basePrice,
                            minimumPrice: r.minimumPrice,
                            roomPrices: {
                              create: r.ageTypePrices.map((p) => ({
                                roomType: { connect: { id: r.roomTypeId } },
                                ageType: { connect: { id: p.ageTypeId } },
                                sellingPrice: p.price,
                                position: p.position,
                                pricingType: PricingType.ALLOTMENT,
                                basePrice: r.basePrice,
                                minPrice: r.minimumPrice,
                                ...(periodId && {
                                  period: { connect: { id: periodId } },
                                }),
                                ...(subPeriodId && {
                                  subPeriod: { connect: { id: subPeriodId } },
                                }),
                              })),
                            },
                          })),
                      },
                    },
                  })),
                create: company.subPeriods
                  .filter((sp) => !sp.id)
                  .map((sp) => ({
                    startDate: new Date(sp.startDate),
                    endDate: new Date(sp.endDate),
                    roomsAvailable: {
                      create: sp.rooms.map((r) => ({
                        roomType: { connect: { id: r.roomTypeId } },
                        quantity: r.quantity,
                        basePrice: r.basePrice,
                        minimumPrice: r.minimumPrice,
                        roomPrices: {
                          create: r.ageTypePrices.map((p) => ({
                            roomType: { connect: { id: r.roomTypeId } },
                            ageType: { connect: { id: p.ageTypeId } },
                            sellingPrice: p.price,
                            position: p.position,
                            pricingType: PricingType.ALLOTMENT,
                            basePrice: r.basePrice,
                            minPrice: r.minimumPrice,
                            ...(periodId && {
                              period: { connect: { id: periodId } },
                            }),
                            ...(subPeriodId && {
                              subPeriod: { connect: { id: subPeriodId } },
                            }),
                          })),
                        },
                      })),
                    },
                  })),
              },
            },
          });
        })
      );
    } catch (error) {
      console.log("error in saveAllotments", JSON.stringify(error, null, 2));
    }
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

    allotmentsNotInDatabase.forEach(async (allotmentData) => {
      allotementToCreate.push(
        db.allotmentCompany.create({
          data: {
            name: allotmentData.companyName,
            companyId: allotmentData.companyId,
            hosting: { connect: { id: hostingId } },
            subPeriods: {
              create: allotmentData.subPeriods.map((subPeriod) => ({
                startDate: new Date(subPeriod.startDate),
                endDate: new Date(subPeriod.endDate),
                roomsAvailable: {
                  create: subPeriod.rooms.map((room) => {
                    return {
                      roomType: { connect: { id: room.roomTypeId } },
                      basePrice: room.basePrice || 0,
                      minimumPrice: room.minimumPrice || 0,
                      quantity: room.quantity,
                      roomPrices: {
                        create: room.ageTypePrices.map((ageTypePrice) => ({
                          roomType: { connect: { id: room.roomTypeId } },
                          ageType: { connect: { id: ageTypePrice.ageTypeId } },
                          sellingPrice: ageTypePrice.price,
                          position: ageTypePrice.position,
                          pricingType: PricingType.ALLOTMENT,
                          basePrice: room.basePrice,
                          minPrice: room.minimumPrice,
                          ...(periodId && {
                            period: { connect: { id: periodId } },
                          }),
                          ...(subPeriodId && {
                            subPeriod: { connect: { id: subPeriodId } },
                          }),
                        })),
                      },
                    };
                  }),
                },
              })),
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

  // private async createCompanyAvailabilities(
  //   mutationManager: MutationManager,
  //   companyId: string,
  //   periodId: string | null,
  //   subPeriodId: string | null,
  //   subPeriods: AllotmentData["subPeriods"]
  // ) {
  //   for (const subPeriod of subPeriods) {
  //     for (const room of subPeriod.rooms) {
  //       await mutationManager.execute({
  //         tableName: "RoomAvailability",
  //         operation: "create",
  //         data: {
  //           period: periodId ? { connect: { id: periodId } } : undefined,
  //           subPeriod: subPeriodId
  //             ? { connect: { id: subPeriodId } }
  //             : undefined,
  //           roomType: { connect: { id: room.roomTypeId } },
  //           quantity: room.quantity,
  //           pricingType: PricingType.ALLOTMENT,
  //           price: room.price,
  //           startDate: subPeriod.startDate,
  //           endDate: subPeriod.endDate,
  //           allotmentCompany: { connect: { id: companyId } },
  //         },
  //       });
  //     }
  //   }
  // }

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
        },
        include: {
          subPeriods: {
            include: {
              roomsAvailable: {
                include: {
                  roomType: true,
                  roomPrices: {
                    where: {
                      pricingType: PricingType.ALLOTMENT,
                      periodId,
                      subPeriodId,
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
        const subPeriods = company.subPeriods.map((subPeriod) => {
          const rooms = subPeriod.roomsAvailable.map((roomAvailable) => {
            // Prix de base et prix principal
            const firstPrice = roomAvailable.roomPrices.find(
              (rp) => rp.position === 1
            );
            const basePrice = roomAvailable.basePrice;
            const mainPrice = firstPrice?.sellingPrice || 0;
            const minimumPrice = roomAvailable.minimumPrice;

            // Prix par type d'âge
            const ageTypePrices = roomAvailable.roomPrices.map((rp) => ({
              id: rp.id,
              ageTypeId: rp.ageTypeId,
              price: rp.sellingPrice,
              position: rp.position,
            }));

            return {
              id: roomAvailable.id,
              roomTypeId: roomAvailable.roomTypeId,
              quantity: roomAvailable.quantity,
              price: mainPrice,
              basePrice: basePrice,
              minimumPrice: minimumPrice,
              ageTypePrices: ageTypePrices,
            };
          });

          return {
            id: subPeriod.id,
            startDate: subPeriod.startDate,
            endDate: subPeriod.endDate,
            selectedRoomIds: rooms.map((r) => r.roomTypeId),
            rooms: rooms,
          };
        });

        return {
          id: company.id,
          companyName: company.name,
          companyId: company.companyId,
          subPeriods: subPeriods,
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
