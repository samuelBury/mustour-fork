"use client";

import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import RatingSimple from "@/components/Form/RatingSimple";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { nationalities } from "@/app/constants/country";
import {
  Control,
  UseFormRegister,
  FieldErrors,
  UseFormWatch,
  Controller,
} from "react-hook-form";
import { ExtendedTemporaryClientData } from "@/types/reservation";

interface ClientFormProps {
  register: UseFormRegister<ExtendedTemporaryClientData>;
  control: Control<ExtendedTemporaryClientData>;
  errors: FieldErrors<ExtendedTemporaryClientData>;
  watch: UseFormWatch<ExtendedTemporaryClientData>;
  companies?: { label: string; value: string }[];
}

const ClientForm = ({
  register,
  control,
  errors,
  watch,
  companies = [],
}: ClientFormProps) => {
  const birthDate = watch("birthDate");
  const nationality = watch("nationality");
  const age = birthDate ? ageByDate(birthDate) : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
      {/* Première colonne */}
      <div className="grid grid-cols-1 gap-6">
        <LabelBlock
          label="Civilité"
          error={errors.civility?.message}
          className={{ content: "bg-[#e4e4e4]" }}
        >
          <Controller
            name="civility"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value || "_empty"}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === "_empty" ? "" : val);
                }}
                options={[
                  { label: "Sélectionner une civilité", value: "_empty" },
                  { label: "Monsieur", value: "Monsieur" },
                  { label: "Madame", value: "Madame" },
                ]}
              />
            )}
          />
        </LabelBlock>

        <LabelBlock error={errors.lastName?.message} label="Nom">
          <Input
            type="text"
            placeholder="Nom"
            style={{ textTransform: "capitalize" }}
            {...register("lastName")}
          />
        </LabelBlock>

        <LabelBlock label="Né le" error={errors.birthDate?.message}>
          <Input
            type="date"
            placeholder="Date de naissance"
            {...register("birthDate")}
          />
        </LabelBlock>

        <LabelBlock
          label="Nationalité"
          error={errors.nationality?.message}
          className={{ content: "bg-[#e4e4e4]" }}
        >
          <div className="flex items-center gap-2">
            <Controller
              name="nationality"
              control={control}
              render={({ field }) => (
                <Select
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "_empty" ? "" : val);
                  }}
                  className="max-w-[70%]"
                  value={field.value || "_empty"}
                  options={[
                    { label: "Sélectionner une nationalité", value: "_empty" },
                    ...nationalities().map((nat) => ({
                      label: nat.label,
                      value: nat.value,
                    })),
                  ]}
                />
              )}
            />
            {nationality && <Flag country={nationality} />}
          </div>
        </LabelBlock>
      </div>

      {/* Deuxième colonne */}
      <div className="grid grid-cols-1 gap-6">
        <LabelBlock label="Note" error={errors.rating?.message}>
          <Controller
            name="rating"
            control={control}
            render={({ field }) => (
              <RatingSimple
                value={field.value || 0}
                onChange={field.onChange}
              />
            )}
          />
        </LabelBlock>

        <LabelBlock error={errors.firstName?.message} label="Prénom">
          <Input
            type="text"
            placeholder="Prénom"
            style={{ textTransform: "capitalize" }}
            {...register("firstName")}
          />
        </LabelBlock>

        <div className="grid grid-cols-6 gap-4">
          <div className="col-span-3">
            <LabelBlock label="Né à" error={errors.birthPlace?.message}>
              <Input
                type="text"
                placeholder="Paris"
                className="text-left"
                {...register("birthPlace")}
              />
            </LabelBlock>
          </div>
          <div className="col-span-3">
            <LabelBlock
              className={{
                containerOuter: "max-w-none",
              }}
              label="Age"
            >
              <span className="text-black w-full font-bold">{age}</span>
            </LabelBlock>
          </div>
        </div>

        <LabelBlock label="Profession" error={errors.profession?.message}>
          <Input
            type="text"
            placeholder="Profession"
            {...register("profession")}
          />
        </LabelBlock>
      </div>

      {/* Troisième colonne */}
      <div className="grid grid-cols-1 gap-6">
        <div className="relative border border-gray-200 rounded flex flex-col h-full">
          <LabelBlock label="Informations" />
          <textarea
            {...register("info")}
            className="w-full bg-[#E4E4E4] min-h-[120px] min-w-[300px] lg:min-w-[400px] resize-none focus:outline-none flex-1 p-2"
          />
        </div>

        {companies.length > 0 && (
          <LabelBlock
            label="Société"
            error={errors.company?.message}
            className={{
              label: "after:bg-[#d8d7c3] bg-[#d8d7c3] text-black",
            }}
          >
            <Controller
              name="company"
              control={control}
              render={({ field }) => (
                <Select
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "_empty" ? "" : val);
                  }}
                  value={field.value || "_empty"}
                  className="bg-white"
                  options={[
                    { label: "Sélectionner une société", value: "_empty" },
                    ...companies.map((c) => ({
                      label: c.label,
                      value: c.value,
                    })),
                  ]}
                />
              )}
            />
          </LabelBlock>
        )}
      </div>
    </div>
  );
};

export default ClientForm;
