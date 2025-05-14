import { PlaneTakeoff, Bus, Hotel, X } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";

interface OrganigrammeItem {
  id: string;
  name: string;
  description: string;
  [key: string]: any;
}

interface SelectedItemsListProps {
  items: {
    transport: OrganigrammeItem[];
    transfert: OrganigrammeItem[];
    hebergement: OrganigrammeItem[];
  };
  onRemoveItem: (section: string, id: string) => void;
}

export default function SelectedItemsList({
  items,
  onRemoveItem,
}: SelectedItemsListProps) {
  const hasItems = Object.values(items).some(
    (sectionItems) => sectionItems.length > 0
  );
  console.log("items", items, hasItems);

  if (!hasItems) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow mt-6">
      <BlockTitle
        title="Éléments sélectionnés"
        color="#1B4965"
        classNames={{
          title: "text-white",
          content: "space-y-6",
        }}
        defaultFolded={false}
      >
        {items.transport.length > 0 && (
          <div>
            <h3 className="font-medium text-lg mb-2 text-blue-700 flex items-center">
              <PlaneTakeoff className="mr-2" /> Transports
            </h3>
            <div className="divide-y border rounded-md">
              {items.transport.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3"
                >
                  <div className="flex-1">
                    <p className="font-medium">
                      {item.departureCity} ({item.departureAirport}) →{" "}
                      {item.arrivalCity} ({item.arrivalAirport})
                    </p>
                    <p className="text-sm text-gray-600">
                      {item.airline} {item.flightNumber} |
                      {item.departureDate &&
                        format(new Date(item.departureDate), " dd MMM yyyy", {
                          locale: fr,
                        })}{" "}
                      à {item.departureTime}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemoveItem("transport", item.id)}
                    className="p-1 rounded hover:bg-gray-100"
                    aria-label="Supprimer"
                  >
                    <X className="w-5 h-5 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {items.transfert.length > 0 && (
          <div>
            <h3 className="font-medium text-lg mb-2 text-blue-800 flex items-center">
              <Bus className="mr-2" /> Transferts
            </h3>
            <div className="divide-y border rounded-md">
              {items.transfert.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3"
                >
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                  <button
                    onClick={() => onRemoveItem("transfert", item.id)}
                    className="p-1 rounded hover:bg-gray-100"
                    aria-label="Supprimer"
                  >
                    <X className="w-5 h-5 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {items.hebergement.length > 0 && (
          <div>
            <h3 className="font-medium text-lg mb-2 text-blue-900 flex items-center">
              <Hotel className="mr-2" /> Hébergements
            </h3>
            <div className="divide-y border rounded-md">
              {items.hebergement.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3"
                >
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-600">
                      {item.address}, {item.city}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemoveItem("hebergement", item.id)}
                    className="p-1 rounded hover:bg-gray-100"
                    aria-label="Supprimer"
                  >
                    <X className="w-5 h-5 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </BlockTitle>
    </div>
  );
}
