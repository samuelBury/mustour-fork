import { getAutocarsByOrganization } from "@/actions/autocar.actions";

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

  const autocars = await getAutocarsByOrganization(skip, pageSize);
  const totalAutocars = await db.autocar.count({
    where: {
      organizationId: user.organizationId,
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
