import hostingRepository from "@/repository/hosting/queries";

interface SearchParams {
  query?: string | null;
  organizationId: string;
  title?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
}

export default {
  async search(params: SearchParams) {
    return hostingRepository.search(params);
  },
};
