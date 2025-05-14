"use client";

import Image from "next/image";
import { FormProvider } from "react-hook-form";
import TripInfoSection from "./TripInfoSection";
import TripOrganigramme from "./TripOrganigramme";
import { useTrip } from "@/hooks/useTrip";
import Button from "@/components/Button";
import { TripSchemaData } from "@/types/trip";
import SelectedItemsList from "./SelectedItemsList";
import {
  OrganigrammeProvider,
  useOrganigramme,
} from "@/contexts/OrganigrammeContext";

interface TripProps {
  initialTripData?: TripSchemaData;
}

function TripContent({ isEditing }: { isEditing: boolean }) {
  const { selectedItems, removeItem } = useOrganigramme();
  const { onSubmit, ...methods } = useTrip();

  return (
    <>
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

          <TripOrganigramme />

          <SelectedItemsList items={selectedItems} onRemoveItem={removeItem} />

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={methods.formState.isSubmitting}
            >
              {isEditing ? "Mettre à jour" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </FormProvider>
    </>
  );
}

export default function Trip({ initialTripData }: TripProps) {
  const isEditing = !!initialTripData;

  return (
    <div className="flex flex-col gap-4">
      <OrganigrammeProvider>
        <TripContent isEditing={isEditing} />
      </OrganigrammeProvider>
    </div>
  );
}
