"use client";

import {
  Control,
  FieldErrors,
  UseFormRegister,
  UseFormWatch,
  FieldValues,
} from "react-hook-form";
import { EntitySheetConfig, SectionConfig } from "../configs/types";
import DynamicFieldRenderer from "./DynamicFieldRenderer";
import { useState } from "react";
import Image from "next/image";
import InputFilePhoto from "@/components/Form/InputFilePhoto";
import Button from "@/components/Button";
import {
  Files,
  History,
  CreditCard,
  Shield,
  Building2,
  Copy,
  Trash,
} from "lucide-react";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { TO_DELETE } from "@/app/constants/client";
import LabelBlock from "@/components/Form/LabelBlock";
import { ageByDate } from "@/utils/date";
import {
  PERSONAL_LAYOUT_SECTIONS,
  CONTACT_LAYOUT_SECTIONS,
  PERSONAL_FIELDS_COL1,
  PERSONAL_FIELDS_COL2_START,
  PERSONAL_FIELDS_COL2_END,
  PERSONAL_FIELDS_COL3,
  SPECIAL_FIELDS,
  COMPANY_FIELDS_ROW1,
} from "../constants";
import { EntityTheme, getSectionLabelClasses } from "../configs/themes";

/**
 * Merge className avec max-w-none pour containerOuter
 */
const mergeClassNameWithMaxWidth = (className?: {
  container?: string;
  label?: string;
  content?: string;
  containerOuter?: string;
}): {
  container?: string;
  label?: string;
  content?: string;
  containerOuter?: string;
} => {
  return {
    ...className,
    containerOuter: className?.containerOuter || "max-w-none",
  };
};

interface DynamicSectionProps<TFormData extends FieldValues = FieldValues> {
  section: SectionConfig;
  register: UseFormRegister<TFormData>;
  control: Control<TFormData>;
  errors: FieldErrors<TFormData>;
  watch: UseFormWatch<TFormData>;
  setValue: (name: keyof TFormData, value: TFormData[keyof TFormData]) => void;
  photo?: File | string | null;
  setPhoto?: (photo: File | string | null) => void;
  onDeleteDocument?: (id: string) => void;
  config: EntitySheetConfig;
  theme: EntityTheme;
}

/**
 * Composant qui rend une section complète avec ses champs
 * Respecte les bonnes pratiques : DRY, utilise les composants existants
 */
