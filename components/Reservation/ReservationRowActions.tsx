"use client";

import React from "react";
import Link from "next/link";
import { Eye, Users, Check } from "lucide-react";
import { OrganigrammeItem } from "@/types/trip";
import { getEditUrl } from "@/components/shared/OrganigrammeTable/utils";
import { FlightPassengerSelection } from "@/types/reservation/passengerSelection";

interface ReservationRowActionsProps {
  item: OrganigrammeItem;
  isFromTrip: boolean;
  currentSelection?: FlightPassengerSelection;
}

export const ReservationRowActions = ({
  item,
  isFromTrip,
  currentSelection,
}: ReservationRowActionsProps) => {
  const hasSelection =
    currentSelection && currentSelection.assignments.length > 0;

  if (isFromTrip) {
    return (
      <div className="flex items-center justify-center gap-2">
        <Link href={getEditUrl(item)} target="_blank">
          <div className="p-1 rounded hover:bg-gray-100 cursor-pointer">
            <Eye size={16} className="text-blue-600" />
          </div>
        </Link>
      </div>
    );
  }

  if (hasSelection) {
    return (
      <div className="flex items-center gap-2">
        <div className="relative">
          <Users size={18} className="text-green-600" />
          <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
            <Check size={10} />
          </span>
        </div>
        <span className="text-xs font-medium text-green-600">
          {currentSelection.totalPrice}€
        </span>
      </div>
    );
  }

  return null;
};
