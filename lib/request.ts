import { ClientFormData, LinkedClientFormData } from "@/types/client";
import { db } from "@/lib/database/db";
import { generateClientReference, ReferenceValues } from "./reference";
import { validateSession } from "./lucia";

export const checkClientExists = (client: ClientFormData) => {
  return db.client.findFirst({
    cursor: {
      firstName_lastName_address_postalCode_city_country: {
        firstName: client.firstName,
        lastName: client.lastName,
        address: client.address,
        postalCode: client.postalCode,
        city: client.city,
        country: client.country,
      },
    },
  });
};

export const addLinkedClient = async ({
  linkedClient,
  mainClientStartNumber,
}: {
  linkedClient: LinkedClientFormData;
  mainClientStartNumber: number;
}) => {
  const { user } = await validateSession();
  if (!user) {
    throw new Error("User not found");
  }
  const linkedClientReference = await generateClientReference({
    organizationId: user.organizationId,
    isMainClient: false,
    mainClientStartNumber: mainClientStartNumber,
  });

  const { isActive } = linkedClient;

  let mainClientReference: ReferenceValues | undefined;
  if (!isActive) {
    mainClientReference = await generateClientReference({
      organizationId: user.organizationId,
      isMainClient: true,
      mainClientStartNumber: mainClientStartNumber,
    });
  }

  return await db.client.upsert({
    where: {
      firstName_lastName_address_postalCode_city_country: {
        firstName: linkedClient.firstName,
        lastName: linkedClient.lastName,
        address: linkedClient.address,
        postalCode: linkedClient.postalCode,
        city: linkedClient.city,
        country: linkedClient.country,
      },
    },
    update: {
      firstName: linkedClient.firstName,
      lastName: linkedClient.lastName,
      civility: linkedClient.civility,
      birthDate: linkedClient.birthDate
        ? new Date(linkedClient.birthDate)
        : undefined,
      familyNumber: mainClientReference?.familyNumber,
      startNumber: mainClientReference?.startNumber,
      birthPlace: linkedClient.birthPlace,
      nationality: linkedClient.nationality,
      profession: linkedClient.profession,
      address: linkedClient.address,
      postalCode: linkedClient.postalCode,
      city: linkedClient.city,
      country: linkedClient.country,
      phone: linkedClient.phone,
      homePhone: linkedClient.homePhone,
      officePhone: linkedClient.officePhone,
      email: linkedClient.email,
    },
    create: {
      reference: `CLI${Date.now()}`,

      organization: {
        connect: { id: user.organizationId },
      },
      prefix: linkedClientReference.prefix,
      startNumber: linkedClientReference.startNumber,
      familyNumber: linkedClientReference.familyNumber,
      fetishNumber: linkedClientReference.fetishNumber,
      year: linkedClientReference.year,
      firstName: linkedClient.firstName,
      lastName: linkedClient.lastName,
      civility: linkedClient.civility,
      birthDate: linkedClient.birthDate
        ? new Date(linkedClient.birthDate)
        : undefined,
      birthPlace: linkedClient.birthPlace,
      nationality: linkedClient.nationality,
      profession: linkedClient.profession,
      rating: linkedClient.rating || 0,
      address: linkedClient.address,
      postalCode: linkedClient.postalCode,
      city: linkedClient.city,
      country: linkedClient.country,
      phone: linkedClient.phone,
      homePhone: linkedClient.homePhone,
      officePhone: linkedClient.officePhone,
      email: linkedClient.email,
    },
  });
};

export async function validateOrganizationAccess(
  userId: string,
  clientId: string
) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { organizationId: true },
  });

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { organizationId: true },
  });

  return client?.organizationId === user?.organizationId;
}
