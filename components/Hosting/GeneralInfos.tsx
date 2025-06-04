"use client";
import BlockSelect from "@/components/BlockSelect";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  Building,
  Bed,
  Sofa,
  Users,
  Baby,
  MapPin,
  Settings,
} from "lucide-react";
import {
  FieldErrors,
  UseFormRegister,
  Control,
  useFieldArray,
} from "react-hook-form";
import { HostingFormData } from "@/types/hosting";
import KeyValue from "@/components/Form/KeyValue";
import DistanceTimeField from "@/components/Form/DistanceTimeField";
import AddressMap from "@/components/AddressMap";
import { useHostingContext } from "@/contexts/hostingContext";
import useSWR from "swr";
import Link from "next/link";
import Input from "@/components/Form/Input";
import Image from "next/image";
const formColor = "bg-secondary after:bg-secondary";

type GeneralInfosProps = {
  register: UseFormRegister<HostingFormData>;
  errors: FieldErrors<HostingFormData>;
  values: HostingFormData;
  control: Control<HostingFormData>;
  keyOptions?: Array<{ value: string; label: string }>;
};

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const GeneralInfos = ({
  register,
  errors,
  values,
  control,
}: // keyOptions,
GeneralInfosProps) => {
  const { latitude, longitude } = useHostingContext();
  const displayMap =
    (values.latitude && values.longitude) || (latitude && longitude);

  const { data: keyOptionsData } = useSWR(
    "/api/settings/various-infos-hosting",
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  const methods = useFieldArray({
    control,
    name: "distances",
  });

  const keyOptions = keyOptionsData?.keys || [];

  return (
    <div className="grid grid-cols-[60%_40%] gap-4">
      <div className="space-y-4">
        <BlockSelect
          icon={<Building className="w-5 h-5" />}
          color="#C7B198"
          classNames={{
            title: "text-black font-bold pr-2",
            subContainer: "justify-start gap-2",
            container: "p-0",
            content: " bg-[#F0ECE3] rounded-lg",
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
              <Input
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
              <Input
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
              <Input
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
              <Input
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
            content: "bg-[#F0ECE3] rounded-lg",
          }}
          rightElement={
            <Image
              onClick={() =>
                methods.append({
                  place: "",
                  distance: "",
                  hours: "00",
                  minutes: "00",
                })
              }
              src="/svgs/icons/plus.svg"
              alt="plus"
              width={48}
              height={48}
              className="cursor-pointer"
            />
          }
          title="Distances"
        >
          <DistanceTimeField
            register={register}
            name="distances"
            errors={errors}
            hideAddButton={true}
            selectedCountry={values.country}
            className={{
              container: "w-full",
              content: "bg-white",
            }}
            methods={methods}
            values={values}
          />
        </BlockSelect>
      </div>
      <div className="space-y-4">
        <BlockSelect
          icon={<MapPin className="w-5 h-5" />}
          color="#C7B198"
          classNames={{
            title: "text-black font-bold pr-2",
            subContainer: "justify-start gap-2",
            content: "bg-[#F0ECE3] rounded-lg",
          }}
          title="Localisation"
        >
          <div className="grid grid-cols-1 gap-4">
            {displayMap && (
              <AddressMap
                lat={latitude || values.latitude}
                lng={longitude || values.longitude}
                className="w-full h-40"
              />
            )}
          </div>
        </BlockSelect>
        <BlockSelect
          icon={<Building className="w-5 h-5" />}
          color="#C7B198"
          classNames={{
            title: "text-black font-bold pr-2",
            subContainer: "justify-start gap-2",
            content: "bg-[#F0ECE3] rounded-lg",
          }}
          rightElement={
            <Link href="/admin/various-infos-hosting" target="_blank">
              <Settings className="w-5 h-5" />
            </Link>
          }
          title="Informations diverses"
        >
          <div className="grid grid-cols-1 center gap-4">
            <KeyValue
              register={register}
              control={control}
              name="variousInfos"
              errors={errors}
              keyOptions={keyOptions.map((option) => ({
                value: option.key,
                label: option.key,
              }))}
              className={{
                label: `${formColor}`,
                select: `${formColor}`,
              }}
            />
          </div>
        </BlockSelect>
      </div>
    </div>
  );
};

export default GeneralInfos;
