"use client";
import { HostingFormData } from "@/types/hosting";
import BlockTitle from "../BlockTitle";
import KeyValue from "@/components/Form/KeyValue";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PlanFormData } from "@/types/hosting";
import Building from "./Building";

const HostingPlan = ({ hosting }: { hosting: HostingFormData }) => {
  const { title } = hosting;
  const {
    control,
    register,
    formState: { errors },
    watch,
  } = useForm<PlanFormData>();
  const values = watch();
  console.log("values", values);

  return (
    <div className="w-full h-full ">
      {/* à voir si besoin de ce key values */}
      {/* <KeyValue
        keyOptions={[
          {
            value: "building",
            label: "Nombre total de batiments",
            type: "number",
          },
          { value: "villa", label: "Nombre total de villas", type: "number" },
        ]}
        className={{
          select: "bg-primary w-full",
          label: "bg-primary after:bg-primary",
        }}
        buttonLabel="Ajouter une structure d’hébergement"
        name="building"
        control={control}
        register={register}
        errors={errors}
      /> */}
      <Building />
    </div>
  );
};

export default HostingPlan;
