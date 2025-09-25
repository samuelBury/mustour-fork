import { useState, useCallback } from "react";
import { OrganigrammeSection } from "@/types/trip";

export type NavigationState = "selector" | "search" | null;

export const useStepNavigation = () => {
  const [navigationStack, setNavigationStack] = useState<NavigationState>(null);
  const [currentSection, setCurrentSection] = useState<OrganigrammeSection | null>(null);
  const [currentSubType, setCurrentSubType] = useState<string | null>(null);
  const [productSelectorOpen, setProductSelectorOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const openProductSelector = useCallback(() => {
    setProductSelectorOpen(true);
    setSearchModalOpen(false);
    setNavigationStack("selector");
  }, []);

  const closeProductSelector = useCallback(() => {
    setProductSelectorOpen(false);
    setNavigationStack(null);
    setCurrentSection(null);
    setCurrentSubType(null);
  }, []);

  const selectProduct = useCallback((section: OrganigrammeSection, subType?: string) => {
    setCurrentSection(section);
    setCurrentSubType(subType || null);
    setProductSelectorOpen(false);
    setSearchModalOpen(true);
    setNavigationStack("search");
  }, []);

  const goBackToSelector = useCallback(() => {
    setSearchModalOpen(false);
    setProductSelectorOpen(true);
    setNavigationStack("selector");
    setCurrentSection(null);
    setCurrentSubType(null);
  }, []);

  const closeSearchModal = useCallback(() => {
    setSearchModalOpen(false);
    setNavigationStack(null);
    setCurrentSection(null);
    setCurrentSubType(null);
  }, []);

  const openEditModal = useCallback((section: OrganigrammeSection) => {
    setCurrentSection(section);
    setSearchModalOpen(true);
    setNavigationStack("search");
  }, []);

  return {
    navigationStack,
    currentSection,
    currentSubType,
    productSelectorOpen,
    searchModalOpen,
    openProductSelector,
    closeProductSelector,
    selectProduct,
    goBackToSelector,
    closeSearchModal,
    openEditModal,
  };
};