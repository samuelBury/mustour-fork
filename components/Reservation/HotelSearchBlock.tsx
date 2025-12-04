"use client";

import { Building, MapPin, Calendar, Star } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import RoomConfigPopover from "@/components/Form/RoomConfigPopover";
import { useHotelSearch } from "@/hooks/useHotelSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import { HotelSelectionData } from "@/types/reservation/hotelSelection";
import { Passenger } from "@/types/reservation";
import Button from "@/components/Button";
import HotelResults from "./HotelResults";

interface HotelSearchBlockProps {
  initialData?: HotelSearchFormData;
  onSearchDataChange?: (data: HotelSearchFormData) => void;
  onAddHotelSelection?: (selection: HotelSelectionData) => void;
  passengers?: Passenger[];
}

const HotelSearchBlock = ({
  initialData,
  onSearchDataChange,
  onAddHotelSelection,
  passengers = [],
}: HotelSearchBlockProps) => {
  const {
    formValues: { hotelName, rating, country, city, checkInDate, checkOutDate },
    handlers: {
      handleHotelNameChange,
      handleRatingChange,
      handleCountryChange,
      handleCityChange,
      handleCheckInDateChange,
      handleCheckOutDateChange,
      handleAssignmentsChange,
    },
    roomAssignments,
    passengersWithId,
    searchResults,
    isLoading,
    handleSubmit,
    errors,
  } = useHotelSearch({ initialData, onSearchDataChange, passengers });
  // Calculate minimum date for check-in (today)
  const today = new Date().toISOString().split("T")[0];

  // Calculate minimum date for check-out (day after check-in)
  const minCheckOutDate = checkInDate
    ? new Date(new Date(checkInDate).getTime() + 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
    : today;

  return (
    <>
      <BlockTitle
        title="Recherche d'hébergement"
        icon={<Building className="w-5 h-5" />}
        color="#2E7D32"
        defaultFolded={false}
      >
        <div className="space-y-4">
          {/* Hotel Name and Rating */}
          <div className="grid grid-cols-3 gap-2">
            <LabelBlock
              label="Nom de l'hôtel"
              icon={Building}
              error={errors.hotelName?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <Input
                value={hotelName || ""}
                onChange={(e) => handleHotelNameChange(e.target.value)}
                placeholder="Nom de l'hôtel"
                className="w-full"
              />
            </LabelBlock>

            <LabelBlock
              label="Classement"
              icon={Star}
              error={errors.rating?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRatingChange(star)}
                    className="cursor-pointer p-0 bg-transparent border-0"
                  >
                    <Star
                      size={24}
                      fill={(rating || 0) >= star ? "#FFD700" : "none"}
                      stroke={(rating || 0) >= star ? "#FFD700" : "#CBD5E0"}
                    />
                  </button>
                ))}
                {rating && rating > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleRatingChange(0)}
                    className="ml-2 text-xs text-gray-500 hover:text-gray-700"
                  >
                    Réinitialiser
                  </button>
                ) : null}
              </div>
            </LabelBlock>
            <LabelBlock
              label="Pays"
              icon={MapPin}
              error={errors.country?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <Input
                value={country || ""}
                onChange={(e) => handleCountryChange(e.target.value)}
                placeholder="Pays"
                className="w-full"
              />
            </LabelBlock>
          </div>

          {/* Country and City */}
          <div className="grid grid-cols-3 gap-2">
            <LabelBlock
              label="Ville"
              icon={MapPin}
              error={errors.city?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <Input
                value={city || ""}
                onChange={(e) => handleCityChange(e.target.value)}
                placeholder="Ville"
                className="w-full"
              />
            </LabelBlock>
            <LabelBlock
              label="Date d'arrivée"
              icon={Calendar}
              error={errors.checkInDate?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <Input
                type="date"
                value={checkInDate}
                onChange={(e) => handleCheckInDateChange(e.target.value)}
                min={today}
                className="w-full"
              />
            </LabelBlock>

            <LabelBlock
              label="Date de départ"
              icon={Calendar}
              error={errors.checkOutDate?.message}
              className={{
                containerOuter: "max-w-none",
              }}
            >
              <Input
                type="date"
                value={checkOutDate}
                onChange={(e) => handleCheckOutDateChange(e.target.value)}
                min={minCheckOutDate}
                disabled={!checkInDate}
                className="w-full"
              />
            </LabelBlock>
          </div>

          {/* Room Configuration */}
          <RoomConfigPopover
            passengers={passengersWithId}
            roomAssignments={roomAssignments}
            onAssignmentsChange={handleAssignmentsChange}
            errors={{
              rooms: errors.rooms?.message,
            }}
          />
        </div>
        <Button variant="primary" onClick={handleSubmit}>
          Rechercher des hôtels
        </Button>
      </BlockTitle>

      {/* Affichage des résultats de recherche */}
      {searchResults && (
        <HotelResults
          results={searchResults}
          isLoading={isLoading}
          checkInDate={checkInDate}
          checkOutDate={checkOutDate}
          onAddHotelSelection={onAddHotelSelection}
        />
      )}
    </>
  );
};

export default HotelSearchBlock;
