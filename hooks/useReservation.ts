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
} from "@/types/reservation";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import { HotelSelectionData } from "@/types/reservation/hotelSelection";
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

  const [hotelSelection, setHotelSelection] =
    useState<HotelSelectionData | null>(null);

  const [passengerData, setPassengerData] = useState<PassengerData>(() => {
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

  const handleHotelSelectionChange = (data: HotelSelectionData) => {
    setHotelSelection(data);
  };

  const handlePassengerDataChange = (
    field: keyof PassengerData,
    value: number | number[]
  ) => {
    setPassengerData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAdultsChange = (value: number) => {
    handlePassengerDataChange("adults", value);
  };

  const handleChildrenChange = (value: number) => {
    setPassengerData((prev) => {
      const currentAges = prev.childrenAges || [];
      let newAges = currentAges;

      if (value > currentAges.length) {
        newAges = [
          ...currentAges,
          ...Array(value - currentAges.length).fill(0),
        ];
      } else if (value < currentAges.length) {
        newAges = currentAges.slice(0, value);
      }

      return {
        ...prev,
        childrens: value,
        childrenAges: newAges,
      };
    });
  };

  const handleChildAgeChange = (index: number, age: number) => {
    setPassengerData((prev) => {
      const newAges = [...prev.childrenAges];
      newAges[index] = age;
      return {
        ...prev,
        childrenAges: newAges,
      };
    });
  };

  const handleBabiesChange = (value: number) => {
    setPassengerData((prev) => {
      const currentAges = prev.babiesAges || [];
      let newAges = currentAges;

      if (value > currentAges.length) {
        newAges = [
          ...currentAges,
          ...Array(value - currentAges.length).fill(0),
        ];
      } else if (value < currentAges.length) {
        newAges = currentAges.slice(0, value);
      }

      return {
        ...prev,
        babies: value,
        babiesAges: newAges,
      };
    });
  };

  const handleBabyAgeChange = (index: number, age: number) => {
    setPassengerData((prev) => {
      const newAges = [...prev.babiesAges];
      newAges[index] = age;
      return {
        ...prev,
        babiesAges: newAges,
      };
    });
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
          hotelSelection: hotelSelection || undefined,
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
    hotelSelection,
    handleHotelSelectionChange,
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
