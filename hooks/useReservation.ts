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
  PassengerData,
  Passenger,
  migratePassengerData,
  LegacyPassengerData,
} from "@/types/reservation";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import {
  HotelSelectionData,
  HotelSelectionDataWithId,
} from "@/types/reservation/hotelSelection";
import {
  Trip,
  Reservation,
  Client,
  TemporaryClient,
  Prisma,
} from "@prisma/client";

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

  const [flightSearchData, setFlightSearchData] =
    useState<FlightSearchFormData | null>(() => {
      if (
        initialData?.flightSearchData &&
        typeof initialData.flightSearchData === "object" &&
        initialData.flightSearchData !== null &&
        !Array.isArray(initialData.flightSearchData)
      ) {
        return initialData.flightSearchData as unknown as FlightSearchFormData;
      }
      return null;
    });

  const [hotelSearchData, setHotelSearchData] =
    useState<HotelSearchFormData | null>(() => {
      if (
        initialData?.hotelSearchData &&
        typeof initialData.hotelSearchData === "object" &&
        initialData.hotelSearchData !== null &&
        !Array.isArray(initialData.hotelSearchData)
      ) {
        return initialData.hotelSearchData as unknown as HotelSearchFormData;
      }
      return null;
    });

  // Hotel selections state - temporarily using local state only
  // TODO: Will be replaced by Quote system
  const [localHotelSelections, setLocalHotelSelections] = useState<
    HotelSelectionDataWithId[]
  >([]);

  const hotelSelections = localHotelSelections;
  const isLoadingHotelSelections = false;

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
    shouldFocusError: true,
    defaultValues: (() => {
      const defaultClient: (Client | TemporaryClient) | null =
        initialData?.client || initialData?.temporaryClient;

      // Migrate passenger data from legacy format if needed
      const initialPassengers: Passenger[] = (() => {
        if (
          initialData?.passengerData &&
          typeof initialData.passengerData === "object" &&
          initialData.passengerData !== null
        ) {
          const migrated = migratePassengerData(
            initialData.passengerData as unknown as
              | LegacyPassengerData
              | PassengerData
          );
          return migrated?.passengers || [{ type: "adult" }];
        }
        return [{ type: "adult" }];
      })();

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
        passengers: initialPassengers,
      };
    })(),
  });

  // Get passenger data from form state (must be after useForm declaration)
  const watchedPassengers = watch("passengers");
  const passengers: Passenger[] = (
    watchedPassengers ?? [{ type: "adult" as const }]
  ).map((p) => ({
    type: p.type ?? ("adult" as const),
    age: p.age,
    firstName: p.firstName,
    lastName: p.lastName,
    civility: p.civility,
  }));
  const passengerData: PassengerData = {
    passengers,
  };

  const handleFlightSearchDataChange = (data: FlightSearchFormData) => {
    setFlightSearchData(data);
  };

  const handleHotelSearchDataChange = (data: HotelSearchFormData) => {
    setHotelSearchData(data);
  };

  const handleAddHotelSelection = (selection: HotelSelectionData) => {
    const newSelection: HotelSelectionDataWithId = {
      ...selection,
      selectionId: crypto.randomUUID(),
    };
    // Temporarily using local state only - will be replaced by Quote system
    setLocalHotelSelections((prev) => [...prev, newSelection]);
  };

  const handleRemoveHotelSelection = (selectionId: string) => {
    // Temporarily using local state only - will be replaced by Quote system
    setLocalHotelSelections((prev) =>
      prev.filter((s) => s.selectionId !== selectionId)
    );
  };

  // Unified handler for passenger changes (new format)
  const handlePassengersChange = (newPassengers: Passenger[]) => {
    setValue("passengers", newPassengers);
  };

  const handleStatusChange = (newStatus: "REQUEST" | "QUOTE") => {
    setStatus(newStatus);
  };

  const submitReservation = handleSubmit(
    async (data) => {
      // This callback is only called if validation passes
      try {
        const formData = {
          tripId: initialTrip?.id || initialData?.tripId || null,
          temporaryClient: {
            firstName: data.firstName,
            lastName: data.lastName || "Non renseigné",
            email: data.email,
            phone: data.phone,
          },
          flightSearchData: flightSearchData || undefined,
          hotelSearchData: hotelSearchData || undefined,
          hotelSelections: hotelSelections.length > 0 ? hotelSelections : [],
          passengerData,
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
    },
    () => {
      // Scroll to top when validation fails
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  );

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
    hotelSelections,
    handleAddHotelSelection,
    handleRemoveHotelSelection,
    isLoadingHotelSelections,
    passengerData,
    passengers,
    handlePassengersChange,
    status,
    handleStatusChange,
  };
};
