"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Checkbox from "@/components/Form/Checkbox";
import Button from "@/components/Button";
import { ArrowRight, Plus } from "lucide-react";
import { seatClassOptions } from "@/types/seatPurchase";
import {
  FlightSearchFormData,
  flightSearchFormSchema,
  TripType,
  FlightLeg,
} from "./types";
import { DeleteIcon } from "@/components/icons";
import { useMultiLegFlightSearch } from "@/hooks/useMultiLegFlightSearch";
import { FlightSearchFormResults } from "./FlightSearchFormResults";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";

const TRIP_TYPE_OPTIONS: { id: TripType; label: string }[] = [
  { id: "ONE_WAY", label: "Aller simple" },
  { id: "RETURN_TRIP", label: "Aller-retour" },
  { id: "MULTI_DESTINATION", label: "multi-travel" },
];

const createEmptyLeg = (): FlightLeg => ({
  departureDate: "",
  departureCity: "",
  departureAirport: "",
  arrivalCity: "",
  arrivalAirport: "",
});

interface FlightSearchFormProps {
  passengers?: PassengerInfo[];
  passengerSelections?: ReservationSelections;
  onPassengerSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
}

export const Form = ({
  passengers,
  passengerSelections,
  onPassengerSelectionChange,
}: FlightSearchFormProps) => {
  const { register, control, handleSubmit, watch, setValue, getValues } =
    useForm<FlightSearchFormData>({
      resolver: zodResolver(flightSearchFormSchema),
      defaultValues: {
        tripType: "ONE_WAY",
        legs: [createEmptyLeg()],
        returnDate: "",
        seatClass: "economy",
        directFlightsOnly: false,
        internalFlightsOnly: true,
      },
    });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "legs",
  });

  const tripType = watch("tripType");
  const formData = watch();

  // Hook de recherche multi-leg
  const {
    state: searchState,
    currentLegDefinition,
    searchCurrentLeg,
    resetSearch,
    canSearchNextLeg,
    goToNextLeg,
    goToPreviousLeg,
    hasNextLeg,
    hasPreviousLeg,
  } = useMultiLegFlightSearch({ formData });

  // Gérer le changement de type de voyage
  const handleTripTypeChange = useCallback(
    (newTripType: TripType) => {
      const currentLegs = getValues("legs");
      const firstLeg = currentLegs[0] || createEmptyLeg();

      setValue("tripType", newTripType);
      // Réinitialiser la recherche quand le type de voyage change
      resetSearch();

      if (newTripType === "ONE_WAY" || newTripType === "RETURN_TRIP") {
        // Une seule ligne pour aller simple et aller-retour
        replace([firstLeg]);
      } else if (newTripType === "MULTI_DESTINATION") {
        if (currentLegs.length < 2) {
          const secondLeg: FlightLeg = {
            departureDate: "",
            departureCity: firstLeg.arrivalCity || "",
            departureAirport: firstLeg.arrivalAirport || "",
            arrivalCity: "",
            arrivalAirport: "",
          };
          replace([firstLeg, secondLeg]);
        }
      }
    },
    [getValues, setValue, replace, resetSearch]
  );

  // Ajouter une ligne (multi-destination)
  const handleAddLeg = useCallback(() => {
    const currentLegs = getValues("legs");
    const lastLeg = currentLegs[currentLegs.length - 1];
    append({
      departureDate: "",
      departureCity: lastLeg?.arrivalCity || "",
      departureAirport: lastLeg?.arrivalAirport || "",
      arrivalCity: "",
      arrivalAirport: "",
    });
  }, [getValues, append]);

  const onSubmit = async () => {
    if (canSearchNextLeg) {
      await searchCurrentLeg();
    }
  };

  return (
    <>
      {/* Trip Type Selector + Class + Checkboxes */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        {/* Trip Type Buttons */}
        <div className="flex gap-2">
          {TRIP_TYPE_OPTIONS.map(({ id, label }) => (
            <Button
              key={id}
              variant="transparent"
              onClick={() => handleTripTypeChange(id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                tripType === id
                  ? "bg-[#2C4A64] text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              {label}
            </Button>
          ))}
        </div>

        {/* Class Dropdown */}
        <Select
          {...register("seatClass")}
          options={seatClassOptions}
          className="w-40 bg-white text-black"
        />

        {/* Checkboxes */}
        <Checkbox {...register("directFlightsOnly")} label="Vol directs" />
        <Checkbox {...register("internalFlightsOnly")} label="Vol interne" />
      </div>

      {/* Flight Legs */}
      <div className="space-y-4">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="grid grid-cols-[1fr_1fr_1fr_auto_1fr_1fr_auto] items-end gap-3"
          >
            {/* Date */}
            <div className="flex flex-col">
              <label className="text-sm text-gray-600 mb-1">
                Date de départ
              </label>
              <Input
                type="date"
                {...register(`legs.${index}.departureDate`)}
                className="w-full border border-gray-300 rounded-md"
              />
            </div>
            {tripType === "RETURN_TRIP" && (
              <div className="mt-4 flex items-end gap-3">
                <div className="flex flex-col">
                  <label className="text-sm text-gray-600 mb-1">
                    Date de retour
                  </label>
                  <Input
                    type="date"
                    {...register("returnDate")}
                    className="w-48 border border-gray-300 rounded-md"
                  />
                </div>
              </div>
            )}

            {/* Departure City */}
            <div className="flex flex-col">
              <label className="text-sm text-gray-600 mb-1">
                Ville de départ
              </label>
              <Input
                {...register(`legs.${index}.departureCity`)}
                placeholder="Ville"
                className="w-full border border-gray-300 rounded-md"
              />
            </div>

            {/* Departure Airport */}
            <div className="flex flex-col">
              <label className="text-sm text-gray-600 mb-1">
                Aéroport de départ
              </label>
              <Input
                {...register(`legs.${index}.departureAirport`)}
                placeholder="Aéroport"
                className="w-full border border-gray-300 rounded-md"
              />
            </div>

            {/* Arrow */}
            <div className="pb-2">
              <ArrowRight className="w-5 h-5 text-gray-400" />
            </div>

            {/* Arrival City */}
            <div className="flex flex-col">
              <label className="text-sm text-gray-600 mb-1">
                Ville d&apos;arrivée
              </label>
              <Input
                {...register(`legs.${index}.arrivalCity`)}
                placeholder="Ville"
                className="w-full border border-gray-300 rounded-md bg-slate-100"
              />
            </div>

            {/* Arrival Airport */}
            <div className="flex flex-col">
              <label className="text-sm text-gray-600 mb-1">
                Aéroport d&apos;arrivée
              </label>
              <Input
                {...register(`legs.${index}.arrivalAirport`)}
                placeholder="Aéroport"
                className="w-full border border-gray-300 rounded-md bg-slate-100"
              />
            </div>

            {/* Remove button (multi-destination only, if more than 2 legs) */}
            <div className="pb-2">
              {tripType === "MULTI_DESTINATION" && fields.length > 2 ? (
                <Button
                  variant="transparent"
                  onClick={() => remove(index)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded"
                >
                  <DeleteIcon size="md" />
                </Button>
              ) : (
                <div className="w-10" />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Return date (for RETURN_TRIP only) */}

      {/* Add leg button (multi-destination only) */}
      {tripType === "MULTI_DESTINATION" && (
        <Button
          variant="transparent"
          onClick={handleAddLeg}
          className="mt-4 flex items-center gap-2 text-blue-600 hover:text-blue-800"
        >
          <Plus className="w-4 h-4" />
          Ajouter une destination
        </Button>
      )}

      {/* Search Button */}
      <div className="mt-6">
        <Button
          onClick={handleSubmit(onSubmit)}
          disabled={!canSearchNextLeg || searchState.isSearching}
          className="bg-sky-400 hover:bg-sky-500 text-white px-8 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {searchState.isSearching ? "Recherche..." : "Rechercher"}
        </Button>
      </div>

      {/* Search Results */}
      <FlightSearchFormResults
        state={searchState}
        currentLegDefinition={currentLegDefinition}
        onNext={goToNextLeg}
        onPrevious={goToPreviousLeg}
        hasNext={hasNextLeg}
        hasPrevious={hasPreviousLeg}
        passengers={passengers}
        passengerSelections={passengerSelections}
        onPassengerSelectionChange={onPassengerSelectionChange}
      />
    </>
  );
};

export default Form;
