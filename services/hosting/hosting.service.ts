import hostingRepository from "@/repository/hosting/queries";

interface SearchParams {
  query?: string | null;
  organizationId: string;
  title?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  excludeIds?: string[] | undefined;
}

export default {
  async search({
    query,
    organizationId,
    title,
    address,
    city,
    country,
    excludeIds,
  }: SearchParams) {
    return hostingRepository.search({
      query,
      organizationId,
      title,
      address,
      city,
      country,
      excludeIds,
    });
  },
};

export const getRoomTypesByHostingId = async (hostingId: string) => {
  return hostingRepository.getRoomTypesByHostingId(hostingId);
};
