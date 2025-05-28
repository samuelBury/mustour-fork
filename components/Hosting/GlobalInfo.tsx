"use client";
import LabelBlock from "@/components/Form/LabelBlock";
import { Icon } from "@iconify/react";

import {
  Building,
  MapPin,
  Phone,
  Globe,
  Euro,
  BriefcaseBusiness,
} from "lucide-react";
import Select from "@/components/Form/Select";
import {
  Control,
  Controller,
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
} from "react-hook-form";
import { HostingFormData, AddressData } from "@/types/hosting";
import { useHostingContext } from "@/contexts/hostingContext";
import { nationalities } from "@/app/constants/country";
import Flag from "@/components/Flag";
import {
  typeOfPlaceOptions,
  exchangeRateOptions,
  starsOptions,
} from "@/app/constants/hosting";

import GoogleAutocompletCustom from "@/components/GoogleAutocompletCustom";
import Input from "@/components/Form/Input";
const formColor = "bg-secondary after:bg-secondary";

type GlobalInfoProps = {
  register: UseFormRegister<HostingFormData>;
  errors: FieldErrors<HostingFormData>;
  values: HostingFormData;
  setValue?: UseFormSetValue<HostingFormData>;
  control: Control<HostingFormData>;
};

const GlobalInfo = ({
  register,
  errors,
  values,
  setValue,
  control,
}: GlobalInfoProps) => {
  const { setLatitude, setLongitude } = useHostingContext();

  const handleAddressSelectedEstablishment = (address: AddressData) => {
    setValue("address", address.streetAddress, { shouldValidate: true });
    setValue("postalCode", address.postalCode, { shouldValidate: true });
    setValue("city", address.city, { shouldValidate: true });
    setValue("latitude", address.lat, { shouldValidate: true });
    setValue("longitude", address.lng, { shouldValidate: true });
    setValue("title", address.establishmentName, { shouldValidate: true });
    setValue("region", address.region, { shouldValidate: true });
    setLatitude(address.lat);
    setLongitude(address.lng);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="flex flex-col gap-4">
        <div className="md:col-span-3">
          <LabelBlock
            className={{
              label: formColor,
              containerOuter: "w-full max-w-none",
            }}
            error={errors.title?.message}
            label="Nom Hébergement"
            icon={Building}
          >
            <GoogleAutocompletCustom
              onAddressSelected={handleAddressSelectedEstablishment}
              searchMode="establishment"
              selectedCountry={values.country}
              className="border p-2 rounded w-full"
              defaultValue={values.title}
              disabled
              placeholder="Recherchez un restaurant, un hôtel, une entreprise..."
            />
          </LabelBlock>
        </div>

        <div className="md:col-span-3">
          <LabelBlock
            className={{
              label: formColor,
              containerOuter: "w-full max-w-none",
            }}
            error={errors.address?.message}
            label="Adresse"
            icon={MapPin}
          >
            <Input
              {...register("address")}
              type="text"
              className="w-full p-2 outline-none"
              placeholder="21 rue de la paix"
            />
          </LabelBlock>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.region?.message}
            label="Région"
            icon={MapPin}
          >
            <Input
              {...register("region")}
              type="text"
              className="w-full p-2 outline-none"
              placeholder="Crète"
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
            <Controller
              name="country"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  options={nationalities("Selectionner un pays", true).map(
                    (nationality) => ({
                      label: nationality.label,
                      value: nationality.value,
                    })
                  )}
                />
              )}
            />
            {values.country && <Flag country={values.country} />}
          </LabelBlock>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Fax"
            error={errors.fax?.message}
            icon={Phone}
          >
            <Input
              {...register("fax")}
              type="phone"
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
            <Input
              {...register("website")}
              type="text"
              className="w-full p-2 outline-none"
              placeholder="www.radissonblumilatos.com"
            />
          </LabelBlock>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <LabelBlock
          className={{
            label: formColor,
            content: "flex gap-2",
            containerOuter: "w-full max-w-none",
          }}
          error={errors.stars?.message}
          label="Catégorie"
          icon={Building}
        >
          <Controller
            name="stars"
            control={control}
            render={({ field }) => (
              <Select
                className="w-full p-2 bg-white border border-black-500 rounded-md outline-none"
                options={starsOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            name="typeOfPlace"
            control={control}
            render={({ field }) => (
              <Select
                className="w-full p-2 bg-white border-black border border-black-500 rounded-md outline-none"
                options={typeOfPlaceOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </LabelBlock>

        <LabelBlock
          className={{
            label: formColor,
            containerOuter: "w-full max-w-none",
          }}
          error={errors.city?.message}
          label="Ville"
          icon={Building}
        >
          <Input
            {...register("city")}
            type="text"
            className="w-full p-2 outline-none"
            placeholder="Milatos"
          />
        </LabelBlock>

        <LabelBlock
          className={{
            label: formColor,
            containerOuter: "w-full max-w-none",
          }}
          label="Téléphone 2"
          error={errors.phone2?.message}
          icon={Phone}
        >
          <Input
            {...register("phone2")}
            type="phone"
            className="w-full p-2 outline-none"
            placeholder="+30 28 410 6552"
          />
        </LabelBlock>
        <LabelBlock
          className={{
            label: formColor,
            content: "bg-[#e4e4e4]",
          }}
          label="Taux change"
          error={errors.exchangeRate?.message}
          icon={Euro}
        >
          <Controller
            name="exchangeRate"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                className="w-full p-2 outline-none"
                options={exchangeRateOptions}
              />
            )}
          />
        </LabelBlock>
      </div>

      <div className="flex flex-col gap-4">
        <LabelBlock
          className={{
            label: formColor,
            containerOuter: "w-full max-w-none",
          }}
          label="Société"
          error={errors.company?.message}
          icon={BriefcaseBusiness}
        >
          <Input
            {...register("company")}
            type="text"
            className="w-full p-2 outline-none"
            placeholder="MUST TRAVEL"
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
          <Input
            {...register("postalCode")}
            type="text"
            className="w-full p-2 outline-none"
            placeholder="72400"
          />
        </LabelBlock>

        <LabelBlock
          className={{
            label: formColor,
            containerOuter: "w-full max-w-none",
          }}
          label="Téléphone 1"
          error={errors.phone1?.message}
          icon={Phone}
        >
          <Input
            {...register("phone1")}
            type="phone"
            className="w-full p-2 outline-none"
            placeholder="+30 28 410 6600"
          />
        </LabelBlock>
        <LabelBlock
          className={{
            label: formColor,
            content: "flex items-center",
          }}
          label="Parking"
          error={errors.parking?.message}
          icon={<Icon icon="mdi:parking" className="w-4 h-4" />}
        >
          <div className="relative inline-block w-10 h-6 ml-2">
            <input
              type="checkbox"
              {...register("parking")}
              className="opacity-0 w-0 h-0 peer absolute"
              id="parking-toggle"
            />
            <label
              htmlFor="parking-toggle"
              className="block absolute cursor-pointer top-0 left-0 right-0 bottom-0 bg-gray-300 rounded-full transition-all duration-300 before:content-[''] before:absolute before:h-4 before:w-4 before:left-1 before:bottom-1 before:bg-white before:rounded-full before:transition-all before:duration-300 peer-checked:bg-blue-500 peer-checked:before:translate-x-4"
            ></label>
          </div>
        </LabelBlock>
      </div>
    </div>
  );
};

export default GlobalInfo;
