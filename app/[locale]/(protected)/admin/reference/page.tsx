import { db } from "@/lib/database/db";
import ReferenceForm from "./form";
import { validateSession } from "@/lib/lucia";

const ReferencePage = async () => {
  const { user } = await validateSession();

  const settings = await db.settings.findUnique({
    where: {
      organizationId_key: {
        organizationId: user.organizationId,
        key: "reference",
      },
    },
    include: {
      reference: true,
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">
        Personnalisation de la références clients
      </h1>
      <ReferenceForm reference={settings?.reference} />
    </div>
  );
};
export default ReferencePage;
