"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useReservation } from "@/hooks/useReservation";
import { useReservationQuotes } from "@/hooks/useQuote";
import { useTripSelector } from "@/hooks/trip/useTripSelector";
import { usePassengerSelections } from "@/hooks/usePassengerSelections";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import ClientForm from "@/components/Reservation/ClientForm";
import FlightSearchBlock from "@/components/Reservation/FlightSearchBlock";
import HotelSearchBlock from "@/components/Reservation/HotelSearchBlock";
import SelectedHotelsList from "@/components/Reservation/SelectedHotelsList";
import ReservationStatusSelector from "@/components/Reservation/ReservationStatusSelector";
import { Save, ArrowLeft, MapPin, Calendar, FileText } from "lucide-react";
import { Reservation, Trip, Client, TemporaryClient } from "@prisma/client";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import {
  FlightPassengerSelection,
  createPassengerInfoList,
} from "@/types/reservation/passengerSelection";
import { formatDate } from "@/utils/date";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
  flightSearchData: FlightSearchFormData | null;
  hotelSearchData: HotelSearchFormData | null;
};

interface ReservationFormProps {
  initialData?: ReservationWithRelations;
  initialTrip?: Trip | null;
}

export default function ReservationForm({
  initialData,
  initialTrip,
}: ReservationFormProps) {
  const router = useRouter();
  const [selectedTripId, setSelectedTripId] = useState<string>(
    initialData?.tripId || initialTrip?.id || ""
  );

  const { createQuote, isCreating } = useReservationQuotes(
    initialData?.id || ""
  );

  const handleCreateQuote = async () => {
    if (initialData?.id) {
      await createQuote({
        passengerSelections,
      });
    }
  };

  const {
    control,
    register,
    errors,
    watch,
    setValue,
    submitReservation,
    isSubmitting,
    isNewReservation,
    selectedTrip,
    flightSearchData,
    handleFlightSearchDataChange,
    hotelSearchData,
    handleHotelSearchDataChange,
    hotelSelections,
    handleAddHotelSelection,
    handleRemoveHotelSelection,
    passengerData,
    handleAdultsChange,
    handleChildrenChange,
    handleChildAgeChange,
    handleBabiesChange,
    handleBabyAgeChange,
    status,
    handleStatusChange,
  } = useReservation({
    initialData,
    initialTrip,
  });

  // Load full trip data including flights, transfers, accommodations
  const { tripData } = useTripSelector({
    tripId: selectedTripId || undefined,
  });

  // Passenger selections state
  const {
    selections: passengerSelections,
    updateFlightSelection,
    updateTransferSelection,
  } = usePassengerSelections();

  // Create PassengerInfo list from passengerData
  const passengers = useMemo(
    () => createPassengerInfoList(passengerData),
    [passengerData]
  );

  // Handle selection change from FlightSearchResults
  const handlePassengerSelectionChange = useCallback(
    (selection: FlightPassengerSelection, type: "flight" | "transfer") => {
      if (type === "flight") {
        updateFlightSelection(selection);
      } else {
        updateTransferSelection(selection);
      }
    },
    [updateFlightSelection, updateTransferSelection]
  );

  const formatDateRange = (startDate: Date, endDate: Date) => {
    const start = formatDate(new Date(startDate), "d MMMM");
    const end = formatDate(new Date(endDate), "d MMMM yyyy");
    return `Du ${start} au ${end}`;
  };

  const formatLocation = (trip: Trip) => {
    const parts = [];
    if (trip.city) parts.push(trip.city);
    if (trip.country) parts.push(trip.country);
    return parts.join(", ") || "Non spécifié";
  };

  return (
    <div className="container mx-auto p-6 ">
      <div className="mb-6">
        <Button
          type="button"
          variant="transparent"
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>
      </div>

      <form onSubmit={submitReservation}>
        <ReservationStatusSelector
          selectedStatus={status}
          onStatusChange={handleStatusChange}
          tripName={selectedTrip?.name}
        >
          <div className="space-y-6">
            {/* Client form with React Hook Form */}
            <ClientForm
              register={register}
              control={control}
              errors={errors}
              watch={watch}
              setValue={setValue}
              adults={passengerData.adults}
              childrens={passengerData.childrens}
              childrenAges={passengerData.childrenAges}
              babies={passengerData.babies}
              babiesAges={passengerData.babiesAges}
              onAdultsChange={handleAdultsChange}
              onChildrenChange={handleChildrenChange}
              onChildAgeChange={handleChildAgeChange}
              onBabiesChange={handleBabiesChange}
              onBabyAgeChange={handleBabyAgeChange}
            />
          </div>
        </ReservationStatusSelector>

        <FlightSearchBlock
          initialData={flightSearchData || undefined}
          onSearchDataChange={handleFlightSearchDataChange}
          passengerData={passengerData}
          selectedTripId={selectedTripId}
          tripData={tripData || undefined}
          passengers={passengers}
          passengerSelections={passengerSelections}
          onPassengerSelectionChange={handlePassengerSelectionChange}
        />

        <HotelSearchBlock
          initialData={hotelSearchData || undefined}
          onSearchDataChange={handleHotelSearchDataChange}
          onAddHotelSelection={handleAddHotelSelection}
        />

        {hotelSelections.length > 0 && (
          <SelectedHotelsList
            selections={hotelSelections}
            onRemove={handleRemoveHotelSelection}
          />
        )}

        <BlockTitle
          title={selectedTrip ? selectedTrip.name : "Nouvelle Réservation"}
          icon={<MapPin className="w-5 h-5" />}
          color="#1B4965"
          defaultFolded={false}
          rightElementOutside={
            selectedTrip && (
              <div className="flex gap-3 ml-4">
                <div className="flex items-center gap-3 text-gray-700">
                  <div className="flex-shrink-0">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="font-medium">
                    {formatDateRange(
                      selectedTrip.startDate,
                      selectedTrip.endDate
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <div className="flex-shrink-0">
                    <MapPin className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="font-medium">
                    {formatLocation(selectedTrip)}
                  </span>
                </div>
              </div>
            )
          }
        ></BlockTitle>

        <div className="mt-6 flex justify-end gap-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          {!isNewReservation && (
            <Button
              type="button"
              onClick={handleCreateQuote}
              disabled={isCreating || isSubmitting}
              className="flex items-center gap-2"
              variant="outline"
            >
              <FileText className="w-4 h-4" />
              {isCreating ? "Création..." : "Créer un devis"}
            </Button>
          )}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isSubmitting
              ? isNewReservation
                ? "Création en cours..."
                : "Mise à jour en cours..."
              : isNewReservation
              ? "Créer la réservation"
              : "Mettre à jour la réservation"}
          </Button>
        </div>
      </form>
    </div>
  );
}
