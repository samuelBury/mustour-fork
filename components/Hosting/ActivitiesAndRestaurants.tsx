"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import { HostingFormData } from "@/types/hosting";
import Activities from "./Activities";
import Restaurants from "./Restaurants";

interface ActivitiesAndRestaurantsProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

const ActivitiesAndRestaurants = ({
  errors,
  setValue,
  watch,
}: ActivitiesAndRestaurantsProps) => {
  return (
    <div className="flex gap-6 w-full">
      <Activities errors={errors} setValue={setValue} watch={watch} />
      <Restaurants errors={errors} setValue={setValue} watch={watch} />
    </div>
  );
};

export default ActivitiesAndRestaurants;
