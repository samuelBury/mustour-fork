import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import Autocars from "@/components/autocars";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}
const AutocarPage = async ({ searchParams }: PageProps) => {
  const hasCreateAutocarFeature = await hasFeature(FEATURES.CREATE_AUTO_CAR);

  if (!hasCreateAutocarFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { user } = await validateSession();
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;

  const skip = (currentPage - 1) * pageSize;

  // Récupérer les autocars depuis la table Flight avec transportMode = "AUTOCAR"
  const autocars = await db.flight.findMany({
    where: {
      organizationId: user.organizationId,
      transportMode: "AUTOCAR",
    },
    skip,
    take: pageSize,
    orderBy: {
      createdAt: "desc",
    },
    include: {
      documents: true,
      transportClasses: true,
      transportOptions: true,
      seatPurchases: true,
    },
  });

  const totalAutocars = await db.flight.count({
    where: {
      organizationId: user.organizationId,
      transportMode: "AUTOCAR",
    },
  });

  return (
    <Autocars
      autocars={autocars}
      totalAutocars={totalAutocars}
      currentPage={currentPage}
      pageSize={pageSize}
    />
  );
};

export default AutocarPage;
