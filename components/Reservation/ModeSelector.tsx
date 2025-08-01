"use client";

import { useState } from "react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { Users, User } from "lucide-react";

type ReservationMode = "individual" | "group";

interface ModeSelectorProps {
  onModeSelect: (mode: ReservationMode) => void;
  defaultMode?: ReservationMode;
}

export default function ModeSelector({ 
  onModeSelect, 
  defaultMode 
}: ModeSelectorProps) {
  const [selectedMode, setSelectedMode] = useState<ReservationMode | null>(defaultMode || null);

  const handleModeSelect = (mode: ReservationMode) => {
    setSelectedMode(mode);
    onModeSelect(mode);
  };

  return (
    <BlockTitle
      title="Type de réservation"
      color="#1B4965"
      defaultFolded={false}
      forceCanBeFolded={false}
    >
      <div className="flex gap-3">
        <Button
          variant={selectedMode === "individual" ? "primary" : "outline"}
          icon={User}
          onClick={() => handleModeSelect("individual")}
          type="button"
        >
          Individuel
        </Button>
        <Button
          variant={selectedMode === "group" ? "primary" : "outline"}
          icon={Users}
          onClick={() => handleModeSelect("group")}
          type="button"
        >
          Groupe
        </Button>
      </div>
    </BlockTitle>
  );
}