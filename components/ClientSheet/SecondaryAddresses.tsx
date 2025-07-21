"use client";

import {
  UseFormRegister,
  FieldErrors,
  Controller,
  Control,
  UseFormGetValues,
} from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { nationalities } from "@/app/constants/country";
import { ClientFormData, SecondaryAddress } from "@/types/client";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  House,
  Phone,
  Smartphone,
  Mail,
  Globe,
  MapPinHouse,
  Building2,
} from "lucide-react";
import OldPhone from "@/assets/OldPhone";
import { useCallback } from "react";
import Flag from "@/components/Flag";

interface SecondaryAddressesProps {
  register: UseFormRegister<ClientFormData>;
  errors: FieldErrors<ClientFormData>;
  onDelete?: (id: string) => void;
  secondaryAddresses: SecondaryAddress[];
  removeSecondaryAddress: (index: number) => void;
  control: Control<ClientFormData>;
  getValues: UseFormGetValues<ClientFormData>;
}

const labelClassName = "bg-lightBrown2 after:bg-lightBrown2 text-black-500";

const classNames = {
  containerOuter: "max-w-none",
};

export function SecondaryAddresses({
  register,
  errors,
  onDelete,
  secondaryAddresses,
  removeSecondaryAddress,
  getValues,
  control,
}: SecondaryAddressesProps) {
  const handleDelete = (index: number, field: any) => {
    if (field.dbId && onDelete) {
      onDelete(field.dbId);
    }
    removeSecondaryAddress(index);
  };

  const country = useCallback(
    (index: number) => {
      return getValues(`secondaryAddresses.${index}.country`);
    },
    [secondaryAddresses, control]
  );

  return (
    <div className="space-y-4">
      {secondaryAddresses.map((field, index) => {
        return (
          <div
            key={field.id}
            className="p-4 rounded-lg bg-gray-50 border border-gray-200 relative"
          >
            <button
              type="button"
              onClick={() => handleDelete(index, field)}
              className="absolute z-10 top-0 right-0 p-1 text-red-500 hover:text-red-700"
            >
              <span className="sr-only">Supprimer</span>✕
            </button>

            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-4">
                <LabelBlock
                  label="Adresse"
                  icon={House}
                  error={errors.secondaryAddresses?.[index]?.address?.message}
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    type="text"
                    placeholder="Adresse"
                    {...register(`secondaryAddresses.${index}.address`)}
                  />
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  label="Code postal"
                  icon={MapPinHouse}
                  error={
                    errors.secondaryAddresses?.[index]?.postalCode?.message
                  }
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    {...register(`secondaryAddresses.${index}.postalCode`)}
                    type="text"
                    placeholder="Code postal"
                  />
                </LabelBlock>
              </div>

              <div className="col-span-2">
                <LabelBlock
                  label="Ville"
                  icon={Building2}
                  error={errors.secondaryAddresses?.[index]?.city?.message}
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    {...register(`secondaryAddresses.${index}.city`)}
                    type="text"
                    placeholder="Ville"
                  />
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  label="Pays"
                  icon={Globe}
                  className={{
                    content: "bg-[#e4e4e4] w-full",
                    label: `after:bg-[#e4e4e4] ${labelClassName}`,
                    containerOuter: "max-w-full",
                  }}
                  error={errors.secondaryAddresses?.[index]?.country?.message}
                >
                  <Controller
                    name={`secondaryAddresses.${index}.country`}
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value as string}
                        onChange={field.onChange}
                        className="w-full bg-[#e4e4e4]"
                        options={nationalities(
                          "Selectionner un pays",
                          true
                        ).map((nationality) => ({
                          label: nationality.label,
                          value: nationality.value,
                        }))}
                      />
                    )}
                  />
                  {country(index) && <Flag country={country(index)} />}
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  label="Téléphone 2"
                  icon={Smartphone}
                  error={errors.secondaryAddresses?.[index]?.phone?.message}
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    type="phone"
                    {...register(`secondaryAddresses.${index}.phone`)}
                    placeholder="Téléphone 2"
                  />
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  error={
                    errors.secondaryAddresses?.[index]?.officePhone?.message
                  }
                  icon={<OldPhone fill="black" width={20} height={20} />}
                  label="Téléphone bureau 2"
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    type="phone"
                    placeholder="Téléphone bureau 2"
                    {...register(`secondaryAddresses.${index}.officePhone`)}
                  />
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  label="Email 2"
                  icon={Mail}
                  error={errors.secondaryAddresses?.[index]?.email?.message}
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    type="email"
                    {...register(`secondaryAddresses.${index}.email`)}
                    placeholder="Email 2"
                  />
                </LabelBlock>
              </div>

              <div className="col-span-3">
                <LabelBlock
                  label="Fax"
                  error={errors.secondaryAddresses?.[index]?.fax?.message}
                  className={{
                    ...classNames,
                    label: labelClassName,
                  }}
                >
                  <Input
                    {...register(`secondaryAddresses.${index}.fax`)}
                    placeholder="Fax"
                    type="tel"
                  />
                </LabelBlock>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
