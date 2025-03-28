import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { FEATURES } from "@/app/constants/data";
import { getUserFeatures } from "@/actions/user-features";
import { db } from "@/lib/database/db";
import Clients from "@/components/clients";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}

export default async function ClientsListPage({ searchParams }: PageProps) {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  // Récupération des features de l'utilisateur
  const { features } = await getUserFeatures();

  // Paramètres de pagination
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;
  const skip = (currentPage - 1) * pageSize;

  // Récupérer le nombre total de clients
  const totalClients = await db.client.count({
    where: { organizationId: user.organizationId },
  });

  // Récupérer les clients pour la page courante
  const clients = await db.client.findMany({
    where: {
      organizationId: user.organizationId,
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: pageSize,
  });

  const hasCreateClientFeature = features.includes(FEATURES.CREATE_CLIENT);

  return (
    <Clients
      clients={clients}
      totalClients={totalClients}
      currentPage={currentPage}
      pageSize={pageSize}
      hasCreateClientFeature={hasCreateClientFeature}
    />
  );
}
