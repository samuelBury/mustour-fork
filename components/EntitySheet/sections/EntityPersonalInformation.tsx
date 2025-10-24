"use client";
import Image from "next/image";
import InputFilePhoto from "@/components/Form/InputFilePhoto";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import Rating from "@/components/Form/Rating";
import InfoBlock from "@/components/Form/InfoBlock";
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
import {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
  UseFormWatch,
  Control,
  Controller,
  FieldValues,
  Path,
} from "react-hook-form";
import { TO_DELETE } from "@/app/constants/client";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { useState } from "react";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { nationalities } from "@/app/constants/country";
import { EntityFieldConfig } from "../configs/entityFieldsConfig";
import { getEntityTheme, getSectionLabelClasses } from "../configs/themes";
import { EntityTheme } from "../configs/themes";

interface EntityPersonalInformationProps<
  TFormData extends FieldValues = FieldValues
> {
  errors: FieldErrors<TFormData>;
  register: UseFormRegister<TFormData>;
  photo: File | string | null;
  setPhoto: (photo: File | string | null) => void;
  setValue: UseFormSetValue<TFormData>;
  companies: { label: string; value: string }[];
  nationality?: string;
  values: TFormData;
  prefix?: string;
  index?: number;
  watch: UseFormWatch<TFormData>;
  onDeleteDocument: (id: string) => void;
  control: Control<TFormData>;
  config: EntityFieldConfig;
  theme?: EntityTheme;
  sectionId?: string;
}

const EntityPersonalInformation = <
  TFormData extends FieldValues = FieldValues
