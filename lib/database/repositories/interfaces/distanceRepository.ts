export interface DistanceRepository {
  deleteByHostingId(hostingId: string): Promise<void>;
  createMany(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
    }>
  ): Promise<void>;
  upsertOrDelete(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
      id?: string;
      toDelete?: boolean;
    }>
  ): Promise<void>;
}
