// import hostingQueries from "@/repository/hosting/queries";
// import {
//   HotelSearchCriteria,
//   HotelRoomConfig,
//   AvailableRoomType,
//   RoomCombination,
//   RoomInCombination,
// } from "@/types/reservation/hotelSearch";

// // Internal type for matching algorithm
// interface RoomMatch {
//   requestedRoomIndex: number;
//   totalGuests: number;
//   assignedRoomType: AvailableRoomType;
//   efficiency: number;
//   wastedCapacity: number;
// }

// /**
//  * Calculate the total capacity of a room type based on its beds
//  * Capacity = sum of (adultCount + childCount) * bedCount for all beds in all sections
//  */
// function calculateRoomCapacity(roomType: {
//   sections: Array<{
//     regularBeds: Array<{
//       bedCount: number | null;
//       adultCount: number | null;
//       childCount: number | null;
//     }>;
//     extraBeds: Array<{
//       bedCount: number | null;
//       adultCount: number | null;
//       childCount: number | null;
//     }>;
//   }>;
// }): { totalAdults: number; totalChildren: number; totalCapacity: number } {
//   let totalAdults = 0;
//   let totalChildren = 0;

//   // Iterate through all sections
//   for (const section of roomType.sections) {
//     // Calculate capacity from regular beds
//     for (const bed of section.regularBeds) {
//       const bedCount = bed.bedCount ?? 1;
//       const adultsPerBed = bed.adultCount ?? 0;
//       const childrenPerBed = bed.childCount ?? 0;

//       totalAdults += adultsPerBed * bedCount;
//       totalChildren += childrenPerBed * bedCount;
//     }

//     // Calculate capacity from extra beds
//     for (const bed of section.extraBeds) {
//       const bedCount = bed.bedCount ?? 1;
//       const adultsPerBed = bed.adultCount ?? 0;
//       const childrenPerBed = bed.childCount ?? 0;

//       totalAdults += adultsPerBed * bedCount;
//       totalChildren += childrenPerBed * bedCount;
//     }
//   }

//   return {
//     totalAdults,
//     totalChildren,
//     totalCapacity: totalAdults,
//   };
// }

// /**
//  * Calculate the total number of guests for a requested room
//  * All guests (adults, children, babies) count as occupants
//  */
// function calculateTotalGuests(room: HotelRoomConfig): number {
//   return room.adults + room.childrens + room.babies;
// }

// /**
//  * Find all available room types that can accommodate a given number of guests
//  */
// function findCompatibleRoomTypes(
//   totalGuests: number,
//   availableRooms: AvailableRoomType[]
// ): AvailableRoomType[] {
//   return availableRooms.filter((room) => room.capacity >= totalGuests);
// }

// /**
//  * Calculate efficiency score for a room match
//  * Efficiency = totalGuests / roomCapacity (closer to 1 = better)
//  * Penalize rooms that are much larger than needed
//  */
// function calculateEfficiency(
//   totalGuests: number,
//   roomCapacity: number
// ): number {
//   if (roomCapacity === 0) return 0;
//   const efficiency = totalGuests / roomCapacity;

//   // Penalize if capacity is more than 2x the requested guests
//   const wasteRatio = (roomCapacity - totalGuests) / totalGuests;
//   if (wasteRatio > 1) {
//     // Reduce efficiency for significantly oversized rooms
//     return efficiency * 0.7;
//   }

//   return efficiency;
// }

// /**
//  * Check if a combination satisfies quantity constraints
//  * If multiple rooms need the same room type, ensure enough quantity is available
//  */
// function checkQuantityConstraints(
//   matches: RoomMatch[],
//   availableRooms: AvailableRoomType[]
// ): boolean {
//   // Count how many times each room type is used
//   const roomTypeUsage = new Map<string, number>();

//   for (const match of matches) {
//     const roomId = match.assignedRoomType.roomId;
//     roomTypeUsage.set(roomId, (roomTypeUsage.get(roomId) || 0) + 1);
//   }

//   // Check if available quantity is sufficient for each room type
//   for (const [roomId, usageCount] of roomTypeUsage.entries()) {
//     const availableRoom = availableRooms.find((r) => r.roomId === roomId);
//     if (!availableRoom || availableRoom.quantity < usageCount) {
//       return false;
//     }
//   }

