"use client";
import Image from "next/image";
import InputFilePhoto from "../Form/InputFilePhoto";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "../Form/Select";
import Input from "../Form/Input";
import Rating from "../Form/Rating";
import InfoBlock from "./InfoBlock";
import Button from "../Button";
import {
  Files,
  History,
  CreditCard,
  Shield,
  Building2,
  Copy,
} from "lucide-react";

import {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
  Path,
} from "react-hook-form";
import { ClientFormData } from "@/types/client";
import { nationalities } from "@/app/constants/client";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { useEffect } from "react";

interface PersonalInformationProps {
  errors: FieldErrors<ClientFormData>;
  register: UseFormRegister<ClientFormData>;
  photo: File | null;
  setPhoto: (photo: File | null) => void;
  setValue: UseFormSetValue<ClientFormData>;
  companies: { label: string; value: string }[];
  nationality: string;
  values: ClientFormData;
  ageField?: "age";
  prefix?: "linkedClients";
  index?: number;
}

const PersonalInformation = ({
  errors,
  register,
  photo,
  setPhoto,
  setValue,
  companies,
  ageField,
  nationality,
  values,
  prefix,
  index,
}: PersonalInformationProps) => {
  const registerPrefix = (name: keyof ClientFormData): string => {
    if (prefix) {
      return `${prefix}.${index}.${name}`;
    }
    return name;
  };

  useEffect(() => {
    if (values.birthDate && ageField) {
      const ageFieldName = prefix ? `${prefix}.${index}.${ageField}` : ageField;
      setValue(
        ageFieldName as Path<ClientFormData>,
        ageByDate(values.birthDate),
        { shouldValidate: true }
      );
    }
  }, [values.birthDate, setValue, prefix, index, ageField]);

  return (
    <>
      <div className="flex flex-wrap gap-4 w-full">
        <div className="flex gap-4 items-center flex-col min-w-[200px]">
          {photo && (
            <Image
              src={URL.createObjectURL(photo)}
              alt="Client"
              width={300}
              height={100}
              className="h-40 w-40 object-cover"
            />
          )}
          <InputFilePhoto onChange={(e) => setPhoto(e.target.files?.[0])} />
        </div>

        <div className="flex-1 flex flex-col gap-4">
          <div className="flex-1 min-w-[250px]">
            <LabelBlock
              label="Civilité"
              error={errors.civility?.message}
              className={{
                content: "bg-[#e4e4e4]",
              }}
            >
              <Select
                {...register(
                  registerPrefix("civility") as keyof ClientFormData
                )}
                options={[
                  { label: "Monsieur", value: "Monsieur" },
                  { label: "Madame", value: "Madame" },
                ]}
              />
            </LabelBlock>
          </div>

          <div className="flex-1 min-w-[250px]">
            <LabelBlock error={errors.lastName?.message} label="Nom">
              <Input
                type="text"
                placeholder="Nom"
                {...register(
                  registerPrefix("lastName") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>
          <div className="flex-1 min-w-[250px]">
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

          <div className="flex-1 min-w-[250px]">
            <LabelBlock
              label="Nationalité"
              error={errors.nationality?.message}
              className={{
                content: "bg-[#e4e4e4]",
              }}
            >
              <Select
                {...register(
                  registerPrefix("nationality") as keyof ClientFormData
                )}
                options={nationalities().map((nationality) => ({
                  label: nationality.label,
                  value: nationality.value,
                }))}
              />
              {nationality && <Flag country={nationality} />}
            </LabelBlock>
          </div>
        </div>
        <div className="flex-1 flex flex-col flex-wrap gap-4">
          <div className="flex-1 min-w-[250px]">
            <LabelBlock error={errors.firstName?.message} label="Prénom">
              <Input
                type="text"
                placeholder="Prénom"
                {...register(
                  registerPrefix("firstName") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>

          <div className="flex-1 min-w-[250px]">
            <LabelBlock label="Né à" error={errors.birthPlace?.message}>
              <Input
                type="text"
                placeholder="Paris"
                {...register(
                  registerPrefix("birthPlace") as keyof ClientFormData
                )}
              />
            </LabelBlock>
          </div>

          <div className="flex-1 min-w-[250px]">
            <LabelBlock label="Age" error={errors.age?.message}>
              <Input
                type="number"
                placeholder="Age"
                {...register(registerPrefix("age") as keyof ClientFormData, {
                  valueAsNumber: true,
                })}
              />
            </LabelBlock>
          </div>

          <div className="flex-1 min-w-[250px]">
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
          <LabelBlock label="Note" error={errors.rating?.message}>
            <Rating
              name={registerPrefix("rating") as keyof ClientFormData}
              value={values.rating}
              register={register}
            />
          </LabelBlock>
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
              <Select
                {...register(registerPrefix("company") as keyof ClientFormData)}
                className="bg-white"
                options={companies.map((company) => ({
                  label: company.label,
                  value: company.value,
                }))}
              />
            </LabelBlock>
          </div>
        </div>
        <div className="flex flex-col flex-wrap gap-4">
          <Button
            type="button"
            variant="primary"
            className="bg-[#cbb130]"
            size="md"
            icon={Files}
          >
            Documents
          </Button>
          <Button
            type="button"
            variant="primary"
            className="bg-[#1d89e8]"
            size="md"
            icon={History}
          >
            Historique
          </Button>{" "}
          <Button
            type="button"
            variant="primary"
            className="bg-[#068728]"
            size="md"
            icon={CreditCard}
          >
            Paiements
          </Button>{" "}
          <Button
            type="button"
            variant="primary"
            className="bg-[#de8512]"
            size="md"
            icon={Shield}
          >
            Assurances
          </Button>
          <Button
            type="button"
            variant="primary"
            className="bg-[#1d89e8]"
            size="md"
            icon={Building2}
          >
            Création fiche Société
          </Button>{" "}
          <Button
            type="button"
            variant="primary"
            className="bg-[#716b64] opacity-50"
            size="md"
            icon={Copy}
          >
            Copier
          </Button>
        </div>
      </div>
    </>
  );
};

export default PersonalInformation;
