import { UseFormRegister, FieldErrors } from "react-hook-form";
import { ClientFormData } from "@/types/client";
import LabelBlock from "./LabelBlock";
import Input from "../Form/Input";
import Select from "../Form/Select";
import { nationalities } from "@/app/constants/client";

interface ContactInformationProps {
  errors: FieldErrors<ClientFormData>;
  register: UseFormRegister<ClientFormData>;
  values: ClientFormData;
  prefix?: "secondaryAddresses" | "linkedClients";
  index?: number;
}

const ContactInformation = ({
  values,
  register,
  errors,
  prefix,
  index,
}: ContactInformationProps) => {
  const registerPrefix = (name: keyof ClientFormData): string => {
    if (prefix) {
      return `${prefix}.${index}.${name}`;
    }
    return name;
  };
  return (
    <>
      <div className="flex-1 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.address?.message} label="Adresse">
            <Input
              type="text"
              placeholder="Adresse"
              {...register(registerPrefix("address") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>

        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.postalCode?.message} label="Code postal">
            <Input
              type="text"
              placeholder="Code postal"
              {...register(
                registerPrefix("postalCode") as keyof ClientFormData
              )}
            />
          </LabelBlock>
        </div>

        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.city?.message} label="Ville">
            <Input
              type="text"
              placeholder="Ville"
              {...register(registerPrefix("city") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            label="Pays"
            error={errors.country?.message}
            className={{
              content: "bg-[#e4e4e4]",
            }}
          >
            <Select
              {...register(registerPrefix("country") as keyof ClientFormData)}
              options={nationalities.map((nationality) => ({
                label: nationality.label,
                value: nationality.value,
              }))}
            />
            {values.country && (
              <span className="text-xl">
                {nationalities.find((n) => n.value === values.country)?.flag}
              </span>
            )}
          </LabelBlock>
        </div>
      </div>
      <div className="flex-1 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.phone?.message} label="Téléphone">
            <Input
              type="phone"
              placeholder="Téléphone"
              {...register(registerPrefix("phone") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.email?.message} label="Email">
            <Input
              type="email"
              placeholder="Email"
              {...register(registerPrefix("email") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock error={errors.fax?.message} label="Fax">
            <Input
              type="text"
              placeholder="Fax"
              {...register(registerPrefix("fax") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
      </div>
    </>
  );
};

export default ContactInformation;
