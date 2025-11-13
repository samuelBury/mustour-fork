import hostingQueries from "@/repository/hosting/queries";
import {
  HotelSearchCriteria,
  HotelRoomConfig,
  AvailableRoomTypeWithSource,
  RoomCombination,
  RoomInCombination,
  RoomCombinationWithBreakdown,
} from "@/types/reservation/hotelSearch";

type RoomTypeLike = {
  sections: Array<{
    regularBeds: Array<{
      bedCount: number | null;
      adultCount: number | null;
      childCount: number | null;
    }>;
    extraBeds: Array<{
      bedCount: number | null;
      adultCount: number | null;
      childCount: number | null;
    }>;
  }>;
};

// Types for night-by-night calculation
export interface RoomForNightlyCalc {
  roomId: string;
  capacity: number;
  guests: {
    adults: number;
    childrens: number;
    babies: number;
    adultsAges?: number[];
    childrensAges?: number[];
    babiesAges?: number[];
  };
}

export interface PricingDateForNightlyCalc {
  date: Date;
  roomPrices: Array<{
    roomTypeId: string;
    roomTypeName: string;
    ageTypeId: string;
    ageTypeName: string;
    sellingPrice: number;
    minAge: number;
    maxAge: number;
    ageUnit: string;
    position: number;
    outsideParentRoom: boolean;
  }>;
}

export interface SubPeriodForNightlyCalc {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  roomPrices: Array<{
    roomTypeId: string;
    roomTypeName: string;
    ageTypeId: string;
    ageTypeName: string;
    sellingPrice: number;
    minAge: number;
    maxAge: number;
    ageUnit: string;
    position: number;
    outsideParentRoom: boolean;
  }>;
}

export interface PeriodForNightlyCalc {
  id: string;
  name: string;
  pricingDates: PricingDateForNightlyCalc[];
  subPeriods?: SubPeriodForNightlyCalc[];
}

export interface NightlyPriceResult {
  totalPrice: number;
  totalNights: number;
  breakdown: Array<{
    date: string;
    pricePerRoom: number[];
    totalNightPrice: number;
    sourceType: "period" | "subperiod";
    sourceName: string;
  }>;
}

export function roomTypeCapacity(roomType: RoomTypeLike) {
  let adults = 0;
  let children = 0;

  for (const s of roomType.sections) {
    const addBeds = (beds: typeof s.regularBeds) => {
      for (const b of beds) {
        const count = b.bedCount ?? 1;
        adults += (b.adultCount ?? 0) * count;
        children += (b.childCount ?? 0) * count;
      }
    };
    addBeds(s.regularBeds);
    addBeds(s.extraBeds);
  }
  return { adults, children, capacity: adults };
}

export function guestsIn(room: HotelRoomConfig) {
  return room.adults + room.childrens + room.babies;
}

export function efficiency(totalGuests: number, roomCapacity: number) {
  if (roomCapacity <= 0) return 0;
  const eff = totalGuests / roomCapacity;
  const wasteRatio = (roomCapacity - totalGuests) / totalGuests;
  return wasteRatio > 1 ? eff * 0.7 : eff;
}

/**
 * Interface for age type with metadata
 */
interface AgeTypeWithPrices {
  ageTypeId: string;
  ageTypeName: string;
  minAge: number;
  maxAge: number;
  ageUnit: string; // "YEARS" or "MONTHS"
  prices: Array<{
    price: number;
    position: number;
    outsideParentRoom: boolean;
  }>;
}

/**
 * Calculate price for a room based on guest composition with position-based pricing
 * NEW VERSION: Uses dynamic age ranges instead of hardcoded labels
 * @param pricesByAgeType Map of age type to prices with age range metadata
 * @param guestDetails Breakdown of guests by age category with optional actual ages
 * @returns Total price for the room
 */
