import {
  PlaneTakeoff,
  Bus,
  Hotel,
  X,
  ChevronUp,
  ChevronDown,
  ArrowRightLeft,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeItem } from "@/types/trip";
import Button from "@/components/Button";
import { useState } from "react";
import OrganigrammeModal from "./OrganigrammeModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { BaggageSection } from "@/components/Flight/BaggageSection";

// Configuration des URLs de création pour chaque type
const createUrlConfig = {
  transport: "/dashboard/flight/add",
  transfert: "/dashboard/autocar/add",
  hebergement: "/dashboard/hebergement/create",
  restaurations: "/dashboard/restauration/create",
  activites: "/dashboard/activite/create",
  other: "/dashboard/other/create",
};

interface SelectedItemsListProps {
  items: OrganigrammeItem[];
  onRemoveItem: (section: string, id: string) => void;
  onMoveItem: (globalId: string, direction: "up" | "down") => void;
}

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onMoveItem,
}: SelectedItemsListProps) {
  const hasItems = items.length > 0;
  const { selectedItems, addItem, removeItem } = useOrganigramme();

  const [modalOpen, setModalOpen] = useState(false);
  const [linkedItem, setLinkedItem] = useState<{
    id: string;
    section: string;
    type: string;
  } | null>(null);

  const handleOpenTransfertModal = (item: OrganigrammeItem) => {
    // Configurer la direction appropriée
    setLinkedItem({
      id: item.id,
      section: item.section,
      type: item.section === "hebergement" ? "TRANSFERT" : item.type,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setLinkedItem(null);
  };

  // Fonction pour ouvrir la page de création dans un nouvel onglet
  const openCreatePage = (section: string) => {
    const url = createUrlConfig[section as keyof typeof createUrlConfig];
    if (url) {
      window.open(url, "_blank");
    }
  };

  if (!hasItems) {
    return null;
  }

  const getRowColor = (type: string): string => {
    switch (type) {
      case "ALLER":
      case "TRANSFERT ALLER":
        return "bg-[#EF6D00] text-white";
      case "HEBERGEMENT":
        return "text-black-500";
      case "TRANSFERT RETOUR":
        return "bg-blue-500 text-white";
      case "RETOUR":
        return "bg-blue-500 text-white";
      default:
        return "";
    }
  };

  const getCategoryIcon = (section: string) => {
    switch (section) {
      case "transport":
        return <PlaneTakeoff className="w-6 h-6" />;
      case "transfert":
        return <Bus className="w-6 h-6" />;
      case "hebergement":
        return <Hotel className="w-6 h-6" />;
      default:
        return null;
    }
  };

  const getItemType = (item: OrganigrammeItem) => {
    if (item.section === "transport") {
      return item.direction?.aller ? "ALLER" : "RETOUR";
    } else if (item.section === "transfert") {
      return item.direction?.aller
        ? "TRANSFERT ALLER"
        : item.direction?.retour
        ? "TRANSFERT RETOUR"
        : "TRANSFERT";
    } else if (item.section === "hebergement") {
      return "HEBERGEMENT";
    }
    return "";
  };

  // Déterminer si un élément peut avoir un transfert lié
  const canHaveTransfert = (item: OrganigrammeItem) => {
    const type = getItemType(item);
    return type === "ALLER" || type === "RETOUR" || type === "HEBERGEMENT";
  };

  const sortedItems = [...items].sort((a, b) => {
    // Vérifier si nous avons un transfert retour et un vol retour
    const typeA = getItemType(a);
    const typeB = getItemType(b);

    // Si on a un transfert retour et un vol retour
    if (
      (typeA === "TRANSFERT RETOUR" && typeB === "RETOUR") ||
      (typeB === "TRANSFERT RETOUR" && typeA === "RETOUR")
    ) {
      // Le transfert retour doit apparaître avant le vol retour
      return typeA === "TRANSFERT RETOUR" ? -1 : 1;
    }

    // Pour tous les autres cas, conserver l'ordre initial
    return 0;
  });

  return (
    <div className="bg-white rounded-lg shadow mt-6">
      {linkedItem && (
        <OrganigrammeModal
          isOpen={modalOpen}
          onClose={closeModal}
          currentSection="transfert"
          selectedItems={selectedItems}
          addItem={addItem}
          removeItem={removeItem}
          linkedItemId={linkedItem.id}
          linkedItemType={linkedItem.type}
          linkedItemSection={linkedItem.section}
        />
      )}

      <BlockTitle
        title="Éléments sélectionnés"
        color="#1B4965"
        classNames={{
          title: "text-white",
          content: "overflow-x-auto",
        }}
        defaultFolded={false}
      >
        <table className="min-w-full border-collapse">
          <thead className="bg-primary text-white">
            <tr>
              <th className="p-2 border">Ordre</th>
              <th className="p-2 border">Type</th>
              <th className="p-2 border">Date</th>
              <th className="p-2 border">Catégories</th>
              <th className="p-2 border">Départ</th>
              <th className="p-2 border">Aéroport</th>
              <th className="p-2 border"></th>
              <th className="p-2 border">Arrivée</th>
              <th className="p-2 border">Aéroport</th>
              <th className="p-2 border">Bagages</th>
              <th className="p-2 border">Nombre de places Total</th>
              <th className="p-2 border"></th>
            </tr>
          </thead>
          <tbody className="text-center">
            {sortedItems.map((item, index) => {
              const type = getItemType(item);
              const globalId = `${item.section}-${item.id}`;

              return (
                <tr key={globalId} className="hover:bg-gray-50">
                  <td className="p-2 border">
                    <div className="flex flex-col">
                      <Button
                        variant="transparent"
                        onClick={() => onMoveItem(globalId, "up")}
                        disabled={index === 0}
                        className={`p-1 ${
                          index === 0
                            ? "opacity-30 cursor-not-allowed"
                            : "hover:bg-gray-200"
                        }`}
                      >
                        <ChevronUp size={16} />
                      </Button>
                      <Button
                        variant="transparent"
                        onClick={() => onMoveItem(globalId, "down")}
                        disabled={index === items.length - 1}
                        className={`p-1 ${
                          index === items.length - 1
                            ? "opacity-30 cursor-not-allowed"
                            : "hover:bg-gray-200"
                        }`}
                      >
                        <ChevronDown size={16} />
                      </Button>
                    </div>
                  </td>
                  <td className={`p-2 border font-bold ${getRowColor(type)}`}>
                    {type}
                  </td>
                  <td className="p-2 border">
                    {item.departureDate
                      ? format(new Date(item.departureDate as Date), "dd/MM", {
                          locale: fr,
                        })
                      : item.checkInDate
                      ? format(new Date(item.checkInDate as Date), "dd/MM", {
                          locale: fr,
                        })
                      : ""}
                  </td>
                  <td className="p-2 border text-center">
                    {getCategoryIcon(item.section)}
                  </td>
                  <td className="p-2 border">
                    {(item.departureCity as string) ||
                      (item.city as string) ||
                      (item.name as string) ||
                      ""}
                  </td>
                  <td className="p-2 border">
                    {(item.departureAirport as string) || ""}
                  </td>
                  <td className="p-2 border text-center">➡️</td>
                  <td className="p-2 border">
                    {(item.arrivalCity as string) ||
                      (item.city as string) ||
                      ""}
                  </td>
                  <td className="p-2 border">
                    {(item.arrivalAirport as string) || ""}
                  </td>
                  <td className="p-2 border">
                    {item.section === "transport" && (
                      <div className="flex justify-center">
                        <BaggageSection
                          handLuggageCount={item.handLuggageCount as number}
                          holdLuggageCount={item.holdLuggageCount as number}
                          classNames={{
                            handLuggageIcon: "text-black-500",
                            holdLuggageIcon: "text-black-500",
                            handLuggageText: "text-black-500",
                            holdLuggageText: "text-black-500",
                          }}
                        />
                      </div>
                    )}
                    {item.section !== "transport" &&
                      (item.baggage ? `${item.baggage} kg` : "")}
                  </td>
                  <td className="p-2 border">{(item.pax as number) || ""}</td>
                  <td className="p-2 border">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Button
                        variant="transparent"
                        onClick={() => onRemoveItem(item.section, item.id)}
                        className="p-1 rounded hover:bg-gray-100"
                        aria-label="Supprimer"
                      >
                        <X className="w-5 h-5 text-red-500" />
                      </Button>

                      {canHaveTransfert(item) && (
                        <Button
                          variant="transparent"
                          onClick={() => handleOpenTransfertModal(item)}
                          className="p-1 rounded hover:bg-gray-100"
                          aria-label="Ajouter un transfert"
                        >
                          <ArrowRightLeft className="w-5 h-5 text-blue-500" />
                        </Button>
                      )}

                      <Button
                        variant="transparent"
                        onClick={() => openCreatePage(item.section)}
                        className="p-1 rounded hover:bg-gray-100"
                        aria-label="Créer un élément similaire"
                      >
                        <ExternalLink className="w-5 h-5 text-green-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </BlockTitle>
    </div>
  );
}
