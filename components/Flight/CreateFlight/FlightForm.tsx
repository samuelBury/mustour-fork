"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { flightSchema, FlightFormData } from "@/types/flight";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import FlightInfo from "@/components/Flight/FlightInfo";
import { FlightFormProps } from "@/components/Flight/types";
import DepartureSection from "@/components/Flight/CreateFlight/DepartureSection";
import ArrivalSection from "@/components/Flight/CreateFlight/ArrivalSection";
import StopoverSection from "@/components/Flight/CreateFlight/StopoverSection";
import GeneralInfoSection from "@/components/Flight/CreateFlight/GeneralInfoSection";
import OptionsSection from "@/components/Flight/CreateFlight/OptionsSection";
import SeatsInfo from "@/components/Flight/SeatInfos";
import SeatManagement from "@/components/Flight/SeatManagement";
import { editModesAtom } from "@/atoms/transport";
import { useSetAtom } from "jotai";
import { store } from "@/providers/JotaiProvider";
import { luggageCount } from "@/lib/flight/helpers";
import Button from "@/components/Button";
import TripSelector from "@/components/Trip/TripSelector";
import ConnectedTrips from "@/components/Flight/ConnectedTrips";
import { TransportType } from "@/types/transportConfig";
import { convertToBackendFormat } from "@/lib/transport/converter";

interface FlightFormPropsExtended extends FlightFormProps {
  transportType?: TransportType;
}

