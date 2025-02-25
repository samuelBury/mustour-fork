"use client";
import { useState } from "react";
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
import { FieldErrors, UseFormRegister } from "react-hook-form";
import { HebergementFormData } from "@/types/hosting";

const formColor = "bg-secondary after:bg-secondary";

type GlobalInfoProps = {
  register: UseFormRegister<HebergementFormData>;
  errors: FieldErrors<HebergementFormData>;
};

const GlobalInfo = ({ register, errors }: GlobalInfoProps) => {
  const [selectedHotel, setSelectedHotel] = useState("hotel");

  const hotelOptions = [
    { label: "Hotel ", value: "hotel" },
    { label: "Hotel resort", value: "resort" },
    { label: "Village vacances", value: "village" },
  ];

  return (
    <BlockSelect
      icon={<Building className="w-5 h-5" />}
      color="#C7B198"
      rightElement={
        <>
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
              placeholder="Laurent Habib"
            />
          </LabelBlock>
        </>
      }
      classNames={{
        title: "text-black font-bold",
        subContainer: "justify-start",
      }}
      selectOptions={hotelOptions}
      selectedValue={selectedHotel}
      onSelectChange={setSelectedHotel}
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
            <input
              {...register("address")}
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
              className="w-full p-2 outline-none"
              placeholder="+30 28 410 6600"
            />
          </LabelBlock>
        </div>

        <div className="flex flex-col gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.category?.message}
            label="Catégorie"
            icon={Building}
          >
            <Select
              {...register("category")}
              className="w-full p-2 outline-none"
              options={hotelOptions}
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
            className={{
              label: formColor,
            }}
            label="Pays"
            error={errors.country?.message}
            icon={Globe}
          >
            <input
              {...register("country")}
              className="w-full p-2 outline-none"
              placeholder="Grèce"
            />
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
            }}
            label="Interlocuteur"
            error={errors.contact?.message}
            icon={User}
          >
            <select
              {...register("contact")}
              className="w-full p-2 outline-none"
            >
              <option value="Directeur">Directeur</option>
              <option value="Manager">Manager</option>
            </select>
          </LabelBlock>

          <LabelBlock
            className={{
              label: formColor,
            }}
            label="Taux change"
            error={errors.exchangeRate?.message}
            icon={Euro}
          >
            <div className="flex items-center">
              <input
                {...register("exchangeRate")}
                type="number"
                step="0.01"
                className="w-20 p-2 outline-none border-r"
                placeholder="1.00"
              />
              <span className="px-2">EURO €</span>
            </div>
          </LabelBlock>
        </div>
      </div>
    </BlockSelect>
  );
};

export default GlobalInfo;
