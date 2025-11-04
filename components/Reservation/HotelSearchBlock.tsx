"use client";

import { Building, MapPin, Calendar } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import RoomConfigPopover from "@/components/Form/RoomConfigPopover";
import { useHotelSearch } from "@/hooks/useHotelSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";

// Static country list - can be replaced with dynamic data later
const countries = [
  { value: "", label: "Sélectionner un pays" },
  { value: "FR", label: "France" },
  { value: "ES", label: "Espagne" },
  { value: "IT", label: "Italie" },
  { value: "DE", label: "Allemagne" },
  { value: "GB", label: "Royaume-Uni" },
  { value: "US", label: "États-Unis" },
  { value: "CA", label: "Canada" },
  { value: "MA", label: "Maroc" },
  { value: "TN", label: "Tunisie" },
  { value: "EG", label: "Égypte" },
  { value: "TR", label: "Turquie" },
  { value: "AE", label: "Émirats Arabes Unis" },
  { value: "JP", label: "Japon" },
  { value: "TH", label: "Thaïlande" },
  { value: "PT", label: "Portugal" },
  { value: "GR", label: "Grèce" },
  { value: "CH", label: "Suisse" },
  { value: "BE", label: "Belgique" },
  { value: "NL", label: "Pays-Bas" },
  { value: "AT", label: "Autriche" },
];

// Static city list filtered by country - can be replaced with dynamic data later
const citiesByCountry: Record<string, Array<{ value: string; label: string }>> = {
  FR: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Paris", label: "Paris" },
    { value: "Lyon", label: "Lyon" },
    { value: "Marseille", label: "Marseille" },
    { value: "Nice", label: "Nice" },
    { value: "Toulouse", label: "Toulouse" },
    { value: "Bordeaux", label: "Bordeaux" },
    { value: "Strasbourg", label: "Strasbourg" },
    { value: "Lille", label: "Lille" },
  ],
  ES: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Madrid", label: "Madrid" },
    { value: "Barcelona", label: "Barcelone" },
    { value: "Valencia", label: "Valence" },
    { value: "Seville", label: "Séville" },
    { value: "Malaga", label: "Malaga" },
    { value: "Bilbao", label: "Bilbao" },
  ],
  IT: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Rome", label: "Rome" },
    { value: "Milan", label: "Milan" },
    { value: "Venice", label: "Venise" },
    { value: "Florence", label: "Florence" },
    { value: "Naples", label: "Naples" },
    { value: "Turin", label: "Turin" },
  ],
  MA: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Marrakech", label: "Marrakech" },
    { value: "Casablanca", label: "Casablanca" },
    { value: "Fes", label: "Fès" },
    { value: "Rabat", label: "Rabat" },
    { value: "Agadir", label: "Agadir" },
    { value: "Tangier", label: "Tanger" },
  ],
  TN: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Tunis", label: "Tunis" },
    { value: "Hammamet", label: "Hammamet" },
    { value: "Sousse", label: "Sousse" },
    { value: "Djerba", label: "Djerba" },
    { value: "Monastir", label: "Monastir" },
  ],
  EG: [
    { value: "", label: "Sélectionner une ville" },
    { value: "Cairo", label: "Le Caire" },
    { value: "Hurghada", label: "Hurghada" },
    { value: "Sharm El Sheikh", label: "Charm el-Cheikh" },
    { value: "Luxor", label: "Louxor" },
    { value: "Alexandria", label: "Alexandrie" },
  ],
  // Add more countries and cities as needed
};

// Default cities when no country is selected
const defaultCities = [{ value: "", label: "Sélectionner d'abord un pays" }];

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
    country,
    city,
    checkInDate,
    checkOutDate,
    rooms,
    handleCountryChange,
    handleCityChange,
    handleCheckInDateChange,
    handleCheckOutDateChange,
    handleRoomsChange,
    handleSubmit,
  } = useHotelSearch({ initialData, onSearchDataChange });

  // Get cities for selected country
  const availableCities = country ? (citiesByCountry[country] || defaultCities) : defaultCities;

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
        {/* Destination - Country and City */}
        <div className="grid grid-cols-2 gap-2">
          <LabelBlock
            label="Pays"
            icon={MapPin}
            error={errors.country?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Select
              value={country}
              onChange={(e) => handleCountryChange(e.target.value)}
              options={countries}
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            label="Ville"
            icon={MapPin}
            error={errors.city?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              options={availableCities}
              disabled={!country}
              className="w-full"
            />
          </LabelBlock>
        </div>

        {/* Dates - Check-in and Check-out */}
        <div className="grid grid-cols-2 gap-2">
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
          rooms={rooms}
          onRoomsChange={handleRoomsChange}
          errors={{
            rooms: errors.rooms?.message,
          }}
        />

        {/* Display summary of selected rooms */}
        {rooms.length > 0 && (
          <div className="bg-gray-50 p-3 rounded-md">
            <div className="text-sm text-gray-600">
              <div className="font-medium mb-1">Résumé de la recherche:</div>
              {rooms.map((room, index) => {
                const totalGuests = room.adults + room.childrens + room.babies;
                const [capacity, category] = room.roomType.split('-');
                return (
                  <div key={index} className="text-xs">
                    • Chambre {index + 1}: {category} ({capacity} pers. max) -
                    {" "}{totalGuests} occupant{totalGuests > 1 ? 's' : ''}
                    {" "}({room.adults} adulte{room.adults > 1 ? 's' : ''}
                    {room.childrens > 0 && `, ${room.childrens} enfant${room.childrens > 1 ? 's' : ''}`}
                    {room.babies > 0 && `, ${room.babies} bébé${room.babies > 1 ? 's' : ''}`})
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