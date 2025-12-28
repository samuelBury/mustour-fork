import { PassengerInfo } from "@/types/reservation/passengerSelection";
import { RoomPrice } from "@/types/hotelSearch";

const DEFAULT_ADULT_AGE = 18;
const MIN_ADULTS_FOR_NORMAL_PRICING = 2;

export interface PassengerPriceResult {
  passengerId: string;
  id?: string;
  linkedClientId?: string;
  isLinkedClient?: boolean;
  passengerLabel: string;
  ageTypeId: string;
  ageTypeName: string;
  pricePerNight: number;
  isOutsideParentRoom: boolean;
  position: number;
  isSingleRoomSupplement?: boolean;
  singleRoomSupplementPercent?: number;
  singleRoomFixedSupplement?: number;
  baseAdultPrice?: number;
}

export interface RoomPriceCalculation {
  passengers: PassengerPriceResult[];
  totalPerNight: number;
  hasAllPrices: boolean;
}

/**
 * Retourne l'age effectif d'un passager.
 * Pour les adultes sans age defini, retourne 18.
 */
const getEffectiveAge = (passenger: PassengerInfo): number => {
  if (passenger.age !== undefined) {
    return passenger.age;
  }
  return passenger.type === "adult" ? DEFAULT_ADULT_AGE : 0;
};

/**
 * Trouve un prix correspondant a l'age du passager et a la position.
 */
const findPriceForPassenger = (
  prices: RoomPrice[],
  passengerAge: number,
  position: number,
  needsOutsideParentRoom: boolean
): RoomPrice | undefined => {
  // Chercher un prix qui correspond a l'age et la position
  const matchingPrices = prices.filter(
    (price) =>
      passengerAge >= price.minAge &&
      passengerAge <= price.maxAge &&
      price.position === position &&
      price.outsideParentRoom === needsOutsideParentRoom
  );

  if (matchingPrices.length > 0) {
    return matchingPrices[0];
  }

  // Si pas de prix avec outsideParentRoom, chercher sans
  if (needsOutsideParentRoom) {
    const fallbackPrices = prices.filter(
      (price) =>
        passengerAge >= price.minAge &&
        passengerAge <= price.maxAge &&
        price.position === position &&
        !price.outsideParentRoom
    );
    if (fallbackPrices.length > 0) {
      return fallbackPrices[0];
    }
  }

  return undefined;
};

/**
 * Trouve un prix adulte pour un enfant (fallback si pas de prix enfant outsideParentRoom).
 */
const findAdultPriceForChild = (
  prices: RoomPrice[],
  position: number
): RoomPrice | undefined => {
  // Chercher un prix adulte (minAge >= 18 typiquement)
  const adultPrices = prices.filter(
    (price) =>
      price.minAge >= DEFAULT_ADULT_AGE &&
      price.position === position &&
      !price.outsideParentRoom
  );

  return adultPrices[0];
};

interface SingleAdultPriceResult {
  pricePerNight: number;
  isSingleRoomSupplement: boolean;
  singleRoomSupplementPercent?: number;
  singleRoomFixedSupplement?: number;
  baseAdultPrice?: number;
  ageTypeId: string;
  ageTypeName: string;
}

/**
 * Calcule le prix pour un adulte seul dans la chambre.
 * Applique le supplement chambre individuelle si disponible.
 */
const calculateSingleAdultPrice = (
  roomPrices: RoomPrice[]
): SingleAdultPriceResult | null => {
  const singleRoomPrice = roomPrices.find((p) => p.isSingleRoom);

  if (!singleRoomPrice || !singleRoomPrice.baseAdultPrice) {
    return null;
  }

  let finalPrice = singleRoomPrice.baseAdultPrice;
  let supplementPercent: number | undefined;
  let supplementFixed: number | undefined;

  if (
    singleRoomPrice.singleRoomSupplement &&
    singleRoomPrice.singleRoomSupplement > 0
  ) {
    supplementPercent = singleRoomPrice.singleRoomSupplement;
    finalPrice = singleRoomPrice.baseAdultPrice * (1 + supplementPercent / 100);
  } else if (
    singleRoomPrice.singleRoomFixedSupplement &&
    singleRoomPrice.singleRoomFixedSupplement > 0
  ) {
    supplementFixed = singleRoomPrice.singleRoomFixedSupplement;
    finalPrice = singleRoomPrice.baseAdultPrice + supplementFixed;
  }

  return {
    pricePerNight: Math.round(finalPrice * 100) / 100,
    isSingleRoomSupplement: true,
    singleRoomSupplementPercent: supplementPercent,
    singleRoomFixedSupplement: supplementFixed,
    baseAdultPrice: singleRoomPrice.baseAdultPrice,
    ageTypeId: singleRoomPrice.ageTypeId,
    ageTypeName: singleRoomPrice.ageTypeName,
  };
};

