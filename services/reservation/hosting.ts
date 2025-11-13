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
 * Calculate price for a room based on guest composition
 * @param prices Array of prices by age type
 * @param guestDetails Breakdown of guests by age category
 * @returns Total price for the room
 */
export function calculatePriceForGuests(
  prices: Array<{
    ageTypeLabel: string;
    sellingPrice: number;
  }>,
  guestDetails: {
    adults: number;
    childrens: number;
    babies: number;
  }
): number {
  const adultPrice =
    prices.find((p) => p.ageTypeLabel === "Adulte")?.sellingPrice ?? 0;
  const childPrice =
    prices.find((p) => p.ageTypeLabel === "Enfant")?.sellingPrice ?? 0;
  const babyPrice =
    prices.find((p) => p.ageTypeLabel === "Bébé")?.sellingPrice ?? 0;

  const total =
    adultPrice * guestDetails.adults +
    childPrice * guestDetails.childrens +
    babyPrice * guestDetails.babies;

  console.log(
    `      💵 Calcul prix: (${adultPrice}€ × ${guestDetails.adults} adultes) + (${childPrice}€ × ${guestDetails.childrens} enfants) + (${babyPrice}€ × ${guestDetails.babies} bébés) = ${total}€`
  );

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

  // 1. Calculate base period prices (minimum from all pricingDates)
  const basePeriodPrices = new Map<string, Map<string, number>>();

  console.log(
    `\n💰 Calcul des prix de base de la période (minimum par roomType/ageType):`
  );
  period.pricingDates.forEach((pd) => {
    pd.roomPrices.forEach((rp) => {
      if (!basePeriodPrices.has(rp.roomTypeId)) {
        basePeriodPrices.set(rp.roomTypeId, new Map());
      }
      const roomPrices = basePeriodPrices.get(rp.roomTypeId)!;
      const currentMin = roomPrices.get(rp.ageTypeName) ?? Infinity;

      if (rp.sellingPrice < currentMin) {
        roomPrices.set(rp.ageTypeName, rp.sellingPrice);
        console.log(
          `  ${rp.roomTypeName} (${rp.roomTypeId.substring(0, 8)}...) - ${
            rp.ageTypeName
          }: ${rp.sellingPrice}€ (nouveau min)`
        );
      }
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

    // 3. Get prices for this night
    let sourceName: string;
    let sourceType: "period" | "subperiod";
    const pricesForNight = new Map<string, Map<string, number>>();

    console.log(`  🔍 Recherche prix pour ${nightISO}:`);

    // Always start with base period prices
    basePeriodPrices.forEach((ageTypePrices, roomTypeId) => {
      const roomPricesMap = new Map<string, number>();
      ageTypePrices.forEach((price, ageTypeName) => {
        roomPricesMap.set(ageTypeName, price);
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

      applicableSubPeriod.roomPrices.forEach((rp) => {
        console.log(
          `       RoomType: ${rp.roomTypeId.substring(0, 8)}..., ${
            rp.ageTypeName
          }: ${rp.sellingPrice}€ ${
            rp.sellingPrice > 0 ? "(override)" : "(skip - fallback)"
          }`
        );
        if (!pricesForNight.has(rp.roomTypeId)) {
          pricesForNight.set(rp.roomTypeId, new Map());
        }

        // Only override if price > 0 (fallback to period price if 0)
        if (rp.sellingPrice > 0) {
          pricesForNight
            .get(rp.roomTypeId)!
            .set(rp.ageTypeName, rp.sellingPrice);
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

      const pricesForCalc = [
        {
          ageTypeLabel: "Adulte",
          sellingPrice: roomPriceMap.get("Adulte") || 0,
        },
        {
          ageTypeLabel: "Enfant",
          sellingPrice: roomPriceMap.get("Enfant") || 0,
        },
        {
          ageTypeLabel: "Bébé",
          sellingPrice: roomPriceMap.get("Bébé") || 0,
        },
      ];

      console.log(
        `       Adulte: ${pricesForCalc[0].sellingPrice}€, Enfant: ${pricesForCalc[1].sellingPrice}€, Bébé: ${pricesForCalc[2].sellingPrice}€`
      );

      const roomPrice = calculatePriceForGuests(pricesForCalc, room.guests);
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
      const priceForRoom = calculatePriceForGuests(match.type.prices, {
        adults: match.guestDetails.adults,
        childrens: match.guestDetails.childrens,
        babies: match.guestDetails.babies,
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

            // Add all rooms from this pricingDate to the global pool
            globalRoomPool.push(...roomMap.values());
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
            console.log(`   Combinaisons avant déduplication: ${bestCombinations.length}`);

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

            const filteredCombinations = Array.from(uniqueCombinations.values());
            console.log(`   Combinaisons après déduplication: ${filteredCombinations.length}`);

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
                      babies: rooms[index]?.babies || 0,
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
