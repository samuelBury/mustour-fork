"use client";

import { useCallback } from "react";
import Button from "@/components/Button";
import { OrganigrammeSection } from "@/types/trip";

interface FilterOption {
  section: OrganigrammeSection;
  label: string;
  activeColor: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { section: "transport", label: "Transport", activeColor: "bg-orange-500" },
  { section: "transfert", label: "Transfert", activeColor: "bg-blue-500" },
  { section: "hebergement", label: "Hébergement", activeColor: "bg-green-500" },
  { section: "other", label: "Autres", activeColor: "bg-gray-500" },
];

interface OrganigrammeFilterBarProps {
  activeFilter: OrganigrammeSection | null;
  onFilterChange: (filter: OrganigrammeSection | null) => void;
}

export const OrganigrammeFilterBar = ({
  activeFilter,
  onFilterChange,
}: OrganigrammeFilterBarProps) => {
  const handleClick = useCallback(
    (section: OrganigrammeSection) => {
      onFilterChange(activeFilter === section ? null : section);
    },
    [activeFilter, onFilterChange]
  );

  return (
    <div className="flex gap-2 p-4 border-b">
      {FILTER_OPTIONS.map(({ section, label, activeColor }) => {
        const isActive = activeFilter === section;
        return (
          <Button
            key={section}
            variant={isActive ? "primary" : "outline"}
            onClick={() => handleClick(section)}
            className={isActive ? `${activeColor} text-white border-0` : ""}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
};
