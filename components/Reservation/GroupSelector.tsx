"use client";

import { useState, useEffect, useRef } from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import GroupGrid from "./GroupGrid";
import { Trip } from "@prisma/client";
import { searchTrips, getLatestTrips } from "@/actions/createReservation";
import { Loader2, Search } from "lucide-react";
import useSWR from "swr";

interface GroupSelectorProps {
  onTripSelect: (trip: Trip) => void;
}

export default function GroupSelector({ onTripSelect }: GroupSelectorProps) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch latest trips on mount
  const { data: latestTrips, isLoading: isLoadingLatest } = useSWR(
    "latest-trips",
    async () => {
      const result = await getLatestTrips();
      return result.success ? result.data : [];
    }
  );

  // Set initial trips when latest trips are loaded
  useEffect(() => {
    if (latestTrips && searchValue === "") {
      setTrips(latestTrips);
    }
  }, [latestTrips, searchValue]);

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
      // Restore latest trips when search is cleared
      setTrips(latestTrips || []);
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

      <GroupGrid trips={trips} onTripSelect={onTripSelect} isLoading={isLoadingLatest && searchValue === ""} />
    </BlockTitle>
  );
}
