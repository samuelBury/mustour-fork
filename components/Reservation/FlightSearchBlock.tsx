"use client";

import { Plane, MapPinned, Calendar } from "lucide-react";
import Image from "next/image";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { useFlightSearch } from "@/hooks/useFlightSearch";
import {
  TripType,
  FlightSearchFormData,
} from "@/types/reservation/flightSearch";
import { Passenger } from "@/types/reservation";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";
import Button from "@/components/Button";
import { FlightSearchResults } from "./FlightSearchResults";
import { TripDataFromServer } from "@/lib/trip/helpers";

interface FlightSearchBlockProps {
  initialData?: FlightSearchFormData;
  onSearchDataChange?: (data: FlightSearchFormData) => void;
  passengers?: Passenger[];
  selectedTripId?: string;
  tripData?: TripDataFromServer;
  passengerInfoList?: PassengerInfo[];
  passengerSelections?: ReservationSelections;
  onPassengerSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
}

const FlightSearchBlock = ({
  initialData,
  onSearchDataChange,
  passengers,
  selectedTripId,
  tripData,
  passengerInfoList,
  passengerSelections,
  onPassengerSelectionChange,
}: FlightSearchBlockProps) => {
  const {
    register,
    errors,
    tripType,
    handleTripTypeChange,
    handleSubmit,
    notifyChange,
    searchResults,
    isLoading,
  } = useFlightSearch({
    initialData,
    onSearchDataChange,
    passengers,
    tripId: selectedTripId,
  });

  const tripTypeOptions = [
    { value: "ALLER_SIMPLE", label: "Aller simple" },
    { value: "ALLER_RETOUR", label: "Aller-retour" },
  ];

  return (
    <BlockTitle
      title="Recherche de vol"
      icon={<Plane className="w-5 h-5" />}
      color="#1B4965"
      defaultFolded={false}
      rightElementOutside={
        <div className="ml-4">
          {" "}
          <LabelBlock label="Type de voyage" error={errors.tripType?.message}>
            <Select
              options={[
                { value: "", label: "Sélectionner..." },
                ...tripTypeOptions,
              ]}
              value={tripType}
              onChange={(e) => handleTripTypeChange(e.target.value as TripType)}
              className="w-full"
            />
          </LabelBlock>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Section Aller */}

        <div className="grid grid-cols-[auto_1fr_1fr_1fr] gap-1">
          <div className="flex items-center gap-2 bg-white p-3 rounded-lg shadow-md ">
            <span className="text-sm font-semibold mr-3 text-gray-700">
              Aller
            </span>
            <Image
              src="/svgs/plane.svg"
              alt="Avion aller"
              width={80}
              height={80}
            />
          </div>
          <LabelBlock
            label="Ville de départ"
            icon={MapPinned}
            error={errors.departure?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("departure", {
                onChange: notifyChange,
              })}
              placeholder="Ville de départ"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            label="Vers"
            icon={MapPinned}
            error={errors.arrival?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("arrival", {
                onChange: notifyChange,
              })}
              placeholder="Ville d'arrivée"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            label="Date de départ"
            icon={Calendar}
            error={errors.departureDate?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("departureDate", {
                onChange: notifyChange,
              })}
              type="date"
              className="w-full"
            />
          </LabelBlock>
        </div>

        {tripType === "ALLER_RETOUR" && (
          <>
            {/* Section Retour */}
            <div className="grid grid-cols-[auto_1fr_1fr_1fr] gap-2">
              <div className="flex items-center gap-2 mb-3 bg-white p-3 rounded-lg shadow-md w-fit">
                <span className="text-sm font-semibold text-gray-700">
                  Retour
                </span>
                <Image
                  src="/svgs/plane.svg"
                  alt="Avion retour"
                  width={80}
                  height={80}
                  className="transform scale-x-[-1]"
                />
              </div>
              <LabelBlock
                label="Ville de retour"
                icon={MapPinned}
                error={errors.return?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("return", {
                    onChange: notifyChange,
                  })}
                  placeholder="Ville de retour"
                  className="w-full"
                />
              </LabelBlock>

              <LabelBlock
                label="Vers"
                icon={MapPinned}
                error={errors.returnArrival?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("returnArrival", {
                    onChange: notifyChange,
                  })}
                  placeholder="Vers"
                  className="w-full"
                />
              </LabelBlock>
              <LabelBlock
                label="Date de retour"
                icon={Calendar}
                error={errors.returnDate?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("returnDate", {
                    onChange: notifyChange,
                  })}
                  type="date"
                  className="w-full"
                />
              </LabelBlock>
            </div>
          </>
        )}
      </div>
      <Button onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? "Recherche en cours..." : "Rechercher"}
      </Button>
      {searchResults && (
        <>
          <FlightSearchResults
            tripData={tripData}
            searchResults={searchResults}
            searchDirection="aller"
            passengers={passengerInfoList}
            selections={passengerSelections}
            onSelectionChange={onPassengerSelectionChange}
          />
          {tripType === "ALLER_RETOUR" &&
            searchResults.data?.return &&
            searchResults.data.return.length > 0 && (
              <FlightSearchResults
                tripData={tripData}
                searchResults={searchResults}
                searchDirection="retour"
                passengers={passengerInfoList}
                selections={passengerSelections}
                onSelectionChange={onPassengerSelectionChange}
              />
            )}
        </>
      )}
    </BlockTitle>
  );
};

export default FlightSearchBlock;
