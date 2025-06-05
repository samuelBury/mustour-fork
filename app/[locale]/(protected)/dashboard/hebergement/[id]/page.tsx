import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import Hebergement from "@/components/Hosting";
import { hostingRepository } from "@/lib/database";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";

const HebergementPage = async (props: { params: Promise<{ id: string }> }) => {
  let hasUpdateHostingFeature = false;

  try {
    hasUpdateHostingFeature = await hasFeature(FEATURES.CREATE_HOSTING);
  } catch (error) {
    logger({
      message: "Erreur lors de la vérification de la fonctionnalité",
      context: error,
    }).error();
  }

  if (!hasUpdateHostingFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const params = await props.params;
  const { user } = await validateSession();

  const [hosting, settings] = await Promise.all([
    hostingRepository.findById(params.id, {
      generalInfos: true,
      variousInfos: true,
      distances: true,
      salles: true,
      activities: true,
      personnel: true,
      restaurants: {
        include: {
          rooms: true,
        },
      },
    }),
    db.settings.findFirst({
      where: {
        key: "variousInfosHosting",
        organizationId: user?.organizationId,
      },
      include: {
        variousInfosHosting: true,
      },
    }),
  ]);

  if (!hosting.id) {
    return <div>Aucun hébergement trouvé</div>;
  }

  const keyOptions =
    settings?.variousInfosHosting.map((key) => ({
      value: key.key,
      label: key.key,
    })) || [];

  return <Hebergement hosting={hosting} keyOptions={keyOptions} />;
};

export default HebergementPage;
