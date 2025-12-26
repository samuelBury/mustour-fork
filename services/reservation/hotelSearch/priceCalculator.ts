import { RoomPrice, HotelQueryResult } from "@/types/hotelSearch";
import { extractPricesFromSubPeriod } from "./extractors";

/**
 * Generates the list of nights between checkIn and checkOut (excluding checkOut).
 * Each night is represented by the date at midnight.
 */
function getNightsBetween(checkIn: Date, checkOut: Date): Date[] {
  const nights: Date[] = [];
  const current = new Date(checkIn.getTime());
  const end = new Date(checkOut.getTime());

  while (current < end) {
    nights.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  return nights;
}

/**
 * Finds the sub-period that contains a given night.
 * Returns null if the night is not in any sub-period.
 */
function findSubPeriodForNight(
  night: Date,
  subPeriods: HotelQueryResult["pricingPeriods"][number]["subPeriods"]
): HotelQueryResult["pricingPeriods"][number]["subPeriods"][number] | null {
  const nightTime = night.getTime();

  for (const subPeriod of subPeriods) {
    const start = new Date(subPeriod.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(subPeriod.endDate);
    end.setHours(23, 59, 59, 999);

    if (nightTime >= start.getTime() && nightTime <= end.getTime()) {
      return subPeriod;
    }
  }

  return null;
}

/**
 * Merges sub-period prices with base prices.
 * Sub-period prices OVERRIDE base prices for defined ageTypes.
 * AgeTypes not defined in the sub-period keep their base price.
 */
function mergePeriodAndSubPeriodPrices(
  basePrices: Map<string, RoomPrice>,
  subPeriod: HotelQueryResult["pricingPeriods"][number]["subPeriods"][number],
  roomTypeId: string
): void {
  const subPeriodPrices = extractPricesFromSubPeriod(subPeriod, roomTypeId);

  for (const subPrice of subPeriodPrices) {
    if (subPrice.pricePerNight > 0) {
      const key = `${subPrice.ageTypeId}_${subPrice.position}`;
      basePrices.set(key, subPrice);
    }
  }
}

/**
 * Gets prices for a given night with a configurable base.
 * Uses base prices, then overrides with sub-period prices if applicable.
 */
function getPricesForNightWithBase(
  night: Date,
  basePrices: RoomPrice[],
  period: HotelQueryResult["pricingPeriods"][number],
  roomTypeId: string
): Map<string, RoomPrice> {
  const nightPrices = new Map<string, RoomPrice>();

  for (const price of basePrices) {
    const key = `${price.ageTypeId}_${price.position}`;
    nightPrices.set(key, price);
  }

  const subPeriod = findSubPeriodForNight(night, period.subPeriods);

  if (subPeriod) {
    mergePeriodAndSubPeriodPrices(nightPrices, subPeriod, roomTypeId);
  }

  return nightPrices;
}

/**
 * Accumulates prices from a night into the global Map.
 * Uses composite key (ageTypeId_position) to support multiple positions per ageType.
 */
function accumulatePrices(
  accumulator: Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight" | "baseAdultPrice"> }
  >,
  nightPrices: Map<string, RoomPrice>
): void {
  for (const [key, price] of nightPrices) {
    if (!accumulator.has(key)) {
      accumulator.set(key, {
        prices: [],
        info: {
          ageTypeId: price.ageTypeId,
          ageTypeName: price.ageTypeName,
          minAge: price.minAge,
          maxAge: price.maxAge,
          ageUnit: price.ageUnit,
          position: price.position,
          outsideParentRoom: price.outsideParentRoom,
          isSingleRoom: price.isSingleRoom,
          singleRoomSupplement: price.singleRoomSupplement,
          singleRoomFixedSupplement: price.singleRoomFixedSupplement,
        },
      });
    }
    const entry = accumulator.get(key);
    if (entry) {
      entry.prices.push(price.pricePerNight);
    }
  }
}

/**
 * Calculates the average price per ageType from accumulated prices.
 * Formula: sum of prices / number of nights
 */
function calculateAverageByAgeType(
  accumulator: Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight" | "baseAdultPrice"> }
  >
): RoomPrice[] {
  const result: RoomPrice[] = [];

  for (const [, data] of accumulator) {
    const totalPrice = data.prices.reduce((sum, p) => sum + p, 0);
    const avgPrice = totalPrice / data.prices.length;

    result.push({
      ...data.info,
      pricePerNight: Math.round(avgPrice * 100) / 100,
    });
  }

  return result.sort((a, b) => a.position - b.position);
}

/**
 * Adds baseAdultPrice to single room age types.
 * The baseAdultPrice is the price of the first non-single-room adult (position 1).
 */
function addBaseAdultPrice(prices: RoomPrice[]): RoomPrice[] {
  const baseAdultPrice = prices.find(
    (p) => !p.isSingleRoom && p.position === 1
  )?.pricePerNight;

  if (!baseAdultPrice) return prices;

  return prices.map((price) => {
    if (!price.isSingleRoom) return price;
    return { ...price, baseAdultPrice };
  });
}

/**
 * Calculates average prices by applying sub-periods.
 *
 * For each night of the stay:
 * - Uses provided BASE prices (from pricingDate OR period)
 * - If the night falls within a sub-period, overrides with its prices
 * - AgeTypes not defined in the sub-period keep their base price
 */
export function calculateAveragePricesWithBase(
  basePrices: RoomPrice[],
  period: HotelQueryResult["pricingPeriods"][number],
  roomTypeId: string,
  checkIn: Date,
  checkOut: Date
): RoomPrice[] {
  const nights = getNightsBetween(checkIn, checkOut);

  if (nights.length === 0) {
    return addBaseAdultPrice(basePrices);
  }

  const priceAccumulator = new Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight" | "baseAdultPrice"> }
  >();

  for (const night of nights) {
    const nightPrices = getPricesForNightWithBase(
      night,
      basePrices,
      period,
      roomTypeId
    );
    accumulatePrices(priceAccumulator, nightPrices);
  }

  const averagePrices = calculateAverageByAgeType(priceAccumulator);
  return addBaseAdultPrice(averagePrices);
}
