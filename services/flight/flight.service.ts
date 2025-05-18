import { Flight, SeatPurchase } from "@prisma/client";
import { searchFlight } from "@/repository/flight/queries";
import { searchFlightFilter } from "@/repository/flight/queries";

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
    const result = [];
    if (query) {
      result.push(searchFlight(query, organizationId));
    }
    result.push(
      searchFlightFilter({
        organizationId,
        departureCity,
        arrivalCity,
        departureDate: departureDate ? new Date(departureDate) : null,
        arrivalDate: arrivalDate ? new Date(arrivalDate) : null,
        departureTime,
        departureCountry,
      })
    );

    const flights = await Promise.all(result);

    const r = flights[0].map(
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