export function calculatePriceForGuests(
  pricesByAgeType:
    | Map<
        string,
        Array<{ price: number; position: number; outsideParentRoom: boolean }>
      >
    | Map<string, AgeTypeWithPrices>,
  guestDetails: {
    adults: number;
    adultsAges?: number[]; // Optional ages for adults (default: assume 18+)
    childrens: number;
    childrensAges?: number[]; // Already collected in the form
    babies: number;
    babiesAges?: number[]; // Already collected in the form (in months or years)
  }
): number {
  // Check if we have the new format with age metadata
  // Need to handle both types separately due to TypeScript union type limitations
  let hasAgeMetadata = false;
  let firstEntry: any;

  // Try to get first value to check format
  for (const value of pricesByAgeType.values()) {
    firstEntry = value;
    break;
  }

  // Check if it's the new format with age metadata
  if (firstEntry && typeof firstEntry === "object" && "minAge" in firstEntry) {
    hasAgeMetadata = true;
  }

  // NEW LOGIC: Dynamic age range validation
  console.log(
    `      🎯 Utilisation de la validation dynamique des tranches d'âge`
  );

  // Convert Map to array and sort by typical age order (adults first, then children, then babies)
  // We know it's the new format at this point
  const ageTypeMap = pricesByAgeType as Map<string, AgeTypeWithPrices>;
  const ageTypesWithPrices = Array.from(ageTypeMap.values());

  // Handle empty price map
  if (ageTypesWithPrices.length === 0) {
    console.log(`📊 Prix total: 0€ (aucun prix défini)`);
    return 0;
  }

  ageTypesWithPrices.sort((a, b) => b.minAge - a.minAge); // Sort by minAge descending (adults first)

  // Create a unified list of all guests with their ages
  const allGuests: Array<{
    age: number;
    ageUnit: string;
    index: number;
    category: string;
  }> = [];

  // Add adults (default age 25 if not provided)
  for (let i = 0; i < guestDetails.adults; i++) {
    const age = guestDetails.adultsAges?.[i] ?? 18; // Default to 25 years if not provided
    allGuests.push({ age, ageUnit: "YEARS", index: i, category: "adult" });
  }

  // Add children with their actual ages
  for (let i = 0; i < guestDetails.childrens; i++) {
    const age = guestDetails.childrensAges?.[i] ?? 3; // Default to 8 years if not provided
    allGuests.push({ age, ageUnit: "YEARS", index: i, category: "child" });
  }

  // Add babies with their actual ages (could be in months)
  for (let i = 0; i < guestDetails.babies; i++) {
    const age = guestDetails.babiesAges?.[i] ?? 1; // Default to 1 year if not provided
    allGuests.push({ age, ageUnit: "MONTHS", index: i, category: "baby" });
  }

  console.log("guestDetails", allGuests);

  // Match each guest to an age type based on age ranges
  const guestsByAgeType = new Map<
    string,
    Array<{ age: number; index: number; category: string }>
  >();

  for (const guest of allGuests) {
    let matched = false;

    for (const ageType of ageTypesWithPrices) {
      // Convert ages to same unit for comparison
      let guestAgeInUnit = guest.age;
      if (ageType.ageUnit === "MONTHS" && guest.ageUnit === "YEARS") {
        guestAgeInUnit = guest.age * 12; // Convert years to months
      } else if (ageType.ageUnit === "YEARS" && guest.ageUnit === "MONTHS") {
        guestAgeInUnit = guest.age / 12; // Convert months to years
      }

      // Check if guest age falls within this age type's range
      if (
        guestAgeInUnit >= ageType.minAge &&
        guestAgeInUnit <= ageType.maxAge
      ) {
        console.log(
          `      ✅ Guest ${guest.category} (âge ${guest.age} ${guest.ageUnit}) → ${ageType.ageTypeName} (${ageType.minAge}-${ageType.maxAge} ${ageType.ageUnit})`
        );

        if (!guestsByAgeType.has(ageType.ageTypeId)) {
          guestsByAgeType.set(ageType.ageTypeId, []);
        }
        guestsByAgeType.get(ageType.ageTypeId)!.push(guest);
        matched = true;
        break; // Take first matching age type
      }
    }

    if (!matched) {
      console.log(
        `      ⚠️ Aucun type d'âge trouvé pour guest ${guest.category} (âge ${guest.age} ${guest.ageUnit})`
      );
    }
  }

  // Now calculate prices using the same position-based logic but with dynamic age types
  let total = 0;
  const details: string[] = [];

  // Check if any age type has outsideParentRoom = true
  const hasOutsideParentRoom = ageTypesWithPrices.some((at) =>
    at.prices.some((p) => p.outsideParentRoom)
  );

  if (hasOutsideParentRoom) {
    console.log(
      `      🏠 outsideParentRoom détecté: utilisation logique simple`
    );

    // Simple logic: process each age type in order
    for (const ageType of ageTypesWithPrices) {
      const guests = guestsByAgeType.get(ageType.ageTypeId) || [];
      for (let i = 0; i < guests.length; i++) {
        const priceEntry = ageType.prices.find((p) => p.position === i + 1);
        const fallbackEntry = priceEntry ? null : ageType.prices[0];
        const price =
          priceEntry && priceEntry.position > 0
            ? priceEntry.price
            : fallbackEntry?.price || 0;
        total += price;
        details.push(`${ageType.ageTypeName}${i + 1}:${price}€`);
      }
    }
  } else {
    console.log(`      👨‍👩‍👧 Logique avec substitution dynamique`);

    // Complex logic: younger age types can take older positions if < 2 of older type
    // Find the "adult-like" age type (highest minAge)
    const adultLikeType = ageTypesWithPrices[0]; // Already sorted by minAge desc
    const adultGuests = guestsByAgeType.get(adultLikeType.ageTypeId) || [];

    let nextAdultPosition = 1;

    // Process "adult" type first
    for (let i = 0; i < adultGuests.length; i++) {
      const priceEntry = adultLikeType.prices.find(
        (p) => p.position === nextAdultPosition
      );
      const fallbackEntry = priceEntry ? null : adultLikeType.prices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(
        `${adultLikeType.ageTypeName}${
          i + 1
        }(pos${nextAdultPosition}):${price}€`
      );
      nextAdultPosition++;
    }

    // Process other age types (can take adult positions if < 2 adults)
    for (let typeIdx = 1; typeIdx < ageTypesWithPrices.length; typeIdx++) {
      const ageType = ageTypesWithPrices[typeIdx];
      const guests = guestsByAgeType.get(ageType.ageTypeId) || [];
      let guestsProcessed = 0;

      // First, try to take remaining adult positions (up to position 2)
      while (nextAdultPosition <= 2 && guestsProcessed < guests.length) {
        const priceEntry = adultLikeType.prices.find(
          (p) => p.position === nextAdultPosition
        );
        const fallbackEntry = priceEntry ? null : adultLikeType.prices[0];
        const price =
          priceEntry && priceEntry.position > 0
            ? priceEntry.price
            : fallbackEntry?.price || 0;
        total += price;
        details.push(
          `${ageType.ageTypeName}${guestsProcessed + 1}(→${
            adultLikeType.ageTypeName
          } pos${nextAdultPosition}):${price}€`
        );
        nextAdultPosition++;
        guestsProcessed++;
      }

      // Then use own age type positions
      let nextOwnPosition = 1;
      while (guestsProcessed < guests.length) {
        const priceEntry = ageType.prices.find(
          (p) => p.position === nextOwnPosition
        );
        const fallbackEntry = priceEntry ? null : ageType.prices[0];
        const price =
          priceEntry && priceEntry.position > 0
            ? priceEntry.price
            : fallbackEntry?.price || 0;
        total += price;
        details.push(
          `${ageType.ageTypeName}${
            guestsProcessed + 1
          }(pos${nextOwnPosition}):${price}€`
        );
        nextOwnPosition++;
        guestsProcessed++;
      }
    }
  }

  console.log(`      💵 Calcul prix: ${details.join(" + ")} = ${total}€`);

  return total;
}

