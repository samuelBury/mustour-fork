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

  const [totalPrincipaux, rawClients] = await Promise.all([
    db.client.count({
      where: {
        organizationId: user.organizationId,
        // Exclure les clients qui sont eux-mêmes adjoints (ils auraient au moins un payer actif)
        payers: {
          none: {
            isActive: true,
          },
        },
      },
    }),
    db.client.findMany({
      where: {
        organizationId: user.organizationId,
        // Même condition pour n'avoir que les clients principaux
        payers: {
          none: {
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        reference: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        country: true,
        photo: true,
        prefix: true,
        fetishNumber: true,
        year: true,
        startNumber: true,
        familyNumber: true,
        paying_for: {
          where: {
            isActive: true,
          },
          select: {
            client: {
              select: {
                id: true,
                reference: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                country: true,
                photo: true,
                prefix: true,
                fetishNumber: true,
                year: true,
                startNumber: true,
                familyNumber: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: pageSize,
    }),
  ]);

  // Transformer chaque entrée pour extraire uniquement le tableau de clients adjoints
  const clients = rawClients.map((c) => {
    const clientsAdjoints = c.paying_for.map((link) => link.client);
    // …et si vous ne voulez pas renvoyer la propriété `paying_for` brute, vous pouvez la supprimer :
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { paying_for, ...clientSansLinks } = c;
    return {
      ...clientSansLinks,
      clientsAdjoints,
    };
  });

  const hasCreateClientFeature = features.includes(FEATURES.CREATE_CLIENT);

  return (
    <Clients
      clients={clients}
      totalClients={totalPrincipaux}
      currentPage={currentPage}
      pageSize={pageSize}
      hasCreateClientFeature={hasCreateClientFeature}
    />
  );
}
