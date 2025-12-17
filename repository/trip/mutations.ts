import { db } from "@/lib/database/db";
import {
  DirectionSchema,
  TripAccommodationSchemaData,
  TripFlightSchemaData,
  TripSchemaData,
  TripTransferSchemaData,
  TemporaryProduct,
  TemporaryProductsCollection,
  OrganigrammeSection,
} from "@/types/trip";
import { logger } from "@/utils/logger";
import {
  Prisma,
  Trip,
  TripFlight,
  TripTransfer,
  TripAccommodation,
} from "@prisma/client";

const direction = (direction: DirectionSchema) => {
  return direction.aller ? "ALLER" : direction.retour ? "RETOUR" : null;
};

export async function createTrip({
  data,
  tx,
  flights,
  transfers,
  accommodations,
  organizationId,
}: {
  data: TripSchemaData;
  tx?: Prisma.TransactionClient;
  flights?: TripFlightSchemaData[];
  transfers?: TripTransferSchemaData[];
  accommodations?: TripAccommodationSchemaData[];
  organizationId: string;
}) {
  const client = tx || db;
  const dataToCreate = {
    code: data.code,
    name: data.name,
    organization: {
      connect: {
        id: organizationId,
      },
    },
    responsibleName: data.responsibleName,
    responsibleType: data.responsibleType,
    companyName: data.companyName,
    currency: data.currency,
    country: data.country,
    city: data.city,
    category: data.category,
    type: data.type,
    hostingType: data.hostingType,
    hostingName: data.hostingName,
    startDate: data.startDate,
    endDate: data.endDate,
    flights: {
      create: flights?.map((flight) => ({
        flight: { connect: { id: flight.flightId } },
        direction: direction(flight.direction),
        order: flight.order,
      })),
    },
    transfers: {
      create: transfers?.map((transfer) => ({
        flight: { connect: { id: transfer.id } },
        direction: direction(transfer.direction),
        order: transfer.order,
      })),
    },
    accommodations: {
      create: accommodations?.map((accommodation) => ({
        hosting: { connect: { id: accommodation.hostingId } },
        pricingPeriod: { connect: { id: accommodation.pricingPeriodId } },
        order: accommodation.order,
      })),
    },
  };
  const trip = await client.trip.create({
    data: {
      ...dataToCreate,
      flights: {
        create: flights?.map((flight) => ({
          flightId: flight.id,
          direction: direction(flight.direction),
          order: flight.order,
        })),
      },
      transfers: {
        create: transfers?.map((transfer) => ({
          transfertId: transfer.id,
          direction: direction(transfer.direction),
          order: transfer.order,
        })),
      },
      accommodations: {
        create: accommodations?.map((accommodation) => ({
          hostingId: accommodation.id,
          pricingPeriodId: accommodation.pricingPeriodId,
          order: accommodation.order,
        })),
      },
    },
  });

  return trip;
}

export async function updateTrip(
  id: string,
  data: Partial<TripSchemaData>,
  tx?: Prisma.TransactionClient,
  flights?: TripFlightSchemaData[],
  transfers?: TripTransferSchemaData[],
  accommodations?: TripAccommodationSchemaData[]
) {
  const client = tx || db;

  // Mise à jour du voyage principal
  const updatedTrip = await client.trip.update({
    where: { id },
    data: {
      ...data,
      ...(data.startDate ? { startDate: new Date(data.startDate) } : {}),
      ...(data.endDate ? { endDate: new Date(data.endDate) } : {}),
    },
    include: {
      flights: true,
      transfers: true,
      accommodations: true,
    },
  });

  // Gestion des vols
  if (flights) {
    await createOrUpdateTripFlights({
      trip: updatedTrip,
      flights: flights,
      id: updatedTrip.id,
      tx: client,
    });
  }

  // Gestion des transferts
  if (transfers) {
    await createOrUpdateTripTransfers({
      trip: updatedTrip,
      transfers: transfers,
      id: updatedTrip.id,
      tx: client,
    });
  }

  // Gestion des hébergements
  if (accommodations) {
    await createOrUpdateTripAccommodations({
      trip: updatedTrip,
      accommodations: accommodations,
      id: updatedTrip.id,
      tx: client,
    });
  }

  return updatedTrip;
}