//   return true;
// }

// /**
//  * Generate all possible combinations of room assignments
//  * Uses backtracking to explore all possibilities
//  */
// function generateRoomCombinations(
//   requestedRooms: HotelRoomConfig[],
//   availableRooms: AvailableRoomType[]
// ): RoomCombination[] {
//   const combinations: RoomCombination[] = [];
//   const currentMatches: RoomMatch[] = [];

//   function backtrack(roomIndex: number) {
//     // Base case: all requested rooms have been assigned
//     if (roomIndex === requestedRooms.length) {
//       // Check quantity constraints
//       const isValid = checkQuantityConstraints(currentMatches, availableRooms);

//       // Only keep valid combinations
//       if (!isValid) {
//         return;
//       }

//       // Calculate total efficiency
//       const totalEfficiency =
//         currentMatches.reduce((sum, match) => sum + match.efficiency, 0) /
//         currentMatches.length;

//       // Convert matches to RoomInCombination format
//       const rooms: RoomInCombination[] = currentMatches.map((match) => ({
//         roomId: match.assignedRoomType.roomId,
//         roomName: match.assignedRoomType.roomName,
//         capacity: match.assignedRoomType.capacity,
//         prices: match.assignedRoomType.prices.map((p) => ({
//           ageTypeId: p.ageTypeId,
//           ageTypeName: p.ageTypeLabel,
//           salePrice: p.sellingPrice,
//           minAge: p.minAge,
//           maxAge: p.maxAge,
//           ageUnit: p.ageUnit,
//         })),
//       }));

//       // Create the combination
//       combinations.push({
//         efficiency: totalEfficiency,
//         rooms,
//       });

//       return;
//     }

//     // Try assigning each compatible room type to the current requested room
//     const requestedRoom = requestedRooms[roomIndex];
//     const totalGuests = calculateTotalGuests(requestedRoom);
//     const compatibleRooms = findCompatibleRoomTypes(
//       totalGuests,
//       availableRooms
//     );

//     // If no compatible rooms, this path is invalid
//     if (compatibleRooms.length === 0) {
//       return;
//     }

//     // Try each compatible room type
//     for (const availableRoom of compatibleRooms) {
//       const efficiency = calculateEfficiency(
//         totalGuests,
//         availableRoom.capacity
//       );
//       const wastedCapacity = availableRoom.capacity - totalGuests;

//       currentMatches.push({
//         requestedRoomIndex: roomIndex,
//         totalGuests,
//         assignedRoomType: availableRoom,
//         efficiency,
//         wastedCapacity,
//       });

//       // Recurse to the next requested room
//       backtrack(roomIndex + 1);

//       // Backtrack: remove the last match
//       currentMatches.pop();
//     }
//   }

//   // Start backtracking from the first requested room
//   backtrack(0);

//   return combinations;
// }

// /**
//  * Find the best room combinations for the given criteria
//  * Returns combinations sorted by efficiency (best first)
//  */
// function findBestRoomCombinations(
//   requestedRooms: HotelRoomConfig[],
//   availableRooms: AvailableRoomType[]
// ): RoomCombination[] {
//   // Generate all valid combinations
//   const combinations = generateRoomCombinations(requestedRooms, availableRooms);

//   // Sort by efficiency (descending) - higher efficiency is better
//   combinations.sort((a, b) => b.efficiency - a.efficiency);

//   return combinations;
// }

// export const hotelSearchService = {
//   async searchAvailableHotels(criteria: HotelSearchCriteria) {
//     const {
//       organizationId,
//       checkInDate,
//       checkOutDate,
//       city,
//       country,
//       hotelName,
//       rating,
//       rooms,
//     } = criteria;

//     // Get all hostings matching the basic criteria and date ranges
//     const hostings = await hostingQueries.searchAvailableHotels({
//       organizationId,
//       checkInDate,
//       checkOutDate,
//       city,
//       country,
//       hotelName,
//       rating,
//     });

//     console.log("hostings", JSON.stringify(hostings, null, 2));

//     // Process each hosting and transform the data structure
//     const results = hostings.map((hosting) => {
//       // Process each pricing period
//       const periods = hosting.pricingPeriods
//         .map((period) => {
//           // Process each pricingDate (purchase version)
//           const purchaseDates = period.pricingDates
//             .map((pricingDate) => {
//               // Group availabilities and prices by roomType
//               const roomsMap = new Map();

