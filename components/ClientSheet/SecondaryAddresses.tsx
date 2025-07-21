"use client";

import {
  UseFormRegister,
  FieldErrors,
  Controller,
  Control,
} from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { nationalities } from "@/app/constants/country";
import { ClientFormData, SecondaryAddress } from "@/types/client";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  House,
  Phone,
  Mail,
  Globe,
  MapPinHouse,
  Building2,
} from "lucide-react";
import OldPhone from "@/assets/OldPhone";

interface SecondaryAddressesProps {
  register: UseFormRegister<ClientFormData>;
  errors: FieldErrors<ClientFormData>;
  onDelete?: (id: string) => void;
  secondaryAddresses: SecondaryAddress[];
  removeSecondaryAddress: (index: number) => void;
  control: Control<ClientFormData>;
}

const labelClassName = "bg-lightBrown2 after:bg-lightBrown2 text-black-500";

export function SecondaryAddresses({
  register,
  errors,
  onDelete,
  secondaryAddresses,
  removeSecondaryAddress,
  control,
}: SecondaryAddressesProps) {
  const handleDelete = (index: number, field: any) => {
    if (field.dbId && onDelete) {
      onDelete(field.dbId);
    }
    removeSecondaryAddress(index);
  };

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
              className="absolute z-10 top-2 right-2 p-1 text-red-500 hover:text-red-700"
            >
              <span className="sr-only">Supprimer</span>✕
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <LabelBlock
                label="Adresse"
                icon={House}
                error={errors.secondaryAddresses?.[index]?.address?.message}
                className={{
                  label: labelClassName,
                }}
              >
                <Input
                  type="text"
                  placeholder="Adresse"
                  {...register(`secondaryAddresses.${index}.address`)}
                />
              </LabelBlock>

              <LabelBlock
                label="Code postal"
                icon={MapPinHouse}
                error={errors.secondaryAddresses?.[index]?.postalCode?.message}
                className={{
                  label: labelClassName,
                }}
              >
                <Input
                  {...register(`secondaryAddresses.${index}.postalCode`)}
                  type="text"
                  placeholder="Code postal"
                />
              </LabelBlock>

              <LabelBlock
                label="Ville"
                icon={Building2}
                error={errors.secondaryAddresses?.[index]?.city?.message}
                className={{
                  label: labelClassName,
                }}
              >
                <Input
                  {...register(`secondaryAddresses.${index}.city`)}
                  type="text"
                  placeholder="Ville"
                />
              </LabelBlock>

              <LabelBlock
                label="Pays"
                icon={Globe}
                className={{
                  content: "bg-[#e4e4e4]",
                  label: labelClassName,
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
                      options={nationalities("Selectionner un pays").map(
                        (nationality) => ({
                          label: nationality.label,
                          value: nationality.value,
                        })
                      )}
                    />
                  )}
                />
              </LabelBlock>

              <LabelBlock
                label="Téléphone 2"
                icon={Phone}
                error={errors.secondaryAddresses?.[index]?.phone?.message}
                className={{
                  label: labelClassName,
                }}
              >
                <Input
                  type="tel"
                  {...register(`secondaryAddresses.${index}.phone`)}
                  placeholder="Téléphone 2"
                />
              </LabelBlock>

              <div className="flex-1 min-w-[250px]">
                <LabelBlock
                  error={errors.officePhone?.message}
                  icon={<OldPhone fill="black" width={20} height={20} />}
                  label="Téléphone bureau 2"
                  className={{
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

              <LabelBlock
                label="Email 2"
                icon={Mail}
                error={errors.secondaryAddresses?.[index]?.email?.message}
                className={{
                  label: labelClassName,
                }}
              >
                <Input
                  type="email"
                  {...register(`secondaryAddresses.${index}.email`)}
                  placeholder="Email 2"
                />
              </LabelBlock>

              <LabelBlock
                label="Fax"
                error={errors.secondaryAddresses?.[index]?.fax?.message}
                className={{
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
        );
      })}
    </div>
  );
}
