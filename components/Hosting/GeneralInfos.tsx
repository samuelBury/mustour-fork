"use client";
import BlockSelect from "@/components/BlockSelect";
import LabelBlock from "@/components/Form/LabelBlock";
import { Building, MapPin, Bed, Sofa, Users, Baby } from "lucide-react";
import { FieldErrors, UseFormRegister, UseFormSetValue } from "react-hook-form";
import { HostingFormData } from "@/types/hosting";
const formColor = "bg-secondary after:bg-secondary";

type GeneralInfosProps = {
  register: UseFormRegister<HostingFormData>;
  errors: FieldErrors<HostingFormData>;
  values: HostingFormData;
  setValue?: UseFormSetValue<HostingFormData>;
};

const GeneralInfos = ({
  register,
  errors,
  values,
  setValue,
}: GeneralInfosProps) => {
  return (
    <div className="grid grid-cols-[60%_40%] gap-4">
      <BlockSelect
        icon={<Building className="w-5 h-5" />}
        color="#C7B198"
        classNames={{
          title: "text-black font-bold pr-2",
          subContainer: "justify-start gap-2",
        }}
        title={`Plans de l'${values.hostingType.toLowerCase()}`}
      >
        <h3 className="text-2xl font-bold">
          Informations générales de l'hébergement
        </h3>
        <div className="flex flex-wrap gap-4">
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.numberOfRooms?.message}
            label="Nombre de chambres"
            icon={Sofa}
          >
            <input
              {...register("numberOfRooms")}
              type="number"
              className="w-full min-w-[50px] p-2 outline-none"
              placeholder="Nombre"
            />
          </LabelBlock>
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.numberOfBeds?.message}
            label="Nombre de lits"
            icon={Bed}
          >
            <input
              {...register("numberOfBeds")}
              type="number"
              className="w-full p-2 outline-none"
              placeholder="Nombre de lits"
            />
          </LabelBlock>
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.numberOfMaxPeople?.message}
            label="Nombre max de personnes"
            icon={Users}
          >
            <input
              {...register("numberOfMaxPeople")}
              type="number"
              className="w-full p-2 outline-none"
              placeholder="220"
            />
          </LabelBlock>
          <LabelBlock
            className={{
              label: formColor,
            }}
            error={errors.numberOfBabyBeds?.message}
            label="Nombre de lits bebe"
            icon={Baby}
          >
            <input
              {...register("numberOfBabyBeds")}
              type="number"
              className="w-full p-2 outline-none"
              placeholder="12"
            />
          </LabelBlock>
        </div>
      </BlockSelect>
      {/* <BlockSelect
        icon={<Building className="w-5 h-5" />}
        color="#C7B198"
        classNames={{
          title: "text-black font-bold pr-2",
          subContainer: "justify-start gap-2",
        }}
        title={`Informations`}
      >
        <div className="grid grid-cols-1 center gap-4">
          <div className="flex flex-col gap-4">
            <LabelBlock
              className={{
                label: formColor,
              }}
              error={errors.address?.message}
              label="Animaux acceptés"
              icon={MapPin}
            >
              <input
                {...register("address")}
                className="w-full p-2 outline-none"
                placeholder="Oui ou Non"
              />
            </LabelBlock>
          </div>

          <div className="flex flex-col gap-4">
            <LabelBlock
              className={{
                label: formColor,
                content: "flex gap-2",
              }}
              error={errors.category?.message}
              label="Catégorie"
              icon={Building}
            >
              <Select
                {...register("category")}
                className="w-fit p-2 bg-white border border-black-500 rounded-md outline-none"
                options={categoryOptions}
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
          </div>
        </div>
      </BlockSelect> */}
    </div>
  );
};

export default GeneralInfos;
