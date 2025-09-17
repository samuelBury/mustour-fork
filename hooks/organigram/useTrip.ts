"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  TripFormData,
  TripFormSchema,
  TripFormDataWithPhoto,
} from "@/types/trip";
import { createTrip, updateTrip } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { TripDataFromServer } from "@/lib/trip/helpers";

export function useTrip(
  initialTripData?: TripFormData | any, // Accept both TripFormData and server format
  tripId?: string,
  mutate?: any
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const router = useRouter();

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
      const { photoFile, photoToRemove, ...baseData } = data;
      const result = TripFormSchema.safeParse(baseData);

      if (!result.success) {
        // Transformer les erreurs Zod en format react-hook-form
        const errors: Record<string, any> = {};

        result.error.issues.forEach((issue) => {
          // Gérer les chemins imbriqués correctement
          let currentLevel = errors;
          const pathParts = issue.path;

          for (let i = 0; i < pathParts.length; i++) {
            const part = pathParts[i];

            if (i === pathParts.length - 1) {
              // Dernier niveau - ajouter l'erreur
              currentLevel[part] = {
                type: "validation",
                message: issue.message,
              };
            } else {
              // Créer la structure imbriquée si elle n'existe pas
              if (!currentLevel[part]) {
                currentLevel[part] = {};
              }
              currentLevel = currentLevel[part];
            }
          }
        });

        return {
          values: {},
          errors,
        };
      }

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
      let result: {
        success: boolean;
        error?: string;
        data?: TripDataFromServer | { id: string };
      };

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
          // Revalider les données avec SWR après la mise à jour
          if (mutate) {
            await mutate();
          }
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

          // Rediriger vers le nouvel organigramme créé
          if (result.data && "id" in result.data) {
            router.push(`/dashboard/trip/${result.data.id}`);
          }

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
