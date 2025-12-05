import hostingQueries, {
  type PricingPeriodWithDetails,
} from "@/repository/hosting/queries";
import {
  ManualRoomSearchCriteria,
  ManualHotelSearchResult,
  ManualRoomAvailability,
  AgeTypePriceDetail,
} from "@/types/reservation/hotelSearch";
import {
  guestsIn,
  roomTypeCapacity,
  calculateNightByNightPrice,
  type RoomForNightlyCalc,
  type PeriodForNightlyCalc,
} from "./hosting";

/**
 * Service pour la recherche manuelle de chambres
 * Recherche une chambre à la fois, sans le système de combinaisons
 */
export const manualRoomSearchService = {
  async searchRoomManually(
    criteria: ManualRoomSearchCriteria
  ): Promise<ManualHotelSearchResult[]> {
    const {
      organizationId,
      checkInDate,
      checkOutDate,
      city,
      country,
      hotelName,
      rating,
      room,
    } = criteria;

    // 1. Récupérer les hôtels disponibles
    const hostings = await hostingQueries.searchAvailableHotels({
      organizationId,
      checkInDate,
      checkOutDate,
      city,
      country,
      hotelName,
      rating,
    });

    const requiredCapacity = guestsIn(room);

    const results: ManualHotelSearchResult[] = hostings
      .map((hosting) => {
        const availableRooms: ManualRoomAvailability[] = [];

        for (const period of hosting.pricingPeriods as PricingPeriodWithDetails[]) {
          // Créer le map des noms de chambres
          const roomTypeNameMap = new Map<string, string>();
          period.pricingDates.forEach((pd) => {
            pd.roomAvailabilities?.forEach((ra) => {
              if (ra.roomType?.id && ra.roomType?.name) {
                roomTypeNameMap.set(ra.roomType.id, ra.roomType.name);
              }
            });
          });

          // Fallback si pas de pricingDates
          if (
            period.pricingDates.length === 0 &&
            period.RoomAvailability &&
            period.RoomAvailability.length > 0
          ) {
            period.RoomAvailability.forEach((ra) => {
              if (ra.roomType?.id && ra.roomType?.name) {
                roomTypeNameMap.set(ra.roomType.id, ra.roomType.name);
              }
            });
          }

          // Construire les types de chambres disponibles
          const roomTypesSet = new Map<
            string,
            { roomId: string; roomName: string; capacity: number; quantity: number }
          >();

          for (const pd of period.pricingDates) {
            for (const av of pd.roomAvailabilities) {
              const cap = roomTypeCapacity(av.roomType);
              if (cap.capacity >= requiredCapacity && !roomTypesSet.has(av.roomTypeId)) {
                roomTypesSet.set(av.roomTypeId, {
                  roomId: av.roomType.id,
                  roomName: av.roomType.name || "",
                  capacity: cap.capacity,
                  quantity: av.quantity,
                });
              }
            }
          }

          // Fallback depuis period RoomAvailability
          if (
            period.pricingDates.length === 0 &&
            period.RoomAvailability &&
            period.RoomAvailability.length > 0
          ) {
            for (const av of period.RoomAvailability) {
              const cap = roomTypeCapacity(av.roomType);
              if (cap.capacity >= requiredCapacity && !roomTypesSet.has(av.roomTypeId)) {
                roomTypesSet.set(av.roomTypeId, {
                  roomId: av.roomType.id,
                  roomName: av.roomType.name || "",
                  capacity: cap.capacity,
                  quantity: av.quantity,
                });
              }
            }
          }

          // Pour chaque type de chambre, calculer le prix
          for (const [roomTypeId, roomTypeInfo] of roomTypesSet) {
            const periodForNightlyCalc = buildPeriodForNightlyCalc(
              period,
              roomTypeId,
              roomTypeNameMap
            );

            const hasPrices = periodForNightlyCalc.pricingDates.some(
              (pd) => pd.roomPrices.length > 0
            );
            if (!hasPrices) continue;

            const roomForCalc: RoomForNightlyCalc = {
              roomId: roomTypeId,
              capacity: roomTypeInfo.capacity,
              guests: {
                adults: room.adults,
                childrens: room.childrens,
                babies: room.babies,
                childrensAges: room.childrenAges,
                babiesAges: room.babiesAges,
              },
            };

            const nightlyResult = calculateNightByNightPrice(
              checkInDate,
              checkOutDate,
              [roomForCalc],
              periodForNightlyCalc
            );

            const pricesByAgeType = extractPricesByAgeType(nightlyResult.breakdown);

            availableRooms.push({
              roomId: roomTypeInfo.roomId,
              roomName: roomTypeInfo.roomName,
              capacity: roomTypeInfo.capacity,
              quantity: roomTypeInfo.quantity,
              totalPrice: nightlyResult.totalPrice,
              totalNights: nightlyResult.totalNights,
              pricesByAgeType,
              nightlyBreakdown: nightlyResult.breakdown,
            });
          }
        }

        availableRooms.sort((a, b) => a.totalPrice - b.totalPrice);

        return {
          id: hosting.id,
          title: hosting.title,
          address: hosting.address,
          city: hosting.city,
          country: hosting.country,
          stars: hosting.stars,
          photo: hosting.photo,
          availableRooms,
        };
      })
      .filter((hotel) => hotel.availableRooms.length > 0);

    return results;
  },
};

