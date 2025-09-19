import React from "react";
import { OrganigrammeSection } from "@/types/trip";

interface ProductCardProps {
  id: OrganigrammeSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}

export default function ProductCard({
  label,
  icon: Icon,
  onClick,
}: ProductCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative bg-white border-2 border-gray-200 rounded-lg p-6 hover:border-primary hover:shadow-lg transition-all duration-200 cursor-pointer"
    >
      <div className="flex flex-col items-center space-y-3">
        <div className="p-4 bg-gray-50 rounded-full group-hover:bg-primary/10 transition-colors">
          <Icon className="w-8 h-8 text-gray-600 group-hover:text-primary transition-colors" />
        </div>
        <span className="text-sm font-medium text-gray-700 group-hover:text-primary transition-colors">
          {label}
        </span>
      </div>
    </button>
  );
}