//               // Process availabilities
//               pricingDate.roomAvailabilities.forEach((avail) => {
//                 const roomTypeId = avail.roomTypeId;
//                 if (!roomsMap.has(roomTypeId)) {
//                   const capacity = calculateRoomCapacity(avail.roomType);

//                   roomsMap.set(roomTypeId, {
//                     roomId: avail.roomType.id,
//                     roomName: avail.roomType.name || "",
//                     capacity: capacity.totalAdults,
//                     quantity: avail.quantity,
//                     prices: [],
//                   });
//                 }
//               });

//               // Process prices and add to rooms
//               pricingDate.roomPrices.forEach((price) => {
//                 const room = roomsMap.get(price.roomTypeId);
//                 if (room) {
//                   room.prices.push({
//                     ageTypeId: price.ageTypeId,
//                     ageTypeLabel: price.ageType.label,
//                     minAge: price.ageType.minAge,
//                     maxAge: price.ageType.maxAge,
//                     ageUnit: price.ageType.ageUnit,
//                     price: price.price,
//                     position: price.position,
//                     sellingPrice: price.sellingPrice,
//                     purchasePrice: price.purchasePrice || 0,
//                   });
//                 }
//               });

//               const availableRooms = Array.from(roomsMap.values());

//               // Find the best room combinations for the requested rooms
//               const bestCombinations = findBestRoomCombinations(
//                 rooms,
//                 availableRooms
//               );

//               return {
//                 pricingDateId: pricingDate.id,
//                 purchaseDate: pricingDate.date,
//                 rooms: availableRooms,
//                 bestCombinations:
//                   bestCombinations.length > 0 ? bestCombinations : null,
//               };
//             })
//             .filter((pd) => {
//               // Keep only purchaseDates with rooms AND valid combinations
//               return pd.rooms.length > 0 && pd.bestCombinations !== null;
//             });

//           return {
//             periodId: period.id,
//             periodName: period.name,
//             startDate: period.startDate,
//             endDate: period.endDate,
//             currency: period.currency,
//             minStay: period.minStay,
//             maxStay: period.maxStay,
//             purchaseDates,
//           };
//         })
//         .filter((period) => period.purchaseDates.length > 0); // Keep only periods with purchaseDates

//       return {
//         id: hosting.id,
//         title: hosting.title,
//         address: hosting.address,
//         city: hosting.city,
//         region: hosting.region,
//         country: hosting.country,
//         postalCode: hosting.postalCode,
//         stars: hosting.stars,
//         photo: hosting.photo,
//         latitude: hosting.latitude,
//         longitude: hosting.longitude,
//         periods,
//       };
//     });

//     console.log("results", JSON.stringify(results, null, 2));

//     // Only return hostings that have at least one period with purchaseDates
//     return results.filter((result) => result.periods.length > 0);
//   },
// };

// export default hotelSearchService;

import hostingQueries from "@/repository/hosting/queries";
import {
  HotelSearchCriteria,
  HotelRoomConfig,
  AvailableRoomType,
  RoomCombination,
  RoomInCombination,
} from "@/types/reservation/hotelSearch";

// --- Helpers: capacité & invités -------------------------------------------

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

