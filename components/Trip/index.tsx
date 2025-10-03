"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import useSWR, { KeyedMutator } from "swr";
import TripInfoSection from "./TripInfoSection";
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
import { OrganigrammeSection } from "@/types/trip";
import { getTripById } from "@/actions/tripActions";
import { TripDataFromServer } from "@/lib/trip/helpers";

interface TripProps {
  initialTripData?: TripFormData;
  tripId?: string;
  isEditing?: boolean;
}

function TripContent({
  isEditing,
  initialTripData,
  tripId,
  mutate,
}: {
  isEditing: boolean;
  initialTripData?: TripFormData | TripDataFromServer;
  tripId?: string;
  mutate?: KeyedMutator<TripDataFromServer>;
}) {
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const {
    removeItem: contextRemoveItem,
    onReorderAllItems,
    getAllItemsOrdered,
    tripId: contextTripId,
  } = useOrganigramme();
  const { onSubmit, documentsToDelete, setDocumentsToDelete, ...methods } =
    useTrip(initialTripData, mutate);

  const orderedItems = getAllItemsOrdered();
  const documents = methods.watch("documents") || [];

  // Enhanced removeItem that updates both context AND form data
  const removeItem = (section: OrganigrammeSection, itemId: string) => {
    // Update context
    contextRemoveItem(section, itemId);

    // Update form data based on section
    if (section === "transport") {
      const currentFlights = methods.getValues("flights") || [];
      methods.setValue("flights", currentFlights.filter(f => f.id !== itemId));
    } else if (section === "transfert") {
      const currentTransfers = methods.getValues("transfers") || [];
      methods.setValue("transfers", currentTransfers.filter(t => t.id !== itemId));
    } else if (section === "hebergement") {
      const currentAccommodations = methods.getValues("accommodations") || [];
      methods.setValue("accommodations", currentAccommodations.filter(a => a.id !== itemId));
    }
  };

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

export default function Trip({ initialTripData, tripId }: TripProps) {
  // Utiliser SWR pour charger les données si on a un tripId
  const { data, error, isLoading, mutate } = useSWR<TripDataFromServer>(
    tripId ? ["trip", tripId] : null,
    async () => {
      const result = await getTripById(tripId!);
      if (!result.success || !result.data) {
        throw new Error(result.error || "Trip not found");
      }
      return result.data;
    },
    {
      revalidateOnFocus: true,
      revalidateOnMount: true,
      fallbackData: initialTripData as unknown as TripDataFromServer,
    }
  );

  // Utiliser les données de SWR si disponibles, sinon utiliser initialTripData
  const tripData = (data || initialTripData) as
    | TripFormData
    | TripDataFromServer;
  const isEditing = !!(tripId || initialTripData);

  // Afficher un skeleton loader pendant le chargement
  if (isLoading && !tripData) {
    return (
      <div className="flex flex-col gap-4">
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded-lg mb-4" />
          <div className="space-y-4">
            <div className="h-12 bg-gray-200 rounded" />
            <div className="h-12 bg-gray-200 rounded" />
            <div className="h-12 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  // Gérer les erreurs
  if (error) {
    return (
      <div className="text-red-500">
        Erreur lors du chargement du voyage : {error.message}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <OrganigrammeProvider initialTripData={tripData} mutate={mutate}>
        <TripContent
          isEditing={isEditing}
          initialTripData={tripData}
          tripId={tripId}
          mutate={mutate}
        />
      </OrganigrammeProvider>
    </div>
  );
}
