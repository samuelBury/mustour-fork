import { useState, useEffect } from "react";
import {
  OrganigrammeSection,
  Direction,
  OrganigrammeItem,
  TripFormData,
  TripAccommodationPartialPricing,
} from "@/types/trip";
import { TripDataFromServer } from "@/lib/trip/helpers";

export function useOrganigramme(
  initialTripData?: TripFormData | TripDataFromServer,
  mutate?: (
    data?: unknown,
    options?: {
      revalidate?: boolean;
    }
  ) => void
) {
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
  const [tripId, setTripId] = useState<string | null>(null);

  // Listes des éléments sélectionnés pour chaque section
  const [selectedItems, setSelectedItems] = useState<
    Record<OrganigrammeSection, OrganigrammeItem[]>
  >({
    transport: initialTripData?.flights || [],
    transfert: (initialTripData?.transfers || []).map((transfer) => {
      // Mapper les transferts en conservant TOUTES les propriétés
      const mappedTransfer: OrganigrammeItem = {
        ...transfer, // Garder toutes les propriétés du transfer
        id: transfer.id,
        dbId: transfer.dbId,
        tripId: transfer.tripId,
        transfertId: transfer.transfertId,
        linkedFlightId: transfer.linkedFlightId,
        direction: transfer.direction,
        order: transfer.order,
        section: "transfert" as OrganigrammeSection,
      };
      return mappedTransfer;
    }),
    hebergement: (initialTripData?.accommodations || []).map((acc) => ({
      ...acc,
      partialPricings:
        acc.partialPricings?.map((pp) => ({
          id: pp.id || "",
          tripAccommodationId: pp.tripAccommodationId || "",
          subPeriodId: pp.subPeriodId || "",
          isPartial: pp.isPartial || false,
          createdAt: new Date(),
          updatedAt: new Date(),
        })) || [],
    })) as OrganigrammeItem[],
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

  const onReorderAllItems = (newOrderedItems: OrganigrammeItem[]) => {
    // Générer un nouveau `globalOrder` à partir des items
    const newGlobalOrder = newOrderedItems.map(
      (item) => `${item.section}-${item.id}`
    );

    setGlobalOrder(newGlobalOrder);

    // Réorganiser `selectedItems` et mettre à jour les .order
    const newSelectedItems: typeof selectedItems = {
      transport: [],
      transfert: [],
      hebergement: [],
      restaurations: [],
      activites: [],
      other: [],
    };

    newOrderedItems.forEach((item, index) => {
      const section = item.section;
      newSelectedItems[section].push({
        ...item,
        order: index, // ← on assigne bien ici l’ordre global
      });
    });

    setSelectedItems(newSelectedItems);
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
  const addItem = async (
    section: OrganigrammeSection,
    item: OrganigrammeItem
  ) => {
    // Vérifier si l'élément existe déjà pour éviter les doublons
    if (!selectedItems[section].some((i) => i.id === item.id)) {
      // Calculer l'ordre et la direction avant de mettre à jour l'état
      const allItems = Object.values(selectedItems).flat();
      const maxOrder =
        allItems.length > 0
          ? Math.max(...allItems.map((existingItem) => existingItem.order || 0))
          : 0;
      const newOrder = maxOrder > 0 ? maxOrder + 1 : 1;

      // Utiliser la direction fournie dans l'item, ou utiliser la direction globale
      const itemDirection = item.direction || direction;

      // Créer l'élément enrichi avec toutes les informations
      const enrichedItem = {
        ...item,
        direction: itemDirection,
        order: newOrder,
      };

      setSelectedItems((prev) => {
        // Retourner la nouvelle liste avec l'élément ajouté
        return {
          ...prev,
          [section]: [...prev[section], enrichedItem],
        };
      });

      // Si c'est un transfert avec linkedFlightId, mettre à jour aussi les linkedTransfers du vol
      if (section === "transfert" && item.linkedFlightId) {
        setSelectedItems((current) => {
          const updatedTransport = current.transport.map((flight) => {
            if (flight.id === item.linkedFlightId) {
              const newTransfer = {
                ...enrichedItem,
                section: "transfert" as OrganigrammeSection,
              };
              return {
                ...flight,
                linkedTransfers: [
                  ...(flight.linkedTransfers || []),
                  newTransfer,
                ],
                linkedTransfersCount: (flight.linkedTransfersCount || 0) + 1,
              };
            }
            return flight;
          });

          return {
            ...current,
            transport: updatedTransport,
          };
        });

        // Si on a un tripId et mutate, rafraîchir les données
        if (tripId && mutate) {
          // Attendre un peu pour que le backend ait le temps de traiter
          setTimeout(() => {
            mutate();
          }, 500);
        }
      }
    }
  };

  // Fonction générique pour supprimer un élément
  const removeItem = (section: OrganigrammeSection, itemId: string) => {
    setSelectedItems((prev) => {
      const newItems = { ...prev };

      // Supprimer l'élément de sa section
      newItems[section] = prev[section].filter((i) => i.id !== itemId);

      // Si c'est un transfert, vérifier s'il est lié à un vol et le retirer aussi des linkedTransfers
      if (section === "transfert") {
        // Chercher le transfert à supprimer pour récupérer son linkedFlightId
        const transferToRemove = prev[section].find((i) => i.id === itemId);

        if (transferToRemove?.linkedFlightId) {
          // Mettre à jour les vols pour retirer ce transfert de leurs linkedTransfers
          newItems.transport = prev.transport.map((flight) => {
            if (flight.id === transferToRemove.linkedFlightId) {
              return {
                ...flight,
                linkedTransfers:
                  flight.linkedTransfers?.filter((t) => t.id !== itemId) || [],
                linkedTransfersCount: (flight.linkedTransfersCount || 1) - 1,
              };
            }
            return flight;
          });
        }
      }

      return newItems;
    });
    // globalOrder sera mis à jour par l'effet useEffect
  };

  // Fonction pour mettre à jour la période et les tarifications partielles d'un hébergement
  const updateAccommodationPeriod = (
    itemId: string,
    periodId: string,
    partialPricings: TripAccommodationPartialPricing[]
  ) => {
    setSelectedItems((prev) => {
      const updatedItems = {
        ...prev,
        hebergement: prev.hebergement.map((item) => {
          if (item.id === itemId) {
            const updated = {
              ...item,
              pricingPeriodId: periodId || null, // Convertir chaîne vide en null
              partialPricings,
            };
            return updated;
          }
          return item;
        }),
      };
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
    globalOrder,
    onReorderAllItems,
    updateAccommodationPeriod,
    tripId,
    setTripId,
    mutate,
  };
}
