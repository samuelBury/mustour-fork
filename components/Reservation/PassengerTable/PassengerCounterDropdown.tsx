"use client";

import { useState, useRef, useMemo } from "react";
import { Plus } from "lucide-react";
import { useClickOutside } from "@/hooks/useClickOutside";
import { Passenger } from "@/types/reservation";
import Button from "@/components/Button";

type PassengerType = "adult" | "child" | "baby";

interface PassengerCounterDropdownProps {
  passengers: Passenger[];
  onAddPassenger: (type: PassengerType) => void;
  onRemoveLastPassenger: (type: PassengerType) => void;
}

const TYPE_LABELS: Record<PassengerType, string> = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bébé",
};

const PassengerCounterDropdown = ({
  passengers,
  onAddPassenger,
  onRemoveLastPassenger,
}: PassengerCounterDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

  // Compter les passagers actuels par type
  const counts = useMemo(() => {
    return {
      adult: passengers.filter((p) => p.type === "adult").length,
      child: passengers.filter((p) => p.type === "child").length,
      baby: passengers.filter((p) => p.type === "baby").length,
    };
  }, [passengers]);

  const handleIncrement = (type: PassengerType) => {
    onAddPassenger(type);
  };

  const handleDecrement = (type: PassengerType) => {
    if (counts[type] > 0) {
      onRemoveLastPassenger(type);
    }
  };

  const types: PassengerType[] = ["adult", "child", "baby"];

  return (
    <>
      <div className={`relative ${isOpen ? "z-50" : ""}`} ref={dropdownRef}>
        <Plus
          onClick={() => setIsOpen(!isOpen)}
          className="w-4 h-4 cursor-pointer bg-green-500 text-white rounded-full p-1"
        />

        {isOpen && (
          <div className="absolute left-0 top-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg z-[100] min-w-[200px]">
            <div className="p-3 space-y-3">
              {types.map((type) => (
                <div
                  key={type}
                  className="flex items-center justify-between gap-4"
                >
                  <span className="text-sm text-slate-700 min-w-[60px]">
                    {TYPE_LABELS[type]}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handleDecrement(type)}
                      disabled={counts[type] === 0}
                      variant="transparent"
                      className={`flex items-center justify-center w-7 h-7 rounded-full border transition-colors ${
                        counts[type] === 0
                          ? "border-slate-200 text-slate-300 cursor-not-allowed"
                          : "border-slate-300 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      -
                    </Button>
                    <span className="text-sm text-slate-600 font-medium w-6 text-center">
                      {counts[type]}
                    </span>
                    <Button
                      onClick={() => handleIncrement(type)}
                      variant="transparent"
                      className="flex items-center justify-center w-7 h-7 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      +{" "}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default PassengerCounterDropdown;
