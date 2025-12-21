import * as flightQueries from "@/repository/flight/queries";
import * as tripQueries from "@/repository/trip/queries";
import {
  FlightSearchCriteria,
  FlightSearchResult,
  FlightSeatPrice,
  LinkedTransfer,
} from "@/types/reservation/flightSearch";
import { LegSearchCriteria } from "@/components/Reservation/FlightSearchForm/types";

export const flightSearchService = {
  async searchAvailableFlights(criteria: FlightSearchCriteria): Promise<{
    outbound: FlightSearchResult[];
    return?: FlightSearchResult[];
  }> {
    const {
      organizationId,
      tripId,
      departure,
      arrival,
      departureDate,
      returnDate,
      tripType,
      adults,
      childrens,
      babies,
    } = criteria;

    const totalPassengers = adults + childrens + babies;

    console.log("\n🔵 ===== FLIGHT SEARCH =====");
    console.log(`📅 Critères de recherche:`, {
      tripType,
      departure,
      arrival,
      departureDate,
      returnDate,
      totalPassengers,
      tripId,
    });

    const outboundFlights = await flightQueries.searchAvailableFlights({
      organizationId,
      tripId,
      departureCity: departure,
      arrivalCity: arrival,
      departureDate,
      direction: "ALLER",
    });

    console.log(`✈️ Vols aller trouvés: ${outboundFlights.length}`);

    const outboundResults = await this.formatFlightResults(
      outboundFlights,
      totalPassengers
    );

    if (tripType === "ALLER_RETOUR" && returnDate) {
      const returnFlights = await flightQueries.searchAvailableFlights({
        organizationId,
        tripId,
        departureCity: arrival,
        arrivalCity: departure,
        departureDate: returnDate,
        direction: "RETOUR",
      });

      console.log(`✈️ Vols retour trouvés: ${returnFlights.length}`);

      const returnResults = await this.formatFlightResults(
        returnFlights,
        totalPassengers
      );

      return {
        outbound: outboundResults,
        return: returnResults,
      };
    }

    return {
      outbound: outboundResults,
    };
  },

  async formatFlightResults(
    flights: Awaited<ReturnType<typeof flightQueries.searchAvailableFlights>>,
    totalPassengers: number
  ): Promise<FlightSearchResult[]> {
    const formattedFlights = await Promise.all(
      flights.map(async (flight) => {
        const saleSeats = flight.transportAgencySeats;

        const availableSeats = saleSeats.reduce(
          (sum, seat) =>
            sum + (seat.quantityBase || 0) + (seat.quantityMax || 0),
          0
        );

        const pricesMap = new Map();

        saleSeats.forEach((seat) => {
          const key = `${seat.ageTypeId || "all"}-${seat.seatClass || ""}-${
            seat.category || "standard"
          }`;

          if (!pricesMap.has(key)) {
            pricesMap.set(key, {
              ageTypeId: seat.ageTypeId || "",
              ageTypeLabel: seat.ageType?.label || "Tous âges",
              baseType: seat.ageType?.baseType || "autre",
              minAge: seat.ageType?.minAge || 0,
              maxAge: seat.ageType?.maxAge || 999,
              ageUnit: seat.ageType?.ageUnit || "YEARS",
              basePrice: seat.basePrice || 0,
              tax: seat.tax || 0,
              sellingPrice: seat.sellingPrice || 0,
              quantityAvailable:
                (seat.quantityBase || 0) + (seat.quantityMax || 0),
              seatClass: seat.seatClass || "",
              category: seat.category || "standard",
            });
          }
        });

        let tripId = null;
        let tripName = null;
        let direction: "aller" | "retour" | null = null;
        let tripFlightId: string | null = null;
        let linkedTransfers: LinkedTransfer[] = [];

        if (Array.isArray(flight.TripFlight) && flight.TripFlight.length > 0) {
          const tripFlight = flight.TripFlight[0];
          tripId = tripFlight.tripId;
          tripFlightId = (tripFlight as { id?: string }).id || null;
          direction = tripFlight.direction?.toLowerCase() as "aller" | "retour";

          if (
            typeof tripFlight === "object" &&
            tripFlight !== null &&
            "trip" in tripFlight
          ) {
            const tripData = tripFlight.trip as { name?: string } | null;
            tripName = tripData?.name || null;
          }

          // Fetch linked transfers if this flight is part of a trip
          if (tripId && tripFlightId) {
            try {
              const transfers = await tripQueries.getLinkedTransfers(
                tripId,
                tripFlightId
              );

              linkedTransfers = transfers.map((transfer) => {
                const saleSeats = transfer.flight?.transportAgencySeats || [];

                // Calculate available seats
                const availableSeats = saleSeats.reduce(
                  (sum, seat) =>
                    sum + (seat.quantityBase || 0) + (seat.quantityMax || 0),
                  0
                );

                // Build prices map by age type, seat class and category
                const pricesMap = new Map();
                saleSeats.forEach((seat) => {
                  const key = `${seat.ageTypeId || "all"}-${
                    seat.seatClass || ""
                  }-${seat.category || "standard"}`;

                  if (!pricesMap.has(key)) {
                    pricesMap.set(key, {
                      ageTypeId: seat.ageTypeId || "",
                      ageTypeLabel: seat.ageType?.label || "Tous âges",
                      baseType: seat.ageType?.baseType || "autre",
                      minAge: seat.ageType?.minAge || 0,
                      maxAge: seat.ageType?.maxAge || 999,
                      ageUnit: seat.ageType?.ageUnit || "YEARS",
                      basePrice: seat.basePrice || 0,
                      tax: seat.tax || 0,
                      sellingPrice: seat.sellingPrice || 0,
                      quantityAvailable:
                        (seat.quantityBase || 0) + (seat.quantityMax || 0),
                      seatClass: seat.seatClass || "",
                      category: seat.category || "standard",
                    });
                  }
                });

                return {
                  id: transfer.id,
                  transfertId: transfer.transfertId,
                  direction: transfer.direction,
                  departureCity: transfer.flight?.departureCity || "",
                  arrivalCity: transfer.flight?.arrivalCity || "",
                  departureDate: transfer.flight?.departureDate || new Date(),
                  departureTime: transfer.flight?.departureTime || "",
                  arrivalDate: transfer.flight?.arrivalDate,
                  arrivalTime: transfer.flight?.arrivalTime,
                  transportCompany: transfer.flight?.transportCompany || "",
                  transportNumber: transfer.flight?.transportNumber,
                  driverName: transfer.flight?.driverName,
                  driverPhone: transfer.flight?.driverPhone,
                  availableSeats,
                  prices: Array.from(pricesMap.values()),
                };
              });
            } catch (error) {
              console.error(
                `Error fetching linked transfers for flight ${flight.id}:`,
                error
              );
              // Continue without transfers if there's an error
            }
          }
        }

        return {
          id: flight.id,
          departureCity: flight.departureCity || "",
          departureLocation: flight.departureLocation || "",
          departureCountry: flight.departureCountry,
          departureDate: flight.departureDate,
          departureTime: flight.departureTime || "",
          arrivalCity: flight.arrivalCity || "",
          arrivalLocation: flight.arrivalLocation || "",
          arrivalCountry: flight.arrivalCountry,
          arrivalDate: flight.arrivalDate,
          arrivalTime: flight.arrivalTime || "",
          transportCompany: flight.transportCompany || "",
          transportNumber: flight.transportNumber,
          totalSeats: flight.totalSeats,
          availableSeats,
          prices: Array.from(pricesMap.values()),
          tripId,
          tripName,
          direction,
          linkedTransfers:
            linkedTransfers.length > 0 ? linkedTransfers : undefined,
        };
      })
    );

    return formattedFlights.filter(
      (flight) => flight.availableSeats >= totalPassengers
    );
  },

  async getPricesByIds(
    ids: string[],
    organizationId: string
  ): Promise<Record<string, FlightSeatPrice[]>> {
    if (ids.length === 0) return {};

    const flights = await flightQueries.getFlightsWithPricesByIds(
      ids,
      organizationId
    );

    const pricesByFlightId: Record<string, FlightSeatPrice[]> = {};

    flights.forEach((flight) => {
      const saleSeats = flight.transportAgencySeats;
      const pricesMap = new Map<string, FlightSeatPrice>();

      saleSeats.forEach((seat) => {
        const key = `${seat.ageTypeId || "all"}-${seat.seatClass || ""}-${
          seat.category || "standard"
        }`;

        if (!pricesMap.has(key)) {
          pricesMap.set(key, {
            ageTypeId: seat.ageTypeId || "",
            ageTypeLabel: seat.ageType?.label || "Tous âges",
            baseType: seat.ageType?.baseType || "autre",
            minAge: seat.ageType?.minAge || 0,
            maxAge: seat.ageType?.maxAge || 999,
            ageUnit: seat.ageType?.ageUnit || "YEARS",
            basePrice: seat.basePrice || 0,
            tax: seat.tax || 0,
            sellingPrice: seat.sellingPrice || 0,
            quantityAvailable:
              (seat.quantityBase || 0) + (seat.quantityMax || 0),
            seatClass: seat.seatClass || "",
            category: seat.category || "standard",
          });
        }
      });

      pricesByFlightId[flight.id] = Array.from(pricesMap.values());
    });

    return pricesByFlightId;
  },

  async searchFlightLeg(
    criteria: LegSearchCriteria
  ): Promise<FlightSearchResult[]> {
    const {
      departureCity,
      arrivalCity,
      departureDate,
      organizationId,
      direction,
      departureAirport,
      arrivalAirport,
    } = criteria;

    const flights = await flightQueries.searchAvailableFlights({
      organizationId,
      departureCity,
      arrivalCity,
      departureDate,
      departureAirport,
      arrivalAirport,
      direction: direction === "aller" ? "ALLER" : "RETOUR",
    });

    // Format results with minimum 1 passenger (show all available flights)
    const results = await this.formatFlightResults(flights, 1);

    return results;
  },
};

export default flightSearchService;