function roomTypeCapacity(roomType: RoomTypeLike) {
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

function guestsIn(room: HotelRoomConfig) {
  return room.adults + room.childrens + room.babies;
}

function efficiency(totalGuests: number, roomCapacity: number) {
  if (roomCapacity <= 0) return 0;
  const eff = totalGuests / roomCapacity;
  const wasteRatio = (roomCapacity - totalGuests) / totalGuests;
  return wasteRatio > 1 ? eff * 0.7 : eff;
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
function findBestCombinations(
  requestedRooms: HotelRoomConfig[],
  availableRooms: AvailableRoomType[]
): RoomCombination[] {
  // --- 1. Calcul du nombre de personnes dans chaque chambre demandée ---
  // Exemple : le client veut 2 chambres :
  //    chambre 1 : 2 adultes + 1 enfant → total 3
  //    chambre 2 : 1 adulte → total 1
  const requestedGuests = requestedRooms.map(guestsIn);

  // --- 2. Préparer une "table de compatibilité" ---
  // Pour éviter de recalculer 10 fois les chambres compatibles,
  // on crée une Map : { nombre de personnes => chambres compatibles }
  const compatibleByGuests = new Map<number, AvailableRoomType[]>();

  for (const g of requestedGuests) {
    // Si on n’a pas encore calculé pour ce nombre de personnes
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
    guests: number; // nombre total d’occupants de cette chambre
    type: AvailableRoomType; // type de chambre attribué
    eff: number; // efficacité du match (guests / capacity)
  };

  // "combos" = toutes les combinaisons valides trouvées
  const combos: RoomCombination[] = [];
  // "current" = la combinaison en cours de construction pendant le backtracking
  const current: Match[] = [];
  // NEW : ensemble des signatures déjà vues (pour éviter les doublons)
  const seen = new Set<string>();

  // --- 4. Vérifie qu’on ne dépasse pas les quantités disponibles ---
  // Ex : si on veut 2 chambres "Deluxe" mais que l’hôtel n’en a qu’une → invalide
  function hasEnoughQuantity(matches: Match[]) {
    const used = new Map<string, number>();

    // Compte combien de fois chaque type de chambre est utilisé
    for (const m of matches) {
      used.set(m.type.roomId, (used.get(m.type.roomId) ?? 0) + 1);
    }

    // Vérifie que la quantité disponible suffit
    for (const [roomId, count] of used) {
      const found = availableRooms.find((r) => r.roomId === roomId);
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
    // on génère la clé "1:roomB|3:roomA"
    // → si on l’obtient dans l’autre sens, la clé sera la même (triée)
    const signature = current
      .map((m) => `${m.guests}:${m.type.roomId}`)
      .sort() // tri pour ignorer l’ordre des chambres demandées
      .join("|");

    // Si cette combinaison existe déjà (même chambres dans un autre ordre), on la saute
    if (seen.has(signature)) return;
    seen.add(signature);

    // Calcul de l’efficacité moyenne de la combinaison
    const avgEff = current.reduce((s, m) => s + m.eff, 0) / current.length;

    // On formate les données pour la sortie finale
    const rooms: RoomInCombination[] = current.map((m) => ({
      roomId: m.type.roomId,
      roomName: m.type.roomName,
      capacity: m.type.capacity,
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

    // On ajoute cette combinaison à la liste finale
    combos.push({ efficiency: avgEff, rooms });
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

  // --- 8. Trie des combinaisons trouvées par efficacité décroissante ---
  combos.sort((a, b) => b.efficiency - a.efficiency);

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
    const results = hostings.map((hosting) => {
      const periods = hosting.pricingPeriods
        .map((period) => {
          const purchaseDates = period.pricingDates
            .map((pd) => {
              // Construire une fois la liste des availableRooms avec capacité & prix
              const roomMap = new Map<string, AvailableRoomType>();

              for (const av of pd.roomAvailabilities) {
                const cap = roomTypeCapacity(av.roomType);
                roomMap.set(av.roomTypeId, {
                  roomId: av.roomType.id,
                  roomName: av.roomType.name || "",
                  capacity: cap.capacity,
                  quantity: av.quantity,
                  prices: [], // rempli après
                });
              }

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

              const availableRooms = Array.from(roomMap.values());
              const bestCombinations = findBestCombinations(
                rooms,
                availableRooms
              );

              if (availableRooms.length === 0 || bestCombinations.length === 0)
                return null;

              return {
                pricingDateId: pd.id,
                purchaseDate: pd.date.toISOString(),
                rooms: availableRooms,
                bestCombinations,
              };
            })
            .filter(Boolean) as Array<{
            pricingDateId: string;
            purchaseDate: string;
            rooms: AvailableRoomType[];
            bestCombinations: RoomCombination[];
          }>;

          if (purchaseDates.length === 0) return null;

          return {
            periodId: period.id,
            periodName: period.name,
            startDate: period.startDate.toISOString(),
            endDate: period.endDate.toISOString(),
            currency: period.currency,
            minStay: period.minStay,
            maxStay: period.maxStay,
            purchaseDates,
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
        purchaseDates: any[];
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
