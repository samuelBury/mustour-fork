"use client";

import { AutocarAgencyFormData } from "@/types/autocar";
import AgenciesListItem from "./AgencyListItem";

interface AgenciesListProps {
  agencies: AutocarAgencyFormData[];
  onEdit: (agency: any) => void;
  onDelete: (agencyId: string) => void;
  onToggleAccess: (agencyId: string, currentAccess: boolean) => void;
}

export default function AgenciesList({
  agencies,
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
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleAccess={onToggleAccess}
        />
      ))}
    </div>
  );
}
