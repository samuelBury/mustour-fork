import { useState, useCallback } from "react";
import { OrganigrammeSection } from "@/types/trip";

export type NavigationState = "selector" | "search" | null;

export const useStepNavigation = () => {
  const [navigationStack, setNavigationStack] = useState<NavigationState>(null);
  const [currentSection, setCurrentSection] = useState<OrganigrammeSection | null>(null);
  const [productSelectorOpen, setProductSelectorOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [direction, setDirection] = useState({ aller: true, retour: false });

  const openProductSelector = useCallback(() => {
    setProductSelectorOpen(true);
    setSearchModalOpen(false);
    setNavigationStack("selector");
  }, []);

  const closeProductSelector = useCallback(() => {
    setProductSelectorOpen(false);
    setNavigationStack(null);
    setCurrentSection(null);
  }, []);

  const selectProduct = useCallback((section: OrganigrammeSection) => {
    setCurrentSection(section);
    setProductSelectorOpen(false);
    setSearchModalOpen(true);
    setNavigationStack("search");
  }, []);

  const goBackToSelector = useCallback(() => {
    setSearchModalOpen(false);
    setProductSelectorOpen(true);
    setNavigationStack("selector");
    setCurrentSection(null);
  }, []);

  const closeSearchModal = useCallback(() => {
    setSearchModalOpen(false);
    setNavigationStack(null);
    setCurrentSection(null);
  }, []);

  const toggleDirection = useCallback((type: "aller" | "retour") => {
    setDirection(prev => ({
      ...prev,
      [type]: !prev[type],
    }));
  }, []);

  const openEditModal = useCallback((section: OrganigrammeSection) => {
    setCurrentSection(section);
    setSearchModalOpen(true);
    setNavigationStack("search");
  }, []);

  return {
    navigationStack,
    currentSection,
    productSelectorOpen,
    searchModalOpen,
    direction,
    openProductSelector,
    closeProductSelector,
    selectProduct,
    goBackToSelector,
    closeSearchModal,
    toggleDirection,
    openEditModal,
  };
};