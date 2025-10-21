"use client";
/**
 * DEPRECATED: Utilisez EntityPersonalInformation à la place
 * Ce composant est conservé pour la rétrocompatibilité
 */
import {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
  UseFormWatch,
  Control,
} from "react-hook-form";
import { ClientFormData } from "@/types/client";
import EntityPersonalInformation from "@/components/EntitySheet/sections/EntityPersonalInformation";
import { getEntityFieldConfig } from "@/components/EntitySheet/configs/entityFieldsConfig";

interface PersonalInformationProps {
  errors: FieldErrors<ClientFormData>;
  register: UseFormRegister<ClientFormData>;
  photo: File | string | null;
  setPhoto: (photo: File | string | null) => void;
  setValue: UseFormSetValue<ClientFormData>;
  companies: { label: string; value: string }[];
  nationality: string;
  values: ClientFormData;
  prefix?: "linkedClients";
  index?: number;
  watch: UseFormWatch<ClientFormData>;
  onDeleteDocument: (id: string) => void;
  control: Control<ClientFormData>;
}

/**
 * Wrapper de compatibilité pour l'ancien composant PersonalInformation
 * Utilise le nouveau composant EntityPersonalInformation avec la configuration client
 */
const PersonalInformation = (props: PersonalInformationProps) => {
  const clientConfig = getEntityFieldConfig("client");

  return (
    <EntityPersonalInformation
      {...props}
      config={clientConfig}
      prefix={props.prefix as string | undefined}
    />
  );
};

export default PersonalInformation;
