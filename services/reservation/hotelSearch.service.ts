/**
 * Service de recherche d'hôtels simplifié.
 *
 * Architecture préparée pour ajouts futurs :
 * - Fallback de prix (ageType supérieur si pas de prix exact)
 * - Vérification des réservations existantes
 */

import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";

// =============================================================================
// Types
// =============================================================================

export interface HotelSearchParams {
  organizationId: string;
  checkInDate: string;
  checkOutDate: string;
  city?: string;
  country?: string;
  hotelName?: string;
  rating?: number;
}

export interface RoomPrice {
  ageTypeId: string;
  ageTypeName: string;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  pricePerNight: number;
  position: number;
  outsideParentRoom: boolean;
}

export interface RoomWithPrices {
  id: string;
  name: string;
  type?: string;
  capacity: number;
  maxOccupancy?: number;
  adults?: number;
  children?: number;
  infants?: number;
  size?: number;
  photo?: string;
  view?: string;
  equipmentOptions: Array<{ code: string; label: string }>;
  quantity: number;
  pricingDateId?: string;
  pricingDate?: Date;
  prices: RoomPrice[];
}

export interface HotelWithRooms {
  id: string;
  title: string;
  address?: string;
  city?: string;
  country?: string;
  stars?: number;
  photo?: string;
  rooms: RoomWithPrices[];
}

// =============================================================================
// Types internes pour Prisma
// =============================================================================

