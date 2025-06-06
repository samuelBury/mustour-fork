import { db } from "@/lib/database/db";

export interface ReferenceValues {
  prefix: string;
  startNumber: number;
  year: number | null;
  fetishNumber: number;
  familyNumber: number;
}

interface ClientReference {
  organizationId: string;
  isMainClient: boolean;
  mainClientStartNumber?: number;
}

export async function generateClientReference({
  organizationId,
  isMainClient,
  mainClientStartNumber,
}: ClientReference): Promise<ReferenceValues> {
  const settings = await db.settings.findFirst({
    where: {
      organizationId,
      key: "reference",
    },
    include: {
      reference: true,
    },
  });

  if (!settings?.reference) {
    return {
      prefix: "26",
      startNumber: 1,
      year: new Date().getFullYear(),
      fetishNumber: 1,
      familyNumber: 1,
    };
  }

  let startNumber: number;
  let familyNumber: number;

  if (isMainClient) {
    const lastMainClient = await db.client.findFirst({
      where: {
        organizationId,
        familyNumber: 1,
      },
      orderBy: {
        startNumber: "desc",
      },
    });

    startNumber = lastMainClient
      ? lastMainClient.startNumber + 1
      : settings.reference.startNumber;
    familyNumber = 1;
  } else {
    if (!mainClientStartNumber) {
      throw new Error(
        "Main client start number is required for linked clients"
      );
    }
    startNumber = mainClientStartNumber;

    const lastLinkedClient = await db.client.findFirst({
      where: {
        organizationId,
        startNumber: mainClientStartNumber,
        NOT: {
          familyNumber: 1,
        },
      },
      orderBy: {
        familyNumber: "desc",
      },
    });

    familyNumber = lastLinkedClient ? lastLinkedClient.familyNumber + 1 : 2;
  }

  const currentYear = new Date().getFullYear();

  return {
    prefix: settings.reference.prefix,
    startNumber,
    year: settings.reference.currentYear ? currentYear : null,
    fetishNumber: settings.reference.fetishNumber,
    familyNumber,
  };
}

export function buildReference({
  prefix,
  fetishNumber,
  year,
  startNumber,
}: {
  prefix?: string;
  fetishNumber?: number;
  year?: number;
  startNumber: number;
}): string {
  return `${prefix || ""} ${fetishNumber || ""} ${
    year || ""
  } ${startNumber}`.trim();
}
