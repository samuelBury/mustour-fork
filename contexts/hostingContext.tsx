"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { GroupedSettings } from "@/types/hosting"; // Assurez-vous que ce type est bien défini

type HostingContextType = {
  latitude: number | null;
  longitude: number | null;
  setLatitude: (lat: number) => void;
  setLongitude: (lng: number) => void;

  // Ajout des settings
  settings: GroupedSettings | null;
  setSettings: (settings: GroupedSettings) => void;
};

const HostingContext = createContext<HostingContextType | undefined>(undefined);

export function HostingProvider({ children }: { children: ReactNode }) {
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [settings, setSettings] = useState<GroupedSettings | null>(null);

  return (
    <HostingContext.Provider
      value={{
        latitude,
        longitude,
        setLatitude,
        setLongitude,
        settings,
        setSettings,
      }}
    >
      {children}
    </HostingContext.Provider>
  );
}

export function useHostingContext() {
  const context = useContext(HostingContext);
  if (!context) {
    throw new Error("useHostingContext must be used within a LocationProvider");
  }
  return context;
}
