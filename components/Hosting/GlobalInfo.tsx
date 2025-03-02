"use client";
import BlockSelect from "@/components/BlockSelect";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  Building,
  MapPin,
  Phone,
  Globe,
  User,
  Euro,
  BriefcaseBusiness,
} from "lucide-react";
import Select from "@/components/Form/Select";
import { FieldErrors, UseFormRegister, UseFormSetValue } from "react-hook-form";
import { HostingFormData, HostingType } from "@/types/hosting";
import { useLocationContext } from "@/contexts/hostingContext";
import { nationalities } from "@/app/constants/country";
import Flag from "@/components/Flag";
import {
  typeOfPlaceOptions,
  exchangeRateOptions,
  contactOptions,
  hostingTypeSelectOptions,
  starsOptions,
} from "@/app/constants/hosting";
import GoogleAddressAutocomplete from "@/components/GoogleAddressAutocomplete";

const formColor = "bg-secondary after:bg-secondary";

type GlobalInfoProps = {
  register: UseFormRegister<HostingFormData>;
  errors: FieldErrors<HostingFormData>;
  values: HostingFormData;
  setValue?: UseFormSetValue<HostingFormData>;
};

const GlobalInfo = ({
  register,
  errors,
  values,
  setValue,
}: GlobalInfoProps) => {
  const { setLatitude, setLongitude } = useLocationContext();
  const onSelectedHostingType = (value: string) => {
    if (setValue) {
      setValue("hostingType", value as HostingType, { shouldValidate: true });
    }
  };

  const handleAddressSelect = (address: {
    fullAddress: string;
    lat: number;
    lng: number;
    postalCode: string;
    city: string;
    country: string;
    streetAddress: string;
  }) => {
    setValue("address", address.streetAddress, { shouldValidate: true });
    setValue("postalCode", address.postalCode, { shouldValidate: true });
    setValue("city", address.city, { shouldValidate: true });
    setValue("latitude", address.lat, { shouldValidate: true });
    setValue("longitude", address.lng, { shouldValidate: true });
    setLatitude(address.lat);
    setLongitude(address.lng);
  };

  return (
    <BlockSelect
      icon={<Building className="w-5 h-5" />}
      color="#C7B198"
      rightElement={
        <div className="flex gap-2 border border-black-500 rounded-md">
          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Responsable"
            error={errors.responsible?.message}
            icon={User}
          >
            <input
              {...register("responsible")}
              className="w-full p-2 outline-none"
              placeholder="Laurent Blanc"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
              content: "bg-[#e4e4e4]",
            }}
            label="Interlocuteur"
            error={errors.contact?.message}
            icon={User}
          >
            <Select
              {...register("contact")}
              className="w-full p-2 outline-none"
              options={contactOptions}
            />
          </LabelBlock>
        </div>
      }
      classNames={{
        title: "text-black font-bold",
        subContainer: "justify-start gap-2",
      }}
      selectOptions={hostingTypeSelectOptions}
      selectedValue={values.hostingType}
      onSelectChange={onSelectedHostingType}
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="flex flex-col gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.title?.message}
            label="Nom Hébergement"
            icon={Building}
          >
            <input
              {...register("title")}
              className="w-full p-2 outline-none"
              placeholder="RADISSON BLU MILATOS"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.address?.message}
            label="Adresse"
            icon={MapPin}
          >
            <GoogleAddressAutocomplete
              onAddressSelected={handleAddressSelect}
              defaultValue={values.address || ""}
              className="w-full p-2 outline-none"
              placeholder="Milatos Lasithiou"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Code Postal"
            error={errors.postalCode?.message}
            icon={MapPin}
          >
            <input
              {...register("postalCode")}
              className="w-full p-2 outline-none"
              placeholder="72400"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Téléphone 1"
            error={errors.phone1?.message}
            icon={Phone}
          >
            <input
              {...register("phone1")}
              type="phone"
              className="w-full p-2 outline-none"
              placeholder="+30 28 410 6600"
            />
          </LabelBlock>
        </div>

        <div className="flex flex-col gap-4">
          <LabelBlock
            className={{
              label: formColor,
              content: "flex gap-2",
            }}
            error={errors.stars?.message}
            label="Catégorie"
            icon={Building}
          >
            <Select
              {...register("stars")}
              value={starsOptions[3].value}
              className="w-fit p-2 bg-white border border-black-500 rounded-md outline-none"
              options={starsOptions}
            />
            <Select
              {...register("typeOfPlace")}
              className="w-fit p-2 bg-white border-black border border-black-500 rounded-md outline-none"
              options={typeOfPlaceOptions}
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.city?.message}
            label="Ville"
            icon={Building}
          >
            <input
              {...register("city")}
              className="w-full p-2 outline-none"
              placeholder="Milatos"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.region?.message}
            label="Région"
            icon={MapPin}
          >
            <input
              {...register("region")}
              className="w-full p-2 outline-none"
              placeholder="Crète"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Téléphone 2"
            error={errors.phone2?.message}
            icon={Phone}
          >
            <input
              {...register("phone2")}
              className="w-full p-2 outline-none"
              placeholder="+30 28 410 6552"
            />
          </LabelBlock>
        </div>

        <div className="flex flex-col gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Société"
            error={errors.company?.message}
            icon={BriefcaseBusiness}
          >
            <input
              {...register("company")}
              className="w-full p-2 outline-none"
              placeholder="MUST TRAVEL"
            />
          </LabelBlock>

          <LabelBlock
            icon={Globe}
            label="Pays"
            className={{
              label: formColor,
              content: "bg-[#e4e4e4]",
            }}
            error={errors.country?.message}
          >
            <Select
              {...register("country")}
              options={nationalities("Selectionner un pays", true).map(
                (nationality) => ({
                  label: nationality.label,
                  value: nationality.value,
                })
              )}
            />
            {values.country && <Flag country={values.country} />}
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Fax"
            error={errors.fax?.message}
            icon={Phone}
          >
            <input
              {...register("fax")}
              className="w-full p-2 outline-none"
              placeholder="+30 28 410 6501"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Site Web"
            error={errors.website?.message}
            icon={Globe}
          >
            <input
              {...register("website")}
              className="w-full p-2 outline-none"
              placeholder="www.radissonblumilatos.com"
            />
          </LabelBlock>
        </div>

        <div className="flex flex-col gap-4">
          <LabelBlock
            className={{
              label: formColor,
              content: "bg-[#e4e4e4]",
            }}
            label="Taux change"
            error={errors.exchangeRate?.message}
            icon={Euro}
          >
            <Select
              {...register("exchangeRate")}
              className="w-full p-2 outline-none"
              options={exchangeRateOptions}
            />
          </LabelBlock>
        </div>
      </div>
    </BlockSelect>
  );
};

export default GlobalInfo;
