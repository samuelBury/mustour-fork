import React from "react";
import ImageIcon from "@/components/ImageIcon";
import { handLuggageIconOptions } from "@/hooks/useBaggagePolicy";

interface IconSelectorProps {
  selectedIcon?: string;
  onIconChange: (iconValue: string) => void;
  disabled?: boolean;
}

export const IconSelector: React.FC<IconSelectorProps> = ({
  selectedIcon = "handLuggae",
  onIconChange,
  disabled = false,
}) => {
  return (
    <div className="flex items-center justify-center gap-2">
      {handLuggageIconOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onIconChange(option.value)}
          disabled={disabled}
          className={`p-1 rounded border transition-all ${
            selectedIcon === option.value
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-gray-400"
          } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          title={option.label}
        >
          <ImageIcon
            src={option.icon}
            alt={option.label}
            className={`w-6 h-6 ${
              selectedIcon === option.value ? "opacity-100" : "opacity-70"
            }`}
          />
        </button>
      ))}
    </div>
  );
};
