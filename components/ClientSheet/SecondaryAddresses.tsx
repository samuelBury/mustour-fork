"use client";

import {
  useFieldArray,
  UseFormRegister,
  Control,
  FieldErrors,
} from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { nationalities } from "@/app/constants/client";
import { ClientFormData } from "@/types/client";
import LabelBlock from "./LabelBlock";
import Button from "@/components/Button";

interface SecondaryAddressesProps {
  register: UseFormRegister<ClientFormData>;
  control: Control<ClientFormData>;
  errors: FieldErrors<ClientFormData>;
  onDelete?: (id: string) => void;
}

export function SecondaryAddresses({
  register,
  control,
  errors,
  onDelete,
}: SecondaryAddressesProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "secondaryAddresses",
  });

  const handleDelete = (index: number, field: any) => {
    if (field.dbId && onDelete) {
      onDelete(field.dbId);
    }
    remove(index);
  };

  const handleAdd = () => {
    append({
      address: "",
      postalCode: "",
      city: "",
      country: "",
      phone: "",
      email: "",
      fax: "",
    });
  };

  return (
    <div className="space-y-4">
      {fields.map((field, index) => {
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
                error={errors.secondaryAddresses?.[index]?.address?.message}
              >
                <Input
                  type="text"
                  placeholder="Adresse"
                  {...register(`secondaryAddresses.${index}.address`)}
                />
              </LabelBlock>

              <LabelBlock
                label="Code postal"
                error={errors.secondaryAddresses?.[index]?.postalCode?.message}
              >
                <Input
                  {...register(`secondaryAddresses.${index}.postalCode`)}
                  type="text"
                  placeholder="Code postal"
                />
              </LabelBlock>

              <LabelBlock
                label="Ville"
                error={errors.secondaryAddresses?.[index]?.city?.message}
              >
                <Input
                  {...register(`secondaryAddresses.${index}.city`)}
                  type="text"
                  placeholder="Ville"
                />
              </LabelBlock>

              <LabelBlock
                label="Pays"
                className={{
                  content: "bg-[#e4e4e4]",
                }}
                error={errors.secondaryAddresses?.[index]?.country?.message}
              >
                <Select
                  {...register(`secondaryAddresses.${index}.country`)}
                  options={nationalities("Selectionner un pays").map(
                    (nationality) => ({
                      label: nationality.label,
                      value: nationality.value,
                    })
                  )}
                />
              </LabelBlock>

              <LabelBlock
                label="Téléphone 2"
                error={errors.secondaryAddresses?.[index]?.phone?.message}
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
                  label="Téléphone bureau 2"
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
                error={errors.secondaryAddresses?.[index]?.email?.message}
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

      <div className="flex items-center justify-between">
        <Button type="button" variant="primary" size="md" onClick={handleAdd}>
          Ajouter une adresse
        </Button>
      </div>
    </div>
  );
}
