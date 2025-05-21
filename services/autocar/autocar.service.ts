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
      excludeIds,
    });
  },
};
