"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/components/ui/use-toast";
import { createReservation } from "@/actions/createReservation";
import { updateReservation } from "@/actions/updateReservation";
import {
  ExtendedTemporaryClientSchema,
  ExtendedTemporaryClientData,
} from "@/types/reservation";
import { Trip, Reservation, Client, TemporaryClient } from "@prisma/client";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
};

interface UseReservationProps {
  initialData?: ReservationWithRelations;
  initialTrip?: Trip | null;
}

export const useReservation = ({
  initialData,
  initialTrip,
}: UseReservationProps) => {
  const router = useRouter();
  const isNewReservation = !initialData?.id;

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExtendedTemporaryClientData>({
    resolver: zodResolver(ExtendedTemporaryClientSchema),
    defaultValues: {
      civility: "",
      firstName: initialData?.temporaryClient?.firstName || "",
      lastName: initialData?.temporaryClient?.lastName || "",
      email: initialData?.temporaryClient?.email || "",
      phone: initialData?.temporaryClient?.phone || "",
      birthDate: "",
      birthPlace: "",
      nationality: "",
      profession: "",
      rating: 0,
      info: "",
      company: "",
    },
  });

  const submitReservation = async (tripId: string) => {
    const clientData = await handleSubmit(async (data) => {
      if (!tripId) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner un voyage",
          variant: "destructive",
        });
        return;
      }

      try {
        const formData = {
          tripId,
          temporaryClient: {
            firstName: data.firstName,
            lastName: data.lastName || "Non renseigné",
            email: data.email,
            phone: data.phone,
          },
        };

        const result = isNewReservation
          ? await createReservation(formData)
          : await updateReservation(initialData!.id, formData);

        if (result.success && result.data) {
          toast({
            title: isNewReservation
              ? "Réservation créée!"
              : "Réservation mise à jour!",
            description: isNewReservation
              ? "La réservation a été créée avec succès"
              : "La réservation a été mise à jour avec succès",
          });
          router.push(`/dashboard/reservation/${result.data.id}`);
        } else {
          toast({
            title: "Erreur",
            description: result.error || "Une erreur est survenue",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error in reservation submission", error);
        toast({
          title: "Erreur",
          description: "Une erreur inattendue est survenue",
          variant: "destructive",
        });
      }
    })();
  };

  return {
    control,
    register,
    errors,
    watch,
    setValue,
    submitReservation,
    isSubmitting,
    isNewReservation,
    selectedTrip: initialData?.trip || initialTrip,
    reset,
  };
};
