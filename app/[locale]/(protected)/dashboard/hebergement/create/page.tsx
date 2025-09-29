import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import Hebergement from "@/components/Hosting";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import { HostingFormData } from "@/types/hosting";

interface HebergementPageProps {
  searchParams: Promise<{
    title?: string;
    address?: string;
    city?: string;
    country?: string;
    tripId?: string;
  }>;
}

const HebergementPage = async ({
  searchParams: searchParamsPromise,
}: HebergementPageProps) => {
  const hasCreateHostingFeature = await hasFeature(FEATURES.CREATE_HOSTING);
  const searchParams = await searchParamsPromise;

  if (!hasCreateHostingFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const initialData: Partial<HostingFormData> = {
    title: searchParams?.title,
    address: searchParams?.address,
    city: searchParams?.city,
    country: searchParams?.country,
  };

  const { user } = await validateSession();

  const settings = await db.settings.findFirst({
    where: {
      key: "variousInfosHosting",
      organizationId: user.organizationId,
    },
    include: {
      variousInfosHosting: true,
    },
  });

  const keyOptions =
    settings?.variousInfosHosting.map((key) => ({
      value: key.key,
      label: key.key,
    })) || [];

  return (
    <Hebergement
      prefilledData={initialData}
      keyOptions={keyOptions}
      initialTripId={searchParams?.tripId}
    />
  );
};

export default HebergementPage;
