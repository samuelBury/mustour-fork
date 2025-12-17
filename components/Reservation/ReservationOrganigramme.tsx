"use client";

import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { OrganigrammeFilterBar } from "./OrganigrammeFilterBar";
import { useReservationOrganigramme } from "@/hooks/useReservationOrganigramme";
import { TripDataFromServer } from "@/lib/trip/helpers";
import { Eye, Map } from "lucide-react";
import { getEditUrl } from "@/components/shared/OrganigrammeTable/utils";
import Link from "next/link";

interface ReservationOrganigrammeProps {
  tripData: TripDataFromServer | null | undefined;
}

export const ReservationOrganigramme = ({
  tripData,
}: ReservationOrganigrammeProps) => {
  const {
    items,
    activeFilter,
    handleFilterChange,
    expandedGroups,
    toggleGroupExpansion,
  } = useReservationOrganigramme(tripData);

  return (
    <BlockTitle
      title="Voyage"
      icon={<Map className="w-5 h-5" />}
      color="#1B4965"
      defaultFolded={false}
    >
      <OrganigrammeFilterBar
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
      />
      <OrganigrammeTable
        items={items}
        renderRowActions={({ item }) => (
          <Link href={getEditUrl(item)} target="_blank">
            <Eye size={16} className="text-blue-600" />
          </Link>
        )}
        expandedGroups={expandedGroups}
        onToggleExpansion={toggleGroupExpansion}
        emptyMessage="Aucun élément dans ce voyage"
      />
    </BlockTitle>
  );
};
