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
  Passenger,
} from "@/types/reservation";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import {
  HotelSelectionData,
  HotelSelectionDataWithId,
} from "@/types/reservation/hotelSelection";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";
import {
  Trip,
  Reservation,
  Client,
  TemporaryClient,
  ReservationPassenger,
} from "@prisma/client";
import { ageByDate } from "@/utils/date";
import { getPassengerTypeFromAge } from "@/utils/passenger";
import { parseJsonData } from "@/utils/format";

type ReservationPassengerWithClient = ReservationPassenger & {
  client: Client | null;
};

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
  passengers?: ReservationPassengerWithClient[];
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
    useState<FlightSearchFormData | null>(() =>
      parseJsonData<FlightSearchFormData>(initialData?.flightSearchData)
    );

  const [hotelSearchData, setHotelSearchData] =
    useState<HotelSearchFormData | null>(() =>
      parseJsonData<HotelSearchFormData>(initialData?.hotelSearchData)
    );

  // Hotel selections state - temporarily using local state only
  // TODO: Will be replaced by Quote system
  const [localHotelSelections, setLocalHotelSelections] = useState<
    HotelSelectionDataWithId[]
  >([]);

  const hotelSelections = localHotelSelections;
  const isLoadingHotelSelections = false;

  // Wizard hotel selections state (nouveau systeme parallele)
  const [wizardHotelSelections, setWizardHotelSelections] = useState<
    WizardHotelSelection[]
  >([]);

  const [status, setStatus] = useState<"REQUEST" | "QUOTE">(
    initialData?.status === "QUOTE" ? "QUOTE" : "REQUEST"
  );

  // Track selected client ID (from existing client search)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    initialData?.clientId || null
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

      // Load passengers from ReservationPassenger table
      const initialPassengers: Passenger[] = (() => {
        if (initialData?.passengers && initialData.passengers.length > 0) {
          return initialData.passengers.map((rp) => {
            const clientAge = rp.client?.birthDate
              ? ageByDate(rp.client.birthDate)
              : undefined;
            const age = rp.age ?? clientAge;
            // Pour les clients liés, utiliser la date du client
            // Pour les passagers temporaires, utiliser la date stockée dans rp.birthDate
            const passengerBirthDate = rp.client?.birthDate
              ? new Date(rp.client.birthDate).toISOString().split("T")[0]
              : rp.birthDate
              ? new Date(rp.birthDate).toISOString().split("T")[0]
              : undefined;
            return {
              id: rp.id, // ID du ReservationPassenger pour savoir si déjà enregistré
              type: getPassengerTypeFromAge(age),
              age,
              firstName: rp.client?.firstName || rp.firstName || "",
              lastName: rp.client?.lastName || rp.lastName || "",
              birthDate: passengerBirthDate,
              civility: (rp.client?.civility || rp.civility) as
                | "Monsieur"
                | "Madame"
                | undefined,
              linkedClientId: rp.clientId || "",
              isLinkedClient: rp.isLinkedClient ?? undefined,
              departureDate: rp.departureDate
                ? new Date(rp.departureDate).toISOString().split("T")[0]
                : undefined,
              returnDate: rp.returnDate
                ? new Date(rp.returnDate).toISOString().split("T")[0]
                : undefined,
            };
          });
        }
        return [];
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

  // Get passengers from form state (must be after useForm declaration)
  const watchedPassengers = watch("passengers");
  const passengers: Passenger[] = (
    watchedPassengers ?? [{ type: "adult" as const }]
  ).map((p) => ({
    id: p.id,
    type: p.type ?? ("adult" as const),
    age: p.age,
    firstName: p.firstName,
    lastName: p.lastName,
    birthDate: p.birthDate,
    linkedClientId: p.linkedClientId,
    isLinkedClient: p.isLinkedClient,
    departureDate: p.departureDate,
    returnDate: p.returnDate,
  }));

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

  // Wizard hotel selection handlers
  const handleAddWizardHotelSelection = (
    selection: Omit<WizardHotelSelection, "id">
  ) => {
    const newSelection: WizardHotelSelection = {
      ...selection,
      id: crypto.randomUUID(),
    };
    setWizardHotelSelections((prev) => [...prev, newSelection]);
  };

  const handleRemoveWizardHotelSelection = (id: string) => {
    setWizardHotelSelections((prev) => prev.filter((s) => s.id !== id));
  };

  // Unified handler for passenger changes (new format)
  const handlePassengersChange = (newPassengers: Passenger[]) => {
    setValue("passengers", newPassengers);
  };

  const handleStatusChange = (newStatus: "REQUEST" | "QUOTE") => {
    setStatus(newStatus);
  };

  const handleClientSelect = (clientId: string | null) => {
    setSelectedClientId(clientId);
  };

  const submitReservation = handleSubmit(
    async (data) => {
      // This callback is only called if validation passes
      try {
        // If a client with existing ID is selected, use clientId
        // Otherwise, create a temporary client
        const formData = {
          tripId: initialTrip?.id || initialData?.tripId || null,
          clientId: selectedClientId || undefined,
          temporaryClient: selectedClientId
            ? undefined
            : {
                firstName: data.firstName,
                lastName: data.lastName || "Non renseigne",
                email: data.email,
                phone: data.phone,
              },
          flightSearchData: flightSearchData || undefined,
          hotelSearchData: hotelSearchData || undefined,
          hotelSelections: hotelSelections.length > 0 ? hotelSelections : [],
          passengers,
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
      } catch {
        toast({
          title: "Erreur",
          description: "Une erreur inattendue est survenue",
          variant: "destructive",
        });
      }
    },
    (error) => {
      console.error("Error submitting reservation", error);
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
    wizardHotelSelections,
    handleAddWizardHotelSelection,
    handleRemoveWizardHotelSelection,
    passengers,
    handlePassengersChange,
    status,
    handleStatusChange,
    selectedClientId,
    handleClientSelect,
  };
};
