"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TripFormData, TripFormSchema } from "@/types/trip";
import { createTrip } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";

export function useTrip() {
  const methods = useForm<TripFormData>({
    resolver: zodResolver(TripFormSchema),
    defaultValues: {
      trip: {
        currency: "EUR",
      },
      flights: [],
      transfers: [],
      accommodations: [],
    },
  });

  const onSubmit = async (data: TripFormData) => {
    try {
      const result = await createTrip(data);

      if (result.success) {
        toast({
          title: "Opération réussie!",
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
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la création du voyage",
        variant: "destructive",
      });
    }
  };

  return {
    ...methods,
    onSubmit,
  };
}