const FlightForm = ({
  initialData,
  prefilledData,
  onSubmit,
  isEdit = false,
  transportType = 'flight',
}: FlightFormPropsExtended) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const getCurrentTab = () => {
    const tab = searchParams.get("flightTab");
    return tab === "seatManagement" ? "seatManagement" : "form";
  };

  const handleTabChange = (tab: "form" | "seatManagement") => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (tab === "seatManagement") {
      newSearchParams.set("flightTab", "seatManagement");
    } else {
      newSearchParams.delete("flightTab");
    }
    router.push(pathname + "?" + newSearchParams.toString());
  };

  const setEditModesAtom = useSetAtom(editModesAtom, { store });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    setValue,
    watch,
    getValues,
  } = useForm<FlightFormData>({
    resolver: zodResolver(flightSchema),
    defaultValues: initialData || {
      ...prefilledData,
      transportOptions: [{ type: "regular" }],
      stopovers: [],
      documents: initialData?.documents || [],
      seatPurchases: initialData?.seatPurchases || [],
      transportAgencySeats: initialData?.transportAgencySeats || [],
    },
  });

  const {
    fields: optionFields,
    append: appendOption,
    remove: removeOption,
  } = useFieldArray({
    control,
    name: "transportOptions",
  });

  const {
    fields: stopoverFields,
    append: appendStopover,
    remove: removeStopover,
  } = useFieldArray({
    control,
    name: "stopovers",
  });

  const documents = watch("documents");

  const validateStopoverDates = (
    stopoverIndex: number
  ): { isValid: boolean; errorMessage?: string } => {
    const values = getValues();
    const stopover = values.stopovers?.[stopoverIndex];

    if (
      !stopover ||
      !stopover.departureDate ||
      !stopover.arrivalDate ||
      !stopover.departureTime ||
      !stopover.arrivalTime
    )
      return { isValid: true };

    const flightDepartureDate = new Date(
      `${values.departureDate}T${values.departureTime}`
    );
    const flightArrivalDate = new Date(
      `${values.arrivalDate}T${values.arrivalTime}`
    );

    const stopoverArrivalDate = new Date(
      `${stopover.arrivalDate}T${stopover.arrivalTime}`
    );
    const stopoverDepartureDate = new Date(
      `${stopover.departureDate}T${stopover.departureTime}`
    );

    if (stopoverArrivalDate < flightDepartureDate) {
      return {
        isValid: false,
        errorMessage:
          "L'arrivée à l'escale doit être postérieure au départ du vol",
      };
    }

    if (stopoverDepartureDate > flightArrivalDate) {
      return {
        isValid: false,
        errorMessage:
          "Le départ de l'escale doit être antérieur à l'arrivée du vol",
      };
    }

    if (stopoverArrivalDate >= stopoverDepartureDate) {
      return {
        isValid: false,
        errorMessage:
          "La date/heure de départ de l'escale doit être postérieure à la date/heure d'arrivée de l'escale ",
      };
    }

    return { isValid: true };
  };

  const handleFormSubmit = async (data: FlightFormData) => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      // Convertir les données du formulaire vers le format backend
      // Pour flight: pass-through (aucun changement)
      // Pour autocar: conversion des champs autocar -> flight
      const convertedData = convertToBackendFormat(
        {
          ...data,
          tripId: data.tripId,
          direction: data.direction,
        } as Record<string, unknown>,
        transportType
      ) as FlightFormData;

      const result = await onSubmit(convertedData, documentsToDelete);

      if (!result.success) {
        setFormError(result.error || "Une erreur est survenue");
        setIsSubmitting(false);
        return;
      }

      reset(result.flight);
      setEditModesAtom({});
      toast({
        title: `Vol ${initialData ? "mis à jour" : "créé"} avec succès`,
        status: "success",
      });

      // Si on a un tripId dans les query params, rediriger vers la page du trip
      const tripId = searchParams.get("tripId");
      if (tripId && !initialData) {
        router.push(`/dashboard/trip/${tripId}`);
      }
    } catch (error) {
      setFormError("Une erreur inattendue est survenue");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const seatPurchases = watch("seatPurchases");

  const tripId = watch("tripId");
  const direction = watch("direction");

  const handLuggageCount = luggageCount(seatPurchases, "handLuggage");
  const holdLuggageCount = luggageCount(seatPurchases, "holdLuggage");

  const availableSeats = initialData?.seatPurchases?.reduce(
    (acc, seat) => acc + seat.quantity,
    0
  );

  if (getCurrentTab() === "seatManagement") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex gap-4 mb-4">
          <Button variant="primary" onClick={() => handleTabChange("form")}>
            ← Retour au formulaire
          </Button>
        </div>

        <SeatManagement
          control={control}
          setValue={setValue}
          getValues={getValues}
          errors={errors}
          flightInfo={{
            departureCountry: watch("departureCountry"),
            departureCity: watch("departureCity"),
            departureLocation: watch("departureLocation"),
            departureTerminal: watch("departureTerminal"),
            departureDate: watch("departureDate"),
            departureTime: watch("departureTime"),
            arrivalCountry: watch("arrivalCountry"),
            arrivalCity: watch("arrivalCity"),
            arrivalLocation: watch("arrivalLocation"),
            arrivalTerminal: watch("arrivalTerminal"),
            arrivalDate: watch("arrivalDate"),
            arrivalTime: watch("arrivalTime"),
            transportNumber: watch("transportNumber"),
            transportCompany: watch("transportCompany"),
            handLuggageCount,
            holdLuggageCount,
          }}
          seatsInfo={{
            totalSeats: initialData?.totalSeats,
            availableSeats,
            allocatedSeats: initialData?.totalAllocatedSeats,
            remainingSeats:
              (availableSeats ?? 0) - (initialData?.totalAllocatedSeats ?? 0),
          }}
          flightId={initialData?.id}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <FlightInfo
        departureCountry={watch("departureCountry")}
        departureCity={watch("departureCity")}
        departureLocation={watch("departureLocation")}
        departureTerminal={watch("departureTerminal")}
        departureDate={watch("departureDate")}
        departureTime={watch("departureTime")}
        arrivalCountry={watch("arrivalCountry")}
        arrivalCity={watch("arrivalCity")}
        arrivalLocation={watch("arrivalLocation")}
        arrivalTerminal={watch("arrivalTerminal")}
        arrivalDate={watch("arrivalDate")}
        arrivalTime={watch("arrivalTime")}
        transportNumber={watch("transportNumber")}
        transportCompany={watch("transportCompany")}
        handLuggageCount={handLuggageCount}
        holdLuggageCount={holdLuggageCount}
      />

      <SeatsInfo
        totalSeats={initialData?.totalSeats}
        availableSeats={availableSeats}
        allocatedSeats={initialData?.totalAllocatedSeats}
        remainingSeats={
          (availableSeats ?? 0) - (initialData?.totalAllocatedSeats ?? 0)
        }
        optionSeats={0}
      />

      <form
        onSubmit={handleSubmit(handleFormSubmit, (errors) => {
          console.log("errors", errors);
          const errorMessages = Object.values(errors)
            .map((error) => error.message)
            .join("\n");

          toast({
            title: "Erreur",
            description: errorMessages,
            status: "error",
          });
        })}
        className="space-y-8"
      >
        <DocumentsModal
          isOpen={isDocumentsModalOpen}
          onClose={() => setIsDocumentsModalOpen(false)}
          setValue={setValue}
          watch={watch}
          onDeleteDocument={(id) =>
            setDocumentsToDelete((prev) => [...prev, id])
          }
        />

        <div className="flex items-center gap-4">
          <TripSelector
            value={tripId}
            onChange={(id) => setValue("tripId", id)}
            showDirection={true}
            direction={direction || "aller"}
            onDirectionChange={(dir) => setValue("direction", dir)}
            error={errors.tripId?.message}
          />
          {initialData?.id && (
            <ConnectedTrips flightId={initialData.id} isEdit={true} />
          )}
        </div>

        <DepartureSection
          register={register}
          control={control}
          errors={errors}
          documentsCount={documents?.length || 0}
          onOpenDocumentsModal={() => setIsDocumentsModalOpen(true)}
          transportType={transportType}
        />

        <ArrivalSection
          register={register}
          control={control}
          errors={errors}
          transportType={transportType}
        />

        <StopoverSection
          register={register}
          control={control}
          errors={errors}
          fields={stopoverFields}
          append={appendStopover}
          remove={removeStopover}
          validateStopoverDates={validateStopoverDates}
        />

        {initialData?.id && (
          <div className="flex justify-center">
            <Button
              variant="primary"
              onClick={() => handleTabChange("seatManagement")}
            >
              Gérer les sièges
            </Button>
          </div>
        )}

        <GeneralInfoSection
          register={register}
          control={control}
          errors={errors}
          transportType={transportType}
        />

        <OptionsSection
          register={register}
          control={control}
          errors={errors}
          fields={optionFields}
          append={appendOption}
          remove={removeOption}
        />

        {formError && (
          <div className="bg-red-50 p-4 rounded-md border border-red-200">
            <h3 className="text-red-700 font-bold mb-2">Erreur</h3>
            <p className="text-red-600">{formError}</p>
          </div>
        )}

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-6 rounded-md"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-6 rounded-md disabled:opacity-50"
          >
            {isSubmitting
              ? "Enregistrement..."
              : isEdit
              ? "Mettre à jour"
              : "Enregistrer le vol"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FlightForm;