// Vols
export async function createOrUpdateTripFlights({
  trip,
  flights,
  tx,
  id,
}: {
  trip: Trip & { flights: TripFlight[] };
  flights: TripFlightSchemaData[];
  tx?: Prisma.TransactionClient;
  id: string;
}) {
  const client = tx || db;

  const existingFlightIds =
    trip.flights.length > 0 ? trip.flights.map((flight) => flight.id) : [];
  const newFlightIds = flights.filter((f) => f.id).map((f) => f.id as string);
  // Supprimer les vols qui n'existent plus
  const flightsToDelete = existingFlightIds.filter(
    (id) => !newFlightIds.includes(id)
  );
  if (flightsToDelete.length > 0) {
    await client.tripFlight.deleteMany({
      where: { id: { in: flightsToDelete } },
    });
  }
  // Mettre à jour ou créer les vols
  for (const flight of flights) {
    if (flight.dbId && existingFlightIds.includes(flight.dbId)) {
      await client.tripFlight.update({
        where: { id: flight.dbId },
        data: {
          flightId: flight.flightId,
          direction: direction(flight.direction),
          order: flight.order,
        },
      });
    } else {
      await client.tripFlight.create({
        data: {
          flightId: flight.id,
          tripId: id,
          direction: direction(flight.direction),
          order: flight.order || 0,
        },
      });
    }
  }
}

export async function deleteTripFlights(
  tripId: string,
  tx?: Prisma.TransactionClient
) {
  const client = tx || db;
  return client.tripFlight.deleteMany({
    where: { tripId },
  });
}

export async function createOrUpdateTripTransfers({
  trip,
  transfers,
  tx,
  id,
}: {
  trip: Trip & { transfers: TripTransfer[] };
  transfers: TripTransferSchemaData[];
  tx?: Prisma.TransactionClient;
  id: string;
}) {
  const client = tx || db;

  const existingTransferIds =
    trip.transfers.length > 0
      ? trip.transfers.map((transfer) => transfer.id)
      : [];
  const newTransferIds = transfers
    .filter((t) => t.id)
    .map((t) => t.id as string);
  // Supprimer les transferts qui n'existent plus
  const transfersToDelete = existingTransferIds.filter(
    (id) => !newTransferIds.includes(id)
  );

  if (transfersToDelete.length > 0) {
    await client.tripTransfer.deleteMany({
      where: { id: { in: transfersToDelete } },
    });
  }

  for (const transfer of transfers) {
    // Vérification de sécurité : transfertId doit exister
    if (!transfer.transfertId) {
      throw new Error(
        `Transfer missing transfertId. Transfer data: ${JSON.stringify(transfer)}`
      );
    }

    if (transfer.dbId && existingTransferIds.includes(transfer.dbId)) {
      await client.tripTransfer.update({
        where: { id: transfer.dbId },
        data: {
          transfertId: transfer.transfertId,
          linkedFlightId: transfer.linkedFlightId || null,
          direction: direction(transfer.direction),
          order: transfer.order || 0,
        },
      });
    } else {
      await client.tripTransfer.create({
        data: {
          transfertId: transfer.transfertId,
          tripId: id,
          linkedFlightId: transfer.linkedFlightId || null,
          direction: direction(transfer.direction),
          order: transfer.order || 0,
        },
      });
    }
  }
}

export async function deleteTripTransfers(
  tripId: string,
  tx?: Prisma.TransactionClient
) {
  const client = tx || db;
  return client.tripTransfer.deleteMany({
    where: { tripId },
  });
}

