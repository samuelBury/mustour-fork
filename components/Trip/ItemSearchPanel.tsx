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
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";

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
    // Champs de recherche spécifiques pour les vols
    searchFields: [
      {
        id: "departureCountry",
        label: "Pays de départ",
        type: "text",
        placeholder: "Pays de départ",
      },
      {
        id: "departureCity",
        label: "Ville de départ",
        type: "text",
        placeholder: "Ville de départ",
      },
      {
        id: "arrivalCountry",
        label: "Pays d'arrivée",
        type: "text",
        placeholder: "Pays d'arrivée",
      },
      {
        id: "arrivalCity",
        label: "Ville d'arrivée",
        type: "text",
        placeholder: "Ville d'arrivée",
      },
      {
        id: "departureDate",
        label: "Date de départ",
        type: "date",
      },
      {
        id: "arrivalDate",
        label: "Date d'arrivée",
        type: "date",
      },
      {
        id: "departureTime",
        label: "Heure de départ",
        type: "time",
      },
    ],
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
    // Champs de recherche spécifiques pour les transferts
    searchFields: [
      {
        id: "departureCity",
        label: "Ville de départ",
        type: "text",
        placeholder: "Ville de départ",
      },
      {
        id: "arrivalCity",
        label: "Ville d'arrivée",
        type: "text",
        placeholder: "Ville d'arrivée",
      },
      {
        id: "company",
        label: "Compagnie",
        type: "text",
        placeholder: "Nom de la compagnie",
      },
      {
        id: "departureDate",
        label: "Date",
        type: "date",
      },
    ],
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
    // Champs de recherche spécifiques pour les hébergements
    searchFields: [
      {
        id: "city",
        label: "Ville",
        type: "text",
        placeholder: "Ville",
      },
      {
        id: "name",
        label: "Nom de l'hôtel",
        type: "text",
        placeholder: "Nom de l'hôtel",
      },
      {
        id: "stars",
        label: "Catégorie",
        type: "select",
        options: [
          { value: "", label: "Toutes catégories" },
          { value: "1", label: "1 étoile" },
          { value: "2", label: "2 étoiles" },
          { value: "3", label: "3 étoiles" },
          { value: "4", label: "4 étoiles" },
          { value: "5", label: "5 étoiles" },
        ],
      },
      {
        id: "checkInDate",
        label: "Date d'arrivée",
        type: "date",
      },
      {
        id: "checkOutDate",
        label: "Date de départ",
        type: "date",
      },
    ],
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
    searchFields: [],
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
    searchFields: [],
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
    searchFields: [],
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
  const [searchParams, setSearchParams] = useState<Record<string, string>>({});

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
  const searchFields = config.searchFields || [];

  // Construire les query params à partir des champs de recherche
  const buildQueryParams = () => {
    const params = new URLSearchParams();

    // Ajouter le terme de recherche global s'il existe
    if (searchTerm.trim()) {
      params.append("q", searchTerm.trim());
    }

    // Ajouter tous les paramètres de recherche spécifiques
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value.trim()) {
        params.append(key, value.trim());
      }
    });

    return params.toString();
  };

  const { data, error, isLoading } = useSWR(
    isSearching &&
      (searchTerm.trim() ||
        Object.values(searchParams).some((v) => v.trim() !== ""))
      ? `${config.apiEndpoint}?${buildQueryParams()}`
      : null,
    fetcher
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
  };

  const handleInputChange = (fieldId: string, value: string) => {
    setSearchParams((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const handleAddItem = (item: OrganigrammeItem) => {
    onAddItem(item);
    setIsSearching(false);
    setSearchTerm("");
    setSearchParams({});
  };

  const openNewItemTab = () => {
    window.open(config.createUrl, "_blank");
  };

  return (
    <div className={`space-y-6 ${!config.apiEndpoint ? "opacity-50" : ""}`}>
      <div className="flex justify-between mb-4">
        <Button
          type="button"
          onClick={openNewItemTab}
          className="bg-green-600 text-white p-2 rounded-md flex items-center ml-2"
          disabled={!config.apiEndpoint}
        >
          <Plus className="w-5 h-5 mr-1" />
          Créer
        </Button>
      </div>

      {searchFields.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {searchFields.map((field) => (
            <LabelBlock key={field.id} label={field.label}>
              {field.type === "select" ? (
                <Select
                  options={field.options || []}
                  value={searchParams[field.id] || ""}
                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                  className="w-full"
                  disabled={!config.apiEndpoint}
                />
              ) : (
                <Input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={searchParams[field.id] || ""}
                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                  className="w-full"
                  disabled={!config.apiEndpoint}
                />
              )}
            </LabelBlock>
          ))}
          <Button
            onClick={handleSearch}
            className="bg-blue-600 text-white p-2 rounded-md"
            disabled={isLoading || !config.apiEndpoint}
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
          </Button>
        </div>
      )}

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
          ) : data?.length === 0 ? (
            <p className="text-gray-500">
              Aucun élément trouvé pour cette recherche.
            </p>
          ) : (
            <div className="divide-y border rounded-md max-h-[300px] overflow-y-auto">
              {data &&
                !data.error &&
                data?.map((item: OrganigrammeItem) => (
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
