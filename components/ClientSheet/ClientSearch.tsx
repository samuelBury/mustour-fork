/**
 * DEPRECATED: Utilisez EntitySearch à la place
 * Ce composant est conservé pour la rétrocompatibilité
 */
import EntitySearch from "@/components/EntitySheet/sections/EntitySearch";
import { getEntityTopConfig } from "@/components/EntitySheet/configs/entityTopConfig";

const ClientSearch = () => {
  const clientConfig = getEntityTopConfig("client");

  return <EntitySearch config={clientConfig} />;
};

export default ClientSearch;
