"use client";

import Image from "next/image";
import { FormProvider } from "react-hook-form";
import TripInfoSection from "./TripInfoSection";
import TripOrganigramme from "./TripOrganigramme";
import { useTrip } from "@/hooks/organigram/useTrip";
import Button from "@/components/Button";
import { TripFormData } from "@/types/trip";
import SelectedItemsList from "./SelectedItemsList";
import {
  OrganigrammeProvider,
  useOrganigramme,
} from "@/contexts/OrganigrammeContext";

interface TripProps {
  initialTripData?: TripFormData;
  isEditing?: boolean;
}

function TripContent({
  isEditing,
  initialTripData,
}: {
  isEditing: boolean;
  initialTripData?: TripFormData;
}) {
  const { removeItem, onReorderAllItems, getAllItemsOrdered } =
    useOrganigramme();
  const { onSubmit, ...methods } = useTrip(initialTripData);

  const orderedItems = getAllItemsOrdered();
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
        <form
          onSubmit={methods.handleSubmit(onSubmit, (errors) => {
            console.log(errors);
          })}
          className="space-y-6"
        >
          <TripInfoSection />

          <TripOrganigramme />

          <SelectedItemsList
            items={orderedItems}
            onRemoveItem={removeItem}
            onReorderItems={onReorderAllItems}
          />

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
      <OrganigrammeProvider initialTripData={initialTripData}>
        <TripContent isEditing={isEditing} initialTripData={initialTripData} />
      </OrganigrammeProvider>
    </div>
  );
}
