"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { useOrganigramme as useOrganigrammeHook } from "@/hooks/useOrganigramme";

type OrganigrammeContextType = ReturnType<typeof useOrganigrammeHook>;

const OrganigrammeContext = createContext<OrganigrammeContextType | null>(null);

export function OrganigrammeProvider({ children }: { children: ReactNode }) {
  const organigrammeState = useOrganigrammeHook();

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
