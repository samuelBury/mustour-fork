"use client";

import Image from "next/image";
import { FormProvider } from "react-hook-form";
import TripInfoSection from "./TripInfoSection";
import { useTrip } from "@/hooks/useTrip";
import Button from "@/components/Button";

export default function Trip() {
  const { onSubmit, ...methods } = useTrip();

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full h-96">
        <Image
          src="/images/trip.jpg"
          alt="autobus"
          fill
          className="object-cover"
          priority
        />
      </div>

      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-6">
          <TripInfoSection />

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={methods.formState.isSubmitting}
            >
              Enregistrer
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
