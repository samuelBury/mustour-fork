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
  Eye,
} from "lucide-react";
import useSWR from "swr";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { fetcher } from "@/utils/request";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { toast } from "@/components/ui/use-toast";
import { createTemporaryProduct } from "@/actions/tripActions";
import Image from "@/components/Image/Image";

interface TripSubmitResult {
  success: boolean;
  error?: string;
  data?: { id: string };
}

interface FlightTransferData {
  departureLocation?: string;
  arrivalLocation?: string;
  departureCity?: string;
  arrivalCity?: string;
  departureGateTime?: string;
  arrivalTime?: string;
  departureDate?: Date;
  arrivalDate?: Date;
  transportNumber?: string;
  transportCompany?: string;
  departureTerminal?: string;
  departureCountry?: string;
  arrivalCountry?: string;
}

interface ItemSearchPanelProps {
  type: OrganigrammeSection;
  selectedItems: OrganigrammeItem[];
  onAddItem: (item: OrganigrammeItem) => void;
  onRemoveItem: (id: string) => void;
  selectedTransportType?: string;
  tripId?: string | null;
  isEditing?: boolean;
  onSubmitTrip?: () => Promise<TripSubmitResult>;
  defaultValues?: FlightTransferData; // Nouvelle prop
  temporaryProductId?: string; // ID du produit temporaire à remplacer
}

