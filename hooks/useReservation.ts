"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import useSWR from "swr";
import { toast } from "@/components/ui/use-toast";
import { createReservation } from "@/actions/createReservation";
import { updateReservation } from "@/actions/updateReservation";
import { loadHotelSelections } from "@/actions/reservationActions";
import {
  ExtendedTemporaryClientSchema,
  ExtendedTemporaryClientData,
  PassengerData,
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

  const {
    data: swrHotelSelections,
    mutate: mutateHotelSelections,
    isLoading: isLoadingHotelSelections,
  } = useSWR(
    initialData?.id ? `hotel-selections-${initialData.id}` : null,
    async () => {
      const result = await loadHotelSelections(initialData!.id);
      return result.success && result.data ? result.data : [];
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );

  // Local state for new reservations (when no initialData.id)
  const [localHotelSelections, setLocalHotelSelections] = useState<
    HotelSelectionDataWithId[]
  >([]);

  // Use SWR data if available (existing reservation), otherwise use local state
  const hotelSelections = initialData?.id
    ? swrHotelSelections || []
    : localHotelSelections;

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
      const initialPassengerData = (() => {
        if (
          initialData?.passengerData &&
          typeof initialData.passengerData === "object" &&
          initialData.passengerData !== null
        ) {
          const data = initialData.passengerData as Prisma.JsonObject;
          return {
            adults: typeof data.adults === "number" ? data.adults : 1,
            childrens: typeof data.childrens === "number" ? data.childrens : 0,
            childrenAges: Array.isArray(data.childrenAges)
              ? (data.childrenAges as number[])
              : [],
            babies: typeof data.babies === "number" ? data.babies : 0,
            babiesAges: Array.isArray(data.babiesAges)
              ? (data.babiesAges as number[])
              : [],
          };
        }
        return {
          adults: 1,
          childrens: 0,
          childrenAges: [],
          babies: 0,
          babiesAges: [],
        };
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
        adults: initialPassengerData.adults,
        childrens: initialPassengerData.childrens,
        childrenAges: initialPassengerData.childrenAges,
        babies: initialPassengerData.babies,
        babiesAges: initialPassengerData.babiesAges,
      };
    })(),
  });

  // Get passenger data from form state (must be after useForm declaration)
  const passengerData: PassengerData = {
    adults: watch("adults") ?? 1,
    childrens: watch("childrens") ?? 0,
    childrenAges: watch("childrenAges") ?? [],
    babies: watch("babies") ?? 0,
    babiesAges: watch("babiesAges") ?? [],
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

    if (initialData?.id) {
      // For existing reservations, use SWR mutate
      mutateHotelSelections([...(hotelSelections || []), newSelection], false);
    } else {
      // For new reservations, use local state
      setLocalHotelSelections((prev) => [...prev, newSelection]);
    }
  };

  const handleRemoveHotelSelection = (selectionId: string) => {
    if (initialData?.id) {
      // For existing reservations, use SWR mutate
      mutateHotelSelections(
        hotelSelections?.filter((s) => s.selectionId !== selectionId),
        false
      );
    } else {
      // For new reservations, use local state
      setLocalHotelSelections((prev) =>
        prev.filter((s) => s.selectionId !== selectionId)
      );
    }
  };

  const handleAdultsChange = (value: number) => {
    setValue("adults", value);
  };

  const handleChildrenChange = (value: number) => {
    const currentAges = watch("childrenAges") || [];
    let newAges = currentAges;

    if (value > currentAges.length) {
      newAges = [...currentAges, ...Array(value - currentAges.length).fill(0)];
    } else if (value < currentAges.length) {
      newAges = currentAges.slice(0, value);
    }

    setValue("childrens", value);
    setValue("childrenAges", newAges);
  };

  const handleChildAgeChange = (index: number, age: number) => {
    const currentAges = watch("childrenAges") || [];
    const newAges = [...currentAges];
    newAges[index] = age;
    setValue("childrenAges", newAges);
  };

  const handleBabiesChange = (value: number) => {
    const currentAges = watch("babiesAges") || [];
    let newAges = currentAges;

    if (value > currentAges.length) {
      newAges = [...currentAges, ...Array(value - currentAges.length).fill(0)];
    } else if (value < currentAges.length) {
      newAges = currentAges.slice(0, value);
    }

    setValue("babies", value);
    setValue("babiesAges", newAges);
  };

  const handleBabyAgeChange = (index: number, age: number) => {
    const currentAges = watch("babiesAges") || [];
    const newAges = [...currentAges];
    newAges[index] = age;
    setValue("babiesAges", newAges);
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
    (errors) => {
      // This callback is called if validation fails
      const errorFields = Object.keys(errors);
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
    handleAdultsChange,
    handleChildrenChange,
    handleChildAgeChange,
    handleBabiesChange,
    handleBabyAgeChange,
    status,
    handleStatusChange,
  };
};
