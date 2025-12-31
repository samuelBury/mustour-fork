"use client";

/**
 * HotelSearchForm - Formulaire de recherche d'hôtels.
 *
 * Étape 1: Recherche et sélection d'un hôtel uniquement.
 * La sélection des chambres sera ajoutée dans une étape ultérieure.
 *
 * Ce composant gère:
 * - Le formulaire de recherche (dates, localisation, étoiles, chambres)
 * - L'attribution des passagers aux chambres virtuelles (RoomSlots)
 * - Les filtres par chambre (type, vue, options)
 * - L'affichage des résultats (liste des hôtels)
 *
 * @see useHotelSearchForm pour la gestion du formulaire
 * @see useMultiRoomHotelSearch pour la gestion de la recherche
 */

import { useRef } from "react";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Button from "@/components/Button";
import Checkbox from "@/components/Form/Checkbox";
import { starsOptions } from "@/app/constants/hosting";
import { useHotelSearchFormContext } from "./HotelSearchFormContext";
import { useMultiRoomHotelSearchContext } from "./MultiRoomHotelSearchContext";
import OptionsFilter from "./OptionsFilter";
import RoomCountSelector from "./RoomCountSelector";
import RoomCard from "./RoomSlotCard";
import PassengerPanel from "./PassengerPanel";
import HotelSearchResults from "./HotelSearchResults";
import { PassengerInfo } from "./types";
import { HotelWithRooms } from "@/types/reservation/hotelSearch";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";
import { Search } from "lucide-react";
import { roomTypeOptions } from "@/components/Hosting/RoomDetails/RoomDetailsService";

interface HotelSearchFormProps {
  /** Liste des passagers pour l'attribution aux chambres */
  passengers?: PassengerInfo[];
  /** Callback appelé quand un hôtel est sélectionné */
  onHotelSelected?: (hotel: HotelWithRooms) => void;
}