>({
  errors,
  register,
  photo,
  setPhoto,
  setValue,
  companies,
  nationality,
  values,
  prefix,
  index,
  watch,
  onDeleteDocument,
  control,
  config,
  theme: themeProp,
  sectionId,
}: EntityPersonalInformationProps<TFormData>) => {
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);

  // Récupérer le thème et les classes pour LabelBlock basés sur l'entityType et la section
  const theme = themeProp || getEntityTheme(config.entityType);
  const labelClasses = sectionId
    ? getSectionLabelClasses(theme, sectionId)
    : getSectionLabelClasses(theme, "personal");

  const registerPrefix = <K extends Path<TFormData>>(name: K): K => {
    if (prefix) {
      if (index !== undefined) {
        return `${prefix}.${index}.${name}` as K;
      }
      return `${prefix}.${name}` as K;
    }
    return name;
  };

  const birthDateField = registerPrefix("birthDate" as Path<TFormData>);
  const birthDateValue = watch(birthDateField);
  const age =
    config.personalFields.showBirthDate && birthDateValue
      ? ageByDate(birthDateValue as string)
      : null;

  const handleDeletePhoto = () => setPhoto(TO_DELETE);

  const documentsField = registerPrefix("documents" as Path<TFormData>);
  const documents = watch(documentsField) as unknown[] | undefined;
  const fields = config.personalFields;

  return (
    <>
      <div className="flex flex-wrap gap-4 w-full items-start">
        {fields.showPhoto && (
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
            <InputFilePhoto
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </div>
        )}

        <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
          {fields.showCivility && (
            <LabelBlock
              label="Civilité"
              error={errors.civility?.message as string}
              className={{ ...labelClasses, content: "bg-[#e4e4e4]" }}
            >
              <Controller
                name={registerPrefix("civility" as Path<TFormData>)}
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value as string}
                    onChange={field.onChange}
                    options={[
                      { label: "Sélectionner une civilité", value: "" },
                      { label: "Monsieur", value: "Monsieur" },
                      { label: "Madame", value: "Madame" },
                    ]}
                  />
                )}
              />
            </LabelBlock>
          )}

          {fields.showLastName && (
            <LabelBlock
              error={errors.lastName?.message as string}
              label={fields.lastNameLabel || "Nom"}
              className={labelClasses}
            >
              <Input
                type="text"
                placeholder={fields.lastNameLabel || "Nom"}
                style={{ textTransform: "capitalize" }}
                {...register(registerPrefix("lastName" as Path<TFormData>))}
              />
            </LabelBlock>
          )}

          {fields.showBirthDate && (
            <LabelBlock
              label={fields.birthDateLabel || "Né le"}
              error={errors.birthDate?.message as string}
              className={labelClasses}
            >
              <Input
                type="date"
                placeholder="Date"
                {...register(registerPrefix("birthDate" as Path<TFormData>))}
              />
            </LabelBlock>
          )}

          {fields.showNationality && (
            <LabelBlock
              label="Nationalité"
              error={errors.nationality?.message as string}
              className={{ ...labelClasses, content: "bg-[#e4e4e4]" }}
            >
              <Controller
                name={registerPrefix("nationality" as Path<TFormData>)}
                control={control}
                render={({ field }) => (
                  <Select
                    onChange={field.onChange}
                    value={field.value as string}
                    options={nationalities().map((nat) => ({
                      label: nat.label,
                      value: nat.value,
                    }))}
                  />
                )}
              />
              {nationality && <Flag country={nationality} />}
            </LabelBlock>
          )}
        </div>

        <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
          {fields.showRating && (
            <LabelBlock
              label="Note"
              error={errors.rating?.message as string}
              className={labelClasses}
            >
              <Rating
                name={registerPrefix("rating" as Path<TFormData>)}
                value={values.rating as number}
                register={register}
              />
            </LabelBlock>
          )}

          {fields.showFirstName && (
            <LabelBlock
              error={errors.firstName?.message as string}
              label={fields.firstNameLabel || "Prénom"}
              className={labelClasses}
            >
              <Input
                type="text"
                placeholder={fields.firstNameLabel || "Prénom"}
                style={{ textTransform: "capitalize" }}
                {...register(registerPrefix("firstName" as Path<TFormData>))}
              />
            </LabelBlock>
          )}

          {(fields.showBirthPlace || (age !== null && age !== undefined)) && (
            <div className="flex-1 flex gap-4">
              {fields.showBirthPlace && (
                <div className="flex-1">
                  <LabelBlock
                    label="Né à"
                    error={errors.birthPlace?.message as string}
                    className={{ ...labelClasses, containerOuter: "max-w-[200px]" }}
                  >
                    <Input
                      type="text"
                      placeholder="Paris"
                      {...register(
                        registerPrefix("birthPlace" as Path<TFormData>)
                      )}
                    />
                  </LabelBlock>
                </div>
              )}
              {age && (
                <div className="flex-1">
                  <LabelBlock label="Age" className={labelClasses}>
                    <span className="text-black min-w-[50px]">{age}</span>
                  </LabelBlock>
                </div>
              )}
            </div>
          )}

          {fields.showProfession && (
            <LabelBlock
              label="Profession"
              error={errors.profession?.message as string}
              className={labelClasses}
            >
              <Input
                type="text"
                placeholder="Profession"
                {...register(registerPrefix("profession" as Path<TFormData>))}
              />
            </LabelBlock>
          )}
        </div>

        <div className="flex-1 flex flex-col gap-4 min-w-[300px]">
          {fields.showInfo && (
            <InfoBlock
              {...register(registerPrefix("info" as Path<TFormData>))}
            />
          )}

          {fields.showCompany && companies.length > 0 && (
            <LabelBlock
              label="Société"
              error={errors.company?.message as string}
              className={{
                label: "after:bg-[#d8d7c3] bg-[#d8d7c3] text-black",
              }}
            >
              <Controller
                name={registerPrefix("company" as Path<TFormData>)}
                control={control}
                render={({ field }) => (
                  <Select
                    onChange={field.onChange}
                    value={field.value as string}
                    className="bg-white"
                    options={companies}
                  />
                )}
              />
            </LabelBlock>
          )}
        </div>

        {fields.showButtons && (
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
                Documents {documents?.length ? `(${documents.length})` : ""}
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
      </div>

      {fields.showDocuments && (
        <DocumentsModal
          isOpen={isDocumentsModalOpen}
          onClose={() => setIsDocumentsModalOpen(false)}
          setValue={setValue}
          watch={watch}
          onDeleteDocument={onDeleteDocument}
          fieldName={documentsField}
        />
      )}
    </>
  );
};

export default EntityPersonalInformation;
