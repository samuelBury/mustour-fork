"use client";

import { FlightAgencyFormData } from "@/types/flight";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import AgenciesListItem from "./AgencyListItem";

interface AgenciesListProps {
  agencies: FlightAgencyFormData[];
  seatPurchases: SeatPurchaseItem[];
  onEdit: (agency: any) => void;
  onDelete: (agencyId: string) => void;
  onToggleAccess: (agencyId: string, currentAccess: boolean) => void;
}

export default function AgenciesList({
  agencies,
  seatPurchases,
  onEdit,
  onDelete,
  onToggleAccess,
}: AgenciesListProps) {
  return (
    <div className="space-y-6">
      {agencies.map((agency) => (
        <AgenciesListItem
          key={agency.id}
          agency={agency}
          seatPurchases={seatPurchases}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleAccess={onToggleAccess}
        />
      ))}
    </div>
  );
}
