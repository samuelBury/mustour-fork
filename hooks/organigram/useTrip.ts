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
import { KeyedMutator } from "swr";

export function useTrip(
  initialTripData?: TripFormData | TripDataFromServer,
  mutate?: KeyedMutator<TripDataFromServer>
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const router = useRouter();

  const { selectedItems, setTripId } = useOrganigramme();

  const isEditing = !!initialTripData;

  // Fonction helper pour convertir les données du serveur vers le format du formulaire
  const convertTripData = (data?: TripFormData | TripDataFromServer): TripFormData => {
    if (!data) {
      return {
        trip: { currency: "EUR" },
        flights: [],
        transfers: [],
        accommodations: [],
        documents: [],
      };
    }

    // Si c'est déjà au format TripFormData (avec des Dates)
    if (data.trip && data.trip.startDate instanceof Date) {
      return data as TripFormData;
    }

    // Sinon, c'est TripDataFromServer avec des strings pour les dates
    const serverData = data as TripDataFromServer;
    return {
      trip: serverData.trip ? {
        ...serverData.trip,
        startDate: serverData.trip.startDate ? new Date(serverData.trip.startDate) : undefined,
        endDate: serverData.trip.endDate ? new Date(serverData.trip.endDate) : undefined,
      } : { currency: "EUR" },
      flights: serverData.flights || [],
      transfers: serverData.transfers || [],
      accommodations: serverData.accommodations || [],
      documents: serverData.documents || [],
    };
  };

  // Préparer les valeurs par défaut
  const defaultValues: TripFormData = convertTripData(initialTripData);

  const methods = useForm<TripFormDataWithPhoto>({
    resolver: (data) => {
      const { photoFile, photoToRemove, ...baseData } = data;
      const result = TripFormSchema.safeParse(baseData);

      if (!result.success) {
        // Transformer les erreurs Zod en format react-hook-form
        interface NestedError {
          [key: string]: { type: string; message: string } | NestedError;
        }
        const errors: NestedError = {};

        result.error.issues.forEach((issue) => {
          // Gérer les chemins imbriqués correctement
          let currentLevel: NestedError = errors;
          const pathParts = issue.path;

          for (let i = 0; i < pathParts.length; i++) {
            const part = String(pathParts[i]);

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
              currentLevel = currentLevel[part] as NestedError;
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

  const onSubmit = async (
    data: TripFormDataWithPhoto
  ): Promise<{
    success: boolean;
    error?: string;
    data?: TripDataFromServer | { id: string };
  }> => {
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
          // Mettre à jour le tripId dans le contexte
          if (initialTripData?.trip?.id) {
            setTripId(initialTripData.trip.id);
          }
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

          // Stocker le tripId dans le contexte
          if (result.data && "id" in result.data) {
            setTripId(result.data.id);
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
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors du traitement du voyage";
      toast({
        title: "Erreur",
        description: errorMessage,
        variant: "destructive",
      });
      return { success: false, error: errorMessage };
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
