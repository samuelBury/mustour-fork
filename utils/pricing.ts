import {
  AgeTypeCombinationAndDetails,
  PriceWithAgeType,
} from "@/types/ageTypeCombination";
import { PricingType } from "@prisma/client";

export function buildPricesByCombination(
  combos: AgeTypeCombinationAndDetails[],
  roomTypeId: string,
  subPeriodId?: string
): Record<string, PriceWithAgeType[]> {
  return combos.reduce((acc, combo) => {
    const prices: PriceWithAgeType[] = [];

    // Map< ageTypeId, Map<position, existingPrice> >
    const existingPricesMap = new Map<string, Map<number, any>>();
    combo.RoomPrice?.forEach((price) => {
      if (!existingPricesMap.has(price.ageTypeId)) {
        existingPricesMap.set(price.ageTypeId, new Map());
      }
      existingPricesMap.get(price.ageTypeId)!.set(price.position, price);
    });

    // Pour chaque ageType dans la combinaison
    combo.ageTypes.forEach(({ ageTypeId, count, ageType }) => {
      for (let pos = 0; pos < count; pos++) {
        const existing = existingPricesMap.get(ageTypeId)?.get(pos);
        if (existing) {
          prices.push({ ...existing, ageType });
        } else {
          prices.push({
            id: "",
            roomTypeId,
            subPeriodId: subPeriodId || "",
            periodId: null,
            ageTypeCombinationId: combo.id,
            ageTypeId,
            position: pos,
            purchasePrice: 0,
            sellingPrice: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            ageType,
            basePrice: 0,
            minPrice: 0,
            pricingType: PricingType.SALE,
            price: 0,
            pricingDateId: null,
            allotmentRoomAvailableId: null,
            singleRoomSupplement: 0,
            singleRoomFixedSupplement: 0,
          });
        }
      }
    });

    acc[combo.id] = prices;
    return acc;
  }, {} as Record<string, PriceWithAgeType[]>);
}
