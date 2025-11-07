"use client";

import { useState } from "react";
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
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import { Trip, Reservation, Client, TemporaryClient } from "@prisma/client";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
  flightSearchData: FlightSearchFormData | null;
  hotelSearchData: HotelSearchFormData | null;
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

  const [flightSearchData, setFlightSearchData] =
    useState<FlightSearchFormData | null>(() => {
      if (initialData?.flightSearchData) {
        return initialData.flightSearchData as unknown as FlightSearchFormData;
      }
      return null;
    });

  const [hotelSearchData, setHotelSearchData] =
    useState<HotelSearchFormData | null>(() => {
      if (initialData?.hotelSearchData) {
        return initialData.hotelSearchData as unknown as HotelSearchFormData;
      }
      return null;
    });

  const [status, setStatus] = useState<"REQUEST" | "QUOTE">(
    initialData?.status === "QUOTE" ? "QUOTE" : "REQUEST"
  );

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
    defaultValues: (() => {
      const defaultClient: (Client | TemporaryClient) | null =
        initialData?.client || initialData?.temporaryClient;
      return {
        civility: (defaultClient as Client)?.civility || "",
        firstName: defaultClient?.firstName || "",
        lastName: defaultClient?.lastName || "",
        email: defaultClient?.email || "",
        phone: defaultClient?.phone || "",
        birthDate: (defaultClient as Client)?.birthDate
          ? new Date((defaultClient as Client).birthDate)
              .toISOString()
              .split("T")[0]
          : "",
        birthPlace: (defaultClient as Client)?.birthPlace || "",
        nationality: (defaultClient as Client)?.nationality || "",
        profession: (defaultClient as Client)?.profession || "",
        rating: (defaultClient as Client)?.rating || 0,
        info: (defaultClient as Client)?.info || "",
        company: (defaultClient as Client)?.companyId || "",
      };
    })(),
  });

  const handleFlightSearchDataChange = (data: FlightSearchFormData) => {
    setFlightSearchData(data);
  };

  const handleHotelSearchDataChange = (data: HotelSearchFormData) => {
    setHotelSearchData(data);
  };

  const handleStatusChange = (newStatus: "REQUEST" | "QUOTE") => {
    setStatus(newStatus);
  };

  const submitReservation = async (tripId: string) => {
    // Validate tripId before submission
    if (!tripId || tripId.trim() === "") {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un voyage",
        variant: "destructive",
      });
      return;
    }

    const clientData = await handleSubmit(async (data) => {
      try {
        const formData = {
          tripId,
          temporaryClient: {
            firstName: data.firstName,
            lastName: data.lastName || "Non renseigné",
            email: data.email,
            phone: data.phone,
          },
          flightSearchData: flightSearchData || undefined,
          hotelSearchData: hotelSearchData || undefined,
          status,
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
    flightSearchData,
    handleFlightSearchDataChange,
    hotelSearchData,
    handleHotelSearchDataChange,
    status,
    handleStatusChange,
  };
};
