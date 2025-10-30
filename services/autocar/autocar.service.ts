import autocarRepository from "@/repository/autocar/queries";

interface SearchParams {
  query?: string | null;
  organizationId: string;
  departureCity?: string | null;
  arrivalCity?: string | null;
  departureDate?: string | null;
  arrivalDate?: string | null;
  company?: string | null;
  autocarNumber?: string | null;
  departureCountry?: string | null;
  transportNumber?: string | null;
  departureTerminal?: string | null;
  departureGateTime?: string | null;
  excludeIds?: string[] | undefined;
}

export default {
  async search({
    query,
    organizationId,
    departureCity,
    arrivalCity,
    departureDate,
    arrivalDate,
    company,
    autocarNumber,
    departureCountry,
    transportNumber,
    departureTerminal,
    departureGateTime,
    excludeIds,
  }: SearchParams) {
    return autocarRepository.search({
      query,
      organizationId,
      departureCity,
      arrivalCity,
      departureDate,
      arrivalDate,
      company,
      autocarNumber,
      departureCountry,
      departureTerminal,
      transportNumber,
      departureGateTime,
      excludeIds,
    });
  },
};
