"use client";

import { useState } from "react";
import {
  UseFormRegister,
  UseFormWatch,
  UseFormSetValue,
  Control,
  FieldErrors,
  Path,
  PathValue,
} from "react-hook-form";
import EntityPersonalInformation from "./EntityPersonalInformation";
import EntityContactInformation from "./EntityContactInformation";
import { getEntityFieldConfig } from "../configs/entityFieldsConfig";
import { TO_DELETE } from "@/app/constants/client";
import { ResponsibleEmployeeFormData } from "@/types/company";
import { EntityTheme, getEntityTheme } from "../configs/themes";
import { EntityType } from "../configs/types";

interface ResponsibleBlockProps<
  TFormData extends Record<string, unknown> & {
    responsible?: ResponsibleEmployeeFormData;
  }
> {
  control: Control<TFormData>;
  register: UseFormRegister<TFormData>;
  errors: FieldErrors<TFormData>;
  watch: UseFormWatch<TFormData>;
  setValue: UseFormSetValue<TFormData>;
  onDeleteDocument: (id: string) => void;
  entityType?: string;
  theme?: EntityTheme;
}

/**
 * Composant pour gérer le responsable d'une entité (entreprise, etc.)
 * Réutilisable et flexible, utilise les mêmes composants que les employés
 * mais affiché directement dans le formulaire principal
 * Tous les champs sont optionnels permettant de sauvegarder sans responsable
 */
export function ResponsibleBlock<
  TFormData extends Record<string, unknown> & {
    responsible?: ResponsibleEmployeeFormData;
  }
>({
  control,
  register,
  errors,
  watch,
  setValue,
  onDeleteDocument,
  entityType = "company",
  theme: themeProp,
}: ResponsibleBlockProps<TFormData>) {
  // Récupérer les valeurs du responsable avec le bon typage
  const responsiblePath = "responsible" as Path<TFormData>;
  const watchedData = watch(responsiblePath);
  const responsibleData = watchedData as ResponsibleEmployeeFormData | undefined;

  // État pour la photo du responsable (initialisé avec la valeur existante)
  const [responsiblePhoto, setResponsiblePhoto] = useState<
    File | typeof TO_DELETE | string | null
  >(responsibleData?.photo || null);

  // Créer un objet par défaut pour éviter les erreurs de type
  const responsibleValues = (responsibleData || {}) as TFormData;

  // Configuration des champs selon le type d'entité
  const fieldConfig = getEntityFieldConfig("company");

  // Récupérer le thème
  const theme = themeProp || getEntityTheme(entityType as EntityType);

  // Fonction pour gérer le changement de photo
  const handlePhotoChange = (
    photo: File | typeof TO_DELETE | string | null
  ) => {
    setResponsiblePhoto(photo);
    const photoPath = "responsible.photo" as Path<TFormData>;
    setValue(photoPath, photo as PathValue<TFormData, typeof photoPath>);
  };

  // Fonction pour supprimer un document
  const handleDeleteResponsibleDocument = (id: string) => {
    // Cette fonction sera utilisée pour les documents du responsable
    onDeleteDocument(id);
  };

  // Utiliser la configuration company directement sans modifications
  // pour avoir exactement le même affichage qu'un employé

  return (
    <div className="flex flex-col gap-6">
      {/* Informations personnelles du responsable */}
      <div className="bg-white rounded-lg p-4 flex flex-col gap-4">
        <EntityPersonalInformation<TFormData>
          errors={errors}
          register={register}
          photo={responsiblePhoto}
          setPhoto={handlePhotoChange}
          setValue={setValue}
          companies={[]} // Pas de sociétés pour le responsable
          values={responsibleValues}
          prefix="responsible"
          watch={watch}
          onDeleteDocument={handleDeleteResponsibleDocument}
          control={control}
          config={fieldConfig}
          theme={theme}
          sectionId="responsible"
        />
        <EntityContactInformation<TFormData>
          errors={errors}
          register={register}
          values={responsibleValues}
          prefix="responsible"
          watch={watch}
          control={control}
          config={fieldConfig}
        />
      </div>
    </div>
  );
}
