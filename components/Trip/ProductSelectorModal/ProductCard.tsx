import React, { useState } from "react";
import { OrganigrammeSection } from "@/types/trip";
import { ProductSubType } from "./types";

interface ProductCardProps {
  id: OrganigrammeSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  options: ProductSubType[];
  onClick: (subType: string) => void;
}

export default function ProductCard({
  label,
  icon: Icon,
  options,
  onClick,
}: ProductCardProps) {
  const [selectedSubType, setSelectedSubType] = useState(options[0]?.value || "");
  const handleClick = () => {
    onClick(selectedSubType);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    setSelectedSubType(e.target.value);
  };

  return (
    <div className="group relative bg-white border-2 border-gray-200 rounded-lg p-6 hover:border-primary hover:shadow-lg transition-all duration-200">
      <div className="flex flex-col items-center space-y-3">
        <div className="p-4 bg-gray-50 rounded-full group-hover:bg-primary/10 transition-colors">
          <Icon className="w-8 h-8 text-gray-600 group-hover:text-primary transition-colors" />
        </div>
        <span className="text-sm font-medium text-gray-700 group-hover:text-primary transition-colors">
          {label}
        </span>

        {/* Select pour le sous-type */}
        <select
          value={selectedSubType}
          onChange={handleSelectChange}
          onClick={(e) => e.stopPropagation()}
          className="mt-2 px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleClick}
          className="mt-3 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark transition-colors text-sm font-medium"
        >
          Sélectionner
        </button>
      </div>
    </div>
  );
}