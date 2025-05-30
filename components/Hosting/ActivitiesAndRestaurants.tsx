"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import { HostingFormData } from "@/types/hosting";
import Activities from "./Activities";
import Restaurants from "./Restaurants";
import Salles from "./Salles";

interface ActivitiesRestaurantsAndSallesProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

const ActivitiesRestaurantsAndSalles = ({
  errors,
  setValue,
  watch,
}: ActivitiesRestaurantsAndSallesProps) => {
  return (
    <div className="flex flex-col gap-6 w-full">
      <Activities errors={errors} setValue={setValue} watch={watch} />
      <div className="flex gap-6 w-full">
        <Restaurants errors={errors} setValue={setValue} watch={watch} />
        <Salles errors={errors} setValue={setValue} watch={watch} />
      </div>
    </div>
  );
};

export default ActivitiesRestaurantsAndSalles;
