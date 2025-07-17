"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TripFormData, TripFormSchema, TripSchemaData } from "@/types/trip";
import { createTrip, updateTrip } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";

export function useTrip(initialTripData?: TripFormData) {
  const [isSubmitting, setIsSubmitting] = useState(false);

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
  };

  const methods = useForm<TripFormData>({
    resolver: zodResolver(TripFormSchema),
    defaultValues,
  });

  const onSubmit = async (data: TripFormData) => {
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
        });

        if (result.success) {
          toast({
            title: "Succès",
            description: "Le voyage a été mis à jour avec succès",
          });
        } else {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
        }
      } else {
        // Création d'un nouveau voyage
        result = await createTrip({
          trip: data.trip,
          flights: selectedItems.transport,
          transfers: selectedItems.transfert,
          accommodations: selectedItems.hebergement,
        });

        if (result.success) {
          toast({
            title: "Succès",
            description: "Le voyage a été créé avec succès",
          });

          methods.reset();
        } else {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors du traitement du voyage",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    ...methods,
    onSubmit,
    isSubmitting,
  };
}
