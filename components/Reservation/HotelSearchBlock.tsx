"use client";

import { Building, MapPin, Calendar, Star } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import RoomConfigPopover from "@/components/Form/RoomConfigPopover";
import { useHotelSearch } from "@/hooks/useHotelSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";

interface HotelSearchBlockProps {
  initialData?: HotelSearchFormData;
  onSearchDataChange?: (data: HotelSearchFormData) => void;
}

const HotelSearchBlock = ({
  initialData,
  onSearchDataChange,
}: HotelSearchBlockProps) => {
  const {
    register,
    errors,
    hotelName,
    rating,
    country,
    city,
    checkInDate,
    checkOutDate,
    rooms,
    handleHotelNameChange,
    handleRatingChange,
    handleCountryChange,
    handleCityChange,
    handleCheckInDateChange,
    handleCheckOutDateChange,
    handleRoomsChange,
    handleSubmit,
  } = useHotelSearch({ initialData, onSearchDataChange });
  console.log("initialData", initialData);
  // Calculate minimum date for check-in (today)
  const today = new Date().toISOString().split("T")[0];

  // Calculate minimum date for check-out (day after check-in)
  const minCheckOutDate = checkInDate
    ? new Date(new Date(checkInDate).getTime() + 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
    : today;

  return (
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

        {/* Dates - Check-in and Check-out */}
        <div className="grid grid-cols-2 gap-2"></div>

        {/* Room Configuration */}
        <RoomConfigPopover
          rooms={rooms}
          onRoomsChange={handleRoomsChange}
          errors={{
            rooms: errors.rooms?.message,
          }}
        />

        {/* Display summary of selected criteria */}
        {(hotelName || rating || country || city || rooms.length > 0) && (
          <div className="bg-gray-50 p-3 rounded-md">
            <div className="text-sm text-gray-600">
              <div className="font-medium mb-1">Résumé de la recherche:</div>
              {hotelName && <div className="text-xs">• Hôtel: {hotelName}</div>}
              {rating && rating > 0 && (
                <div className="text-xs">
                  • Classement: {rating} étoile{rating > 1 ? "s" : ""}
                </div>
              )}
              {country && <div className="text-xs">• Pays: {country}</div>}
              {city && <div className="text-xs">• Ville: {city}</div>}
              {rooms.map((room, index) => {
                const totalGuests = room.adults + room.childrens + room.babies;
                const [capacity, category] = room.roomType.split("-");
                return (
                  <div key={index} className="text-xs">
                    • Chambre {index + 1}: {category} ({capacity} pers. max) -{" "}
                    {totalGuests} occupant{totalGuests > 1 ? "s" : ""} (
                    {room.adults} adulte{room.adults > 1 ? "s" : ""}
                    {room.childrens > 0 &&
                      `, ${room.childrens} enfant${
                        room.childrens > 1 ? "s" : ""
                      }`}
                    {room.babies > 0 &&
                      `, ${room.babies} bébé${room.babies > 1 ? "s" : ""}`}
                    )
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BlockTitle>
  );
};

export default HotelSearchBlock;
