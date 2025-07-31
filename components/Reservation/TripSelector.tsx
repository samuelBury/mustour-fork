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

  const handleSearch = async (searchValue: string) => {
    if (searchValue.length < 2) {
      setTrips([]);
      return;
    }

    try {
      const result = await searchTrips(searchValue);
      if (result.success && result.data) {
        setTrips(result.data);
      }
    } catch (error) {
      setTrips([]);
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
      </LabelBlock>
    </div>
  );
};
