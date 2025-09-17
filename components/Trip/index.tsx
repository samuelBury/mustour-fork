"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import TripInfoSection from "./TripInfoSection";
import TripOrganigramme from "./TripOrganigramme";
import TripPhotoUpload from "./TripPhotoUpload";
import { useTrip } from "@/hooks/organigram/useTrip";
import Button from "@/components/Button";
import { TripFormData } from "@/types/trip";
import SelectedItemsList from "./SelectedItemsList";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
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
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const { removeItem, onReorderAllItems, getAllItemsOrdered } =
    useOrganigramme();
  const { onSubmit, documentsToDelete, setDocumentsToDelete, ...methods } =
    useTrip(initialTripData);

  const orderedItems = getAllItemsOrdered();
  const documents = methods.watch("documents") || [];

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={methods.handleSubmit(onSubmit, (errors) => {
          console.log("errors", errors);
        })}
        className="space-y-6"
      >
        <DocumentsModal
          isOpen={isDocumentsModalOpen}
          onClose={() => setIsDocumentsModalOpen(false)}
          setValue={methods.setValue}
          watch={methods.watch}
          onDeleteDocument={(id) =>
            setDocumentsToDelete((prev) => [...prev, id])
          }
        />

        <TripPhotoUpload currentPhoto={initialTripData?.trip?.photo} />
        <TripInfoSection
          documentsCount={documents.length}
          onOpenDocumentsModal={() => setIsDocumentsModalOpen(true)}
        />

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
