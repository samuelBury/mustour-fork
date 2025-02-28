import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import Hebergement from "@/components/Hosting";

const HebergementPage = async () => {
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