const DynamicSection = <TFormData extends FieldValues = FieldValues>({
  section,
  config,
  register,
  control,
  errors,
  watch,
  setValue,
  photo,
  setPhoto,
  onDeleteDocument,
  theme,
}: DynamicSectionProps<TFormData>) => {
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const values = watch();
  const documents = (values as Record<string, unknown>).documents as
    | Array<unknown>
    | undefined;

  // Calculer les classes LabelBlock basées sur le thème et la section
  const labelClasses = getSectionLabelClasses(theme, section.id);

  // Si la section a un composant personnalisé, l'utiliser
  if (section.component) {
    const CustomComponent = section.component;
    return (
      <CustomComponent
        register={register}
        control={control}
        errors={errors}
        watch={watch}
        setValue={setValue}
        values={values}
      />
    );
  }

  // Si la section n'a pas de champs définis, retourner null
  if (!section.fields || section.fields.length === 0) {
    return null;
  }

  // Gestion spéciale pour la section personnelle avec photo
  const isPersonalSection = PERSONAL_LAYOUT_SECTIONS.includes(
    section.id as never
  );
  const hasPhoto = config.features?.hasPhoto && photo !== undefined && setPhoto;
  const hasButtons = config.features?.hasButtons;

  const handleDeletePhoto = () => {
    if (setPhoto) {
      setPhoto(TO_DELETE);
    }
  };

  // Mise en page selon le type de section
  if (isPersonalSection) {
    return (
      <div className="flex flex-wrap gap-4 w-full items-start">
        {/* Section photo si applicable */}
        {hasPhoto && (
          <div className="flex gap-4 items-center flex-col min-w-[200px]">
            {photo && photo !== TO_DELETE && (
              <div className="relative">
                <Image
                  src={
                    photo instanceof File ? URL.createObjectURL(photo) : photo
                  }
                  alt="Photo"
                  width={300}
                  height={100}
                  className="h-40 w-40 object-cover"
                />
                <button
                  type="button"
                  onClick={handleDeletePhoto}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                  title="Supprimer la photo"
                >
                  <Trash size={16} />
                </button>
              </div>
            )}
            <div className="flex gap-4 items-center">
              <InputFilePhoto
                onChange={(e) =>
                  setPhoto && setPhoto(e.target.files?.[0] || null)
                }
              />
            </div>
          </div>
        )}

        {/* Organisation des champs en colonnes - disposition spécifique pour section personal */}
        <div className="flex-1 flex gap-8">
          {/* Colonne 1: Civilité, Nom, Né le, Nationalité */}
          <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
            {PERSONAL_FIELDS_COL1.map((fieldName) => {
              const field = section.fields.find((f) => f.name === fieldName);
              return field ? (
                <DynamicFieldRenderer
                  key={field.name}
                  field={field}
                  register={register}
                  control={control}
                  errors={errors}
                  values={values}
                  setValue={setValue}
                  labelClasses={labelClasses}
                />
              ) : null;
            })}
          </div>

          {/* Colonne 2: Note, Prénom, (Né à + Âge), Profession */}
          <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
            {PERSONAL_FIELDS_COL2_START.map((fieldName) => {
              const field = section.fields.find((f) => f.name === fieldName);
              return field ? (
                <DynamicFieldRenderer
                  key={field.name}
                  field={field}
                  register={register}
                  control={control}
                  errors={errors}
                  values={values}
                  setValue={setValue}
                  labelClasses={labelClasses}
                />
              ) : null;
            })}

            {/* Né à + Âge sur la même ligne */}
            <div className="flex-1 flex gap-4">
              {(() => {
                const birthPlaceField = section.fields.find(
                  (f) => f.name === SPECIAL_FIELDS.BIRTH_PLACE
                );
                return birthPlaceField ? (
                  <>
                    {" "}
                    <div className="flex-1">
                      <DynamicFieldRenderer
                        field={{
                          ...birthPlaceField,
                          className: { containerOuter: "max-w-[200px]" },
                        }}
                        register={register}
                        control={control}
                        errors={errors}
                        values={values}
                        setValue={setValue}
                        labelClasses={labelClasses}
                      />
                    </div>
                    <div className="flex-1">
                      <LabelBlock
                        label="Âge"
                        className={mergeClassNameWithMaxWidth(labelClasses)}
                      >
                        <span className="text-black min-w-[50px]">
                          {values.birthDate
                            ? ageByDate(values.birthDate as string)
                            : ""}
                        </span>
                      </LabelBlock>
                    </div>
                  </>
                ) : null;
              })()}
            </div>

            {(() => {
              const professionField = section.fields.find(
                (f) => f.name === PERSONAL_FIELDS_COL2_END[0]
              );
              return professionField ? (
                <DynamicFieldRenderer
                  key={professionField.name}
                  field={professionField}
                  register={register}
                  control={control}
                  errors={errors}
                  values={values}
                  setValue={setValue}
                  labelClasses={labelClasses}
                />
              ) : null;
            })()}
          </div>

          {/* Colonne 3: Informations, Société */}
          <div className="flex-1 flex flex-col gap-4 min-w-[300px]">
            {PERSONAL_FIELDS_COL3.map((fieldName) => {
              const field = section.fields.find((f) => f.name === fieldName);
              return field ? (
                <DynamicFieldRenderer
                  key={field.name}
                  field={field}
                  register={register}
                  control={control}
                  errors={errors}
                  values={values}
                  setValue={setValue}
                  labelClasses={labelClasses}
                />
              ) : null;
            })}
          </div>
        </div>

        {/* Boutons d'action si section personnelle client */}
        {hasButtons && (
          <div className="flex flex-col flex-wrap gap-4">
            <div className="flex flex-col max-w-[180px] gap-4">
              <Button
                type="button"
                variant="primary"
                className="bg-[#cbb130] w-full"
                size="md"
                icon={Files}
                onClick={() => setIsDocumentsModalOpen(true)}
              >
                Documents {documents?.length > 0 && `(${documents?.length})`}
              </Button>
              <Button
                type="button"
                variant="primary"
                className="bg-[#1d89e8] w-full"
                size="md"
                icon={History}
              >
                Historique
              </Button>
              <Button
                type="button"
                variant="primary"
                className="bg-[#068728] w-full"
                size="md"
                icon={CreditCard}
              >
                Paiements
              </Button>
              <Button
                type="button"
                variant="primary"
                className="bg-[#de8512] w-full"
                size="md"
                icon={Shield}
              >
                Assurances
              </Button>
              <Button
                type="button"
                variant="primary"
                className="bg-[#716b64] opacity-50 w-full"
                size="md"
                icon={Copy}
              >
                Copier
              </Button>
            </div>
            <Button
              type="button"
              variant="primary"
              className="bg-[#1d89e8]"
              size="md"
              icon={Building2}
            >
              Création fiche Société
            </Button>
          </div>
        )}

        {COMPANY_FIELDS_ROW1.some((fieldName) =>
          section.fields.find((f) => f.name === fieldName)
        ) && (
          <div className="w-full flex gap-4">
            {COMPANY_FIELDS_ROW1.map((fieldName) => {
              const field = section.fields.find((f) => f.name === fieldName);
              return field ? (
                <DynamicFieldRenderer
                  key={field.name}
                  field={field}
                  register={register}
                  control={control}
                  errors={errors}
                  values={values}
                  setValue={setValue}
                  labelClasses={labelClasses}
                />
              ) : null;
            })}
          </div>
        )}

        {/* Modal documents */}
        {isDocumentsModalOpen && (
          <DocumentsModal
            isOpen={isDocumentsModalOpen}
            onClose={() => setIsDocumentsModalOpen(false)}
            setValue={setValue}
            watch={watch}
            onDeleteDocument={onDeleteDocument}
          />
        )}
      </div>
    );
  }

  // Mise en page pour les sections de contact (grille 12 colonnes)
  if (CONTACT_LAYOUT_SECTIONS.includes(section.id as never)) {
    return (
      <div className="grid grid-cols-12 gap-4">
        {section.fields.map((field) => {
          // Déterminer la largeur de la colonne selon le champ
          let colSpan = "col-span-3";
          if (field.name === "address") colSpan = "col-span-4";
          else if (field.name === "city") colSpan = "col-span-2";

          return (
            <div key={field.name} className={colSpan}>
              <DynamicFieldRenderer
                field={field}
                register={register}
                control={control}
                errors={errors}
                values={values}
                setValue={setValue}
                labelClasses={labelClasses}
              />
            </div>
          );
        })}
      </div>
    );
  }

  // Mise en page par défaut (grille responsive)
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {section.fields.map((field) => (
        <DynamicFieldRenderer
          key={field.name}
          field={field}
          register={register}
          control={control}
          errors={errors}
          values={values}
          setValue={setValue}
          labelClasses={labelClasses}
        />
      ))}
    </div>
  );
};

export default DynamicSection;
