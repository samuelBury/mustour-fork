import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import VariousInfosHostingForm from "./form";

const VariousInfosHostingPage = async () => {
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

  return (
    <div>
      <h1 className="text-2xl font-bold">Informations diverses hébergement</h1>
      <VariousInfosHostingForm
        initialKeys={settings?.variousInfosHosting || []}
      />
    </div>
  );
};

export default VariousInfosHostingPage;
