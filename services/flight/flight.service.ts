import { Flight, SeatPurchase } from "@prisma/client";
import { searchFlight } from "@/repository/flight/queries";

const flightService = {
  search: async ({
    query,
    organizationId,
    departureCity,
    arrivalCity,
    departureDate,
    arrivalDate,
    departureTime,
    departureCountry,
    excludeIds,
    departureLocation,
  }: {
    query?: string | null;
    organizationId: string;
    departureCity?: string | null;
    arrivalCity?: string | null;
    departureDate?: string | null;
    arrivalDate?: string | null;
    departureTime?: string | null;
    departureCountry?: string | null;
    excludeIds?: string[] | undefined;
    departureLocation?: string | null;
  }) => {
    const flights = await searchFlight(
      query,
      departureCity,
      arrivalCity,
      departureDate ? new Date(departureDate) : null,
      arrivalDate ? new Date(arrivalDate) : null,
      departureTime,
      departureCountry,
      organizationId,
      excludeIds,
      departureLocation
    );

    const r = flights.map(
      (flight: Flight & { seatPurchases: SeatPurchase[] }) => {
        const pax = flight.seatPurchases.reduce((acc, curr) => {
          return acc + curr.quantity;
        }, 0);
        return {
          ...flight,
          pax,
        };
      }
    );
    return r;
  },
};

export default flightService;
