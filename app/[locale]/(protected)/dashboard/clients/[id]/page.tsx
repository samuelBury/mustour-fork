import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import ClientSheet from "@/components/ClientSheet";
import { db } from "@/lib/database/db";
import { ClientFormData } from "@/types/client";

export default async function ClientPage({
  params,
}: {
  params: { id: string };
}) {
  const { user } = await validateSession();
  if (!user) {
    redirect("/sign-in");
  }

  const dbClient = await db.client.findUnique({
    where: { id: params.id },
    include: {
      secondaryAddresses: true,
      payers: {
        include: {
          payer: true,
        },
      },
      company: true,
    },
  });

  if (!dbClient) {
    redirect("/dashboard/clients");
  }

  const client: ClientFormData = {
    id: dbClient.id,
    civility: dbClient.civility as "Madame" | "Monsieur",
    firstName: dbClient.firstName,
    lastName: dbClient.lastName,
    birthDate: dbClient.birthDate.toISOString(),
    birthPlace: dbClient.birthPlace,
    nationality: dbClient.nationality,
    profession: dbClient.profession || undefined,
    rating: dbClient.rating || undefined,
    info: dbClient.info || undefined,
    age: dbClient.age || undefined,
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
    linkedClients: dbClient.payers.map((lc) => ({
      id: lc.payer.id,
      civility: lc.payer.civility,
      firstName: lc.payer.firstName,
      lastName: lc.payer.lastName,
      birthDate: lc.payer.birthDate.toISOString(),
      birthPlace: lc.payer.birthPlace,
      nationality: lc.payer.nationality,
      profession: lc.payer.profession || undefined,
      phone: lc.payer.phone || undefined,
      email: lc.payer.email || undefined,
      address: lc.payer.address,
      postalCode: lc.payer.postalCode,
      city: lc.payer.city,
      country: lc.payer.country,
      relationship: lc.relationship,
    })),
  };

  return <ClientSheet client={client} />;
}
