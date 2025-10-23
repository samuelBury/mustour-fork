/**
 * DEPRECATED: Utilisez EntityContactInformation à la place
 * Ce composant est conservé pour la rétrocompatibilité
 */
import {
  UseFormRegister,
  FieldErrors,
  Control,
  UseFormWatch,
} from "react-hook-form";
import { ClientFormData } from "@/types/client";
import EntityContactInformation from "@/components/EntitySheet/sections/EntityContactInformation";
import { getEntityFieldConfig } from "@/components/EntitySheet/configs/entityFieldsConfig";

interface ContactInformationProps {
  errors: FieldErrors<ClientFormData>;
  register: UseFormRegister<ClientFormData>;
  values: ClientFormData;
  prefix?: "secondaryAddresses" | "linkedClients";
  index?: number;
  watch: UseFormWatch<ClientFormData>;
  control: Control<ClientFormData>;
}

/**
 * Wrapper de compatibilité pour l'ancien composant ContactInformation
 * Utilise le nouveau composant EntityContactInformation avec la configuration client
 */
const ContactInformation = (props: ContactInformationProps) => {
  const clientConfig = getEntityFieldConfig("client");

  return (
    <EntityContactInformation
      {...props}
      config={clientConfig}
      prefix={props.prefix as string | undefined}
      watch={props.watch}
    />
  );
};

export default ContactInformation;