// Helper: Construire la période pour le calcul nuit par nuit
function buildPeriodForNightlyCalc(
  period: PricingPeriodWithDetails,
  roomTypeId: string,
  roomTypeNameMap: Map<string, string>
): PeriodForNightlyCalc {
  return {
    id: period.id,
    name: period.name,
    pricingDates:
      period.pricingDates.length > 0
        ? period.pricingDates.map((pd) => ({
            date: pd.date,
            roomPrices: pd.roomPrices
              .filter(
                (rp) => rp.pricingType === "SALE" && rp.roomTypeId === roomTypeId
              )
              .map((rp) => ({
                roomTypeId: rp.roomTypeId,
                roomTypeName:
                  roomTypeNameMap.get(rp.roomTypeId) ||
                  `Room-${rp.roomTypeId.substring(0, 8)}`,
                ageTypeId: rp.ageType?.id || "",
                ageTypeName: rp.ageType?.label || "Unknown",
                sellingPrice: rp.sellingPrice || 0,
                minAge: rp.ageType?.minAge || 0,
                maxAge: rp.ageType?.maxAge || 999,
                ageUnit: rp.ageType?.ageUnit || "YEAR",
                position: rp.position || 0,
                outsideParentRoom: rp.ageType?.outsideParentRoom || false,
              })),
          }))
        : period.RoomPrice && period.RoomPrice.length > 0
        ? [
            {
              date: period.startDate,
              roomPrices: period.RoomPrice.filter(
                (rp) => rp.pricingType === "SALE" && rp.roomTypeId === roomTypeId
              ).map((rp) => ({
                roomTypeId: rp.roomTypeId,
                roomTypeName:
                  roomTypeNameMap.get(rp.roomTypeId) ||
                  rp.roomType?.name ||
                  "Unknown",
                ageTypeId: rp.ageTypeId,
                ageTypeName: rp.ageType?.label || "Unknown",
                sellingPrice: rp.sellingPrice || 0,
                minAge: rp.ageType?.minAge || 0,
                maxAge: rp.ageType?.maxAge || 999,
                ageUnit: rp.ageType?.ageUnit || "YEAR",
                position: rp.position || 0,
                outsideParentRoom: rp.ageType?.outsideParentRoom || false,
              })),
            },
          ]
        : [],
    subPeriods:
      period.subPeriods?.map((sp) => ({
        id: sp.id,
        name: sp.periodType,
        startDate: sp.startDate,
        endDate: sp.endDate,
        roomPrices: sp.RoomPrice.filter(
          (rp) => rp.pricingType === "SALE" && rp.roomTypeId === roomTypeId
        ).map((rp) => ({
          roomTypeId: rp.roomTypeId,
          roomTypeName: rp.roomType?.name || "Unknown",
          ageTypeId: rp.ageTypeId,
          ageTypeName: rp.ageType?.label || "Unknown",
          sellingPrice: rp.sellingPrice || 0,
          minAge: rp.ageType?.minAge || 0,
          maxAge: rp.ageType?.maxAge || 999,
          ageUnit: rp.ageType?.ageUnit || "YEAR",
          position: rp.position || 0,
          outsideParentRoom: rp.ageType?.outsideParentRoom || false,
        })),
      })) || [],
  };
}

// Helper: Extraire les prix par type d'âge depuis le breakdown
function extractPricesByAgeType(
  breakdown: Array<{
    roomDetails: Array<{
      occupants: Array<{
        ageTypeId: string;
        ageTypeName: string;
        price: number | null;
        position: number;
        minAge: number;
        maxAge: number;
        ageUnit: string;
      }>;
    }>;
  }>
): AgeTypePriceDetail[] {
  const ageTypeTotals = new Map<
    string,
    { total: number; count: number; detail: AgeTypePriceDetail }
  >();

  for (const nightBreakdown of breakdown) {
    for (const roomDetail of nightBreakdown.roomDetails) {
      for (const occupant of roomDetail.occupants) {
        const key = `${occupant.ageTypeId}-${occupant.position}`;
        const existing = ageTypeTotals.get(key);
        const price = occupant.price ?? 0;

        if (existing) {
          existing.total += price;
          existing.count += 1;
        } else {
          ageTypeTotals.set(key, {
            total: price,
            count: 1,
            detail: {
              ageTypeId: occupant.ageTypeId,
              ageTypeName: occupant.ageTypeName,
              minAge: occupant.minAge,
              maxAge: occupant.maxAge,
              ageUnit: occupant.ageUnit,
              pricePerNight: 0,
              totalPrice: 0,
              position: occupant.position,
            },
          });
        }
      }
    }
  }

  const pricesByAgeType: AgeTypePriceDetail[] = [];
  for (const [, value] of ageTypeTotals) {
    const pricePerNight = value.count > 0 ? value.total / value.count : 0;
    pricesByAgeType.push({
      ...value.detail,
      pricePerNight,
      totalPrice: value.total,
    });
  }

  pricesByAgeType.sort((a, b) => a.position - b.position);
  return pricesByAgeType;
}
