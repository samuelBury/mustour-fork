import { RoomPrice, RoomTypeLike, HotelQueryResult } from "@/types/hotelSearch";

/**
 * Extracts prices from a pricingDate for a specific room type.
 */
export function extractPricesFromPricingDate(
  pricingDate: HotelQueryResult["pricingPeriods"][number]["pricingDates"][number],
  roomTypeId: string
): RoomPrice[] {
  return pricingDate.roomPrices
    .filter((rp) => rp.roomTypeId === roomTypeId)
    .map((rp) => ({
      ageTypeId: rp.ageType?.id ?? "",
      ageTypeName: rp.ageType?.label ?? "",
      minAge: rp.ageType?.minAge ?? 0,
      maxAge: rp.ageType?.maxAge ?? 999,
      ageUnit: rp.ageType?.ageUnit ?? "YEARS",
      pricePerNight: rp.sellingPrice ?? 0,
      position: rp.position ?? 0,
      outsideParentRoom: rp.ageType?.outsideParentRoom ?? false,
      isSingleRoom: rp.ageType?.isSingleRoom ?? false,
      singleRoomSupplement: rp.singleRoomSupplement ?? undefined,
      singleRoomFixedSupplement: rp.singleRoomFixedSupplement ?? undefined,
    }));
}

/**
 * Extracts prices from a period for a specific room type.
 */
export function extractPricesFromPeriod(
  period: HotelQueryResult["pricingPeriods"][number],
  roomTypeId: string
): RoomPrice[] {
  return period.RoomPrice.filter((rp) => rp.roomTypeId === roomTypeId).map(
    (rp) => ({
      ageTypeId: rp.ageType?.id ?? "",
      ageTypeName: rp.ageType?.label ?? "",
      minAge: rp.ageType?.minAge ?? 0,
      maxAge: rp.ageType?.maxAge ?? 999,
      ageUnit: rp.ageType?.ageUnit ?? "YEARS",
      pricePerNight: rp.sellingPrice ?? 0,
      position: rp.position ?? 0,
      outsideParentRoom: rp.ageType?.outsideParentRoom ?? false,
      isSingleRoom: rp.ageType?.isSingleRoom ?? false,
      singleRoomSupplement: rp.singleRoomSupplement ?? undefined,
      singleRoomFixedSupplement: rp.singleRoomFixedSupplement ?? undefined,
    })
  );
}

/**
 * Extracts prices from a sub-period for a specific room type.
 */
export function extractPricesFromSubPeriod(
  subPeriod: HotelQueryResult["pricingPeriods"][number]["subPeriods"][number],
  roomTypeId: string
): RoomPrice[] {
  return subPeriod.RoomPrice.filter((rp) => rp.roomTypeId === roomTypeId).map(
    (rp) => ({
      ageTypeId: rp.ageType?.id ?? "",
      ageTypeName: rp.ageType?.label ?? "",
      minAge: rp.ageType?.minAge ?? 0,
      maxAge: rp.ageType?.maxAge ?? 999,
      ageUnit: rp.ageType?.ageUnit ?? "YEARS",
      pricePerNight: rp.sellingPrice ?? 0,
      position: rp.position ?? 0,
      outsideParentRoom: rp.ageType?.outsideParentRoom ?? false,
      isSingleRoom: rp.ageType?.isSingleRoom ?? false,
      singleRoomSupplement: rp.singleRoomSupplement ?? undefined,
      singleRoomFixedSupplement: rp.singleRoomFixedSupplement ?? undefined,
    })
  );
}

/**
 * Extracts enabled equipment options from a room type.
 */
export function extractEquipmentOptions(
  roomType: RoomTypeLike
): Array<{ code: string; label: string }> {
  return (
    roomType.equipmentOptions
      ?.filter((e) => e.value)
      .map((e) => ({ code: e.name, label: e.name })) ?? []
  );
}

/**
 * Calculates the capacity of a room from its sections/beds.
 */
export function calculateCapacity(roomType: RoomTypeLike): number {
  let capacity = 0;
  for (const section of roomType.sections ?? []) {
    const allBeds = [
      ...(section.regularBeds ?? []),
      ...(section.extraBeds ?? []),
    ];
    for (const bed of allBeds) {
      const count = bed.bedCount ?? 1;
      capacity += (bed.adultCount ?? 0) * count;
    }
  }
  return capacity;
}
