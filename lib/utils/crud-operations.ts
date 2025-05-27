type WithId<T = unknown> = T & { id?: string; dbId?: string };

interface CrudOperationResult<T> {
  toCreate: T[];
  toUpdate: T[];
  idsToDelete: string[];
}

interface CrudOperationOptions<TExisting, TNew> {
  existingItems: WithId<TExisting>[];
  newItems: WithId<TNew>[];
  getExistingId?: (item: WithId<TExisting>) => string;
  getNewId?: (item: WithId<TNew>) => string | undefined;
  sortFn?: (a: WithId<TNew>, b: WithId<TNew>) => number;
}

export function computeCrudOperations<TExisting = unknown, TNew = TExisting>({
  existingItems,
  newItems,
  getExistingId = (item) => item.id as string,
  getNewId = (item) => item.id || item.dbId,
  sortFn,
}: CrudOperationOptions<TExisting, TNew>): CrudOperationResult<TNew> {
  const existingIds = new Set(existingItems.map(getExistingId));

  const sortedNewItems = sortFn ? [...newItems].sort(sortFn) : newItems;

  const toCreate = sortedNewItems.filter((item) => !getNewId(item));
  const toUpdate = sortedNewItems.filter((item) => {
    const itemId = getNewId(item);
    return itemId && existingIds.has(itemId);
  });

  const idsToKeep = new Set(toUpdate.map(getNewId).filter(Boolean) as string[]);
  const idsToDelete = Array.from(existingIds).filter(
    (id) => !idsToKeep.has(id)
  );

  return { toCreate, toUpdate, idsToDelete };
}
