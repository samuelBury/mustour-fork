"use client";
import BlockSelect from "@/components/BlockSelect";
import LabelBlock from "@/components/Form/LabelBlock";
import { Building, MapPin, Bed, Sofa, Users, Baby } from "lucide-react";
import {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  Control,
  useFieldArray,
} from "react-hook-form";
import { HostingFormData } from "@/types/hosting";
import KeyValue from "@/components/Form/KeyValue";

const formColor = "bg-secondary after:bg-secondary";

type GeneralInfosProps = {
  register: UseFormRegister<HostingFormData>;
  errors: FieldErrors<HostingFormData>;
  values: HostingFormData;
  setValue?: UseFormSetValue<HostingFormData>;
  control: Control<HostingFormData>;
};

const GeneralInfos = ({
  register,
  errors,
  values,
  setValue,
  control,
}: GeneralInfosProps) => {
  const { remove, append } = useFieldArray({
    control,
    name: "keyValues",
  });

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
      <BlockSelect
        icon={<Building className="w-5 h-5" />}
        color="#C7B198"
        classNames={{
          title: "text-black font-bold pr-2",
          subContainer: "justify-start gap-2",
        }}
        title={`Informations`}
      >
        ouech
      </BlockSelect>
      <BlockSelect
        icon={<Building className="w-5 h-5" />}
        color="#C7B198"
        classNames={{
          title: "text-black font-bold pr-2",
          subContainer: "justify-start gap-2",
        }}
        title="Informations diverses"
      >
        <div className="grid grid-cols-1 center gap-4">
          <KeyValue
            register={register}
            control={control}
            name="keyValues"
            errors={errors}
            keyOptions={[
              { value: "Animaux autorisés", label: "Animaux autorisés" },
              {
                value: "Animaux non autorisés",
                label: "Animaux non autorisés",
              },
            ]}
            className={{
              label: `${formColor}`,
              select: `${formColor}`,
            }}
          />
        </div>
      </BlockSelect>
    </div>
  );
};

export default GeneralInfos;