const HotelSearchForm = ({
  passengers = [],
  onHotelSelected,
}: HotelSearchFormProps) => {
  // =========================================================================
  // Ref pour le scroll vers les résultats
  // =========================================================================
  const resultsRef = useRef<HTMLDivElement>(null);

  // =========================================================================
  // Hook formulaire (gestion du formulaire et des RoomSlots) - depuis le contexte
  // =========================================================================
  const {
    // Form fields
    checkInDate,
    setCheckInDate,
    checkOutDate,
    setCheckOutDate,
    location,
    setLocation,
    stars,
    setStars,

    // Rooms
    rooms,
    roomCount,
    handleRoomCountChange,

    // Room selection
    selectedRoomIndices,
    toggleRoomSelection,

    // Filter
    currentFilter,
    updateCurrentFilter,
    updateOptions,
    applyFilterToSelectedRooms,

    // Passenger assignment
    selectedPassengerIds,
    togglePassengerSelection,
    assignPassengersToRoom,
    removePassengerFromRoom,
    isPassengerAssigned,
    isPassengerSelected,
    getPassengerRoomIndex,

    // Form state
    formState,
  } = useHotelSearchFormContext();

  // =========================================================================
  // Hook recherche (gestion des résultats) - depuis le contexte
  // =========================================================================
  const {
    state: searchState,
    searchHotels,
    selectHotel,
    validateSelection,
  } = useMultiRoomHotelSearchContext();

  // =========================================================================
  // Options et handlers
  // =========================================================================

  // Stars options with empty option
  const starsSelectOptions = [
    { label: "Catégorie", value: "" },
    ...starsOptions,
  ];

  /**
   * Lance la recherche d'hôtels et scroll vers les résultats.
   */
  const handleSearchClick = async () => {
    await searchHotels();
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /**
   * Gère la sélection d'un hôtel.
   * Met à jour l'état local et notifie le parent.
   */
  const handleSelectHotel = (hotel: HotelWithRooms) => {
    selectHotel(hotel);
    onHotelSelected?.(hotel);
  };

  const handleRoomCardClick = (roomIndex: number) => {
    if (selectedPassengerIds.length > 0) {
      assignPassengersToRoom(roomIndex);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Badge */}
      <div className="inline-block bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium">
        Hébergement simple
      </div>

      {/* Search Form Section */}
      <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-6 space-y-6 shadow-sm">
        {/* First row: Dates, Location, Category, Room Count */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Date de début
            </label>
            <Input
              type="date"
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
              className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all px-4"
              data-testid="check-in-date"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Date de fin
            </label>
            <Input
              type="date"
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all px-4"
              data-testid="check-out-date"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Pays / Ville / adresse
            </label>
            <Input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Localisation"
              className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all placeholder:text-gray-400 px-4"
              data-testid="location-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Catégorie
            </label>
            <Select
              value={stars?.toString() || ""}
              onChange={(e) =>
                setStars(e.target.value ? Number(e.target.value) : null)
              }
              options={starsSelectOptions}
              className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all px-4"
              data-testid="stars-select"
            />
          </div>

          <div className="flex items-end pb-1">
            <RoomCountSelector
              count={roomCount}
              onChange={handleRoomCountChange}
              min={1}
              max={10}
            />
          </div>
        </div>

        {/* Second row: Room Selection Checkboxes */}
        <div className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm space-y-5">
          {/* Room checkboxes */}
          <div className="flex flex-wrap gap-4">
            {rooms.map((room) => (
              <Checkbox
                key={room.id}
                checked={selectedRoomIndices.includes(room.index)}
                onChange={() => toggleRoomSelection(room.index)}
                label={`Chambre ${room.index + 1}`}
                data-testid={`room-checkbox-${room.index}`}
              />
            ))}
          </div>

          {/* Filter controls */}
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[150px]">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Type de chambre
              </label>
              <Select
                value={currentFilter.roomType || ""}
                onChange={(e) =>
                  updateCurrentFilter({ roomType: e.target.value })
                }
                options={[
                  { label: "Sélectionnez un type de chambre", value: "" },
                  ...roomTypeOptions.roomTypes,
                ]}
                className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all px-4"
              />
            </div>

            <div className="min-w-[150px]">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Vue
              </label>
              <Select
                value={currentFilter.view || ""}
                onChange={(e) => updateCurrentFilter({ view: e.target.value })}
                options={roomTypeOptions.viewOptions}
                className="w-full h-12 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all px-4"
              />
            </div>

            <div className="flex-1">
              <OptionsFilter
                selectedOptions={currentFilter.options}
                onChange={updateOptions}
              />
            </div>
          </div>

          {/* Apply Filters Button */}
          <div className="flex justify-end">
            <Button
              onClick={applyFilterToSelectedRooms}
              disabled={selectedRoomIndices.length === 0}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg disabled:opacity-50 shadow-md hover:shadow-lg transition-all"
              data-testid="apply-filters-button"
            >
              Appliquer les filtres
            </Button>
          </div>
        </div>
      </div>

      {/* Room Cards and Passengers Section */}
      <div className="flex gap-4 overflow-x-auto pb-2">
        {/* Passengers Panel */}
        <PassengerPanel
          passengers={passengers}
          selectedPassengerIds={selectedPassengerIds}
          onTogglePassenger={togglePassengerSelection}
          isPassengerAssigned={isPassengerAssigned}
          isPassengerSelected={isPassengerSelected}
          getPassengerRoomIndex={getPassengerRoomIndex}
        />

        {/* Room Cards */}
        {rooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            passengers={passengers}
            isHighlighted={selectedPassengerIds.length > 0}
            onAddClick={() => handleRoomCardClick(room.index)}
            onRemovePassenger={(passengerId) =>
              removePassengerFromRoom(room.index, passengerId)
            }
          />
        ))}
      </div>

      {/* Search Button */}
      <div className="flex justify-center">
        <Button
          onClick={handleSearchClick}
          disabled={searchState.isSearching}
          className="bg-gray-800 hover:bg-gray-900 text-white px-8 py-3 rounded-lg disabled:opacity-50 flex items-center gap-2"
        >
          <Search className="w-5 h-5" />
          {searchState.isSearching ? "Recherche..." : "Rechercher"}
        </Button>
      </div>

      {/* ===================================================================== */}
      {/* Résultats de recherche */}
      {/* ===================================================================== */}
      <div ref={resultsRef}>
        <HotelSearchResults
          state={searchState}
          onSelectHotel={handleSelectHotel}
          roomSlots={rooms}
          passengers={passengers}
          checkInDate={checkInDate}
          checkOutDate={checkOutDate}
          onValidateSelection={validateSelection}
        />
      </div>
    </div>
  );
};

export default HotelSearchForm;
