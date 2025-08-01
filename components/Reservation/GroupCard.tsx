"use client";

import Image from "next/image";
import { MapPin, Calendar } from "lucide-react";
import { Trip } from "@prisma/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface GroupCardProps {
  trip: Trip;
  onClick: () => void;
}

export default function GroupCard({ trip, onClick }: GroupCardProps) {
  const formatDateRange = (startDate: Date, endDate: Date) => {
    const start = format(new Date(startDate), "d MMM", { locale: fr });
    const end = format(new Date(endDate), "d MMM yyyy", { locale: fr });
    return `${start} - ${end}`;
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow cursor-pointer"
    >
      <div className="relative w-full h-40">
        {trip.photo ? (
          <Image
            src={trip.photo}
            alt={trip.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <MapPin className="w-12 h-12 text-gray-400" />
          </div>
        )}
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-1 line-clamp-1">{trip.name}</h3>
        
        <div className="flex items-center text-sm text-gray-600 mb-2">
          <Calendar className="w-4 h-4 mr-1" />
          <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
        </div>
        
        {(trip.city || trip.country) && (
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-1" />
            <span className="line-clamp-1">
              {trip.city}
              {trip.city && trip.country && ", "}
              {trip.country}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}