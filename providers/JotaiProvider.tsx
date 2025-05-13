"use client";

import { Provider } from "jotai/react";
import { createStore } from "jotai";
import { ReactNode } from "react";

// Crée un store unique pour toute l'application
export const store = createStore();

export function JotaiProvider({ children }: { children: ReactNode }) {
  return <Provider store={store}>{children}</Provider>;
}