export async function createOrUpdateTripAccommodations({
  trip,
  accommodations,
  tx,
  id,
}: {
  trip: Trip & { accommodations: TripAccommodation[] };
  accommodations: TripAccommodationSchemaData[];
  tx?: Prisma.TransactionClient;
  id: string;
}) {
  const client = tx || db;

  const existingAccommodationIds =
    trip.accommodations.length > 0
      ? trip.accommodations.map((accommodation) => accommodation.id)
      : [];
  const newAccommodationIds = accommodations
    .filter((a) => a.id)
    .map((a) => a.id as string);

  const accommodationsToDelete = existingAccommodationIds.filter(
    (id) => !newAccommodationIds.includes(id)
  );

  if (accommodationsToDelete.length > 0) {
    await client.tripAccommodation.deleteMany({
      where: { id: { in: accommodationsToDelete } },
    });
  }

  for (const accommodation of accommodations) {
    if (
      accommodation.dbId &&
      existingAccommodationIds.includes(accommodation.dbId)
    ) {
      // Mettre à jour l'hébergement
      await client.tripAccommodation.update({
        where: { id: accommodation.dbId },
        data: {
          hostingId: accommodation.hostingId,
          pricingPeriodId: accommodation.pricingPeriodId
            ? accommodation.pricingPeriodId
            : null,
          order: accommodation.order || 0,
        },
      });

      // Gérer les tarifications partielles
      if (
        accommodation.partialPricings &&
        "tripAccommodationPartialPricing" in client
      ) {
        // Supprimer les anciennes tarifications partielles
        await client.tripAccommodationPartialPricing.deleteMany({
          where: { tripAccommodationId: accommodation.dbId },
        });

        // Créer les nouvelles tarifications partielles
        if (accommodation.partialPricings.length > 0) {
          await client.tripAccommodationPartialPricing.createMany({
            data: accommodation.partialPricings.map((pp) => ({
              tripAccommodationId: accommodation.dbId!,
              subPeriodId: pp.subPeriodId,
              isPartial: pp.isPartial,
            })),
          });
        }
      }
    } else {
      // Créer le nouvel hébergement
      const newAccommodation = await client.tripAccommodation.create({
        data: {
          hostingId: accommodation.id,
          pricingPeriodId: accommodation.pricingPeriodId
            ? accommodation.pricingPeriodId
            : null,
          tripId: id,
          order: accommodation.order || 0,
        },
      });

      // Gérer les tarifications partielles pour le nouvel hébergement
      if (
        accommodation.partialPricings &&
        accommodation.partialPricings.length > 0 &&
        "tripAccommodationPartialPricing" in client
      ) {
        await client.tripAccommodationPartialPricing.createMany({
          data: accommodation.partialPricings.map((pp) => ({
            tripAccommodationId: newAccommodation.id,
            subPeriodId: pp.subPeriodId,
            isPartial: pp.isPartial,
          })),
        });
      }
    }
  }
}

export async function deleteTripAccommodations(
  tripId: string,
  tx?: Prisma.TransactionClient
) {
  const client = tx || db;
  return client.tripAccommodation.deleteMany({
    where: { tripId },
  });
}

export async function deleteTrip(id: string, tx?: Prisma.TransactionClient) {
  const client = tx || db;
  return client.trip.delete({
    where: { id },
  });
}

// Helper function to parse temporary products JSON
function parseTemporaryProducts(json: unknown): TemporaryProductsCollection {
  try {
    if (typeof json === "string") {
      return JSON.parse(json);
    }
    if (json && typeof json === "object") {
      return json as TemporaryProductsCollection;
    }
    return { flights: [], transfers: [], accommodations: [] };
  } catch (error) {
    logger({
      message: "Error parsing temporary products",
      context: error,
    }).error();

    return { flights: [], transfers: [], accommodations: [] };
  }
}

