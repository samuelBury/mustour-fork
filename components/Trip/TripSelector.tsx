"use client";

import { useState } from "react";
import { Search, Plane } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import { Trip } from "@prisma/client";
import { useTripSelector } from "@/hooks/trip/useTripSelector";
import Input from "@/components/Form/Input";

interface TripSelectorProps {
  value?: string;
  onChange: (tripId: string | null) => void;
  showDirection?: boolean;
  direction?: "aller" | "retour";
  onDirectionChange?: (direction: "aller" | "retour") => void;
  placeholder?: string;
  label?: string;
  error?: string;
}

const TripSelector = ({
  value,
  onChange,
  showDirection = false,
  direction = "aller",
  onDirectionChange,
  placeholder = "Rechercher par code ou nom de voyage...",
  label = "Voyage",
  error,
}: TripSelectorProps) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [selectedTripName, setSelectedTripName] = useState<string>("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load trip data if value is provided (for editing)
  const { trip: loadedTrip } = useTripSelector({
    tripId: value,
    onTripLoaded: (trip) => {
      if (trip && trip.name) {
        setSelectedTripName(trip.name.toUpperCase());
      }
    },
  });

  const handleSearch = async (searchValue: string) => {
    setSearchValue(searchValue);

    if (searchValue.length < 2) {
      setTrips([]);
      setHasSearched(false);
      setShowSuggestions(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(false);

    try {
      const response = await fetch(
        `/api/trips/search?q=${encodeURIComponent(searchValue)}`
      );
      const data = await response.json();

      if (response.ok && Array.isArray(data)) {
        setTrips(data.map((trip) => trip.trip));
        setShowSuggestions(true);
      } else {
        setTrips([]);
      }
    } catch (error) {
      setTrips([]);
    } finally {
      setIsLoading(false);
      setHasSearched(true);
    }
  };

  const handleSelect = (trip: Trip) => {
    const tripName = trip.name?.toUpperCase() || trip.code || "Sans nom";
    setSelectedTripName(tripName);
    setSearchValue(tripName);
    onChange(trip.id);
    setShowSuggestions(false);
    setTrips([]);
  };

  const handleDirectionChange = (newDirection: "aller" | "retour") => {
    if (onDirectionChange) {
      onDirectionChange(newDirection);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSelectedTripName(value);
    handleSearch(value);
    if (!value) {
      onChange(null);
      setShowSuggestions(false);
    }
  };

  const handleInputFocus = () => {
    if (searchValue.length >= 2 && trips.length > 0) {
      setShowSuggestions(true);
    }
  };

  const handleInputBlur = () => {
    // Delay to allow click on suggestion
    setTimeout(() => {
      setShowSuggestions(false);
    }, 200);
  };

  const shouldShowEmptyState =
    searchValue.length >= 2 && hasSearched && trips.length === 0;
  const shouldShowLoader = searchValue.length >= 2 && isLoading;

  return (
    <div className="space-y-4">
      <LabelBlock
        label={label}
        icon={<Search />}
        error={error}
        className={{
          container: "w-full overflow-visible",
          content: "relative",
        }}
      >
        <div className="relative">
          <Input
            type="text"
            value={selectedTripName}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            placeholder={placeholder}
            className="w-full px-3 py-2 outline-none border-0"
          />

          {showSuggestions && trips.length > 0 && (
            <div className="absolute top-full left-0 w-full bg-white border border-slate-200 shadow-lg max-h-60 overflow-y-auto z-50">
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors cursor-pointer"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(trip);
                  }}
                >
                  <div className="font-semibold text-gray-900">
                    {trip.name?.toUpperCase() || trip.code || "Sans nom"}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(shouldShowLoader || shouldShowEmptyState) && showSuggestions && (
            <div className="absolute top-full left-0 w-full bg-white border border-slate-200 shadow-lg z-50">
              {shouldShowLoader && (
                <div className="px-4 py-3 text-gray-500 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                    Recherche en cours...
                  </div>
                </div>
              )}

              {shouldShowEmptyState && (
                <div className="px-4 py-3 text-gray-500 text-center">
                  Aucun voyage trouvé
                </div>
              )}
            </div>
          )}
        </div>
      </LabelBlock>

      {showDirection && (
        <LabelBlock
          label="Direction"
          icon={<Plane />}
          className={{
            container: "w-full",
            content: "flex gap-4",
          }}
        >
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <Input
                type="radio"
                name="direction"
                value="aller"
                checked={direction === "aller"}
                onChange={() => handleDirectionChange("aller")}
                className="w-4 h-4 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Aller</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Input
                type="radio"
                name="direction"
                value="retour"
                checked={direction === "retour"}
                onChange={() => handleDirectionChange("retour")}
                className="w-4 h-4 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Retour</span>
            </label>
          </div>
        </LabelBlock>
      )}
    </div>
  );
};

export default TripSelector;
