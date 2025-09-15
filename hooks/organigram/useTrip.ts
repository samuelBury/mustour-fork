"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  TripFormData,
  TripFormSchema,
  TripFormDataWithPhoto,
} from "@/types/trip";
import { createTrip, updateTrip } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";

export function useTrip(initialTripData?: TripFormData) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);

  const { selectedItems } = useOrganigramme();

  const isEditing = !!initialTripData;

  // Préparer les valeurs par défaut
  const defaultValues: TripFormData = {
    trip: initialTripData?.trip || {
      currency: "EUR",
    },
    flights: initialTripData?.flights || [],
    transfers: initialTripData?.transfers || [],
    accommodations: initialTripData?.accommodations || [],
    documents: initialTripData?.documents || [],
  };

  const methods = useForm<TripFormDataWithPhoto>({
    resolver: (data) => {
      // Extraire les champs photo avant la validation
      const { photoFile, photoToRemove, ...baseData } = data;

      // Valider seulement les données de base
      const result = TripFormSchema.safeParse(baseData);

      if (!result.success) {
        return {
          values: {},
          errors: result.error.formErrors.fieldErrors,
        };
      }

      // Retourner toutes les données incluant photoFile et photoToRemove
      return {
        values: data,
        errors: {},
      };
    },
    defaultValues,
  });

  const onSubmit = async (data: TripFormDataWithPhoto) => {
    try {
      setIsSubmitting(true);
      console.log("data", data);
      let result: { success: boolean; error?: string };

      if (isEditing && initialTripData?.trip?.id) {
        // Mise à jour d'un voyage existant
        result = await updateTrip(initialTripData.trip.id, {
          trip: data.trip,
          flights: selectedItems.transport,
          transfers: selectedItems.transfert,
          accommodations: selectedItems.hebergement,
          photoFile: data.photoFile,
          photoToRemove: data.photoToRemove,
          documents: data.documents,
          documentsToDelete,
        });

        if (result.success) {
          toast({
            title: "Succès",
            description: "Le voyage a été mis à jour avec succès",
          });
          return result;
        } else {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
          return result;
        }
      } else {
        // Création d'un nouveau voyage
        result = await createTrip({
          trip: data.trip,
          flights: selectedItems.transport,
          transfers: selectedItems.transfert,
          accommodations: selectedItems.hebergement,
          photoFile: data.photoFile,
          photoToRemove: data.photoToRemove,
          documents: data.documents,
        });

        if (result.success) {
          toast({
            title: "Succès",
            description: "Le voyage a été créé avec succès",
          });

          methods.reset();
          return result;
        } else {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
          return result;
        }
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors du traitement du voyage",
        variant: "destructive",
      });
      return { success: false, error: "Une erreur est survenue" };
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    ...methods,
    onSubmit,
    isSubmitting,
    documentsToDelete,
    setDocumentsToDelete,
  };
}