// Helper function to get section key from product type
function getSectionKey(
  section: OrganigrammeSection
): keyof TemporaryProductsCollection {
  if (section === "transport") return "flights";
  if (section === "transfert") return "transfers";
  if (section === "hebergement") return "accommodations";
  return "flights";
}

// Add a temporary product to a trip
export async function addTemporaryProduct({
  tripId,
  section,
  productData,
  tx,
}: {
  tripId: string;
  section: OrganigrammeSection;
  productData: TemporaryProduct;
  tx?: Prisma.TransactionClient;
}): Promise<TemporaryProduct> {
  const client = tx || db;

  // Get the current trip with temporaryProducts
  const trip = await client.trip.findUnique({
    where: { id: tripId },
    select: { temporaryProducts: true },
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  // Parse existing temporary products
  const temporaryProducts = parseTemporaryProducts(trip.temporaryProducts);

  // Add new product to the appropriate section
  const sectionKey = getSectionKey(section);
  temporaryProducts[sectionKey].push(productData);

  // Update the trip with new temporary products
  await client.trip.update({
    where: { id: tripId },
    data: {
      temporaryProducts: temporaryProducts as unknown as Prisma.InputJsonValue,
    },
  });

  return productData;
}

// Remove a temporary product from a trip
export async function removeTemporaryProduct({
  tripId,
  tempProductId,
  tx,
}: {
  tripId: string;
  tempProductId: string;
  tx?: Prisma.TransactionClient;
}): Promise<void> {
  const client = tx || db;

  // Get the current trip with temporaryProducts
  const trip = await client.trip.findUnique({
    where: { id: tripId },
    select: { temporaryProducts: true },
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  // Parse existing temporary products
  const temporaryProducts = parseTemporaryProducts(trip.temporaryProducts);

  // Remove the product from all sections
  temporaryProducts.flights = temporaryProducts.flights.filter(
    (p) => p.id !== tempProductId
  );
  temporaryProducts.transfers = temporaryProducts.transfers.filter(
    (p) => p.id !== tempProductId
  );
  temporaryProducts.accommodations = temporaryProducts.accommodations.filter(
    (p) => p.id !== tempProductId
  );

  // Update the trip with modified temporary products
  await client.trip.update({
    where: { id: tripId },
    data: {
      temporaryProducts: temporaryProducts as unknown as Prisma.InputJsonValue,
    },
  });
}

// Update a temporary product
export async function updateTemporaryProduct({
  tripId,
  tempProductId,
  updatedData,
  tx,
}: {
  tripId: string;
  tempProductId: string;
  updatedData: Partial<TemporaryProduct>;
  tx?: Prisma.TransactionClient;
}): Promise<TemporaryProduct | null> {
  const client = tx || db;

  // Get the current trip with temporaryProducts
  const trip = await client.trip.findUnique({
    where: { id: tripId },
    select: { temporaryProducts: true },
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  // Parse existing temporary products
  const temporaryProducts = parseTemporaryProducts(trip.temporaryProducts);

  let updatedProduct: TemporaryProduct | null = null;

  // Find and update the product in all sections
  const sections: (keyof TemporaryProductsCollection)[] = [
    "flights",
    "transfers",
    "accommodations",
  ];

  for (const section of sections) {
    const productIndex = temporaryProducts[section].findIndex(
      (p) => p.id === tempProductId
    );

    if (productIndex !== -1) {
      temporaryProducts[section][productIndex] = {
        ...temporaryProducts[section][productIndex],
        ...updatedData,
      };
      updatedProduct = temporaryProducts[section][productIndex];
      break;
    }
  }

  if (!updatedProduct) {
    return null;
  }

  // Update the trip with modified temporary products
  await client.trip.update({
    where: { id: tripId },
    data: {
      temporaryProducts: temporaryProducts as unknown as Prisma.InputJsonValue,
    },
  });

  return updatedProduct;
}
