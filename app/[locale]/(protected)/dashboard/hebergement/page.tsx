import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import Hebergement from "@/components/Hosting";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";

const HebergementPage = async () => {
  const hasCreateHostingFeature = await hasFeature(FEATURES.CREATE_HOSTING);

  if (!hasCreateHostingFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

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

  return <Hebergement keyOptions={keyOptions} />;
};

export default HebergementPage;
