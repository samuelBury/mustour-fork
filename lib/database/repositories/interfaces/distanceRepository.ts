export interface DistanceRepository {
  deleteByHostingId(hostingId: string): Promise<void>;
  createMany(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
      lat?: number | null;
      lng?: number | null;
    }>
  ): Promise<void>;
  upsertOrDelete(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
      lat?: number | null;
      lng?: number | null;
      id?: string;
      dbId?: string;
      toDelete?: boolean;
    }>
  ): Promise<void>;
}
