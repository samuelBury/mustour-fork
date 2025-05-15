import {
  PlaneTakeoff,
  Bus,
  Hotel,
  X,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeItem } from "@/types/trip";
import Button from "@/components/Button";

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

  const getItemType = (item: any) => {
    if (item.section === "transport") {
      return item.direction?.aller ? "ALLER" : "RETOUR";
    } else if (item.section === "transfert") {
      return item.direction?.aller ? "TRANSFERT ALLER" : "TRANSFERT RETOUR";
    } else if (item.section === "hebergement") {
      return "HEBERGEMENT";
    }
    return "";
  };

  return (
    <div className="bg-white rounded-lg shadow mt-6">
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
              <th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody className="text-center">
            {items.map((item, index) => {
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
                      ? format(new Date(item.departureDate), "dd/MM", {
                          locale: fr,
                        })
                      : item.checkInDate
                      ? format(new Date(item.checkInDate), "dd/MM", {
                          locale: fr,
                        })
                      : ""}
                  </td>
                  <td className="p-2 border text-center">
                    {getCategoryIcon(item.section)}
                  </td>
                  <td className="p-2 border">
                    {item.departureCity || item.city || item.name || ""}
                  </td>
                  <td className="p-2 border">{item.departureAirport || ""}</td>
                  <td className="p-2 border text-center">➡️</td>
                  <td className="p-2 border">
                    {item.arrivalCity || item.city || ""}
                  </td>
                  <td className="p-2 border">{item.arrivalAirport || ""}</td>
                  <td className="p-2 border">
                    {item.baggage ? `${item.baggage} kg` : ""}
                  </td>
                  <td className="p-2 border">{item.places || ""}</td>
                  <td className="p-2 border">
                    <Button
                      variant="transparent"
                      onClick={() => onRemoveItem(item.section, item.id)}
                      className="p-1 rounded hover:bg-gray-100"
                      aria-label="Supprimer"
                    >
                      <X className="w-5 h-5 text-red-500" />
                    </Button>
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
