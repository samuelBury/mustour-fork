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
}

export default {
  async search(params: SearchParams) {
    return autocarRepository.search(params);
  },
};