// Helper function for backward compatibility (old logic)
function calculatePriceOldLogic(
  adultPrices: Array<{
    price: number;
    position: number;
    outsideParentRoom: boolean;
  }>,
  childPrices: Array<{
    price: number;
    position: number;
    outsideParentRoom: boolean;
  }>,
  babyPrices: Array<{
    price: number;
    position: number;
    outsideParentRoom: boolean;
  }>,
  guestDetails: { adults: number; childrens: number; babies: number }
): number {
  // Check if any ageType has outsideParentRoom = true
  const hasOutsideParentRoom =
    adultPrices.some((p) => p.outsideParentRoom) ||
    childPrices.some((p) => p.outsideParentRoom) ||
    babyPrices.some((p) => p.outsideParentRoom);

  let total = 0;
  const details: string[] = [];

  if (hasOutsideParentRoom) {
    // Simple logic: use position-based prices directly
    console.log(
      `      🏠 outsideParentRoom détecté: utilisation logique simple`
    );

    // Adults
    for (let i = 0; i < guestDetails.adults; i++) {
      const priceEntry = adultPrices.find((p) => p.position === i + 1);
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : adultPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(`Adulte${i + 1}:${price}€`);
    }

    // Children
    for (let i = 0; i < guestDetails.childrens; i++) {
      const priceEntry = childPrices.find((p) => p.position === i + 1);
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : childPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(`Enfant${i + 1}:${price}€`);
    }

    // Babies
    for (let i = 0; i < guestDetails.babies; i++) {
      const priceEntry = babyPrices.find((p) => p.position === i + 1);
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : babyPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(`Bébé${i + 1}:${price}€`);
    }
  } else {
    // Complex logic: children can take adult positions if < 2 adults
    console.log(
      `      👨‍👩‍👧 Logique avec substitution (${guestDetails.adults} adultes, ${guestDetails.childrens} enfants, ${guestDetails.babies} bébés)`
    );

    let nextAdultPosition = 1;

    // 1. Process adults first
    for (let i = 0; i < guestDetails.adults; i++) {
      const priceEntry = adultPrices.find(
        (p) => p.position === nextAdultPosition
      );
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : adultPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(`Adulte${i + 1}(pos${nextAdultPosition}):${price}€`);
      nextAdultPosition++;
    }

    // 2. Process children
    let childrenProcessed = 0;

    // First, children take remaining adult positions (up to position 2)
    while (
      nextAdultPosition <= 2 &&
      childrenProcessed < guestDetails.childrens
    ) {
      const priceEntry = adultPrices.find(
        (p) => p.position === nextAdultPosition
      );
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : adultPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(
        `Enfant${
          childrenProcessed + 1
        }(→Adulte pos${nextAdultPosition}):${price}€`
      );
      nextAdultPosition++;
      childrenProcessed++;
    }

    // Then, remaining children use child positions
    let nextChildPosition = 1;
    while (childrenProcessed < guestDetails.childrens) {
      const priceEntry = childPrices.find(
        (p) => p.position === nextChildPosition
      );
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : childPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(
        `Enfant${childrenProcessed + 1}(pos${nextChildPosition}):${price}€`
      );
      nextChildPosition++;
      childrenProcessed++;
    }

    // 3. Babies always use their own positions
    for (let i = 0; i < guestDetails.babies; i++) {
      const priceEntry = babyPrices.find((p) => p.position === i + 1);
      // Fallback: if exact position not found, use first available position (for tests)
      const fallbackEntry = priceEntry ? null : babyPrices[0];
      const price =
        priceEntry && priceEntry.position > 0
          ? priceEntry.price
          : fallbackEntry?.price || 0;
      total += price;
      details.push(`Bébé${i + 1}(pos${i + 1}):${price}€`);
    }
  }

  console.log(`      💵 Calcul prix: ${details.join(" + ")} = ${total}€`);

  return total;
}

/**
 * Calculate night-by-night pricing with sub-period support
 * @param checkInDate Check-in date (ISO string)
 * @param checkOutDate Check-out date (ISO string)
 * @param rooms Array of rooms with guest details
 * @param period Period with pricingDates and optional subPeriods
 * @returns Total price, total nights, and detailed breakdown
 */
