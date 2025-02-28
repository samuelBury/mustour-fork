export interface VariousInfosRepository {
  deleteByHostingId(hostingId: string): Promise<void>;
  createMany(
    hostingId: string,
    data: Array<{ key: string; value: string }>
  ): Promise<void>;
  upsertOrDelete(
    hostingId: string,
    data: Array<{ key: string; value: string; id?: string; toDelete?: boolean }>
  ): Promise<void>;
}
