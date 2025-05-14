import { useState } from "react";

type OrganigrammeSection = "transport" | "transfert" | "hebergement";
type Direction = "aller" | "retour";

// Interface générique pour tous les types d'éléments
interface OrganigrammeItem {
  id: string;
  name: string;
  description: string;
  [key: string]: any; // Pour les propriétés spécifiques à chaque type
}

export function useOrganigramme() {
  const [transport, setTransport] = useState<string>("flight");
  const [transfert, setTransfert] = useState<string>("autocar");
  const [hebergement, setHebergement] = useState<string>("Dubrovnik");
  const [direction, setDirection] = useState<Record<Direction, boolean>>({
    aller: true,
    retour: false,
  });

  // Listes des éléments sélectionnés pour chaque section
  const [selectedItems, setSelectedItems] = useState<
    Record<OrganigrammeSection, OrganigrammeItem[]>
  >({
    transport: [],
    transfert: [],
    hebergement: [],
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [currentSection, setCurrentSection] =
    useState<OrganigrammeSection | null>(null);

  const handleSectionClick = (section: OrganigrammeSection) => {
    setCurrentSection(section);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setCurrentSection(null);
  };

  const toggleDirection = (dir: Direction) => {
    setDirection((prev) => ({
      ...prev,
      aller: dir === "aller" ? !prev.aller : false,
      retour: dir === "retour" ? !prev.retour : false,
    }));
  };

  // Fonction générique pour ajouter un élément
  const addItem = (section: OrganigrammeSection, item: OrganigrammeItem) => {
    // Vérifier si l'élément existe déjà pour éviter les doublons
    if (!selectedItems[section].some((i) => i.id === item.id)) {
      setSelectedItems((prev) => ({
        ...prev,
        [section]: [...prev[section], item],
      }));
    }
  };

  // Fonction générique pour supprimer un élément
  const removeItem = (section: OrganigrammeSection, itemId: string) => {
    setSelectedItems((prev) => ({
      ...prev,
      [section]: prev[section].filter((i) => i.id !== itemId),
    }));
  };

  return {
    transport,
    setTransport,
    transfert,
    setTransfert,
    hebergement,
    setHebergement,
    direction,
    toggleDirection,
    modalOpen,
    currentSection,
    handleSectionClick,
    closeModal,
    selectedItems,
    addItem,
    removeItem,
  };
}
