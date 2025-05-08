import { getRoomTypesByHostingId } from "@/repository/room-pricing/queries";
import { getDetailedRoomPricesForPeriodAndRoomTypes } from "@/repository/room-pricing/queries";
import type {
  RoomTypeWithPricingDetails,
  PricedCombinationInRoomType,
  RoomPriceWithDetails,
} from "@/types/hostingPricingDetails";
import type { RoomType } from "@prisma/client";
import { logger } from "@/utils/logger";

export class HostingPricingDetailsService {
  async getPricingDetailsForPeriod(
    hostingId: string,
    periodId: string
  ): Promise<RoomTypeWithPricingDetails[]> {
    const roomTypes: RoomType[] = await getRoomTypesByHostingId(hostingId);

    if (roomTypes.length === 0) {
      return [];
    }
    const roomTypeIds = roomTypes.map((rt) => rt.id);

    const allPrices: RoomPriceWithDetails[] =
      await getDetailedRoomPricesForPeriodAndRoomTypes(periodId, roomTypeIds);

    const pricesByRoomAndCombo = new Map<
      string,
      Map<string, PricedCombinationInRoomType>
    >();

    allPrices.forEach((price) => {
      if (
        !price.roomTypeId ||
        !price.ageTypeCombinationId ||
        !price.ageTypeCombination ||
        !price.ageTypeId ||
        !price.ageType
      ) {
        logger({
          message: "Incomplete price data skipped",
          context: { priceId: price.id, periodId, hostingId },
        }).warn();
        return;
      }

      if (!pricesByRoomAndCombo.has(price.roomTypeId)) {
        pricesByRoomAndCombo.set(price.roomTypeId, new Map());
      }
      const comboMap = pricesByRoomAndCombo.get(price.roomTypeId)!;

      if (!comboMap.has(price.ageTypeCombinationId)) {
        comboMap.set(price.ageTypeCombinationId, {
          id: price.ageTypeCombinationId,
          name:
            price.ageTypeCombination.name ||
            `Combinaison ${price.ageTypeCombinationId.slice(0, 6)}`,
          ageTypePrices: [],
        });
      }
      const pricedCombo = comboMap.get(price.ageTypeCombinationId)!;

      const ageTypeLink = price.ageTypeCombination.ageTypes.find(
        (atl) => atl.ageTypeId === price.ageTypeId
      );

      pricedCombo.ageTypePrices.push({
        ageTypeId: price.ageTypeId,
        ageTypeName: price.ageType.label,
        count: ageTypeLink?.count || 0,
        purchasePrice: price.purchasePrice,
        sellingPrice: price.sellingPrice,
      });
    });

    const result: RoomTypeWithPricingDetails[] = roomTypes.map((rt) => {
      const combinationsForRoom = pricesByRoomAndCombo.get(rt.id);
      return {
        id: rt.id, // Assurez-vous que RoomTypeFields/RoomType a ces champs
        name: rt.name,
        combinations: combinationsForRoom
          ? Array.from(combinationsForRoom.values())
          : [],
      };
    });

    return result;
  }
}
