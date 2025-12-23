"use client";

import { useCallback } from "react";
import OptionsIcon from "@/components/Hosting/OptionsIcon";
import { twMerge } from "tailwind-merge";
import { roomTypeOptions } from "@/components/Hosting/RoomDetails/RoomDetailsService";

interface OptionsFilterProps {
  selectedOptions: string[];
  onChange: (options: string[]) => void;
  disabled?: boolean;
}

const OptionsFilter = ({
  selectedOptions,
  onChange,
  disabled = false,
}: OptionsFilterProps) => {
  const handleToggle = useCallback(
    (optionValue: string) => {
      if (disabled) return;

      const isSelected = selectedOptions.includes(optionValue);
      if (isSelected) {
        onChange(selectedOptions.filter((o) => o !== optionValue));
      } else {
        onChange([...selectedOptions, optionValue]);
      }
    },
    [selectedOptions, onChange, disabled]
  );

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {roomTypeOptions.equipmentOptions.map((option) => {
        const isSelected = selectedOptions.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => handleToggle(option.value)}
            disabled={disabled}
            title={option.label}
            className={twMerge(
              "p-2 rounded-lg border transition-all",
              isSelected
                ? "bg-emerald-100 border-emerald-500 text-emerald-700"
                : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <OptionsIcon value={option.value} />
          </button>
        );
      })}
    </div>
  );
};

export default OptionsFilter;
