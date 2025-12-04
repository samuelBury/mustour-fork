"use client";

import { useState, useRef } from "react";
import { Users, ChevronDown, Baby } from "lucide-react";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { useClickOutside } from "@/hooks/useClickOutside";
import { Passenger } from "@/types/reservation";

interface PassengerPopoverProps {
  passengers: Passenger[];
  onPassengersChange: (passengers: Passenger[]) => void;
  errors?: {
    passengers?: string;
  };
  maxChildAge?: number;
}

const PassengerPopover = ({
  passengers,
  onPassengersChange,
  errors,
  maxChildAge = 18,
}: PassengerPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useClickOutside(popoverRef, () => setIsOpen(false), isOpen);

  // Get passengers by type
  const adults = passengers.filter((p) => p.type === "adult");
  const children = passengers.filter((p) => p.type === "child");
  const babies = passengers.filter((p) => p.type === "baby");

  const adultsCount = adults.length;
  const childrensCount = children.length;
  const babiesCount = babies.length;

  // Handler generique pour changer le nombre de passagers d'un type
  const handlePassengerCountChange = (
    type: Passenger["type"],
    newCount: number
  ) => {
    const minCount = type === "adult" ? 1 : 0;
    const safeCount = Math.max(minCount, newCount);

    const currentOfType = passengers.filter((p) => p.type === type);
    const currentAdults = type === "adult" ? currentOfType : adults;
    const currentChildren = type === "child" ? currentOfType : children;
    const currentBabies = type === "baby" ? currentOfType : babies;

    // Creer ou reduire la liste du type concerne
    let updatedOfType: Passenger[];
    if (safeCount > currentOfType.length) {
      const defaultAge = type !== "adult" ? 0 : undefined;
      const newPassengers = Array.from(
        { length: safeCount - currentOfType.length },
        () => ({ type, age: defaultAge })
      );
      updatedOfType = [...currentOfType, ...newPassengers];
    } else {
      updatedOfType = currentOfType.slice(0, safeCount);
    }

    // Reconstruire le tableau dans l'ordre: adults, children, babies
    const newAdults = type === "adult" ? updatedOfType : currentAdults;
    const newChildren = type === "child" ? updatedOfType : currentChildren;
    const newBabies = type === "baby" ? updatedOfType : currentBabies;

    onPassengersChange([...newAdults, ...newChildren, ...newBabies]);
  };

  const handleCountInputChange =
    (type: Passenger["type"]) => (e: React.ChangeEvent<HTMLInputElement>) => {
      handlePassengerCountChange(type, parseInt(e.target.value) || 0);
    };

  // Update a specific passenger's field
  const updatePassenger = (
    type: Passenger["type"],
    index: number,
    field: keyof Passenger,
    value: string | number | undefined
  ) => {
    const passengersOfType = passengers.filter((p) => p.type === type);
    const otherPassengers = passengers.filter((p) => p.type !== type);

    const updatedPassenger = { ...passengersOfType[index], [field]: value };
    passengersOfType[index] = updatedPassenger;

    // Rebuild array in order: adults, children, babies
    const allAdults =
      type === "adult"
        ? passengersOfType
        : passengers.filter((p) => p.type === "adult");
    const allChildren =
      type === "child"
        ? passengersOfType
        : passengers.filter((p) => p.type === "child");
    const allBabies =
      type === "baby"
        ? passengersOfType
        : passengers.filter((p) => p.type === "baby");

    onPassengersChange([...allAdults, ...allChildren, ...allBabies]);
  };

  const handleChildAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = Math.min(
        maxChildAge,
        Math.max(0, parseInt(e.target.value) || 0)
      );
      updatePassenger("child", index, "age", age);
    };

  const handleBabyAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = Math.min(24, Math.max(0, parseInt(e.target.value) || 0));
      updatePassenger("baby", index, "age", age);
    };

  const handleNameChange =
    (type: Passenger["type"], index: number, field: "firstName" | "lastName") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      updatePassenger(type, index, field, e.target.value || undefined);
    };

  const handleCivilityChange =
    (type: Passenger["type"], index: number) =>
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      updatePassenger(type, index, "civility", e.target.value || undefined);
    };

  const getSummary = () => {
    const parts = [];
    if (adultsCount > 0)
      parts.push(`${adultsCount} Adulte${adultsCount > 1 ? "s" : ""}`);
    if (childrensCount > 0)
      parts.push(`${childrensCount} Enfant${childrensCount > 1 ? "s" : ""}`);
    if (babiesCount > 0)
      parts.push(`${babiesCount} Bébé${babiesCount > 1 ? "s" : ""}`);
    return parts.length > 0 ? parts.join(", ") : "Sélectionner passagers";
  };

  // Render name inputs for a passenger
  const renderNameInputs = (
    type: Passenger["type"],
    index: number,
    passenger: Passenger,
    bgClass: string,
    labelBgClass: string
  ) => (
    <div className={`${bgClass} p-2 rounded-md border mt-1`}>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
        <select
          value={passenger.civility || ""}
          onChange={handleCivilityChange(type, index)}
          className="w-[80px] px-2 py-1 border border-slate-300 rounded-md text-sm bg-white"
        >
          <option value="">Civilité</option>
          <option value="Monsieur">Monsieur</option>
          <option value="Madame">Madame</option>
        </select>
        <LabelBlock
          label="Prénom"
          className={{
            containerOuter: "max-w-none",
            label: `text-xs ${labelBgClass} pr-1`,
          }}
        >
          <Input
            type="text"
            value={passenger.firstName || ""}
            onChange={handleNameChange(type, index, "firstName")}
            className="w-full text-sm"
            placeholder="Optionnel"
          />
        </LabelBlock>
        <LabelBlock
          label="Nom"
          className={{
            containerOuter: "max-w-none",
            label: `text-xs ${labelBgClass} pr-1`,
          }}
        >
          <Input
            type="text"
            value={passenger.lastName || ""}
            onChange={handleNameChange(type, index, "lastName")}
            className="w-full text-sm"
            placeholder="Optionnel"
          />
        </LabelBlock>
      </div>
    </div>
  );

  return (
    <div className="relative " ref={popoverRef}>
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
        <div className="absolute left-0 w-full mt-2 border border-slate-200 rounded-lg bg-white shadow-lg z-[9999] p-6 min-w-[600px]">
          {errors?.passengers && (
            <p className="text-red-500 text-sm mb-4">{errors.passengers}</p>
          )}
          <div className="space-y-4">
            {/* All passenger types on same row */}
            <div className="grid grid-cols-3 gap-4">
              {/* Adults */}
              <div>
                <div className="bg-slate-50 p-3 rounded-md border border-slate-200">
                  <LabelBlock
                    label="Adultes"
                    icon={Users}
                    className={{
                      containerOuter: "max-w-none",
                    }}
                  >
                    <Input
                      type="number"
                      min={1}
                      value={adultsCount}
                      onChange={handleCountInputChange("adult")}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>

                {/* Adult name inputs */}
                {adults.map((adult, index) => (
                  <div key={`adult-${index}`}>
                    {renderNameInputs(
                      "adult",
                      index,
                      adult,
                      "bg-slate-50 border-slate-200",
                      "bg-slate-500 after:bg-slate-500"
                    )}
                  </div>
                ))}
              </div>

              {/* Children with ages below */}
              <div>
                <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
                  <LabelBlock
                    label="Enfants"
                    icon={Baby}
                    className={{
                      containerOuter: "max-w-none",
                      label: "bg-blue-500 after:bg-blue-500",
                    }}
                  >
                    <Input
                      type="number"
                      min={0}
                      value={childrensCount}
                      onChange={handleCountInputChange("child")}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>

                {/* Children details */}
                {children.map((child, index) => (
                  <div key={`child-${index}`} className="mt-2 space-y-1">
                    <div className="bg-blue-50 p-2 rounded-md border border-blue-200">
                      <LabelBlock
                        label={`Âge enfant ${index + 1}`}
                        className={{
                          containerOuter: "max-w-none",
                          label: "text-xs bg-blue-500 after:bg-blue-500 pr-1",
                        }}
                      >
                        <Input
                          type="number"
                          min={0}
                          max={maxChildAge}
                          value={child.age ?? 0}
                          onChange={handleChildAgeChange(index)}
                          className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                          placeholder="ans"
                        />
                      </LabelBlock>
                    </div>
                    {renderNameInputs(
                      "child",
                      index,
                      child,
                      "bg-blue-50 border-blue-200",
                      "bg-blue-500 after:bg-blue-500 pr-1"
                    )}
                  </div>
                ))}
              </div>

              {/* Babies with ages below */}
              <div>
                <div className="bg-purple-50 p-3 rounded-md border border-purple-200">
                  <LabelBlock
                    label="Bébés"
                    icon={Baby}
                    className={{
                      containerOuter: "max-w-none",
                      label: "bg-purple-500 after:bg-purple-500 pr-1  ",
                    }}
                  >
                    <Input
                      type="number"
                      min={0}
                      value={babiesCount}
                      onChange={handleCountInputChange("baby")}
                      className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    />
                  </LabelBlock>
                </div>

                {/* Babies details */}
                {babies.map((baby, index) => (
                  <div key={`baby-${index}`} className="mt-2 space-y-1">
                    <div className="bg-purple-50 p-2 rounded-md border border-purple-200">
                      <LabelBlock
                        label={`Âge bébé ${index + 1}`}
                        className={{
                          containerOuter: "max-w-none",
                          label:
                            "text-xs bg-purple-500 after:bg-purple-500 pr-1",
                        }}
                      >
                        <Input
                          type="number"
                          min={0}
                          max={24}
                          value={baby.age ?? 0}
                          onChange={handleBabyAgeChange(index)}
                          className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                          placeholder="mois"
                        />
                      </LabelBlock>
                    </div>
                    {renderNameInputs(
                      "baby",
                      index,
                      baby,
                      "bg-purple-50 border-purple-200",
                      "bg-purple-500 after:bg-purple-500"
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerPopover;
