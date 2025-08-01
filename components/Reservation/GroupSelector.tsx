"use client";

import { useState, useEffect, useRef } from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import GroupGrid from "./GroupGrid";
import { Trip } from "@prisma/client";
import { searchTrips } from "@/actions/createReservation";
import { Loader2, Search } from "lucide-react";

interface GroupSelectorProps {
  onTripSelect: (trip: Trip) => void;
}

export default function GroupSelector({ onTripSelect }: GroupSelectorProps) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleSearch = async (value: string) => {
    if (value.length < 2) {
      setTrips([]);
      return;
    }

    setIsSearching(true);
    try {
      const result = await searchTrips(value);
      if (result.success && result.data) {
        setTrips(result.data);
      }
    } catch (error) {
      setTrips([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      handleSearch(value);
    }, 300);
  };

  return (
    <BlockTitle
      title="Réservation de groupe"
      color="#114B5F"
      defaultFolded={false}
      forceCanBeFolded={false}
    >
      <LabelBlock
        label="Rechercher un groupe"
        icon={Search}
        className={{
          containerOuter: "w-full",
          content: "p-0",
        }}
      >
        <div className="flex items-center w-full">
          <input
            type="text"
            value={searchValue}
            onChange={handleInputChange}
            placeholder="Nom du groupe, destination..."
            className="w-full px-4 py-2 outline-none"
          />
          {isSearching && (
            <div className="pr-4">
              <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
            </div>
          )}
        </div>
      </LabelBlock>

      <GroupGrid trips={trips} onTripSelect={onTripSelect} isLoading={false} />
    </BlockTitle>
  );
}
