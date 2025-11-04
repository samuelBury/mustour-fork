"use client";

import { useState, useRef } from "react";
import { Users, ChevronDown, Baby } from "lucide-react";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { useClickOutside } from "@/hooks/useClickOutside";

interface PassengerPopoverProps {
  adults: number;
  childrens: number;
  childrenAges: number[];
  babiesAges: number[];
  babies: number;
  onBabiesChange: (value: number) => void;
  onBabyAgeChange: (index: number, age: number) => void;
  onAdultsChange: (value: number) => void;
  onChildrenChange: (value: number) => void;
  onChildAgeChange: (index: number, age: number) => void;
  errors?: {
    adults?: string;
    childrens?: string;
    childrenAges?: string[];
    babies?: string;
  };
  maxChildAge?: number;
}

const PassengerPopover = ({
  adults,
  childrens,
  childrenAges,
  onAdultsChange,
  onChildrenChange,
  onChildAgeChange,
  onBabiesChange,
  onBabyAgeChange,
  babies,
  babiesAges,
  errors,
  maxChildAge = 18,
}: PassengerPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Use the custom hook for click outside detection
  useClickOutside(popoverRef, () => setIsOpen(false), isOpen);

  const handleAdultsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onAdultsChange(Math.max(1, value));
  };

  const handleChildrenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onChildrenChange(Math.max(0, value));
  };

  const handleChildAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = parseInt(e.target.value) || 0;
      onChildAgeChange(index, Math.min(maxChildAge, Math.max(0, age)));
    };

  const handleBabiesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onBabiesChange(Math.max(0, value));
  };

  const handleBabyAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = parseInt(e.target.value) || 0;
      onBabyAgeChange(index, Math.min(maxChildAge, Math.max(0, age)));
    };

  const getSummary = () => {
    const parts = [];
    if (adults > 0) parts.push(`${adults} Adulte${adults > 1 ? "s" : ""}`);
    if (childrens > 0)
      parts.push(`${childrens} Enfant${childrens > 1 ? "s" : ""}`);
    if (babies > 0) parts.push(`${babies} Bébé${babies > 1 ? "s" : ""}`);
    return parts.length > 0 ? parts.join(", ") : "Sélectionner passagers";
  };

  return (
    <div className="relative max-w-[70%]" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-2 border border-slate-300 rounded-md bg-white hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-600" />
          <span className="text-sm font-medium text-slate-700">
            {getSummary()}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-600 transition-transform ${
            isOpen ? "transform rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 w-full mt-2 border border-slate-200 rounded-lg bg-white shadow-lg z-[9999] p-6">
          <div className="space-y-4">
            {/* All passenger types on same row */}
            <div className="grid grid-cols-3 gap-4">
              {/* Adults */}
              <div>
                <div className="bg-slate-50 p-3 rounded-md border border-slate-200">
                  <LabelBlock
                    label="Adultes"
                    icon={Users}
                    error={errors?.adults}
                    className={{
                      containerOuter: "max-w-none",
                    }}
                  >
                    <Input
                      type="number"
                      min={1}
                      value={adults}
                      onChange={handleAdultsChange}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>
              </div>

              {/* Children with ages below */}
              <div>
                <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
                  <LabelBlock
                    label="Enfants"
                    icon={Baby}
                    error={errors?.childrens}
                    className={{
                      containerOuter: "max-w-none",
                      label: "bg-blue-500 after:bg-blue-500",
                    }}
                  >
                    <Input
                      type="number"
                      min={0}
                      value={childrens}
                      onChange={handleChildrenChange}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>

                {/* Children ages directly below */}
                {childrens > 0 && (
                  <div className="mt-2 space-y-2">
                    {Array.from({ length: childrens }).map((_, childIndex) => (
                      <div
                        key={childIndex}
                        className="bg-blue-50 p-2 rounded-md border border-blue-200"
                      >
                        <LabelBlock
                          label={`Âge enfant ${childIndex + 1}`}
                          error={errors?.childrenAges?.[childIndex]}
                          className={{
                            containerOuter: "max-w-none",
                            label: "text-xs bg-blue-500 after:bg-blue-500",
                          }}
                        >
                          <Input
                            type="number"
                            min={0}
                            max={maxChildAge}
                            value={childrenAges[childIndex] ?? 0}
                            onChange={handleChildAgeChange(childIndex)}
                            className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                            placeholder="ans"
                          />
                        </LabelBlock>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Babies with ages below */}
              <div>
                <div className="bg-purple-50 p-3 rounded-md border border-purple-200">
                  <LabelBlock
                    label="Bébés"
                    icon={Baby}
                    error={errors?.babies}
                    className={{
                      containerOuter: "max-w-none",
                      label: "bg-purple-500 after:bg-purple-500",
                    }}
                  >
                    <Input
                      type="number"
                      min={0}
                      value={babies}
                      onChange={handleBabiesChange}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>

                {/* Babies ages directly below */}
                {babies > 0 && (
                  <div className="mt-2 space-y-2">
                    {Array.from({ length: babies }).map((_, babyIndex) => (
                      <div
                        key={babyIndex}
                        className="bg-purple-50 p-2 rounded-md border border-purple-200"
                      >
                        <LabelBlock
                          label={`Âge bébé ${babyIndex + 1}`}
                          className={{
                            containerOuter: "max-w-none",
                            label: "text-xs bg-purple-500 after:bg-purple-500",
                          }}
                        >
                          <Input
                            type="number"
                            min={0}
                            max={24}
                            value={babiesAges[babyIndex] ?? 0}
                            onChange={handleBabyAgeChange(babyIndex)}
                            className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                            placeholder="mois"
                          />
                        </LabelBlock>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerPopover;
