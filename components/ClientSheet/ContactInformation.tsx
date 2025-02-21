import { UseFormRegister, FieldErrors } from "react-hook-form";
import { ClientFormData } from "@/types/client";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "../Form/Input";
import Select from "../Form/Select";
import { nationalities } from "@/app/constants/client";
import Flag from "../Flag";
import {
  House,
  Phone,
  Smartphone,
  Building2,
  Mail,
  MapPinHouse,
  Globe,
} from "lucide-react";

import OldPhone from "@/assets/OldPhone.jsx";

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

  console.log("OldPhone", typeof OldPhone);

  return (
    <>
      <div className="flex-1 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={House}
            error={errors.address?.message}
            label="Adresse"
          >
            <Input
              type="text"
              placeholder="Adresse"
              {...register(registerPrefix("address") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>

        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={MapPinHouse}
            error={errors.postalCode?.message}
            label="Code postal"
          >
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
          <LabelBlock
            icon={Building2}
            error={errors.city?.message}
            label="Ville"
          >
            <Input
              type="text"
              placeholder="Ville"
              {...register(registerPrefix("city") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={Globe}
            label="Pays"
            error={errors.country?.message}
            className={{
              content: "bg-[#e4e4e4]",
            }}
          >
            <Select
              {...register(registerPrefix("country") as keyof ClientFormData)}
              options={nationalities("Selectionner un pays").map(
                (nationality) => ({
                  label: nationality.label,
                  value: nationality.value,
                })
              )}
            />
            {values.country && <Flag country={values.country} />}
          </LabelBlock>
        </div>
      </div>
      <div className="flex-1 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={Smartphone}
            error={errors.phone?.message}
            label="Téléphone"
          >
            <Input
              type="phone"
              placeholder="Téléphone"
              {...register(registerPrefix("phone") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>

        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={Phone}
            error={errors.homePhone?.message}
            label="Téléphone domicile"
          >
            <Input
              type="phone"
              placeholder="Téléphone domicile"
              {...register(registerPrefix("homePhone") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock
            icon={<OldPhone fill="white" width={20} height={20} />}
            error={errors.officePhone?.message}
            label="Téléphone bureau"
          >
            <Input
              type="phone"
              placeholder="Téléphone bureau"
              {...register(
                registerPrefix("officePhone") as keyof ClientFormData
              )}
            />
          </LabelBlock>
        </div>
        <div className="flex-1 min-w-[250px]">
          <LabelBlock icon={Mail} error={errors.email?.message} label="Email">
            <Input
              type="email"
              placeholder="Email"
              {...register(registerPrefix("email") as keyof ClientFormData)}
            />
          </LabelBlock>
        </div>
      </div>
    </>
  );
};

export default ContactInformation;
