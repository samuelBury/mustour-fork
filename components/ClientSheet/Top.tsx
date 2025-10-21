/**
 * DEPRECATED: Utilisez EntityTop à la place
 * Ce composant est conservé pour la rétrocompatibilité
 */
import { ClientAndDBData } from "@/types/client";
import EntityTop from "@/components/EntitySheet/sections/EntityTop";
import { getEntityTopConfig } from "@/components/EntitySheet/configs/entityTopConfig";

interface TopProps {
  client: ClientAndDBData;
}

const Top = ({ client }: TopProps) => {
  const clientTopConfig = getEntityTopConfig("client");

  return <EntityTop entity={client} config={clientTopConfig} />;
};

export default Top;