// Configuration spécifique à chaque type
const typeConfig = {
  transport: {
    apiEndpoint: "/api/flight/search",
    createUrl: "/dashboard/flight/add",
    detailsUrl: (item: OrganigrammeItem) =>
      `/dashboard/flight/${item.flightId || item.id}`,
    icon: PlaneTakeoff,
    searchPlaceholder: "Rechercher un vol (ville, aéroport, compagnie...)",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">
          {item.departureCity as string} ({item.departureLocation as string}) →{" "}
          {item.arrivalCity as string} ({item.arrivalLocation as string})
        </p>
        <p className="text-sm text-gray-600">
          {item.transportCompany as string} {item.transportNumber as string} |{" "}
          {format(new Date(item.departureDate as Date), "dd MMM yyyy", {
            locale: fr,
          })}{" "}
          à {item.departureTime as string}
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
        id: "departureLocation",
        label: "Aéroport de départ",
        type: "text",
        placeholder: "Aéroport de départ",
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
    detailsUrl: (item: OrganigrammeItem) =>
      `/dashboard/autocar/${item.transfertId || item.id}`,
    icon: Bus,
    searchPlaceholder: "Rechercher un transfert (ville, compagnie...)",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">
          {item.departureCity as string}
          {item.transportNumber && ` - Vol ${item.transportNumber}`}
          {item.departureTerminal && ` - ${item.departureTerminal}`}
          {" → "}
          {item.arrivalCity as string} ({item.arrivalCountry as string})
        </p>
        <p className="text-sm text-gray-600">
          {item.departureDate as string}
          {item.departureGateTime &&
            ` - Convocation: ${item.departureGateTime}`}
        </p>
      </>
    ),
    // Champs de recherche spécifiques pour les transferts
    searchFields: [
      {
        id: "departureCountry",
        label: "Pays de départ",
        type: "text",
        placeholder: "Ex: France",
      },
      {
        id: "departureCity",
        label: "Ville de départ",
        type: "text",
        placeholder: "Ville de départ",
      },
      {
        id: "transportNumber",
        label: "Numéro de vol",
        type: "text",
        placeholder: "Ex: AF1234",
      },
      {
        id: "departureTerminal",
        label: "Terminal",
        type: "text",
        placeholder: "Ex: Terminal 2E",
      },
      {
        id: "departureGateTime",
        label: "Heure de convocation",
        type: "time",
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
    ],
  },
  hebergement: {
    apiEndpoint: "/api/hosting/search",
    createUrl: "/dashboard/hebergement/create",
    detailsUrl: (item: OrganigrammeItem) =>
      `/dashboard/hebergement/${item.hostingId || item.id}`,
    icon: Hotel,
    searchPlaceholder: "Rechercher un hébergement (ville, hôtel...)",
    itemRenderer: (item: OrganigrammeItem) => {
      return (
        <>
          <p className="font-medium">{item.title as string}</p>
          <p className="text-sm text-gray-600">
            {item.address as string}, {item.city as string} (
            {item.country as string})
          </p>
        </>
      );
    },
    searchFields: [
      {
        id: "title",
        label: "Nom de l'hôtel",
        type: "text",
        placeholder: "Nom de l'hôtel",
      },
      {
        id: "address",
        label: "Adresse",
        type: "text",
        placeholder: "Adresse",
      },
      {
        id: "city",
        label: "Ville",
        type: "text",
        placeholder: "Ville",
      },
      {
        id: "country",
        label: "Pays",
        type: "text",
        placeholder: "Pays",
      },
    ],
  },
  restaurations: {
    disabled: true,
    searchPlaceholder: "Rechercher une restauration (ville, restaurant...)",
    icon: ForkKnife,
    apiEndpoint: "",
    createUrl: "",
    detailsUrl: (item: OrganigrammeItem) => "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name as string}</p>
        <p className="text-sm text-gray-600">{item.description as string}</p>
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
    detailsUrl: (item: OrganigrammeItem) => "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name as string}</p>
        <p className="text-sm text-gray-600">{item.description as string}</p>
      </>
    ),
    searchFields: [],
  },
  other: {
    disabled: true,
    searchPlaceholder: "Rechercher un autre élément (ville, activité...)",
    icon: Plus,
    apiEndpoint: "",
    detailsUrl: (item: OrganigrammeItem) => "",
    createUrl: "",
    itemRenderer: (item: OrganigrammeItem) => (
      <>
        <p className="font-medium">{item.name as string}</p>
        <p className="text-sm text-gray-600">{item.description as string}</p>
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
  tripId,
  isEditing,
  onSubmitTrip,
  defaultValues, // Nouvelle prop
  temporaryProductId,
}: ItemSearchPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isCreatingTemporary, setIsCreatingTemporary] = useState(false);

  // Initialiser searchParams avec les valeurs par défaut du vol
  const [searchParams, setSearchParams] = useState<Record<string, string>>(
    () => {
      if (!defaultValues) return {};

      const params: Record<string, string> = {};

      // Convertir les données du vol en paramètres de recherche
      Object.entries(defaultValues).forEach(([key, value]) => {
        if (value) {
          // Pour les dates, les formater correctement
          if (value instanceof Date) {
            params[key] = value.toISOString().split("T")[0];
          } else {
            params[key] = String(value);
          }
        }
      });

      return params;
    }
  );

  const { direction, mutate } = useOrganigramme();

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

    // Ajouter le transportMode pour différencier vol/autocar (enum: FLIGHT, AUTOCAR)
    if (type === "transport") {
      const mode = selectedTransportType === "autocar" ? "AUTOCAR" : "FLIGHT";
      params.append("transportMode", mode);
    }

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

    // Ajouter les IDs des éléments déjà sélectionnés pour les exclure
    if (selectedItems.length > 0) {
      // Obtenir l'ID de DB approprié selon le type d'élément
      const getDbId = (item: OrganigrammeItem) => {
        if (type === "transport" && selectedTransportType !== "autocar") {
          return item.flightId;
        } else if (
          (type === "transport" && selectedTransportType === "autocar") ||
          type === "transfert"
        ) {
          return item.flightId;
        } else if (type === "hebergement") {
          return item.hostingId;
        }
        return null;
      };

      // Filtrer pour ne garder que les éléments avec ID valide
      const excludeIds = selectedItems
        .map((item) => getDbId(item))
        .filter((id) => id !== null && id !== undefined)
        .join(",");

      if (excludeIds) {
        params.append("excludeIds", excludeIds);
      }
    }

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

  const handleCreateTemporary = async () => {
    // Vérifier qu'au moins un champ de recherche est rempli
    const hasSearchData = Object.values(searchParams).some(
      (v) => v.trim() !== ""
    );

    if (!hasSearchData) {
      toast({
        title: "Données manquantes",
        description: "Veuillez remplir au moins un champ de recherche.",
        status: "error",
      });
      return;
    }

    let currentTripId = tripId;

    // Si on est en création et qu'on n'a pas encore de tripId, soumettre d'abord
    if (!isEditing && !tripId && onSubmitTrip) {
      try {
        const result = await onSubmitTrip();
        if (result.success && result.data?.id) {
          currentTripId = result.data.id;
        } else {
          toast({
            title: "Erreur",
            description:
              result.error ||
              "Impossible de créer le voyage. Veuillez réessayer.",
            variant: "destructive",
          });
          return;
        }
      } catch (error) {
        toast({
          title: "Erreur",
          description:
            "Une erreur inattendue est survenue lors de la création du voyage.",
          variant: "destructive",
        });
        return;
      }
    }

    if (!currentTripId) {
      toast({
        title: "Erreur",
        description: "Aucun voyage associé.",
        variant: "destructive",
      });
      return;
    }

    setIsCreatingTemporary(true);

    try {
      // Calculer l'ordre du nouveau produit
      const allItems = Object.values(selectedItems).flat();
      const maxOrder =
        allItems.length > 0
          ? Math.max(...allItems.map((item) => item.order || 0))
          : 0;

      // Créer le produit temporaire
      const result = await createTemporaryProduct({
        tripId: currentTripId,
        section: type,
        searchData: searchParams,
        direction: direction.aller
          ? "aller"
          : direction.retour
          ? "retour"
          : undefined,
        order: maxOrder + 1,
      });

      if (result.success) {
        toast({
          title: "Produit temporaire créé",
          description:
            "Cliquez sur l'icône pour finaliser la création du produit.",
        });

        // Rafraîchir les données SWR pour afficher le nouveau produit temporaire
        if (mutate) {
          mutate(undefined, { revalidate: true });
        }

        // Réinitialiser les champs de recherche
        setSearchParams({});
        setSearchTerm("");
      } else {
        toast({
          title: "Erreur",
          description:
            result.error || "Impossible de créer le produit temporaire.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingTemporary(false);
    }
  };

  const openNewItemTab = async () => {
    let currentTripId = tripId;

    // Si on est en création et qu'on n'a pas encore de tripId, soumettre d'abord
    if (!isEditing && !tripId && onSubmitTrip) {
      try {
        const result = await onSubmitTrip();
        if (result.success && result.data?.id) {
          currentTripId = result.data.id;
          toast({
            title: "Voyage créé",
            description:
              "Le voyage a été créé avec succès. Vous pouvez maintenant ajouter des éléments.",
          });
        } else {
          toast({
            title: "Erreur",
            description:
              result.error ||
              "Impossible de créer le voyage. Veuillez réessayer.",
            variant: "destructive",
          });
          return;
        }
      } catch (error) {
        toast({
          title: "Erreur",
          description:
            "Une erreur inattendue est survenue lors de la création du voyage.",
          variant: "destructive",
        });
        return;
      }
    }

    const queryParams = buildQueryParams();
    const params = new URLSearchParams(queryParams);

    // Ajouter le tripId si disponible
    if (currentTripId) {
      params.append("tripId", currentTripId);
    }

    // Ajouter la direction actuelle
    if (direction.aller) {
      params.append("direction", "aller");
    } else if (direction.retour) {
      params.append("direction", "retour");
    }

    // Ajouter l'ID du produit temporaire si présent
    if (temporaryProductId) {
      params.append("tempProductId", temporaryProductId);
      params.append("isTemporary", "true");
    }

    const url = `${config.createUrl}?${params.toString()}`;
    window.location.href = url;
  };

  return (
    <div className={`space-y-6 ${!config.apiEndpoint ? "opacity-50" : ""}`}>
      {searchFields.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {searchFields.map((field) => {
            return (
              <LabelBlock key={field.id} label={field.label}>
                {field.type === "select" ? (
                  <Select
                    options={field.options || []}
                    value={searchParams[field.id] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    className="w-full"
                    disabled={!config.apiEndpoint}
                  />
                ) : (
                  <Input
                    type={field.type}
                    placeholder={field.placeholder}
                    value={searchParams[field.id] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    className="w-full"
                    disabled={!config.apiEndpoint}
                  />
                )}
              </LabelBlock>
            );
          })}
          <div className="flex gap-3 col-span-2">
            <Button
              onClick={handleSearch}
              className="bg-blue-600 text-white p-2 rounded-md"
              disabled={isLoading || !config.apiEndpoint}
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
            </Button>
            <Button
              type="button"
              onClick={openNewItemTab}
              className="bg-green-600 text-white p-2 rounded-md flex items-center"
              disabled={!config.apiEndpoint}
            >
              <Plus className="w-5 h-5 mr-1" />
              Créer
            </Button>
            <Button
              onClick={handleCreateTemporary}
              variant="transparent"
              disabled={!config.apiEndpoint || isCreatingTemporary}
            >
              {isCreatingTemporary ? (
                <Loader2 className="w-5 h-5 mr-1 animate-spin" />
              ) : (
                <Image
                  src="/svgs/icons/creation2.svg"
                  alt="creation"
                  width={24}
                  height={24}
                  className="w-[2rem] h-[2rem]"
                />
              )}
            </Button>
          </div>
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
                data
                  ?.filter(
                    (item: OrganigrammeItem) =>
                      !selectedItems.some(
                        (selectedItem) => selectedItem.id === item.id
                      )
                  )
                  .map((item: OrganigrammeItem) => (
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
            {/* Display only items that come from the search  */}
            {selectedItems
              .filter((item) => !item.dbId)
              .map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3"
                >
                  <div className="flex items-center space-x-3">
                    <IconComponent className="text-blue-600" />
                    <div>{config.itemRenderer(item)}</div>
                  </div>
                  <Button
                    variant="transparent"
                    onClick={() =>
                      window.open(config.detailsUrl(item), "_blank")
                    }
                    className="p-1 hover:bg-gray-100"
                    aria-label="Voir les détails"
                  >
                    <Eye className="w-5 h-5 text-blue-500" />
                  </Button>
                  <Button
                    variant="transparent"
                    onClick={() => onRemoveItem(item.id)}
                    className="p-1 hover:bg-gray-100"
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
