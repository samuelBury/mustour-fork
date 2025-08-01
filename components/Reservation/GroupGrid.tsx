"use client";

import { Trip } from "@prisma/client";
import GroupCard from "./GroupCard";
import { Search } from "lucide-react";

interface GroupGridProps {
  trips: Trip[];
  onTripSelect: (trip: Trip) => void;
  isLoading?: boolean;
}

export default function GroupGrid({ 
  trips, 
  onTripSelect,
  isLoading = false 
}: GroupGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="bg-white rounded-lg overflow-hidden shadow-md animate-pulse">
            <div className="w-full h-40 bg-gray-200" />
            <div className="p-4">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!trips.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <Search className="w-12 h-12 mb-4 text-gray-300" />
        <p className="text-lg font-medium">Aucun groupe trouvé</p>
        <p className="text-sm mt-1">Essayez de modifier votre recherche</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {trips.map((trip) => (
        <GroupCard
          key={trip.id}
          trip={trip}
          onClick={() => onTripSelect(trip)}
        />
      ))}
    </div>
  );
}