export function calculateNightByNightPrice(
  checkInDate: string,
  checkOutDate: string,
  rooms: RoomForNightlyCalc[],
  period: PeriodForNightlyCalc
): NightlyPriceResult {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const breakdown: NightlyPriceResult["breakdown"] = [];
  let totalPrice = 0;

  console.log(`\n🌙 ===== CALCUL NUIT PAR NUIT =====`);
  console.log(`📅 CheckIn: ${checkInDate}, CheckOut: ${checkOutDate}`);

  // 1. Calculate base period prices (minimum from all pricingDates by position)
  // NEW Structure: Map<roomTypeId, Map<ageTypeKey, AgeTypeWithPrices>>
  const basePeriodPrices = new Map<string, Map<string, AgeTypeWithPrices>>();

  console.log(
    `\n💰 Calcul des prix de base de la période (minimum par roomType/ageType/position):`
  );
  period.pricingDates.forEach((pd) => {
    pd.roomPrices.forEach((rp) => {
      if (!basePeriodPrices.has(rp.roomTypeId)) {
        basePeriodPrices.set(rp.roomTypeId, new Map());
      }
      const roomPrices = basePeriodPrices.get(rp.roomTypeId)!;

      // Use ageTypeId if available, otherwise fallback to ageTypeName
      const ageTypeKey = rp.ageTypeId || rp.ageTypeName;

      if (!roomPrices.has(ageTypeKey)) {
        roomPrices.set(ageTypeKey, {
          ageTypeId: rp.ageTypeId,
          ageTypeName: rp.ageTypeName,
          minAge: rp.minAge,
          maxAge: rp.maxAge,
          ageUnit: rp.ageUnit,
          prices: [],
        });
      }
      const ageTypeData = roomPrices.get(ageTypeKey)!;

      // Find existing price for this position
      const existingIdx = ageTypeData.prices.findIndex(
        (p) => p.position === rp.position
      );

      if (existingIdx >= 0) {
        // Keep minimum price for this position
        if (rp.sellingPrice < ageTypeData.prices[existingIdx].price) {
          ageTypeData.prices[existingIdx] = {
            price: rp.sellingPrice,
            position: rp.position,
            outsideParentRoom: rp.outsideParentRoom,
          };
          console.log(
            `  ${rp.roomTypeName} (${rp.roomTypeId.substring(0, 8)}...) - ${
              rp.ageTypeName
            } pos${rp.position}: ${rp.sellingPrice}€ (nouveau min)`
          );
        }
      } else {
        // Add new position
        ageTypeData.prices.push({
          price: rp.sellingPrice,
          position: rp.position,
          outsideParentRoom: rp.outsideParentRoom,
        });
        console.log(
          `  ${rp.roomTypeName} (${rp.roomTypeId.substring(0, 8)}...) - ${
            rp.ageTypeName
          } pos${rp.position}: ${rp.sellingPrice}€`
        );
      }

      // Sort by position
      ageTypeData.prices.sort((a, b) => a.position - b.position);
    });
  });

  console.log(
    `\n✅ Prix de base calculés pour ${basePeriodPrices.size} type(s) de chambre`
  );

  let currentDate = new Date(checkIn);
  let nightCount = 0;

  while (currentDate < checkOut) {
    nightCount++;
    const nightISO = currentDate.toISOString().split("T")[0];

    // 2. Find applicable sub-period for this night
    const applicableSubPeriod = period.subPeriods?.find(
      (sp) => currentDate >= sp.startDate && currentDate <= sp.endDate
    );

    // 3. Get prices for this night (NEW: with age metadata)
    let sourceName: string;
    let sourceType: "period" | "subperiod";
    const pricesForNight = new Map<string, Map<string, AgeTypeWithPrices>>();

    console.log(`  🔍 Recherche prix pour ${nightISO}:`);

    // Always start with base period prices (deep copy)
    basePeriodPrices.forEach((ageTypesMap, roomTypeId) => {
      const roomPricesMap = new Map<string, AgeTypeWithPrices>();
      ageTypesMap.forEach((ageTypeData, ageTypeKey) => {
        // Deep copy the AgeTypeWithPrices object
        roomPricesMap.set(ageTypeKey, {
          ...ageTypeData,
          prices: ageTypeData.prices.map((p) => ({ ...p })),
        });
      });
      pricesForNight.set(roomTypeId, roomPricesMap);
    });

    // If sub-period applies, override with its prices (except if 0)
    if (applicableSubPeriod) {
      console.log(
        `  📌 Sous-période applicable: ${
          applicableSubPeriod.name || "UNDEFINED NAME"
        }`
      );
      console.log(`     ID: ${applicableSubPeriod.id}`);
      console.log(
        `     Nombre de roomPrices: ${applicableSubPeriod.roomPrices.length}`
      );

      sourceName =
        applicableSubPeriod.name ||
        `SubPeriod-${applicableSubPeriod.id.substring(0, 8)}`;
      sourceType = "subperiod";

      // Group subperiod prices by room and age type (NEW: with metadata)
      applicableSubPeriod.roomPrices.forEach((rp) => {
        if (!pricesForNight.has(rp.roomTypeId)) {
          pricesForNight.set(rp.roomTypeId, new Map());
        }
        const roomPrices = pricesForNight.get(rp.roomTypeId)!;

        const ageTypeKey = rp.ageTypeId || rp.ageTypeName;
        if (!roomPrices.has(ageTypeKey)) {
          roomPrices.set(ageTypeKey, {
            ageTypeId: rp.ageTypeId,
            ageTypeName: rp.ageTypeName,
            minAge: rp.minAge,
            maxAge: rp.maxAge,
            ageUnit: rp.ageUnit,
            prices: [],
          });
        }
        const ageTypeData = roomPrices.get(ageTypeKey)!;

        // Find existing price for this position
        const existingIdx = ageTypeData.prices.findIndex(
          (p) => p.position === rp.position
        );

        if (rp.sellingPrice > 0) {
          // Override with subperiod price
          if (existingIdx >= 0) {
            ageTypeData.prices[existingIdx] = {
              price: rp.sellingPrice,
              position: rp.position,
              outsideParentRoom: rp.outsideParentRoom,
            };
          } else {
            ageTypeData.prices.push({
              price: rp.sellingPrice,
              position: rp.position,
              outsideParentRoom: rp.outsideParentRoom,
            });
            ageTypeData.prices.sort((a, b) => a.position - b.position);
          }
          console.log(
            `       RoomType: ${rp.roomTypeId.substring(0, 8)}..., ${
              rp.ageTypeName
            } pos${rp.position}: ${rp.sellingPrice}€ (override)`
          );
        } else {
          console.log(
            `       RoomType: ${rp.roomTypeId.substring(0, 8)}..., ${
              rp.ageTypeName
            } pos${rp.position}: 0€ (skip - fallback)`
          );
        }
      });
    } else {
      sourceName = period.name;
      sourceType = "period";
      console.log(`     Utilisation des prix de base de la période`);
    }

    // 3. Calculate price for each room this night
    const pricePerRoom: number[] = [];
    let totalNightPrice = 0;

    console.log(`  💰 Calcul du prix pour ${rooms.length} chambre(s):`);
    console.log(
      `     Keys disponibles dans pricesForNight: [${Array.from(
        pricesForNight.keys()
      )
        .map((k) => k.substring(0, 8))
        .join(", ")}]`
    );

    rooms.forEach((room, idx) => {
      console.log(
        `     Chambre ${
          idx + 1
        } - Recherche prix pour roomId: ${room.roomId.substring(0, 8)}...`
      );
      const roomPriceMap = pricesForNight.get(room.roomId) || new Map();
      console.log(`       Prix trouvés: ${roomPriceMap.size} type(s) d'âge`);

      // Log prices by position (NEW: with age metadata)
      roomPriceMap.forEach((ageTypeData, ageTypeKey) => {
        const priceDetails = ageTypeData.prices
          .map((p) => `pos${p.position}:${p.price}€`)
          .join(", ");
        console.log(
          `       ${ageTypeData.ageTypeName} (${ageTypeData.minAge}-${ageTypeData.maxAge} ${ageTypeData.ageUnit}): [${priceDetails}]`
        );
      });

      // Pass room guests with ages if available
      const guestsWithAges = {
        ...room.guests,
        // TODO: Add actual ages when available in RoomForNightlyCalc
        // For now, we'll use defaults which will trigger backward compatibility
      };

      const roomPrice = calculatePriceForGuests(roomPriceMap, guestsWithAges);
      pricePerRoom.push(roomPrice);
      totalNightPrice += roomPrice;
    });

    breakdown.push({
      date: nightISO,
      pricePerRoom,
      totalNightPrice,
      sourceType,
      sourceName,
    });

    totalPrice += totalNightPrice;

    console.log(
      `  Nuit ${nightISO}: ${totalNightPrice}€ (${sourceType}: ${sourceName})`
    );

    // Move to next night
    currentDate.setDate(currentDate.getDate() + 1);
  }

  console.log(`💰 Total: ${totalPrice}€ pour ${nightCount} nuit(s)\n`);

  return {
    totalPrice,
    totalNights: nightCount,
    breakdown,
  };
}

/**
 * Interface for future reservation quantity checking
 * @param periodId Period ID to check
 * @param organizationId Organization ID
 * @returns Map of reserved quantities by pricingDateId-roomTypeId
 */
export async function getReservedQuantities(
  periodId: string,
  organizationId: string
): Promise<Map<string, { quantity: number }>> {
  // TODO: Implement when reservation table is available
  // This will query the reservations table to get already reserved quantities
  // Key format: "pricingDateId-roomTypeId"
  // Example implementation:
  // const reservations = await db.reservation.findMany({
  //   where: {
  //     periodId,
  //     organizationId,
  //     status: 'CONFIRMED'
  //   },
  //   select: {
  //     pricingDateId: true,
  //     roomTypeId: true,
  //     quantity: true
  //   }
  // });
  //
  // const quantityMap = new Map();
  // for (const res of reservations) {
  //   const key = `${res.pricingDateId}-${res.roomTypeId}`;
  //   const existing = quantityMap.get(key) ?? { quantity: 0 };
  //   quantityMap.set(key, { quantity: existing.quantity + res.quantity });
  // }
  // return quantityMap;

  return new Map();
}

