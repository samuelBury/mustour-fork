"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useReservation } from "@/hooks/useReservation";
import { useReservationQuotes } from "@/hooks/useQuote";
import { useTripSelector } from "@/hooks/trip/useTripSelector";
import { usePassengerSelections } from "@/hooks/usePassengerSelections";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import ClientForm from "@/components/Reservation/ClientForm/ClientForm";
import FlightSearchBlock from "@/components/Reservation/FlightSearchBlock";
import HotelSearchBlock from "@/components/Reservation/HotelSearchBlock";
import ManualRoomResults from "@/components/Reservation/ManualRoomResults";
import SelectedHotelsList from "@/components/Reservation/SelectedHotelsList";
import ReservationStatusSelector from "@/components/Reservation/ReservationStatusSelector";
import TripPhotoHeader from "@/components/Reservation/TripPhotoHeader";
import { ArrowLeft, MapPin, Calendar } from "lucide-react";
import { Reservation, Trip, Client, TemporaryClient } from "@prisma/client";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import {
  HotelSearchFormData,
  ManualHotelSearchResult,
  ManualRoomSelection,
  ManualRoomAvailability,
} from "@/types/reservation/hotelSearch";
import {
  FlightPassengerSelection,
  createPassengerInfoList,
  PassengerDateFilter,
} from "@/types/reservation/passengerSelection";
import { formatDate } from "@/utils/date";
import ReservationSummary from "@/components/Reservation/ReservationSummary";
import { QuoteList } from "@/components/Quote/QuoteList";
import { HotelSearchFormProvider } from "@/components/Reservation/HotelSearchForm/HotelSearchFormContext";
import { ReservationFormTabs } from "@/components/Reservation/ReservationFormTabs";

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

const RESERVATION_FORM_ID = "reservation-form";

