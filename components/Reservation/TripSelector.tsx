"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Autocomplete from "@/components/Form/Autocomplete";
import { Trip } from "@prisma/client";
import { searchTrips } from "@/actions/createReservation";
import { formatDate } from "@/utils/date";

interface TripSelectorProps {
  onChange: (tripId: string) => void;
  error?: string;
}

export const TripSelector = ({ onChange, error }: TripSelectorProps) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const handleSearch = async (searchValue: string) => {
    setSearchValue(searchValue);

    if (searchValue.length < 2) {
      setTrips([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(false);

    try {
      const result = await searchTrips(searchValue);
      console.log("result", result);
      if (result.success && result.data) {
        setTrips(result.data);
      }
    } catch (error) {
      setTrips([]);
    } finally {
      setIsLoading(false);
      setHasSearched(true);
    }
  };

  const handleSelect = (item: { label: string; link: string }) => {
    const trip = trips.find((t) => t.id === item.link);
    if (trip) {
      onChange(trip.id);
    }
  };

  const renderTripItem = (item: { label: string; link: string }) => {
    const trip = trips.find((t) => t.id === item.link);
    if (!trip) return item.label;

    return (
      <div>
        <div className="font-semibold text-gray-900">
          {trip?.name?.toUpperCase()}
        </div>
        <div className="text-sm text-gray-600 mt-1">
          <span className="inline-block">
            Du {formatDate(trip.startDate)} au {formatDate(trip.endDate)}
          </span>
          {trip.city && (
            <span className="inline-block ml-3">• {trip.city}</span>
          )}
        </div>
      </div>
    );
  };

  // Transform trips to autocomplete format
  const suggestions = trips.map((trip) => ({
    label: `${trip?.name?.toUpperCase()}`,
    link: trip.id,
  }));

  const shouldShowEmptyState =
    searchValue.length >= 2 && hasSearched && trips.length === 0;
  const shouldShowLoader = searchValue.length >= 2 && isLoading;

  return (
    <div>
      <LabelBlock
        label="Voyage"
        icon={<Search />}
        error={error}
        className={{
          container: "w-full overflow-visible",
          content: "relative",
        }}
      >
        <div className="relative">
          <Autocomplete
            suggestions={suggestions}
            renderItem={renderTripItem}
            onSelect={handleSelect}
            onSearch={handleSearch}
            placeholder="Rechercher par code ou nom de voyage..."
            classNames={{
              container: "w-full",
              input: "w-full px-3 py-2 outline-none border-0",
              list: "border border-slate-200 shadow-lg max-h-60 overflow-y-auto z-50",
              item: "px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors",
            }}
          />

          {(shouldShowLoader || shouldShowEmptyState) && (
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
    </div>
  );
};
