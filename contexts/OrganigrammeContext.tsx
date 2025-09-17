"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { useOrganigramme as useOrganigrammeHook } from "@/hooks/organigram/useOrganigramme";
import { TripFormData } from "@/types/trip";
import { TripDataFromServer } from "@/lib/trip/helpers";
type OrganigrammeContextType = ReturnType<typeof useOrganigrammeHook>;

const OrganigrammeContext = createContext<OrganigrammeContextType | null>(null);

export function OrganigrammeProvider({
  children,
  initialTripData,
}: {
  children: ReactNode;
  initialTripData?: TripFormData | TripDataFromServer; // Accept both formats
}) {
  const organigrammeState = useOrganigrammeHook(initialTripData);

  return (
    <OrganigrammeContext.Provider value={organigrammeState}>
      {children}
    </OrganigrammeContext.Provider>
  );
}

export function useOrganigramme() {
  const context = useContext(OrganigrammeContext);

  if (!context) {
    throw new Error(
      "useOrganigramme doit être utilisé à l'intérieur d'un OrganigrammeProvider"
    );
  }

  return context;
}
