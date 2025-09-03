import {
  AgeTypePrice,
  AllotmentData,
  Room,
  AllotmentSubPeriod,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { logger } from "@/utils/logger";
import { MutationManager } from "@/lib/database/mutation-manager";
import { computeCrudOperations } from "@/lib/utils/crud-operations";
import { db } from "@/lib/database/db";
import { isEmpty } from "@/utils/checker";

export class AllotmentService {
  private mutationManager: MutationManager;

  constructor() {
    this.mutationManager = new MutationManager();
  }

  // Helper function to create room prices
  private createRoomPricesData(
    room: Room,
    ageTypePrices: AgeTypePrice[],
    periodId: string | null,
    subPeriodId: string | null
  ) {
    return ageTypePrices.map((p) => ({
      roomType: { connect: { id: room.roomTypeId } },
      ageType: { connect: { id: p.ageTypeId } },
      sellingPrice: p.price,
      position: p.position,
      pricingType: PricingType.ALLOTMENT,
      basePrice: room.basePrice,
      minPrice: room.minimumPrice,
      ...(periodId && {
        period: { connect: { id: periodId } },
      }),
      ...(subPeriodId && {
        subPeriod: { connect: { id: subPeriodId } },
      }),
    }));
  }

  // Helper function to create room available data
  private createRoomAvailableData(
    room: Room,
    periodId: string | null,
    subPeriodId: string | null
  ) {
    return {
      roomType: { connect: { id: room.roomTypeId } },
      quantity: room.quantity,
      basePrice: room.basePrice || 0,
      minimumPrice: room.minimumPrice || 0,
      roomPrices: {
        create: this.createRoomPricesData(
          room,
          room.ageTypePrices || [],
          periodId,
          subPeriodId
        ),
      },
    };
  }

  // Helper function to create sub-period data
  private createSubPeriodData(
    subPeriod: AllotmentSubPeriod,
    periodId: string | null,
    subPeriodId: string | null
  ) {
    // Collect all rooms from all price dates
    const allRooms: Room[] = [];
    if (subPeriod.priceDates && subPeriod.priceDates.length > 0) {
      subPeriod.priceDates.forEach((priceDate) => {
        if (priceDate.rooms) {
          allRooms.push(...priceDate.rooms);
        }
      });
    }

    return {
      startDate: new Date(subPeriod.startDate),
      endDate: new Date(subPeriod.endDate),
      // Créer les PricingDate pour chaque date de prix
      pricingDates: {
        create:
          subPeriod.priceDates?.map((pd) => ({
            date: new Date(pd.date),
            pricingType: PricingType.ALLOTMENT,
          })) || [],
      },
      // Créer les chambres disponibles pour toutes les dates
      roomsAvailable: {
        create: allRooms.map((room: Room) =>
          this.createRoomAvailableData(room, periodId, subPeriodId)
        ),
      },
    };
  }

  async saveAllotments(
    hostingId: string,
    periodId: string | null,
    subPeriodId: string | null,
    allotments: AllotmentData[]
  ) {
    const existingAllotments = await db.allotmentCompany.findMany({
      where: {
        hostingId,
        periodId: periodId || undefined,
        subPeriodId: subPeriodId || undefined,
      },
    });

    const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
      existingItems: existingAllotments,
      newItems: allotments,
      getExistingId: (item) => item.id,
      getNewId: (item) => item.id,
    });

    if (!isEmpty(idsToDelete)) {
      await Promise.all(idsToDelete.map((id) => this.deleteAllotment(id)));
    }

    if (!isEmpty(toCreate)) {
      await this.createAllotmentCompany({
        allotmentsNotInDatabase: toCreate,
        hostingId,
        periodId,
        subPeriodId,
      });
    }
    console.log("toUpdate", JSON.stringify(toUpdate, null, 2));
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
                      // Gérer les PricingDate pour cette sous-période
                      pricingDates: {
                        deleteMany: {
                          // Supprimer les dates qui ne sont plus dans priceDates
                          id: {
                            notIn:
                              sp.priceDates
                                ?.filter((pd) => pd.dateId)
                                .map((pd) => pd.dateId!) || [],
                          },
                        },
                        upsert:
                          sp.priceDates?.map((pd) => ({
                            where: {
                              date_allotmentSubPeriodId: {
                                date: new Date(pd.date),
                                allotmentSubPeriodId: sp.id!,
                              },
                            },
                            update: {
                              date: new Date(pd.date),
                            },
                            create: {
                              date: new Date(pd.date),
                              pricingType: PricingType.ALLOTMENT,
                            },
                          })) || [],
                      },
                      // Gérer les chambres disponibles pour toutes les dates
                      roomsAvailable: {
                        deleteMany: {
                          id: {
                            notIn:
                              sp.priceDates
                                ?.flatMap((pd) => pd.rooms || [])
                                .filter((r) => r.id)
                                .map((r) => r.id!) || [],
                          },
                        },
                        update:
                          sp.priceDates
                            ?.flatMap((pd) => pd.rooms || [])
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
                                      notIn:
                                        r.ageTypePrices
                                          ?.filter((p) => p.id)
                                          .map((p) => p.id!) || [],
                                    },
                                  },
                                  update:
                                    r.ageTypePrices
                                      ?.filter((p) => !!p.id)
                                      .map((p) => ({
                                        where: { id: p.id! },
                                        data: {
                                          sellingPrice: p.price,
                                          position: p.position,
                                        },
                                      })) || [],
                                  create: this.createRoomPricesData(
                                    r,
                                    r.ageTypePrices?.filter((p) => !p.id) || [],
                                    periodId,
                                    subPeriodId
                                  ),
                                },
                              },
                            })) || [],
                        create:
                          sp.priceDates
                            ?.flatMap((pd) => pd.rooms || [])
                            .filter((r) => !r.id)
                            .map((r) =>
                              this.createRoomAvailableData(
                                r,
                                periodId,
                                subPeriodId
                              )
                            ) || [],
                      },
                    },
                  })),
                create: company.subPeriods
                  .filter((sp) => !sp.id)
                  .map((sp) =>
                    this.createSubPeriodData(sp, periodId, subPeriodId)
                  ),
              },
            },
          });
        })
      );
    } catch (error) {
      logger({
        message: "Error saving allotments",
        context: {
          hostingId,
          periodId,
          subPeriodId,
          allotments,
          error,
        },
      }).error();

      throw new Error("Erreur lors de la sauvegarde des allotements");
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
            ...(periodId && { period: { connect: { id: periodId } } }),
            ...(subPeriodId && { subPeriod: { connect: { id: subPeriodId } } }),
            subPeriods: {
              create: allotmentData.subPeriods.map((subPeriod) =>
                this.createSubPeriodData(subPeriod, periodId, subPeriodId)
              ),
            },
          },
        })
      );
    });

    await Promise.all(allotementToCreate);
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
          periodId: periodId || undefined,
          subPeriodId: subPeriodId || undefined,
        },
        include: {
          subPeriods: {
            include: {
              pricingDates: true, // Inclure les dates de prix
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
          // Créer une map des chambres disponibles
          const roomsMap = new Map<string, any>();

          subPeriod.roomsAvailable.forEach((roomAvailable) => {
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

            const room = {
              id: roomAvailable.id,
              roomTypeId: roomAvailable.roomTypeId,
              quantity: roomAvailable.quantity,
              price: mainPrice,
              basePrice: basePrice,
              minimumPrice: minimumPrice,
              ageTypePrices: ageTypePrices,
              adults: roomAvailable.roomType.adults,
              children: roomAvailable.roomType.children,
              infants: roomAvailable.roomType.infants,
              totalRooms: roomAvailable.roomType.totalRooms,
              photo: roomAvailable.roomType.photo,
            };

            roomsMap.set(roomAvailable.roomTypeId, room);
          });

          // Si des PricingDate existent, les utiliser pour organiser les chambres par date
          let priceDates: any[] = [];

          if (subPeriod.pricingDates && subPeriod.pricingDates.length > 0) {
            // Organiser les chambres par date de prix
            priceDates = subPeriod.pricingDates.map((pd: any) => {
              // Pour chaque date, inclure toutes les chambres disponibles
              const allRooms = Array.from(roomsMap.values());
              return {
                id: pd.id,
                dateId: pd.id,
                date: pd.date,
                selectedRoomIds: allRooms.map((r) => r.roomTypeId),
                rooms: allRooms,
              };
            });
          } else if (roomsMap.size > 0) {
            // Pour la compatibilité, créer une date par défaut si aucune PricingDate n'existe
            const allRooms = Array.from(roomsMap.values());
            priceDates = [
              {
                id: `price-date-default-${subPeriod.id}`,
                date: new Date(),
                selectedRoomIds: allRooms.map((r) => r.roomTypeId),
                rooms: allRooms,
              },
            ];
          }

          return {
            id: subPeriod.id,
            startDate: subPeriod.startDate,
            endDate: subPeriod.endDate,
            priceDates: priceDates,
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
      return this.mutationManager.execute({
        tableName: "AllotmentCompany",
        operation: "delete",
        where: { id: allotmentCompanyId },
      });
    } catch (error) {
      logger({
        message: "Error deleting allotment",
        context: { allotmentCompanyId, error },
      }).error();
    }
  }
}

export const allotmentService = new AllotmentService();
