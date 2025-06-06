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
} from "react-hook-form";
import { ClientFormData } from "@/types/client";
import { TO_DELETE } from "@/app/constants/client";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { useState } from "react";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { nationalities } from "@/app/constants/country";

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

const PersonalInformation = ({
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
}: PersonalInformationProps) => {
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const registerPrefix = (name: keyof ClientFormData): string => {
    if (prefix) {
      return `${prefix}.${index}.${name}`;
    }
    return name;
  };

  const birthDateField = registerPrefix("birthDate") as keyof ClientFormData;
  const birthDateValue = watch(birthDateField);

  const age = birthDateValue ? ageByDate(birthDateValue as string) : null;

  const handleDeletePhoto = () => {
    setPhoto(TO_DELETE);
  };

  const documents = watch("documents");

  return (
    <>
      <div className="flex flex-wrap gap-4 w-full items-start">
        <div className="flex gap-4 items-center flex-col min-w-[200px]">
          {photo && photo !== TO_DELETE && (
            <div className="relative">
              <Image
                src={photo instanceof File ? URL.createObjectURL(photo) : photo}
                alt="Client"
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
            <InputFilePhoto onChange={(e) => setPhoto(e.target.files?.[0])} />
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
          <div className="flex-1">
            <LabelBlock
              label="Civilité"
              error={errors.civility?.message}
              className={{ content: "bg-[#e4e4e4]" }}
            >
              <Controller
                name={registerPrefix("civility") as keyof ClientFormData}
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
          </div>

          <div className="flex-1">
            <LabelBlock error={errors.lastName?.message} label="Nom">
              <Input
                type="text"
                placeholder="Nom"
                style={{ textTransform: "capitalize" }}
                {...register(
                  registerPrefix("lastName") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>

          <div className="flex-1">
            <LabelBlock label="Né le" error={errors.birthDate?.message}>
              <Input
                type="date"
                placeholder="Date de naissance"
                {...register(
                  registerPrefix("birthDate") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>

          <div className="flex-1">
            <LabelBlock
              label="Nationalité"
              error={errors.nationality?.message}
              className={{ content: "bg-[#e4e4e4]" }}
            >
              <Controller
                name={registerPrefix("nationality") as keyof ClientFormData}
                control={control}
                render={({ field: { onChange, value } }) => (
                  <Select
                    onChange={onChange}
                    value={value as string}
                    options={nationalities().map((nat) => ({
                      label: nat.label,
                      value: nat.value,
                    }))}
                  />
                )}
              />
              {nationality && <Flag country={nationality} />}
            </LabelBlock>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-8 min-w-[250px]">
          <div className="flex-1">
            <LabelBlock label="Note" error={errors.rating?.message}>
              <Rating
                name={registerPrefix("rating") as keyof ClientFormData}
                value={values.rating}
                register={register}
              />
            </LabelBlock>
          </div>

          <div className="flex-1">
            <LabelBlock error={errors.firstName?.message} label="Prénom">
              <Input
                type="text"
                placeholder="Prénom"
                style={{ textTransform: "capitalize" }}
                {...register(
                  registerPrefix("firstName") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>

          <div className="flex-1 flex gap-4">
            <div className="flex-1">
              <LabelBlock
                label="Né à"
                error={errors.birthPlace?.message}
                className={{
                  containerOuter: "max-w-[200px]",
                }}
              >
                <Input
                  type="text"
                  placeholder="Paris"
                  className="text-left"
                  {...register(
                    registerPrefix("birthPlace") as keyof ClientFormData
                  )}
                />
              </LabelBlock>
            </div>
            <div className="flex-1">
              <LabelBlock label="Age">
                <span className="text-black min-w-[50px]">{age}</span>
              </LabelBlock>
            </div>
          </div>

          <div className="flex-1">
            <LabelBlock label="Profession" error={errors.profession?.message}>
              <Input
                type="text"
                placeholder="Profession"
                {...register(
                  registerPrefix("profession") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-4 min-w-[300px]">
          <InfoBlock
            {...register(registerPrefix("info") as keyof ClientFormData)}
          />
          <div className="flex gap-4 items-center">
            <LabelBlock
              label="Société"
              error={errors.company?.message}
              className={{
                label: "after:bg-[#d8d7c3] bg-[#d8d7c3] text-black",
              }}
            >
              <Controller
                name={registerPrefix("company") as keyof ClientFormData}
                control={control}
                render={({ field: { onChange, value } }) => (
                  <Select
                    onChange={onChange}
                    value={value as string}
                    className="bg-white"
                    options={companies.map((c) => ({
                      label: c.label,
                      value: c.value,
                    }))}
                  />
                )}
              />
            </LabelBlock>
          </div>
        </div>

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
      </div>
      <DocumentsModal
        isOpen={isDocumentsModalOpen}
        onClose={() => setIsDocumentsModalOpen(false)}
        setValue={setValue}
        watch={watch}
        onDeleteDocument={onDeleteDocument}
      />
    </>
  );
};

export default PersonalInformation;
