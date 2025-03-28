import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { FEATURES } from "@/app/constants/data";
import { getUserFeatures } from "@/actions/user-features";
import { db } from "@/lib/database/db";
import Hostings from "@/components/hostings";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}

export default async function HostingsListPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  // Récupération des features de l'utilisateur
  const { features } = await getUserFeatures();

  // Paramètres de pagination
  const currentPage = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;
  const skip = (currentPage - 1) * pageSize;

  // Récupérer le nombre total d'hébergements
  const totalHostings = await db.hosting.count({
    where: { organizationId: user.organizationId },
  });

  // Récupérer les hébergements pour la page courante
  // Inférer le type en utilisant typeof et une variable temporaire
  const hostingsQuery = db.hosting.findMany({
    where: {
      organizationId: user.organizationId,
    },
    include: {
      roomTypes: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: pageSize,
  });

  // On peut maintenant utiliser: type HostingsType = Awaited<typeof hostingsQuery>;
  const hostings = await hostingsQuery;

  return (
    <Hostings
      hostings={hostings}
      totalHostings={totalHostings}
      currentPage={currentPage}
      pageSize={pageSize}
    />
  );
}