export default function ReservationForm({
  initialData,
  initialTrip,
}: ReservationFormProps) {
  const router = useRouter();

  // Manual room search state
  const [manualSearchResults, setManualSearchResults] = useState<
    Map<number, ManualHotelSearchResult[]>
  >(new Map());
  const [activeManualRoomIndex, setActiveManualRoomIndex] = useState<
    number | null
  >(null);
  const [manualSelections, setManualSelections] = useState<
    Map<number, ManualRoomSelection>
  >(new Map());

  const { createQuote, isCreating } = useReservationQuotes(
    initialData?.id || ""
  );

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
    handleAddWizardHotelSelection,
    handleRemoveWizardHotelSelection,
    wizardHotelSelections,
    passengers: passengersFromHook,
    handlePassengersChange,
    status,
    handleStatusChange,
    selectedClientId,
    handleClientSelect,
  } = useReservation({
    initialData,
    initialTrip,
  });

  // Load full trip data including flights, transfers, accommodations
  const { tripData } = useTripSelector({
    tripId: initialData?.tripId || initialTrip?.id || undefined,
  });

  // Passenger selections state
  const {
    selections: passengerSelections,
    updateFlightSelection,
    updateTransferSelection,
  } = usePassengerSelections();

  // Create PassengerInfo list from passengers
  const passengers = useMemo(
    () => createPassengerInfoList({ passengers: passengersFromHook }),
    [passengersFromHook]
  );

  // État pour la sélection de passagers (filtrage vols)
  const [selectedPassengerIndices, setSelectedPassengerIndices] = useState<
    number[]
  >([]);

  // Filtre des dates basé sur les passagers sélectionnés
  const passengerDateFilter = useMemo<PassengerDateFilter | undefined>(() => {
    if (selectedPassengerIndices.length === 0) return undefined;

    const selectedPassengers = selectedPassengerIndices
      .filter((i) => i < passengersFromHook.length)
      .map((i) => passengersFromHook[i]);

    const departureDates = selectedPassengers
      .map((p) => p.departureDate)
      .filter((d): d is string => !!d);

    const returnDates = selectedPassengers
      .map((p) => p.returnDate)
      .filter((d): d is string => !!d);

    // Si aucune date valide, pas de filtre
    if (departureDates.length === 0 && returnDates.length === 0) {
      return undefined;
    }

    return { departureDates, returnDates };
  }, [selectedPassengerIndices, passengersFromHook]);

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

  // Handle manual room search results
  const handleManualResultsChange = useCallback(
    (
      results: Map<number, ManualHotelSearchResult[]>,
      activeRoomIndex: number | null
    ) => {
      setManualSearchResults(results);
      setActiveManualRoomIndex(activeRoomIndex);
    },
    []
  );

  // Handle manual room selection
  const handleManualSelection = useCallback(
    (selection: ManualRoomSelection) => {
      setManualSelections((prev) => {
        const newSelections = new Map(prev);
        newSelections.set(selection.roomIndex, selection);
        return newSelections;
      });
    },
    []
  );

  // Handle room selection from ManualRoomResults
  const handleManualRoomSelect = useCallback(
    (hotelId: string, hotelTitle: string, room: ManualRoomAvailability) => {
      if (activeManualRoomIndex !== null && hotelSearchData) {
        handleManualSelection({
          roomIndex: activeManualRoomIndex,
          hotelId,
          hotelTitle,
          room,
          checkInDate: hotelSearchData.checkInDate || "",
          checkOutDate: hotelSearchData.checkOutDate || "",
        });
      }
    },
    [activeManualRoomIndex, hotelSearchData, handleManualSelection]
  );

  const handleCreateQuote = async () => {
    if (initialData?.id) {
      await createQuote({
        passengerSelections,
        passengers,
        wizardHotelSelections,
      });
    }
  };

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
    <HotelSearchFormProvider
      passengers={passengers}
      initialRoomCount={1}
      onValidateSelection={handleAddWizardHotelSelection}
    >
      <div className="mx-auto p-6">
        {/* Back button - au-dessus du layout */}
        <div className="mb-6">
          <Button
            variant="transparent"
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
        </div>

        {/* TripPhotoHeader - au-dessus du layout */}
        {selectedTrip && (
          <TripPhotoHeader
            photo={selectedTrip.photo}
            tripName={selectedTrip.name}
          />
        )}

        {/* Layout deux colonnes */}
        <div className="flex gap-6 min-h-screen">
          {/* COLONNE GAUCHE: Formulaire */}
          <div className="flex-1 min-w-0">
            <form id={RESERVATION_FORM_ID} onSubmit={submitReservation}>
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
                    passengers={passengersFromHook}
                    onPassengersChange={handlePassengersChange}
                    passengerSelections={passengerSelections}
                    passengerInfoList={passengers}
                    onClientSelect={handleClientSelect}
                    selectedClientId={selectedClientId}
                    selectedPassengerIndices={selectedPassengerIndices}
                    onPassengerSelectionChange={setSelectedPassengerIndices}
                  />
                </div>
              </ReservationStatusSelector>

              {/* Tab System - uses context for modal management */}
              <ReservationFormTabs
                tripData={tripData}
                passengers={passengers}
                passengerSelections={passengerSelections}
                onPassengerSelectionChange={handlePassengerSelectionChange}
                passengerDateFilter={passengerDateFilter}
              />

              <FlightSearchBlock
                initialData={flightSearchData || undefined}
                onSearchDataChange={handleFlightSearchDataChange}
                passengers={passengersFromHook}
                selectedTripId={tripData?.trip?.id}
                tripData={tripData || undefined}
                passengerInfoList={passengers}
                passengerSelections={passengerSelections}
                onPassengerSelectionChange={handlePassengerSelectionChange}
              />

              <HotelSearchBlock
                initialData={hotelSearchData || undefined}
                onSearchDataChange={handleHotelSearchDataChange}
                onAddHotelSelection={handleAddHotelSelection}
                passengers={passengersFromHook}
                onManualResultsChange={handleManualResultsChange}
                manualSelections={manualSelections}
                onManualSelection={handleManualSelection}
              />

              {/* Manual room search results displayed outside HotelSearchBlock */}
              {activeManualRoomIndex !== null &&
                manualSearchResults.get(activeManualRoomIndex) && (
                  <div className="mt-4 p-4 border border-slate-200 rounded-lg bg-white">
                    <div className="text-sm font-medium text-slate-700 mb-3">
                      Resultats pour la chambre {activeManualRoomIndex + 1}
                    </div>
                    <ManualRoomResults
                      results={
                        manualSearchResults.get(activeManualRoomIndex) || []
                      }
                      onSelect={handleManualRoomSelect}
                    />
                  </div>
                )}

              {hotelSelections.length > 0 && (
                <SelectedHotelsList
                  selections={hotelSelections}
                  onRemove={handleRemoveHotelSelection}
                />
              )}

              <BlockTitle
                title={
                  selectedTrip ? selectedTrip.name : "Nouvelle Réservation"
                }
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
            </form>
            <QuoteList reservationId={initialData?.id || ""} />
          </div>

          {/* COLONNE DROITE: Résumé sticky */}
          <div className="w-80 flex-shrink-0">
            <div className="sticky top-[100px] max-h-[calc(100vh-120px)] overflow-y-auto">
              <ReservationSummary
                passengers={passengersFromHook}
                passengerSelections={passengerSelections}
                passengerInfoList={passengers}
                wizardHotelSelections={wizardHotelSelections}
                onRemoveHotelSelection={handleRemoveWizardHotelSelection}
                onCreateQuote={handleCreateQuote}
                onSave={submitReservation}
                isSubmitting={isSubmitting}
                isCreating={isCreating}
                isNewReservation={isNewReservation}
              />
            </div>
          </div>
        </div>
      </div>
    </HotelSearchFormProvider>
  );
}