interface RoomTypeLike {
  id: string;
  name: string | null;
  type?: string | null;
  size?: number | null;
  photo?: string | null;
  maxOccupancy?: number | null;
  adults?: number | null;
  children?: number | null;
  infants?: number | null;
  sections: Array<{
    view?: string | null;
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
  equipmentOptions?: Array<{
    name: string;
    value: boolean | null;
  }> | null;
}

// =============================================================================
// Fonction principale
// =============================================================================

/**
 * Recherche les hôtels disponibles avec leurs chambres et prix.
 *
 * Pour chaque chambre, on cherche le premier lot (pricingDate) disponible (FIFO).
 * Si aucun lot n'est disponible, on utilise les données de la période comme fallback.
 */
export async function searchHotels(
  params: HotelSearchParams
): Promise<HotelWithRooms[]> {
  const hotels = await getHotelsWithPeriods(params);
  const checkIn = new Date(params.checkInDate);
  const checkOut = new Date(params.checkOutDate);

  const results: HotelWithRooms[] = [];

  for (const hotel of hotels) {
    const rooms = getHotelRooms(hotel, checkIn, checkOut);

    // Ne pas inclure les hôtels sans chambres disponibles
    if (rooms.length > 0) {
      results.push({
        id: hotel.id,
        title: hotel.title,
        address: hotel.address ?? undefined,
        city: hotel.city ?? undefined,
        country: hotel.country ?? undefined,
        stars: hotel.stars ?? undefined,
        photo: hotel.photo ?? undefined,
        rooms,
      });
    }
  }

  return results;
}

// =============================================================================
// Requête Prisma
// =============================================================================

type HotelQueryResult = Prisma.HostingGetPayload<{
  include: {
    pricingPeriods: {
      include: {
        RoomAvailability: {
          include: {
            roomType: {
              include: {
                sections: {
                  include: {
                    regularBeds: true;
                    extraBeds: true;
                  };
                };
                equipmentOptions: true;
              };
            };
          };
        };
        RoomPrice: {
          include: {
            ageType: true;
            roomType: true;
          };
        };
        subPeriods: {
          include: {
            RoomPrice: {
              include: {
                ageType: true;
                roomType: true;
              };
            };
          };
        };
        pricingDates: {
          include: {
            roomAvailabilities: {
              include: {
                roomType: {
                  include: {
                    sections: {
                      include: {
                        regularBeds: true;
                        extraBeds: true;
                      };
                    };
                    equipmentOptions: true;
                  };
                };
              };
            };
            roomPrices: {
              include: {
                ageType: true;
                roomType: true;
              };
            };
          };
        };
      };
    };
  };
}>;

async function getHotelsWithPeriods(
  params: HotelSearchParams
): Promise<HotelQueryResult[]> {
  const checkIn = new Date(params.checkInDate);
  const checkOut = new Date(params.checkOutDate);

  return db.hosting.findMany({
    where: {
      organizationId: params.organizationId,
      ...(params.city && {
        city: { contains: params.city, mode: "insensitive" },
      }),
      ...(params.country && {
        country: { contains: params.country, mode: "insensitive" },
      }),
      ...(params.hotelName && {
        title: { contains: params.hotelName, mode: "insensitive" },
      }),
      ...(params.rating && { stars: { gte: params.rating } }),
      pricingPeriods: {
        some: {
          startDate: { lte: checkOut },
          endDate: { gte: checkIn },
        },
      },
    },
    include: {
      pricingPeriods: {
        where: {
          startDate: { lte: checkOut },
          endDate: { gte: checkIn },
        },
        include: {
          RoomAvailability: {
            where: { pricingType: "SALE", pricingDateId: null },
            include: {
              roomType: {
                include: {
                  sections: { include: { regularBeds: true, extraBeds: true } },
                  equipmentOptions: true,
                },
              },
            },
          },
          RoomPrice: {
            where: { pricingType: "SALE", pricingDateId: null },
            include: {
              ageType: true,
              roomType: { select: { id: true, name: true } },
            },
          },
          subPeriods: {
            where: {
              startDate: { lte: checkOut },
              endDate: { gte: checkIn },
            },
            include: {
              RoomPrice: {
                where: { pricingType: "SALE" },
                include: {
                  ageType: true,
                  roomType: { select: { id: true, name: true } },
                },
              },
            },
          },
          pricingDates: {
            where: { pricingType: "SALE" },
            orderBy: { date: "asc" },
            include: {
              roomAvailabilities: {
                where: { pricingType: "SALE" },
                include: {
                  roomType: {
                    include: {
                      sections: {
                        include: { regularBeds: true, extraBeds: true },
                      },
                      equipmentOptions: true,
                    },
                  },
                },
              },
              roomPrices: {
                where: { pricingType: "SALE" },
                include: {
                  ageType: true,
                  roomType: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: [{ stars: "desc" }, { title: "asc" }],
  });
}

// =============================================================================
// Extraction des chambres avec logique de lot FIFO
// =============================================================================

/**
 * Extrait toutes les chambres disponibles d'un hôtel.
 * Pour chaque type de chambre, cherche le premier lot (pricingDate) disponible.
 */
function getHotelRooms(
  hotel: HotelQueryResult,
  checkIn: Date,
  checkOut: Date
): RoomWithPrices[] {
  const rooms: RoomWithPrices[] = [];
  const processedRoomTypeIds = new Set<string>();

  for (const period of hotel.pricingPeriods) {
    // Collecter tous les roomTypeIds de cette période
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

/**
 * Collecte tous les roomTypeIds uniques d'une période.
 */
function collectRoomTypeIds(
  period: HotelQueryResult["pricingPeriods"][number]
): Set<string> {
  const ids = new Set<string>();

  // Depuis les pricingDates
  for (const pd of period.pricingDates) {
    for (const ra of pd.roomAvailabilities) {
      ids.add(ra.roomTypeId);
    }
  }

  // Depuis le niveau période
  for (const ra of period.RoomAvailability) {
    ids.add(ra.roomTypeId);
  }

  return ids;
}

/**
 * Trouve le premier lot disponible (pricingDate) pour un type de chambre.
 * Parcourt les pricingDates en ordre chronologique (FIFO).
 * Fallback sur les données de la période si aucun lot n'est disponible.
 * Calcule les prix moyens en tenant compte des sous-périodes.
 */
function findAvailableRoomLot(
  roomTypeId: string,
  period: HotelQueryResult["pricingPeriods"][number],
  checkIn: Date,
  checkOut: Date
): RoomWithPrices | null {
  // 1. Chercher dans les pricingDates (déjà triées par date ASC)
  for (const pricingDate of period.pricingDates) {
    const availability = getAvailableQuantity(pricingDate, roomTypeId);

    if (!availability || availability <= 0) {
      continue;
    }

    // Utiliser les prix de la pricingDate comme base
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

  // 2. Fallback sur les données de la période (avec sous-périodes)
  const periodAvailability = period.RoomAvailability.find(
    (ra) => ra.roomTypeId === roomTypeId
  );

  if (!periodAvailability || periodAvailability.quantity <= 0) {
    return null;
  }

  // Utiliser les prix de la période comme base, avec override des sous-périodes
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

// =============================================================================
// Helpers de calcul des prix avec sous-périodes
// =============================================================================

/**
 * Génère la liste des nuits entre checkIn et checkOut (excluant checkOut).
 * Chaque nuit est représentée par la date à minuit.
 */
function getNightsBetween(checkIn: Date, checkOut: Date): Date[] {
  const nights: Date[] = [];

  // Créer une copie de checkIn en UTC pour éviter les problèmes de fuseau horaire
  const current = new Date(checkIn.getTime());
  const end = new Date(checkOut.getTime());

  while (current < end) {
    nights.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  return nights;
}

/**
 * Trouve la sous-période qui contient une nuit donnée.
 * Retourne null si la nuit n'est dans aucune sous-période.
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
 * Extrait les prix d'une sous-période pour un type de chambre.
 */
function extractPricesFromSubPeriod(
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
    })
  );
}

/**
 * Calcule les prix moyens en appliquant les sous-périodes.
 *
 * Pour chaque nuit du séjour:
 * - Utilise les prix de BASE fournis (pricingDate OU période)
 * - Si la nuit tombe dans une sous-période, override avec ses prix
 * - Les ageTypes non définis dans la sous-période gardent le prix de base
 *
 * @param basePrices - Prix de base (venant de pricingDate OU période)
 * @param period - Période (pour accéder aux sous-périodes)
 * @param roomTypeId - ID du type de chambre
 * @param checkIn - Date d'arrivée
 * @param checkOut - Date de départ
 * @returns Prix moyens par ageType
 */
function calculateAveragePricesWithBase(
  basePrices: RoomPrice[],
  period: HotelQueryResult["pricingPeriods"][number],
  roomTypeId: string,
  checkIn: Date,
  checkOut: Date
): RoomPrice[] {
  // Obtenir la liste des nuits du séjour
  const nights = getNightsBetween(checkIn, checkOut);

  // Si pas de nuits, retourner les prix de base directement
  if (nights.length === 0) {
    return basePrices;
  }

  // Accumuler les prix par ageType pour chaque nuit
  const priceAccumulator = new Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight"> }
  >();

  // Pour chaque nuit, récupérer les prix appropriés
  for (const night of nights) {
    const nightPrices = getPricesForNightWithBase(
      night,
      basePrices,
      period,
      roomTypeId
    );
    accumulatePrices(priceAccumulator, nightPrices);
  }

  // Calculer la moyenne pour chaque ageType
  return calculateAverageByAgeType(priceAccumulator);
}

/**
 * Récupère les prix pour une nuit donnée avec une base paramétrable.
 *
 * Logique:
 * 1. Prendre les prix de base fournis
 * 2. Si la nuit est dans une sous-période, override les ageTypes définis
 *
 * @param night - La nuit à calculer
 * @param basePrices - Prix de base (pricingDate OU période)
 * @param period - La période (pour accéder aux sous-périodes)
 * @param roomTypeId - ID du type de chambre
 * @returns Map des prix par ageTypeId pour cette nuit
 */
function getPricesForNightWithBase(
  night: Date,
  basePrices: RoomPrice[],
  period: HotelQueryResult["pricingPeriods"][number],
  roomTypeId: string
): Map<string, RoomPrice> {
  // 1. Commencer avec les prix de base (clé composite: ageTypeId_position)
  const nightPrices = new Map<string, RoomPrice>();
  for (const price of basePrices) {
    const key = `${price.ageTypeId}_${price.position}`;
    nightPrices.set(key, price);
  }

  // 2. Chercher si une sous-période s'applique à cette nuit
  const subPeriod = findSubPeriodForNight(night, period.subPeriods);

  if (subPeriod) {
    // 3. Fusionner: les prix de la sous-période écrasent ceux de base
    mergePeriodAndSubPeriodPrices(nightPrices, subPeriod, roomTypeId);
  }

  return nightPrices;
}

/**
 * Fusionne les prix de la sous-période avec ceux de la période.
 *
 * Les prix de la sous-période ÉCRASENT ceux de la période pour
 * les ageTypes définis. Les ageTypes non définis dans la sous-période
 * conservent leur prix de la période.
 *
 * @param basePrices - Map des prix (sera modifiée en place)
 * @param subPeriod - La sous-période contenant les prix à appliquer
 * @param roomTypeId - ID du type de chambre
 */
function mergePeriodAndSubPeriodPrices(
  basePrices: Map<string, RoomPrice>,
  subPeriod: HotelQueryResult["pricingPeriods"][number]["subPeriods"][number],
  roomTypeId: string
): void {
  const subPeriodPrices = extractPricesFromSubPeriod(subPeriod, roomTypeId);

  for (const subPrice of subPeriodPrices) {
    // Écraser le prix de base avec celui de la sous-période (clé composite)
    // (seulement si le prix de la sous-période est > 0)
    if (subPrice.pricePerNight > 0) {
      const key = `${subPrice.ageTypeId}_${subPrice.position}`;
      basePrices.set(key, subPrice);
    }
  }
}

/**
 * Accumule les prix d'une nuit dans le Map global.
 * Utilise une clé composite (ageTypeId_position) pour supporter plusieurs positions par ageType.
 *
 * @param accumulator - Map d'accumulation (modifié en place)
 * @param nightPrices - Prix de la nuit à ajouter
 */
function accumulatePrices(
  accumulator: Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight"> }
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
        },
      });
    }
    // Ajoute le prix de cette nuit au tableau des prix pour cet ageType/position
    // Le ! est sûr car on vient de créer l'entrée si elle n'existait pas
    const entry = accumulator.get(key);
    if (entry) {
      entry.prices.push(price.pricePerNight);
    }
  }
}

/**
 * Calcule le prix moyen par ageType à partir des prix accumulés.
 *
 * Formule: somme des prix / nombre de nuits
 *
 * @param accumulator - Map contenant les prix accumulés par ageType
 * @returns Liste des prix moyens triés par position
 */
function calculateAverageByAgeType(
  accumulator: Map<
    string,
    { prices: number[]; info: Omit<RoomPrice, "pricePerNight"> }
  >
): RoomPrice[] {
  const result: RoomPrice[] = [];

  for (const [, data] of accumulator) {
    const totalPrice = data.prices.reduce((sum, p) => sum + p, 0);
    const avgPrice = totalPrice / data.prices.length;

    result.push({
      ...data.info,
      pricePerNight: Math.round(avgPrice * 100) / 100, // Arrondir à 2 décimales
    });
  }

  // Trier par position pour un affichage cohérent
  return result.sort((a, b) => a.position - b.position);
}

// =============================================================================
// Helpers d'extraction
// =============================================================================

/**
 * Extrait les prix d'un pricingDate pour un type de chambre.
 */
function extractPricesFromPricingDate(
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
    }));
}

/**
 * Extrait les prix d'une période pour un type de chambre.
 */
function extractPricesFromPeriod(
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
    })
  );
}

