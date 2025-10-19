import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import ClientSheet from "@/components/ClientSheet";
import { db } from "@/lib/database/db";
import { ClientAndDBData } from "@/types/client";
import { Document } from "@prisma/client";
import { formatDate } from "@/utils/date";

export default async function ClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await validateSession();
  if (!user) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const dbClient = await db.client.findUnique({
    where: { id: id },
    include: {
      secondaryAddresses: true,
      paying_for: {
        include: {
          client: {
            include: {
              documents: true,
            },
          },
        },
      },
      companyClients: true,
      commercialActions: true,
      documents: true,
    },
  });

  if (!dbClient) {
    redirect("/dashboard/clients");
  }

  const client: ClientAndDBData = {
    id: dbClient.id,
    civility: dbClient.civility as "Madame" | "Monsieur",
    firstName: dbClient.firstName,
    lastName: dbClient.lastName,
    birthDate: formatDate(dbClient.birthDate, "yyyy-MM-dd"),
    birthPlace: dbClient.birthPlace,
    prefix: dbClient.prefix,
    startNumber: dbClient.startNumber,
    fetishNumber: dbClient.fetishNumber,
    year: dbClient.year,
    familyNumber: dbClient.familyNumber,
    nationality: dbClient.nationality,
    profession: dbClient.profession || undefined,
    rating: dbClient.rating || undefined,
    info: dbClient.info || undefined,
    photo: dbClient.photo || undefined,
    phone: dbClient.phone || undefined,
    homePhone: dbClient.homePhone || undefined,
    officePhone: dbClient.officePhone || undefined,
    email: dbClient.email || undefined,
    address: dbClient.address,
    postalCode: dbClient.postalCode,
    city: dbClient.city,
    country: dbClient.country,
    company: dbClient.companyId || undefined,
    secondaryAddresses: dbClient.secondaryAddresses,
    createdAt: dbClient.createdAt,
    linkedClients: dbClient.paying_for.map((lc) => ({
      id: lc.client.id,
      civility: lc.client.civility,
      firstName: lc.client.firstName,
      lastName: lc.client.lastName,
      birthDate: formatDate(lc.client.birthDate, "yyyy-MM-dd"),
      birthPlace: lc.client.birthPlace,
      nationality: lc.client.nationality,
      profession: lc.client.profession || undefined,
      phone: lc.client.phone || undefined,
      email: lc.client.email || undefined,
      photo: lc.client.photo || undefined,
      address: lc.client.address,
      info: lc.client.info || undefined,
      rating: lc.client.rating || undefined,
      homePhone: lc.client.homePhone || undefined,
      officePhone: lc.client.officePhone || undefined,
      postalCode: lc.client.postalCode,
      city: lc.client.city,
      country: lc.client.country,
      relationship: lc.relationship,
      isActive: lc.isActive,
      prefix: lc.client.prefix,
      fetishNumber: lc.client.fetishNumber,
      year: lc.client.year,
      startNumber: lc.client.startNumber,
      familyNumber: lc.client.familyNumber,
      documents: lc.client.documents?.map((doc: Document) => ({
        id: doc.id,
        name: doc.fileName,
        size: doc.fileSize,
        type: doc.mimeType,
        url: doc.fileUrl,
      })),
    })),
    commercialActions: dbClient.commercialActions,
    documents: dbClient.documents?.map((doc: Document) => ({
      id: doc.id,
      name: doc.fileName,
      size: doc.fileSize,
      type: doc.mimeType,
      url: doc.fileUrl,
    })),
  };

  return <ClientSheet client={client} userRole={user.role} />;
}
