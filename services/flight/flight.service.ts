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
  }: {
    query: string;
    organizationId: string;
    departureCity: string;
    arrivalCity: string;
    departureDate: string;
    arrivalDate: string;
    departureTime: string;
    departureCountry: string;
  }) => {
    const flights = await searchFlight(
      query,
      departureCity,
      arrivalCity,
      departureDate ? new Date(departureDate) : null,
      arrivalDate ? new Date(arrivalDate) : null,
      departureTime,
      departureCountry,
      organizationId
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
