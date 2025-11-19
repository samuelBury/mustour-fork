import * as flightQueries from "@/repository/flight/queries";
import {
  FlightSearchCriteria,
  FlightSearchResult,
} from "@/types/reservation/flightSearch";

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

    const outboundResults = this.formatFlightResults(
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

      const returnResults = this.formatFlightResults(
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

  formatFlightResults(
    flights: Awaited<ReturnType<typeof flightQueries.searchAvailableFlights>>,
    totalPassengers: number
  ): FlightSearchResult[] {
    return flights
      .map((flight) => {
        const saleSeats = flight.transportAgencySeats;

        const availableSeats = saleSeats.reduce(
          (sum, seat) =>
            sum + (seat.quantityBase || 0) + (seat.quantityMax || 0),
          0
        );

        const pricesMap = new Map();

        saleSeats.forEach((seat) => {
          const key = seat.ageTypeId || "all";

          if (!pricesMap.has(key)) {
            pricesMap.set(key, {
              ageTypeId: seat.ageTypeId || "",
              ageTypeLabel: seat.ageType?.label || "Tous âges",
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

        if (Array.isArray(flight.TripFlight) && flight.TripFlight.length > 0) {
          const tripFlight = flight.TripFlight[0];
          tripId = tripFlight.tripId;
          direction = tripFlight.direction?.toLowerCase() as "aller" | "retour";

          if (typeof tripFlight === "object" && tripFlight !== null && "trip" in tripFlight) {
            const tripData = tripFlight.trip as { name?: string } | null;
            tripName = tripData?.name || null;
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
        };
      })
      .filter((flight) => flight.availableSeats >= totalPassengers);
  },
};

export default flightSearchService;