/**
 * Calcule le prix de la chambre pour les passagers assignes.
 *
 * Regles:
 * - Match l'age reel du passager avec minAge/maxAge
 * - Gere les positions (1er du type = position 1, 2eme = position 2)
 * - Si < 2 adultes: enfants utilisent prix outsideParentRoom
 * - Fallback sur prix adulte si pas de outsideParentRoom
 */
export const calculateRoomPriceForPassengers = (
  roomPrices: RoomPrice[],
  passengers: PassengerInfo[]
): RoomPriceCalculation => {
  if (passengers.length === 0) {
    return { passengers: [], totalPerNight: 0, hasAllPrices: true };
  }

  // Compter les adultes
  const adultCount = passengers.filter((p) => p.type === "adult").length;
  const needsOutsideParentRoom = adultCount < MIN_ADULTS_FOR_NORMAL_PRICING;

  // Detecter si c'est un adulte seul (1 adulte, 0 enfants/bebes)
  const isSingleAdult = adultCount === 1 && passengers.length === 1;

  // Compteurs de position par type d'age trouve
  const positionCounters: Record<string, number> = {};

  const results: PassengerPriceResult[] = [];
  let totalPerNight = 0;
  let hasAllPrices = true;

  // Nombre d'enfants qui doivent "remplacer" des adultes
  const adultsNeeded = MIN_ADULTS_FOR_NORMAL_PRICING - adultCount;
  let childrenAsAdults = 0;

  for (const passenger of passengers) {
    const passengerAge = getEffectiveAge(passenger);
    const passengerId = `${passenger.type}-${passenger.index}`;

    // Si adulte seul, utiliser le calcul specifique avec supplement
    if (isSingleAdult && passenger.type === "adult") {
      const singleAdultResult = calculateSingleAdultPrice(roomPrices);

      if (singleAdultResult) {
        results.push({
          passengerId,
          passengerLabel: passenger.label,
          ...singleAdultResult,
          isOutsideParentRoom: false,
          position: 1,
        });
        totalPerNight += singleAdultResult.pricePerNight;
        continue;
      }
    }

    // Determiner si cet enfant doit utiliser outsideParentRoom
    const isChild = passenger.type === "child" || passenger.type === "baby";
    const shouldUseOutsideParentRoom =
      isChild && needsOutsideParentRoom && childrenAsAdults < adultsNeeded;

    if (shouldUseOutsideParentRoom) {
      childrenAsAdults++;
    }

    // Chercher le prix correspondant
    let price = findPriceForPassenger(
      roomPrices,
      passengerAge,
      1, // Commencer par position 1
      shouldUseOutsideParentRoom
    );

    // Si pas trouve en position 1, essayer position 2
    if (!price) {
      price = findPriceForPassenger(
        roomPrices,
        passengerAge,
        2,
        shouldUseOutsideParentRoom
      );
    }

    // Fallback: prix adulte pour enfant
    if (!price && isChild && shouldUseOutsideParentRoom) {
      price = findAdultPriceForChild(roomPrices, 1);
      if (!price) {
        price = findAdultPriceForChild(roomPrices, 2);
      }
    }

    if (price) {
      // Gerer la position: incrementer le compteur pour ce type d'age
      const ageTypeKey = `${price.ageTypeId}_${price.outsideParentRoom}`;
      positionCounters[ageTypeKey] = (positionCounters[ageTypeKey] || 0) + 1;
      const currentPosition = positionCounters[ageTypeKey];

      // Re-chercher avec la bonne position si necessaire
      if (currentPosition > 1) {
        const betterPrice = findPriceForPassenger(
          roomPrices,
          passengerAge,
          currentPosition,
          shouldUseOutsideParentRoom
        );
        if (betterPrice) {
          price = betterPrice;
        }
      }

      results.push({
        passengerId,
        id: passenger.id,
        linkedClientId: passenger.linkedClientId,
        isLinkedClient: passenger.isLinkedClient,
        passengerLabel: passenger.label,
        ageTypeId: price.ageTypeId,
        ageTypeName: price.ageTypeName,
        pricePerNight: price.pricePerNight,
        isOutsideParentRoom: price.outsideParentRoom,
        position: price.position,
      });

      totalPerNight += price.pricePerNight;
    } else {
      // Pas de prix trouve
      results.push({
        passengerId,
        passengerLabel: passenger.label,
        ageTypeId: "",
        ageTypeName: "Prix non disponible",
        pricePerNight: 0,
        isOutsideParentRoom: false,
        position: 0,
      });
      hasAllPrices = false;
    }
  }

  return {
    passengers: results,
    totalPerNight: Math.round(totalPerNight * 100) / 100,
    hasAllPrices,
  };
};
