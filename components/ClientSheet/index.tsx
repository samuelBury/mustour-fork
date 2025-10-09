"use client";

import EntitySheet from "@/components/EntitySheet";
import { clientConfig } from "@/components/EntitySheet/configs/clientConfig";
import { ClientAndDBData } from "@/types/client";

const ClientSheet = ({
  client,
  userRole,
}: {
  client?: ClientAndDBData;
  userRole?: string;
}) => {
  return (
    <EntitySheet
      config={clientConfig}
      entityData={client}
      userRole={userRole}
    />
  );
};

export default ClientSheet;
