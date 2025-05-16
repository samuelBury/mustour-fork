import { useState } from "react";
import {
  Search,
  Loader2,
  Plus,
  X,
  PlaneTakeoff,
  Bus,
  Hotel,
  ForkKnife,
  Activity,
} from "lucide-react";
import useSWR from "swr";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { fetcher } from "@/utils/request";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import { OrganigrammeSection } from "@/types/trip";

interface OrganigrammeItem {
  id: string;
  name: string;
  description: string;
  [key: string]: any;
}

interface ItemSearchPanelProps {
  type: OrganigrammeSection;
  selectedItems: OrganigrammeItem[];
  onAddItem: (item: OrganigrammeItem) => void;
  onRemoveItem: (id: string) => void;
  selectedTransportType?: string;
}

// Configuration spécifique à chaque type
const typeConfig = {
  transport: {
    apiEndpoint: "/api/flight/search",
    createUrl: "/dashboard/flight/add",
    icon: PlaneTakeoff,
    searchPlaceholder: "Rechercher un vol (ville, aéroport, compagnie...)",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">
          {item.departureCity} ({item.departureAirport}) → {item.arrivalCity} (
          {item.arrivalAirport})
        </p>
        <p className="text-sm text-gray-600">
          {item.airline} {item.flightNumber} |{" "}
          {format(new Date(item.departureDate), "dd MMM yyyy", { locale: fr })}{" "}
          à {item.departureTime}
        </p>
      </>
    ),
  },
  transfert: {
    apiEndpoint: "/api/autocar/search",
    createUrl: "/dashboard/autocar/add",
    icon: Bus,
    searchPlaceholder: "Rechercher un transfert (ville, compagnie...)",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name}</p>
        <p className="text-sm text-gray-600">{item.description}</p>
      </>
    ),
  },
  hebergement: {
    apiEndpoint: "/api/hosting/search",
    createUrl: "/dashboard/hebergement/create",
    icon: Hotel,
    searchPlaceholder: "Rechercher un hébergement (ville, hôtel...)",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name}</p>
        <p className="text-sm text-gray-600">
          {item.address}, {item.city}
        </p>
      </>
    ),
  },
  restaurations: {
    disabled: true,
    searchPlaceholder: "Rechercher une restauration (ville, restaurant...)",
    icon: ForkKnife,
    apiEndpoint: "",
    createUrl: "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name}</p>
        <p className="text-sm text-gray-600">{item.description}</p>
      </>
    ),
  },
  activites: {
    disabled: true,
    searchPlaceholder: "Rechercher une activité (ville, activité...)",
    icon: Activity,
    apiEndpoint: "",
    createUrl: "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name}</p>
        <p className="text-sm text-gray-600">{item.description}</p>
      </>
    ),
  },
  other: {
    disabled: true,
    searchPlaceholder: "Rechercher un autre élément (ville, activité...)",
    icon: Plus,
    apiEndpoint: "",
    createUrl: "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name}</p>
        <p className="text-sm text-gray-600">{item.description}</p>
      </>
    ),
  },
};

export default function ItemSearchPanel({
  type,
  selectedItems,
  onAddItem,
  onRemoveItem,
  selectedTransportType,
}: ItemSearchPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Choisir la configuration à utiliser en fonction du type et du transport sélectionné
  const getConfig = () => {
    // Si on est dans le type transport mais qu'on a sélectionné autocar, utiliser la config de transfert
    if (type === "transport" && selectedTransportType === "autocar") {
      return typeConfig["transfert"];
    }
    // Sinon utiliser la config normale pour ce type
    return typeConfig[type];
  };

  const config = getConfig();
  const IconComponent = config?.icon;

  const { data, error, isLoading } = useSWR(
    isSearching && searchQuery
      ? `${config.apiEndpoint}?q=${encodeURIComponent(searchQuery)}`
      : null,
    fetcher
  );

  const getCreateUrl = () => {
    if (type === "transport" && selectedTransportType === "autocar") {
      return "/dashboard/autocar/add";
    }
    return config.createUrl;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      setSearchQuery(searchTerm.trim());
      setIsSearching(true);
    }
  };

  const handleAddItem = (item: OrganigrammeItem) => {
    onAddItem(item);
    setIsSearching(false);
    setSearchTerm("");
  };

  const openNewItemTab = () => {
    window.open(getCreateUrl(), "_blank");
  };

  return (
    <div className={`space-y-6 ${!config.apiEndpoint ? "opacity-50" : ""}`}>
      <div className="flex justify-between">
        <div className="flex items-center border rounded-md">
          <Input
            type="text"
            className="flex-1 p-2 outline-none"
            placeholder={config.searchPlaceholder}
            value={searchTerm}
            disabled={!config.apiEndpoint}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Button
            onClick={handleSearch}
            className="bg-blue-600 text-white p-2 rounded-r-md"
            disabled={isLoading || !config.apiEndpoint}
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
          </Button>
        </div>
        <Button
          onClick={openNewItemTab}
          className="bg-green-600 text-white p-2 rounded-md flex items-center"
          disabled={!config.apiEndpoint}
        >
          <Plus className="w-5 h-5 mr-1" />
          Créer
        </Button>
      </div>

      {isSearching && (
        <div className="mt-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <p className="text-red-500">
              Erreur lors de la recherche. Veuillez réessayer.
            </p>
          ) : data?.items?.length === 0 ? (
            <p className="text-gray-500">
              Aucun élément trouvé pour cette recherche.
            </p>
          ) : (
            <div className="divide-y border rounded-md max-h-[300px] overflow-y-auto">
              {data?.map((item: OrganigrammeItem) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleAddItem(item)}
                >
                  <div>{config.itemRenderer(item)}</div>
                  <Plus className="text-green-500" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Liste des éléments sélectionnés */}
      <div className="mt-4">
        <h3 className="font-medium text-gray-700">Éléments sélectionnés</h3>
        {selectedItems.length === 0 ? (
          <p className="text-gray-500 italic">Aucun élément sélectionné</p>
        ) : (
          <div className="divide-y border rounded-md">
            {selectedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3"
              >
                <div className="flex items-center space-x-3">
                  <IconComponent className="text-blue-600" />
                  <div>{config.itemRenderer(item)}</div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => onRemoveItem(item.id)}
                  className="p-1 rounded hover:bg-gray-100"
                  aria-label="Supprimer"
                >
                  <X className="w-5 h-5 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