/**
 * Extrait les équipements activés d'un type de chambre.
 */
function extractEquipmentOptions(
  roomType: RoomTypeLike
): Array<{ code: string; label: string }> {
  return (
    roomType.equipmentOptions
      ?.filter((e) => e.value)
      .map((e) => ({ code: e.name, label: e.name })) ?? []
  );
}

/**
 * Calcule la capacité d'une chambre depuis ses sections/lits.
 */
function calculateCapacity(roomType: RoomTypeLike): number {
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

// =============================================================================
// TODO: Fonctions préparées pour le futur
// =============================================================================

/**
 * TODO: Applique le fallback de prix si un ageType n'a pas de prix.
 * Cherche l'ageType supérieur le plus proche.
 */
function applyPriceFallback(
  _prices: RoomPrice[],
  _guestAge: number,
  _guestAgeUnit: string
): { price: number; isFallback: boolean; fallbackAgeType?: string } | null {
  // TODO: Implémenter quand nécessaire
  return null;
}

/**
 * TODO: Vérifie le nombre de chambres déjà réservées.
 */
function getAvailableQuantity(
  pricingDate: HotelQueryResult["pricingPeriods"][number]["pricingDates"][number],
  roomTypeId: string
): number {
  // Futur:
  // const reserved = await db.reservation.count({
  //   where: {
  //     roomTypeId,
  //     OR: [
  //       { checkIn: { lte: checkOut }, checkOut: { gte: checkIn } }
  //     ]
  //   }
  // });
  const availability = pricingDate.roomAvailabilities.find(
    (ra) => ra.roomTypeId === roomTypeId
  );
  if (!availability) {
    return 0;
  }
  return availability.quantity;
}