/**
 * Trouve les meilleures combinaisons de chambres possibles
 * pour loger toutes les chambres demandées par le client,
 * à partir d’une liste de types de chambres disponibles.
 *
 * L’objectif : associer chaque "chambre demandée" à un "type de chambre"
 * disponible qui peut accueillir le bon nombre de personnes,
 * puis noter l’efficacité de chaque combinaison (moins de gaspillage = mieux).
 *
 * → On renvoie ensuite les combinaisons triées par efficacité décroissante,
 *   sans doublons (on évite les permutations équivalentes).
 */
export function findBestCombinations(
  requestedRooms: HotelRoomConfig[],
  availableRooms: AvailableRoomTypeWithSource[]
): RoomCombination[] {
  // --- 1. Calcul du nombre de personnes dans chaque chambre demandée ---
  // Exemple : le client veut 2 chambres :
  //    chambre 1 : 2 adultes + 1 enfant → total 3
  //    chambre 2 : 1 adulte → total 1
  const requestedGuests = requestedRooms.map(guestsIn);

  // --- 2. Préparer une "table de compatibilité" ---
  // Pour éviter de recalculer 10 fois les chambres compatibles,
  // on crée une Map : { nombre de personnes => chambres compatibles }
  const compatibleByGuests = new Map<number, AvailableRoomTypeWithSource[]>();

  for (const g of requestedGuests) {
    // Si on n'a pas encore calculé pour ce nombre de personnes
    if (!compatibleByGuests.has(g)) {
      // On garde seulement les chambres avec une capacité suffisante
      compatibleByGuests.set(
        g,
        availableRooms.filter((r) => r.capacity >= g)
      );
    }
  }

  // --- 3. Types et structures de travail ---
  // "Match" = une chambre demandée associée à un type de chambre choisi
  type Match = {
    idx: number; // index de la chambre demandée (ex: 0, 1, 2)
    guests: number; // nombre total d'occupants de cette chambre
    guestDetails: HotelRoomConfig; // Détails complets des invités
    type: AvailableRoomTypeWithSource; // type de chambre attribué avec source
    eff: number; // efficacité du match (guests / capacity)
  };

  // "combos" = toutes les combinaisons valides trouvées
  const combos: RoomCombination[] = [];
  // "current" = la combinaison en cours de construction pendant le backtracking
  const current: Match[] = [];
  // NEW : ensemble des signatures déjà vues (pour éviter les doublons)
  const seen = new Set<string>();

  // --- 4. Vérifie qu'on ne dépasse pas les quantités disponibles ---
  // Pour multi-pricingDate : on vérifie par pricingDateId + roomId
  function hasEnoughQuantity(matches: Match[]) {
    const used = new Map<string, number>();

    // Compte par combinaison (pricingDateId + roomId)
    // Utilise :: comme séparateur car les UUIDs contiennent des tirets
    const separator = "::";
    for (const m of matches) {
      const key = `${m.type.sourcePricingDateId}${separator}${m.type.roomId}`;
      used.set(key, (used.get(key) ?? 0) + 1);
    }

    // Vérifie que la quantité disponible suffit pour chaque combinaison
    for (const [key, count] of used) {
      const [pricingDateId, roomId] = key.split(separator);
      const found = availableRooms.find(
        (r) => r.sourcePricingDateId === pricingDateId && r.roomId === roomId
      );
      if (!found || found.quantity < count) return false;
    }

    return true;
  }

  // --- 5. Sauvegarde une combinaison valide ---
  function pushCombination() {
    // Si les quantités ne suffisent pas → on ignore cette combinaison
    if (!hasEnoughQuantity(current)) return;

    // NEW : on crée une "signature" unique pour la combinaison
    // Exemple : pour 2 chambres (3 pers. dans room A, 1 pers. dans room B)
    // on génère la clé "1:roomB:pricingDate1|3:roomA:pricingDate2"
    // → si on l'obtient dans l'autre sens, la clé sera la même (triée)
    // IMPORTANT: On inclut sourcePricingDateId pour différencier les chambres de dates différentes
    const signature = current
      .map((m) => `${m.guests}:${m.type.roomId}:${m.type.sourcePricingDateId}`)
      .sort() // tri pour ignorer l'ordre des chambres demandées
      .join("|");

    // Si cette combinaison existe déjà (même chambres dans un autre ordre), on la saute
    if (seen.has(signature)) return;
    seen.add(signature);

    // Calcul de l'efficacité moyenne de la combinaison
    const avgEff = current.reduce((s, m) => s + m.eff, 0) / current.length;

    console.log(`\n    🔸 Combinaison #${combos.length + 1}:`);
    current.forEach((match, idx) => {
      console.log(
        `      Chambre ${idx + 1}: ${match.type.roomName} (${
          match.guests
        } pers.) - Source: ${match.type.sourcePurchaseDate.split("T")[0]}`
      );
    });

    // Calcul du prix total de la combinaison
    const totalPrice = current.reduce((sum, match) => {
      // Convert prices array to Map structure expected by calculatePriceForGuests
      // NEW: Group by unique age type and include metadata
      const pricesByAgeType = new Map<string, AgeTypeWithPrices>();

      match.type.prices.forEach((p) => {
        const ageTypeKey = p.ageTypeId || p.ageTypeLabel;
        if (!pricesByAgeType.has(ageTypeKey)) {
          pricesByAgeType.set(ageTypeKey, {
            ageTypeId: p.ageTypeId,
            ageTypeName: p.ageTypeLabel,
            minAge: p.minAge,
            maxAge: p.maxAge,
            ageUnit: p.ageUnit,
            prices: [],
          });
        }
        pricesByAgeType.get(ageTypeKey)!.prices.push({
          price: p.sellingPrice,
          position: p.position,
          outsideParentRoom: p.outsideParentRoom,
        });
      });

      // Sort by position
      pricesByAgeType.forEach((ageTypeData) => {
        ageTypeData.prices.sort((a, b) => a.position - b.position);
      });

      const priceForRoom = calculatePriceForGuests(pricesByAgeType, {
        adults: match.guestDetails.adults,
        childrens: match.guestDetails.childrens,
        babies: match.guestDetails.babies,
        // TODO: Add actual ages when available
      });
      return sum + priceForRoom;
    }, 0);

    console.log(
      `      💰 PRIX TOTAL: ${totalPrice}€ (efficacité: ${avgEff.toFixed(2)})`
    );

    // On formate les données pour la sortie finale
    const rooms: RoomInCombination[] = current.map((m) => ({
      roomId: m.type.roomId,
      roomName: m.type.roomName,
      capacity: m.type.capacity,
      sourcePricingDateId: m.type.sourcePricingDateId,
      sourcePurchaseDate: m.type.sourcePurchaseDate,
      prices: m.type.prices.map((p) => ({
        ageTypeId: p.ageTypeId,
        ageTypeName: p.ageTypeLabel,
        salePrice: p.sellingPrice,
        minAge: p.minAge,
        maxAge: p.maxAge,
        ageUnit: p.ageUnit,
        position: p.position,
      })),
    }));

    // Collect unique pricingDate IDs used
    const sourcePricingDates = [
      ...new Set(current.map((m) => m.type.sourcePricingDateId)),
    ];

    // On ajoute cette combinaison à la liste finale
    combos.push({
      efficiency: avgEff,
      totalPrice,
      rooms,
      sourcePricingDates,
    });
  }

  // --- 6. Algorithme de "backtracking" (exploration récursive) ---
  /**
   * L’idée du backtracking :
   *  → on essaie toutes les façons possibles d’attribuer les chambres
   *  → on explore récursivement, et on “revient en arrière” (backtrack)
   *     pour tester d’autres possibilités.
   *
   * Exemple simplifié :
   *   - Le client veut 2 chambres (A et B)
   *   - L’hôtel a 3 types de chambres (X, Y, Z)
   *
   *   On teste :
   *     A→X, B→X
   *     A→X, B→Y
   *     A→X, B→Z
   *     A→Y, B→X
   *     ... etc.
   *
   * Grâce à la "signature" triée (voir plus haut),
   * les combinaisons A→X, B→Y et A→Y, B→X
   * seront considérées comme identiques et une seule sera gardée.
   */
  function backtrack(i: number) {
    // Cas de base : on a attribué une chambre pour chaque demande
    if (i === requestedGuests.length) return pushCombination();

    // On récupère le nombre de personnes dans la chambre i
    const g = requestedGuests[i];
    // On cherche les types de chambre compatibles pour ce nombre de personnes
    const compatible = compatibleByGuests.get(g) ?? [];

    // Pour chaque type de chambre compatible, on tente une attribution
    for (const t of compatible) {
      // On ajoute ce choix dans la combinaison en cours
      current.push({
        idx: i,
        guests: g,
        guestDetails: requestedRooms[i], // Store full guest details
        type: t,
        eff: efficiency(g, t.capacity), // note du match
      });

      // On passe à la chambre suivante
      backtrack(i + 1);

      // On revient en arrière pour essayer une autre possibilité
      current.pop();
    }
  }

  // --- 7. Lancement de la recherche depuis la première chambre ---
  backtrack(0);

  console.log(`\n🟢 ===== TRI DES COMBINAISONS =====`);
  console.log(`📊 Nombre total de combinaisons générées: ${combos.length}`);

  if (combos.length > 0) {
    console.log(`\n📋 Combinaisons AVANT tri (par ordre de génération):`);
    combos.slice(0, 5).forEach((combo, idx) => {
      console.log(
        `  ${idx + 1}. Prix: ${
          combo.totalPrice
        }€, Efficacité: ${combo.efficiency.toFixed(2)}, Sources: ${
          combo.sourcePricingDates.length
        } date(s)`
      );
    });
    if (combos.length > 5) {
      console.log(`  ... et ${combos.length - 5} autres combinaisons`);
    }
  }

  // --- 8. Trie des combinaisons trouvées par PRIX TOTAL (meilleur prix d'abord) ---
  // En cas d'égalité de prix, on trie par efficacité
  combos.sort((a, b) => {
    // Priorité 1: prix total croissant (moins cher en premier)
    if (Math.abs(a.totalPrice - b.totalPrice) > 0.01) {
      return a.totalPrice - b.totalPrice;
    }
    // Priorité 2: efficacité décroissante (moins de gaspillage)
    return b.efficiency - a.efficiency;
  });

  if (combos.length > 0) {
    console.log(`\n🏆 Combinaisons APRÈS tri (par meilleur prix):`);
    combos.slice(0, 5).forEach((combo, idx) => {
      console.log(
        `  ${idx + 1}. Prix: ${
          combo.totalPrice
        }€, Efficacité: ${combo.efficiency.toFixed(2)}, Sources: ${
          combo.sourcePricingDates.length
        } date(s)`
      );
    });
    console.log(
      `\n⭐ GAGNANTE: ${combos[0].totalPrice}€ avec ${combos[0].rooms.length} chambre(s)`
    );
    combos[0].rooms.forEach((room, idx) => {
      console.log(
        `  Chambre ${idx + 1}: ${room.roomName} (Source: ${
          room.sourcePurchaseDate.split("T")[0]
        })`
      );
    });
  }

  return combos;
}

