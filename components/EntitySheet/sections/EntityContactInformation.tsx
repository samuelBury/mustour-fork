"use client";
import {
  UseFormRegister,
  FieldErrors,
  Controller,
  Control,
  FieldValues,
  Path,
  UseFormWatch,
} from "react-hook-form";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { nationalities } from "@/app/constants/country";
import Flag from "@/components/Flag";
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
import { EntityFieldConfig } from "../configs/entityFieldsConfig";

interface EntityContactInformationProps<
  TFormData extends FieldValues = FieldValues
> {
  errors: FieldErrors<TFormData>;
  register: UseFormRegister<TFormData>;
  values: TFormData;
  prefix?: string;
  index?: number;
  watch: UseFormWatch<TFormData>;
  control: Control<TFormData>;
  config: EntityFieldConfig;
}

const classNames = {
  containerOuter: "max-w-none",
};

const EntityContactInformation = <TFormData extends FieldValues = FieldValues>({
  values,
  register,
  errors,
  prefix,
  index,
  watch,
  control,
  config,
}: EntityContactInformationProps<TFormData>) => {
  const registerPrefix = <K extends Path<TFormData>>(name: K): K => {
    if (prefix) {
      if (index !== undefined) {
        return `${prefix}.${index}.${name}` as K;
      }
      return `${prefix}.${name}` as K;
    }
    return name;
  };

  const fields = config.contactFields;

  return (
    <div className="grid grid-cols-12 gap-4">
      {fields.showAddress && (
        <div className="col-span-5">
          <LabelBlock
            icon={House}
            error={errors.address?.message as string}
            label={fields.addressLabel || "Adresse"}
            className={classNames}
          >
            ouech
            <Input
              type="text"
              placeholder={fields.addressLabel || "Adresse"}
              {...register(registerPrefix("address" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showPostalCode && (
        <div className="col-span-3">
          <LabelBlock
            icon={MapPinHouse}
            error={errors.postalCode?.message as string}
            label="Code postal"
            className={classNames}
          >
            <Input
              type="text"
              placeholder="Code postal"
              {...register(registerPrefix("postalCode" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showCity && (
        <div className="col-span-2">
          <LabelBlock
            icon={Building2}
            error={errors.city?.message as string}
            label="Ville"
            className={classNames}
          >
            <Input
              type="text"
              placeholder="Ville"
              {...register(registerPrefix("city" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showCountry && (
        <div className="col-span-3">
          <LabelBlock
            icon={Globe}
            label="Pays"
            error={errors.country?.message as string}
            className={{
              content: "bg-[#e4e4e4] w-full",
              label: "after:bg-[#e4e4e4]",
              containerOuter: "max-w-full",
            }}
          >
            <Controller
              name={registerPrefix("country" as Path<TFormData>)}
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value as string}
                  onChange={field.onChange}
                  className="w-full bg-[#e4e4e4]"
                  options={nationalities("Selectionner un pays", true).map(
                    (nat) => ({
                      label: nat.label,
                      value: nat.value,
                    })
                  )}
                />
              )}
            />
            {values.country && <Flag country={values.country as string} />}
          </LabelBlock>
        </div>
      )}

      {fields.showMobile && (
        <div className="col-span-3">
          <LabelBlock
            icon={fields.showMobile ? Smartphone : Phone}
            error={errors.phone?.message as string}
            label={fields.phoneLabel || "Téléphone"}
            className={classNames}
          >
            <Input
              type="phone"
              placeholder={fields.phoneLabel || "Téléphone"}
              {...register(registerPrefix("phone" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showHomePhone && (
        <div className="col-span-3">
          <LabelBlock
            icon={Phone}
            error={errors.homePhone?.message as string}
            label="Téléphone domicile"
            className={classNames}
          >
            <Input
              type="phone"
              placeholder="Téléphone domicile"
              {...register(registerPrefix("homePhone" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showOfficePhone && (
        <div className="col-span-3">
          <LabelBlock
            icon={<OldPhone fill="white" width={20} height={20} />}
            error={errors.officePhone?.message as string}
            label="Téléphone bureau"
            className={classNames}
          >
            <Input
              type="phone"
              placeholder="Téléphone bureau"
              {...register(registerPrefix("officePhone" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showFax && (
        <div className="col-span-3">
          <LabelBlock
            icon={Phone}
            error={errors.fax?.message as string}
            label="Fax"
            className={classNames}
          >
            <Input
              type="phone"
              placeholder="Fax"
              {...register(registerPrefix("fax" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showEmail && (
        <div className="col-span-3">
          <LabelBlock
            icon={Mail}
            error={errors.email?.message as string}
            label={fields.emailLabel || "Email"}
            className={classNames}
          >
            <Input
              type="email"
              placeholder={fields.emailLabel || "Email"}
              {...register(registerPrefix("email" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}

      {fields.showWebsite && (
        <div className="col-span-3">
          <LabelBlock
            icon={Globe}
            error={errors.website?.message as string}
            label="Site web"
            className={classNames}
          >
            <Input
              type="url"
              placeholder="https://example.com"
              {...register(registerPrefix("website" as Path<TFormData>))}
            />
          </LabelBlock>
        </div>
      )}
    </div>
  );
};

export default EntityContactInformation;
