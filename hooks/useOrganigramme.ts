import { useState, useEffect } from "react";
import {
  OrganigrammeSection,
  Direction,
  OrganigrammeItem,
  TripFormData,
} from "@/types/trip";

export function useOrganigramme(initialTripData?: TripFormData) {
  const [transport, setTransport] = useState<string>("flight");
  const [restauration, setRestauration] = useState<string>("standard");
  const [transfert, setTransfert] = useState<string>("autocar");
  const [hebergement, setHebergement] = useState<string>("Dubrovnik");
  const [activites, setActivites] = useState<string>("");
  const [other, setOther] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [currentSection, setCurrentSection] =
    useState<OrganigrammeSection | null>(null);
  const [direction, setDirection] = useState<Record<Direction, boolean>>({
    aller: true,
    retour: false,
  });

  // Listes des éléments sélectionnés pour chaque section
  const [selectedItems, setSelectedItems] = useState<
    Record<OrganigrammeSection, OrganigrammeItem[]>
  >({
    transport: initialTripData?.flights || [],
    transfert: initialTripData?.transfers || [],
    hebergement: initialTripData?.accommodations || [],
    restaurations: [],
    activites: [],
    other: [],
  });

  // Liste globale ordonnée de tous les éléments
  const [globalOrder, setGlobalOrder] = useState<string[]>([]);

  // Synchroniser globalOrder avec les éléments disponibles
  useEffect(() => {
    // Obtenir tous les IDs globaux des éléments existants
    const currentIds: string[] = [];
    Object.entries(selectedItems).forEach(([section, items]) => {
      items.forEach((item) => {
        currentIds.push(`${section}-${item.id}`);
      });
    });

    // Filtrer globalOrder pour ne garder que les ID existants
    const existingOrderedIds = globalOrder.filter((id) =>
      currentIds.includes(id)
    );

    // Trouver les nouveaux éléments à ajouter à l'ordre
    const newIds = currentIds.filter((id) => !globalOrder.includes(id));

    // Si des changements sont nécessaires, mettre à jour globalOrder
    if (existingOrderedIds.length !== globalOrder.length || newIds.length > 0) {
      setGlobalOrder([...existingOrderedIds, ...newIds]);
    }
  }, [selectedItems]);

  // Obtenir tous les éléments dans l'ordre global sans modifier l'état
  const getAllItemsOrdered = () => {
    const allItemsMap: Record<string, OrganigrammeItem> = {};
    // Construire un dictionnaire pour accéder facilement aux éléments
    Object.entries(selectedItems).forEach(([section, items]) => {
      items.forEach((item) => {
        const globalId = `${section}-${item.id}`;
        allItemsMap[globalId] = {
          ...item,
          section: section as OrganigrammeSection,
          type: getItemType(section as OrganigrammeSection, item),
        };
      });
    });

    // Retourner les éléments dans l'ordre de globalOrder
    return globalOrder
      .filter((id) => allItemsMap[id]) // Ne garder que les ID qui existent
      .map((id) => allItemsMap[id]);
  };

  // Déterminer le type d'un élément
  const getItemType = (
    section: OrganigrammeSection,
    item: OrganigrammeItem
  ): Partial<OrganigrammeItem["type"]> => {
    if (section === "transport") {
      return item.direction?.aller ? "ALLER" : "RETOUR";
    } else if (section === "transfert") {
      return item.direction?.aller ? "TRANSFERT ALLER" : "TRANSFERT RETOUR";
    } else if (section === "hebergement") {
      return "HEBERGEMENT";
    }
  };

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
  // Fonction générique pour ajouter un élément avec un ordre automatique
  const addItem = (section: OrganigrammeSection, item: OrganigrammeItem) => {
    // Vérifier si l'élément existe déjà pour éviter les doublons
    if (!selectedItems[section].some((i) => i.id === item.id)) {
      setSelectedItems((prev) => {
        // Calculer l'ordre de l'élément à partir de tous les éléments existants
        // On récupère tous les éléments de toutes les sections
        const allItems = Object.values(prev).flat();

        // On trouve l'ordre maximal actuel
        const maxOrder =
          allItems.length > 0
            ? Math.max(
                ...allItems.map((existingItem) => existingItem.order || 0)
              )
            : 0;

        // Le nouvel ordre commence à 1 si aucun élément, sinon maxOrder + 1
        const newOrder = maxOrder > 0 ? maxOrder + 1 : 1;

        // Retourner la nouvelle liste avec l'élément ajouté
        return {
          ...prev,
          [section]: [
            ...prev[section],
            {
              ...item,
              direction,
              order: newOrder, // Assigner le nouvel ordre calculé
            },
          ],
        };
      });
      // globalOrder sera mis à jour par l'effet useEffect
    }
  };

  // Fonction générique pour supprimer un élément
  const removeItem = (section: OrganigrammeSection, itemId: string) => {
    setSelectedItems((prev) => ({
      ...prev,
      [section]: prev[section].filter((i) => i.id !== itemId),
    }));
    // globalOrder sera mis à jour par l'effet useEffect
  };

  // Fonction pour déplacer un élément dans la liste globale
  const moveItemGlobally = (globalId: string, direction: "up" | "down") => {
    setGlobalOrder((prev) => {
      const newOrder = [...prev];
      const currentIndex = newOrder.indexOf(globalId);

      if (currentIndex === -1) return prev;

      // Vérifier si on peut déplacer
      if (
        (direction === "up" && currentIndex === 0) ||
        (direction === "down" && currentIndex === newOrder.length - 1)
      ) {
        return prev;
      }

      // Calculer le nouvel index
      const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

      // Échanger les positions
      [newOrder[currentIndex], newOrder[newIndex]] = [
        newOrder[newIndex],
        newOrder[currentIndex],
      ];

      return newOrder;
    });

    // Mettre à jour l'ordre dans selectedItems
    const parts = globalId.split("-");
    const section = parts[0];
    const itemId = parts.slice(1).join("-");
    const targetSection = section as OrganigrammeSection;

    setSelectedItems((prev) => {
      // Trouver l'élément à déplacer
      const itemToMove = prev[targetSection].find((item) => item.id === itemId);
      if (!itemToMove) return prev;

      // Créer une copie de tous les éléments
      const updatedItems = { ...prev };

      // Mettre à jour les ordres en fonction de globalOrder
      const newGlobalOrder = [...globalOrder];
      const currentIndex = newGlobalOrder.indexOf(globalId);
      const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (newIndex >= 0 && newIndex < newGlobalOrder.length) {
        const itemsParts = newGlobalOrder[newIndex].split("-");
        const swapTargetSection = itemsParts[0] as OrganigrammeSection;

        // Trouver l'élément avec lequel échanger
        const swapItem = prev[swapTargetSection].find(
          (item) => item.id === itemsParts[1]
        );

        if (swapItem) {
          // Échanger les ordres
          const tempOrder = itemToMove.order;

          updatedItems[targetSection] = prev[targetSection].map((item) =>
            item.id === itemId ? { ...item, order: swapItem.order } : item
          );

          updatedItems[swapTargetSection] = prev[swapTargetSection].map(
            (item) =>
              item.id === itemsParts[1] ? { ...item, order: tempOrder } : item
          );
        }
      }

      return updatedItems;
    });
  };

  return {
    transport,
    setTransport,
    transfert,
    setTransfert,
    hebergement,
    setHebergement,
    restauration,
    setRestauration,
    activites,
    setActivites,
    other,
    setOther,
    direction,
    toggleDirection,
    modalOpen,
    currentSection,
    handleSectionClick,
    closeModal,
    selectedItems,
    getAllItemsOrdered,
    addItem,
    removeItem,
    moveItemGlobally,
    globalOrder,
  };
}