// --- Service ---------------------------------------------------------------

export const hotelSearchService = {
  async searchAvailableHotels(criteria: HotelSearchCriteria) {
    const {
      organizationId,
      checkInDate,
      checkOutDate,
      city,
      country,
      hotelName,
      rating,
      rooms,
    } = criteria;

    console.log("criteria", criteria);
    const hostings = await hostingQueries.searchAvailableHotels({
      organizationId,
      checkInDate,
      checkOutDate,
      city,
      country,
      hotelName,
      rating,
    });
    console.log(
      "hostings",
      JSON.stringify(
        hostings.map((h) => h.pricingPeriods.map((p) => p.subPeriods)),
        null,
        2
      )
    );
    const results = hostings.map((hosting) => {
      const periods = hosting.pricingPeriods
        .map((period) => {
          // Create a global pool of rooms from all pricingDates for this period
          const globalRoomPool: AvailableRoomTypeWithSource[] = [];

          console.log("\n🔵 ===== CRÉATION DU POOL GLOBAL =====");
          console.log(`📅 Période: ${period.name} (${period.id})`);
          console.log(
            `📊 Nombre de pricingDates: ${period.pricingDates.length}`
          );
          console.log(
            `🔸 Nombre de sous-périodes: ${
              (period as any).subPeriods?.length || 0
            }`
          );

          // Log each subPeriod if present
          if (
            (period as any).subPeriods &&
            (period as any).subPeriods.length > 0
          ) {
            (period as any).subPeriods.forEach((subPeriod: any) => {
              console.log(`\n  📌 Sous-période: ${subPeriod.name}`);
              console.log(
                `     Dates: ${
                  subPeriod.startDate.toISOString().split("T")[0]
                } → ${subPeriod.endDate.toISOString().split("T")[0]}`
              );
              console.log(
                `     Prix disponibles: ${
                  subPeriod.RoomPrice?.length || 0
                } entrée(s)`
              );

              // Group prices by room type
              if (subPeriod.RoomPrice && subPeriod.RoomPrice.length > 0) {
                const roomPricesMap = new Map<string, any[]>();
                subPeriod.RoomPrice.forEach((rp: any) => {
                  if (!roomPricesMap.has(rp.roomTypeId)) {
                    roomPricesMap.set(rp.roomTypeId, []);
                  }
                  roomPricesMap.get(rp.roomTypeId)!.push(rp);
                });

                roomPricesMap.forEach((prices, roomId) => {
                  const roomName = prices[0].roomType?.name || "Unknown";
                  console.log(`       🏨 ${roomName}:`);
                  prices.forEach((p: any) => {
                    console.log(
                      `          💰 ${p.ageType.label}: ${p.sellingPrice}€`
                    );
                  });
                });
              }
            });
          }

          // Collect all available rooms from all pricingDates
          for (const pd of period.pricingDates) {
            const roomMap = new Map<string, AvailableRoomTypeWithSource>();

            console.log(
              `\n  📆 PricingDate: ${
                pd.date.toISOString().split("T")[0]
              } (ID: ${pd.id.substring(0, 8)}...)`
            );

            // Process availabilities
            for (const av of pd.roomAvailabilities) {
              const cap = roomTypeCapacity(av.roomType);
              roomMap.set(av.roomTypeId, {
                roomId: av.roomType.id,
                roomName: av.roomType.name || "",
                capacity: cap.capacity,
                quantity: av.quantity,
                prices: [], // filled after
                sourcePricingDateId: pd.id,
                sourcePurchaseDate: pd.date.toISOString(),
              });
            }

            // Process prices
            for (const price of pd.roomPrices) {
              const r = roomMap.get(price.roomTypeId);
              if (r) {
                r.prices.push({
                  ageTypeId: price.ageTypeId,
                  ageTypeLabel: price.ageType.label,
                  minAge: price.ageType.minAge,
                  maxAge: price.ageType.maxAge,
                  ageUnit: price.ageType.ageUnit,
                  price: price.price,
                  position: price.position,
                  sellingPrice: price.sellingPrice,
                  outsideParentRoom: price.ageType.outsideParentRoom,
                });
              }
            }

            // Log rooms added from this pricingDate
            roomMap.forEach((room) => {
              console.log(
                `    🏨 Chambre: ${room.roomName} (ID: ${room.roomId.substring(
                  0,
                  8
                )}...)`
              );
              console.log(
                `       Capacité: ${room.capacity}, Quantité: ${room.quantity}`
              );
              room.prices.forEach((p) => {
                console.log(`       💰 ${p.ageTypeLabel}: ${p.sellingPrice}€`);
              });
            });

            // Add only rooms with prices to the global pool
            roomMap.forEach((room) => {
              if (room.prices.length > 0) {
                globalRoomPool.push(room);
              } else {
                console.log(
                  `    ⚠️  Chambre ${room.roomName} ignorée: aucun prix disponible`
                );
              }
            });
          }

          console.log(
            `\n✅ Pool global créé: ${globalRoomPool.length} entrées au total`
          );

          console.log(
            `\n🔍 Recherche des meilleures combinaisons pour ${rooms.length} chambre(s) demandée(s)...`
          );

          // Find best combinations using the global pool
          const bestCombinations = findBestCombinations(rooms, globalRoomPool);

          console.log(
            `\n✨ Résultat final: ${bestCombinations.length} combinaison(s) trouvée(s)`
          );
          if (bestCombinations.length > 0) {
            console.log(
              `📤 Retour de la meilleure: ${bestCombinations[0].totalPrice}€`
            );
          }

          if (globalRoomPool.length === 0 || bestCombinations.length === 0)
            return null;

          // Calculate night-by-night pricing for all combinations
          if (bestCombinations.length > 0) {
            console.log(
              "\n🌙 ===== CALCUL DU PRIX NUIT PAR NUIT POUR TOUTES LES COMBINAISONS ====="
            );

            // Transform period to PeriodForNightlyCalc format (once for all combinations)
            // First, create a map of roomTypeId -> roomTypeName from roomAvailabilities
            const roomTypeNameMap = new Map<string, string>();
            period.pricingDates.forEach((pd) => {
              pd.roomAvailabilities?.forEach((ra) => {
                if (ra.roomType?.id && ra.roomType?.name) {
                  roomTypeNameMap.set(ra.roomType.id, ra.roomType.name);
                }
              });
            });

            const periodForNightlyCalc: PeriodForNightlyCalc = {
              id: period.id,
              name: period.name,
              pricingDates: period.pricingDates.map((pd) => ({
                date: pd.date,
                roomPrices: pd.roomPrices
                  .filter((rp) => rp.pricingType === "SALE")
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
              })),
              subPeriods: ((period as any).subPeriods || []).map((sp: any) => ({
                id: sp.id,
                name: sp.name,
                startDate: sp.startDate,
                endDate: sp.endDate,
                roomPrices: (sp.RoomPrice || [])
                  .filter((rp: any) => rp.pricingType === "SALE")
                  .map((rp: any) => ({
                    roomTypeId: rp.roomTypeId || "",
                    roomTypeName: rp.roomType?.name || "Unknown",
                    ageTypeId: rp.ageTypeId || "",
                    ageTypeName: rp.ageType?.label || "Unknown",
                    sellingPrice: rp.sellingPrice || 0,
                    minAge: rp.ageType?.minAge || 0,
                    maxAge: rp.ageType?.maxAge || 999,
                    ageUnit: rp.ageType?.ageUnit || "YEAR",
                    position: rp.position || 0,
                    outsideParentRoom: rp.ageType?.outsideParentRoom || false,
                  })),
              })),
            };

            console.log(
              `📊 Période préparée: ${periodForNightlyCalc.name} avec ${
                periodForNightlyCalc.pricingDates.length
              } pricingDate(s) et ${
                periodForNightlyCalc.subPeriods?.length || 0
              } sous-période(s)`
            );

            // Detailed logs for debugging (only once)
            console.log(`\n📋 Détail des pricingDates:`);
            periodForNightlyCalc.pricingDates.slice(0, 5).forEach((pd) => {
              console.log(`  Date: ${pd.date.toISOString().split("T")[0]}`);
              console.log(`    RoomPrices: ${pd.roomPrices.length} entrée(s)`);
              pd.roomPrices.forEach((rp) => {
                console.log(
                  `      ${rp.roomTypeName} (${rp.roomTypeId.substring(
                    0,
                    8
                  )}...) - ${rp.ageTypeName}: ${rp.sellingPrice}€`
                );
              });
            });
            if (periodForNightlyCalc.pricingDates.length > 5) {
              console.log(
                `  ... et ${
                  periodForNightlyCalc.pricingDates.length - 5
                } autre(s) date(s)`
              );
            }

            console.log(`\n📋 Détail des subPeriods:`);
            periodForNightlyCalc.subPeriods?.forEach((sp) => {
              console.log(
                `  SubPeriod: ${sp.name || "UNDEFINED"} (${sp.id.substring(
                  0,
                  8
                )}...)`
              );
              console.log(
                `    Dates: ${sp.startDate.toISOString().split("T")[0]} → ${
                  sp.endDate.toISOString().split("T")[0]
                }`
              );
              console.log(`    RoomPrices: ${sp.roomPrices.length} entrée(s)`);
              sp.roomPrices.forEach((rp) => {
                console.log(
                  `      ${rp.roomTypeName} (${rp.roomTypeId.substring(
                    0,
                    8
                  )}...) - ${rp.ageTypeName}: ${rp.sellingPrice}€`
                );
              });
            });

            // Deduplicate combinations: keep only one combination per unique set of roomIds
            // (since calculateNightByNightPrice will give the same result for same rooms)
            console.log(`\n🔍 Déduplication des combinaisons...`);
            console.log(
              `   Combinaisons avant déduplication: ${bestCombinations.length}`
            );

            const uniqueCombinations = new Map<string, RoomCombination>();

            bestCombinations.forEach((combo) => {
              // Create a signature based on sorted roomIds only (ignore sourcePricingDateId)
              const signature = combo.rooms
                .map((r) => r.roomId)
                .sort()
                .join("|");

              // Keep the combination with the lowest price for this signature
              const existing = uniqueCombinations.get(signature);
              if (!existing || combo.totalPrice < existing.totalPrice) {
                uniqueCombinations.set(signature, combo);
              }
            });

            const filteredCombinations = Array.from(
              uniqueCombinations.values()
            );
            console.log(
              `   Combinaisons après déduplication: ${filteredCombinations.length}`
            );

            // Calculate night-by-night for each unique combination
            const enrichedCombinations: RoomCombinationWithBreakdown[] = [];

            for (let i = 0; i < filteredCombinations.length; i++) {
              const combo = filteredCombinations[i];
              console.log(
                `\n🔄 Calcul pour combinaison ${i + 1}/${
                  filteredCombinations.length
                }`
              );

              try {
                // Prepare rooms for night-by-night calculation
                // Each room in combo corresponds to the same index in the request
                const roomsForNightlyCalc: RoomForNightlyCalc[] =
                  combo.rooms.map((assignedRoom, index) => ({
                    roomId: assignedRoom.roomId,
                    capacity: assignedRoom.capacity,
                    guests: {
                      adults: rooms[index]?.adults || 0,
                      childrens: rooms[index]?.childrens || 0,
                      childrensAges: rooms[index]?.childrenAges || [],
                      babies: rooms[index]?.babies || 0,
                      babiesAges: rooms[index]?.babiesAges || [],
                    },
                  }));

                // Call night-by-night calculation
                const nightlyResult = calculateNightByNightPrice(
                  checkInDate,
                  checkOutDate,
                  roomsForNightlyCalc,
                  periodForNightlyCalc
                );

                console.log(
                  `✅ Calcul terminé: ${nightlyResult.totalPrice}€ pour ${nightlyResult.totalNights} nuit(s)`
                );

                // Enrich combination with night-by-night breakdown
                const enrichedCombo: RoomCombinationWithBreakdown = {
                  ...combo,
                  totalPrice: nightlyResult.totalPrice,
                  nightlyBreakdown: nightlyResult.breakdown,
                  totalNights: nightlyResult.totalNights,
                };

                enrichedCombinations.push(enrichedCombo);
              } catch (error) {
                console.error(
                  `❌ Erreur lors du calcul pour combinaison ${i + 1}:`,
                  error
                );
                // Keep original combination if calculation fails
                enrichedCombinations.push(
                  combo as RoomCombinationWithBreakdown
                );
              }
            }

            // Re-sort combinations by the new totalPrice (from night-by-night calculation)
            enrichedCombinations.sort((a, b) => {
              // Priority 1: total price ascending (cheapest first)
              if (Math.abs(a.totalPrice - b.totalPrice) > 0.01) {
                return a.totalPrice - b.totalPrice;
              }
              // Priority 2: efficiency descending (less waste)
              return b.efficiency - a.efficiency;
            });

            console.log(
              `\n🔄 Re-tri des combinaisons après calcul nuit par nuit`
            );
            console.log(
              `🏆 Meilleure combinaison finale: ${enrichedCombinations[0].totalPrice}€`
            );

            // Replace bestCombinations with enriched and re-sorted combinations
            bestCombinations.splice(
              0,
              bestCombinations.length,
              ...enrichedCombinations
            );
          }

          // Create purchaseDates structure for frontend compatibility
          const purchaseDates = [
            {
              pricingDateId: "multi-source",
              purchaseDate:
                globalRoomPool[0]?.sourcePurchaseDate ||
                new Date().toISOString(),
              rooms: globalRoomPool,
              bestCombinations: bestCombinations,
            },
          ];

          return {
            periodId: period.id,
            periodName: period.name,
            startDate: period.startDate.toISOString(),
            endDate: period.endDate.toISOString(),
            currency: period.currency,
            minStay: period.minStay,
            maxStay: period.maxStay,
            purchaseDates, // Frontend-compatible structure
          };
        })
        .filter(Boolean) as Array<{
        periodId: string;
        periodName: string;
        startDate: string;
        endDate: string;
        currency: string;
        minStay: number | null;
        maxStay: number | null;
        purchaseDates: Array<{
          pricingDateId: string;
          purchaseDate: string;
          rooms: AvailableRoomTypeWithSource[];
          bestCombinations: RoomCombination[];
        }>;
      }>;

      return {
        id: hosting.id,
        title: hosting.title,
        address: hosting.address,
        city: hosting.city,
        region: hosting.region,
        country: hosting.country,
        postalCode: hosting.postalCode,
        stars: hosting.stars,
        photo: hosting.photo,
        latitude: hosting.latitude,
        longitude: hosting.longitude,
        periods,
      };
    });

    return results.filter((r) => r.periods.length > 0);
  },
};

export default hotelSearchService;
