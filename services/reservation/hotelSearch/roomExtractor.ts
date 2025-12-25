import { RoomWithPrices, HotelQueryResult } from "@/types/hotelSearch";
import {
  extractPricesFromPricingDate,
  extractPricesFromPeriod,
  extractEquipmentOptions,
  calculateCapacity,
} from "./extractors";
import { calculateAveragePricesWithBase } from "./priceCalculator";

/**
 * Gets the available quantity for a room type from a pricing date.
 */
function getAvailableQuantity(
  pricingDate: HotelQueryResult["pricingPeriods"][number]["pricingDates"][number],
  roomTypeId: string
): number {
  const availability = pricingDate.roomAvailabilities.find(
    (ra) => ra.roomTypeId === roomTypeId
  );
  if (!availability) {
    return 0;
  }
  return availability.quantity;
}

/**
 * Collects all unique roomTypeIds from a period.
 */
function collectRoomTypeIds(
  period: HotelQueryResult["pricingPeriods"][number]
): Set<string> {
  const ids = new Set<string>();

  for (const pd of period.pricingDates) {
    for (const ra of pd.roomAvailabilities) {
      ids.add(ra.roomTypeId);
    }
  }

  for (const ra of period.RoomAvailability) {
    ids.add(ra.roomTypeId);
  }

  return ids;
}

/**
 * Finds the first available lot (pricingDate) for a room type.
 * Iterates through pricingDates in chronological order (FIFO).
 * Falls back to period data if no lot is available.
 * Calculates average prices considering sub-periods.
 */
function findAvailableRoomLot(
  roomTypeId: string,
  period: HotelQueryResult["pricingPeriods"][number],
  checkIn: Date,
  checkOut: Date
): RoomWithPrices | null {
  // 1. Search in pricingDates (already sorted by date ASC)
  for (const pricingDate of period.pricingDates) {
    const availability = getAvailableQuantity(pricingDate, roomTypeId);

    if (!availability || availability <= 0) {
      continue;
    }

    const basePrices = extractPricesFromPricingDate(pricingDate, roomTypeId);
    const prices = calculateAveragePricesWithBase(
      basePrices,
      period,
      roomTypeId,
      checkIn,
      checkOut
    );

    const roomType = pricingDate.roomAvailabilities.find(
      (ra) => ra.roomTypeId === roomTypeId
    )?.roomType;

    if (!roomType) {
      continue;
    }

    return {
      id: roomTypeId,
      name: roomType.name ?? "",
      type: roomType.type ?? undefined,
      capacity: calculateCapacity(roomType),
      maxOccupancy: roomType.maxOccupancy ?? undefined,
      adults: roomType.adults ?? undefined,
      children: roomType.children ?? undefined,
      infants: roomType.infants ?? undefined,
      size: roomType.size ?? undefined,
      photo: roomType.photo ?? undefined,
      view: roomType.sections?.[0]?.view ?? undefined,
      equipmentOptions: extractEquipmentOptions(roomType),
      quantity: availability,
      pricingDateId: pricingDate.id,
      pricingDate: pricingDate.date,
      prices,
    };
  }

  // 2. Fallback to period data (with sub-periods)
  const periodAvailability = period.RoomAvailability.find(
    (ra) => ra.roomTypeId === roomTypeId
  );

  if (!periodAvailability || periodAvailability.quantity <= 0) {
    return null;
  }

  const basePrices = extractPricesFromPeriod(period, roomTypeId);
  const prices = calculateAveragePricesWithBase(
    basePrices,
    period,
    roomTypeId,
    checkIn,
    checkOut
  );
  const roomType = periodAvailability.roomType;

  return {
    id: roomTypeId,
    name: roomType.name ?? "",
    type: roomType.type ?? undefined,
    capacity: calculateCapacity(roomType),
    maxOccupancy: roomType.maxOccupancy ?? undefined,
    adults: roomType.adults ?? undefined,
    children: roomType.children ?? undefined,
    infants: roomType.infants ?? undefined,
    size: roomType.size ?? undefined,
    photo: roomType.photo ?? undefined,
    view: roomType.sections?.[0]?.view ?? undefined,
    equipmentOptions: extractEquipmentOptions(roomType),
    quantity: periodAvailability.quantity,
    prices,
  };
}

/**
 * Extracts all available rooms from a hotel.
 * For each room type, finds the first available lot (pricingDate).
 */
export function getHotelRooms(
  hotel: HotelQueryResult,
  checkIn: Date,
  checkOut: Date
): RoomWithPrices[] {
  const rooms: RoomWithPrices[] = [];
  const processedRoomTypeIds = new Set<string>();

  for (const period of hotel.pricingPeriods) {
    const roomTypeIds = collectRoomTypeIds(period);

    for (const roomTypeId of roomTypeIds) {
      if (processedRoomTypeIds.has(roomTypeId)) {
        continue;
      }

      const room = findAvailableRoomLot(roomTypeId, period, checkIn, checkOut);
      if (room) {
        rooms.push(room);
        processedRoomTypeIds.add(roomTypeId);
      }
    }
  }

  return rooms;
}
