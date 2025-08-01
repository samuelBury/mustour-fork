"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ModeSelector from "@/components/Reservation/ModeSelector";
import GroupSelector from "@/components/Reservation/GroupSelector";
import ReservationForm from "@/components/Reservation/ReservationForm";
import { Trip } from "@prisma/client";

type ReservationMode = "individual" | "group";

interface ReservationPageClientProps {
  organizationId: string;
  initialMode?: ReservationMode;
  initialTripId?: string;
}

export default function ReservationPageClient({
  organizationId,
}: ReservationPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const mode = searchParams.get("mode") as ReservationMode | null;
  const tripId = searchParams.get("tripId");

  const handleModeSelect = (selectedMode: "individual" | "group") => {
    const params = new URLSearchParams(searchParams);
    params.set("mode", selectedMode);
    params.delete("tripId"); // Reset trip selection when changing mode
    router.push(`?${params.toString()}`);
  };

  const handleTripSelect = (trip: Trip) => {
    setSelectedTrip(trip);
    const params = new URLSearchParams(searchParams);
    params.set("tripId", trip.id);
    router.push(`?${params.toString()}`);
  };

  // Show mode selector if no mode is selected
  if (!mode) {
    return (
      <div className="max-w-4xl mx-auto">
        <ModeSelector onModeSelect={handleModeSelect} />
      </div>
    );
  }

  // Show group selector for group mode without selected trip
  if (mode === "group" && !selectedTrip && !tripId) {
    return (
      <div className="max-w-6xl mx-auto">
        <ModeSelector onModeSelect={handleModeSelect} defaultMode={mode} />
        <div className="mt-6">
          <GroupSelector
            organizationId={organizationId}
            onTripSelect={handleTripSelect}
          />
        </div>
      </div>
    );
  }

  // Show reservation form for individual mode or after group selection
  return <ReservationForm initialTrip={selectedTrip} />;
}
