import React, { useState } from "react";
import { ChevronUp, ChevronDown, Search, FileText } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeItem } from "@/types/trip";
import Button from "@/components/Button";
import OrganigrammeModal from "./OrganigrammeModal";
import PeriodSelectionModal from "./PeriodSelectionModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import {
  canHaveTransfert,
  getItemType,
  getRowColor,
  useSelectedItems,
} from "@/hooks/organigram/useSelectedItems";
import CategoryImage from "./CategoryImage";
import ImageIcon from "@/components/ImageIcon";
import Link from "next/link";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { useForm } from "react-hook-form";
import { DocumentData } from "@/types";
import {
  getProductDocuments,
  updateProductDocuments,
} from "@/actions/documents.actions";
import { toast } from "@/components/ui/use-toast";
import useSWR from "swr";

const createUrlConfig = {
  transport: "/dashboard/flight/add",
  transfert: "/dashboard/autocar/add",
  hebergement: "/dashboard/hebergement/create",
  restaurations: "/dashboard/restauration/create",
  activites: "/dashboard/activite/create",
  other: "/dashboard/other/create",
};

const editUrlConfig = {
  transport: { url: "/dashboard/flight/", id: "flightId" },
  transfert: { url: "/dashboard/autocar/", id: "autocarId" },
  hebergement: { url: "/dashboard/hebergement/", id: "hostingId" },
  restaurations: { url: "/dashboard/restauration/", id: "restaurantId" },
  activites: { url: "/dashboard/activite/", id: "activityId" },
  other: { url: "/dashboard/other/", id: "otherId" },
};

interface SelectedItemsListProps {
  items: OrganigrammeItem[];
  onRemoveItem: (section: string, id: string) => void;
  onReorderItems: (newItems: OrganigrammeItem[]) => void;
}

const paramMapping: Record<string, string[]> = {
  transport: [
    "departureCity",
    "arrivalCity",
    "departureCountry",
    "arrivalCountry",
    "departureDate",
    "arrivalDate",
    "departureTime",
  ],
  transfert: [
    "departureCity",
    "arrivalCity",
    "departureCountry",
    "arrivalCountry",
  ],
  hebergement: ["title", "address", "city", "country"],
  restaurations: ["title", "city", "country"],
  activites: ["title", "city", "country"],
  other: ["title"],
};

interface DocumentModalState {
  isOpen: boolean;
  item: OrganigrammeItem | null;
  documents: DocumentData[];
  loading: boolean;
}

type EntityInfo =
  | { type: "flight"; id: string }
  | { type: "autocar"; id: string }
  | { type: "pricingPeriod"; id: string };

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onReorderItems,
}: SelectedItemsListProps) {
  const hasItems = items.length > 0;
  const { selectedItems, addItem, removeItem, updateAccommodationPeriod } =
    useOrganigramme();
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [selectedAccommodation, setSelectedAccommodation] =
    useState<OrganigrammeItem | null>(null);

  const [documentsModal, setDocumentsModal] = useState<DocumentModalState>({
    isOpen: false,
    item: null,
    documents: [],
    loading: false,
  });

  // Map pour stocker le nombre de documents par item
  const [documentsCounts, setDocumentsCounts] = useState<Record<string, number>>({});

  const { setValue, watch } = useForm<{ documents: DocumentData[] }>({
    defaultValues: {
      documents: [],
    },
  });
  // Hooks from useSelectedItems
  const {
    modalState: { isOpen: modalOpen, linkedItem, close: closeModal },
    expandedGroups,
    actions: { openTransfertModal, toggleGroupExpansion },
  } = useSelectedItems(items, onRemoveItem, onReorderItems);

  // Compute global ordering by `.order`
  const orderedItems = React.useMemo(
    () => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [items]
  );

  // Group by getItemType, preserving global order
  const grouped = React.useMemo(() => {
    return orderedItems.reduce<Record<string, OrganigrammeItem[]>>(
      (acc, item) => {
        const type = getItemType(item);
        if (!acc[type]) acc[type] = [];
        acc[type].push(item);
        return acc;
      },
      {}
    );
  }, [orderedItems]);

  // Move one item up/down in the global list
  const handleMove = (index: number, direction: "up" | "down") => {
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= orderedItems.length) return;

    const newList = [...orderedItems];
    [newList[index], newList[swapIndex]] = [newList[swapIndex], newList[index]];

    const reOrdered = newList.map((item, i) => ({
      ...item,
      order: i,
    }));
    onReorderItems(reOrdered);
  };

  const openCreatePage = (section: string, item: OrganigrammeItem) => {
    const baseUrl = createUrlConfig[section as keyof typeof createUrlConfig];
    if (!baseUrl) return;

    const params = new URLSearchParams();
    const fields = paramMapping[section] || [];

    fields.forEach((field) => {
      if (item[field]) params.append(field, item[field] as string);
    });

    const url = params.toString() ? `${baseUrl}?${params.toString()}` : baseUrl;
    window.open(url, "_blank");
  };

  const getEditUrl = (item: OrganigrammeItem) => {
    const baseUrl = editUrlConfig[item.section as keyof typeof editUrlConfig];
    const id = item[baseUrl.id as keyof OrganigrammeItem];
    const url = `${baseUrl.url}${id}`;
    if (!baseUrl) return;

    return url;
  };

  const groupKeys = React.useMemo(() => Object.keys(grouped), [grouped]);

  const getEntityInfo = (
    item: OrganigrammeItem
  ): EntityInfo | null => {
    if (item.flightId) return { type: "flight", id: item.flightId };
    if (item.autocarId) return { type: "autocar", id: item.autocarId };
    if (item.hostingId && item.pricingPeriodId) {
      return { type: "pricingPeriod", id: item.pricingPeriodId };
    }
    return null;
  };

  // Fetcher pour charger les compteurs de documents
  const documentsCountsFetcher = async () => {
    const counts: Record<string, number> = {};

    for (const item of items) {
      const entityInfo = getEntityInfo(item);
      if (entityInfo) {
        const result = await getProductDocuments(entityInfo.type, entityInfo.id);
        if (result.success) {
          const key = `${item.section}-${item.id}`;
          counts[key] = result.documents?.length || 0;
        }
      }
    }

    return counts;
  };

  // Utiliser SWR pour charger les compteurs de documents
  const { mutate: mutateDocumentsCounts } = useSWR(
    items.length > 0 ? ['documents-counts', items.map(i => `${i.section}-${i.id}`).join(',')] : null,
    documentsCountsFetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      onSuccess: (data) => {
        setDocumentsCounts(data);
      }
    }
  );

  const openDocumentsModal = async (item: OrganigrammeItem) => {
    const entityInfo = getEntityInfo(item);
    if (!entityInfo) {
      toast({
        title: "Non disponible",
        description:
          "Les documents ne sont pas disponibles pour ce type de produit",
        variant: "destructive",
      });
      return;
    }

    setDocumentsModal({ isOpen: true, item, documents: [], loading: true });

    const result = await getProductDocuments(entityInfo.type, entityInfo.id);
    if (result.success) {
      const docs = result.documents || [];
      setValue("documents", docs);
      setDocumentsModal((prev) => ({
        ...prev,
        documents: docs,
        loading: false,
      }));
      // Mettre à jour le compteur
      const key = `${item.section}-${item.id}`;
      setDocumentsCounts((prev) => ({ ...prev, [key]: docs.length }));
      mutateDocumentsCounts();
    } else {
      toast({
        title: "Erreur",
        description: result.error || "Impossible de charger les documents",
        variant: "destructive",
      });
      setDocumentsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSaveDocuments = async (documents: DocumentData[]) => {
    if (!documentsModal.item) return;

    const entityInfo = getEntityInfo(documentsModal.item);
    if (!entityInfo) return;

    setDocumentsModal((prev) => ({ ...prev, loading: true }));

    const result = await updateProductDocuments(
      entityInfo.type,
      entityInfo.id,
      documents
    );

    if (result.success) {
      toast({
        title: "Documents mis à jour",
        description: "Les documents ont été enregistrés avec succès",
      });
      setDocumentsModal({
        isOpen: false,
        item: null,
        documents: [],
        loading: false,
      });
      // Rafraîchir le compteur après sauvegarde
      mutateDocumentsCounts();
    } else {
      toast({
        title: "Erreur",
        description: result.error || "Impossible de sauvegarder les documents",
        variant: "destructive",
      });
      setDocumentsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDeleteDocument = (id: string) => {
    const currentDocs = watch("documents") || [];
    const updatedDocs = currentDocs.filter((doc) => doc.id !== id);
    setValue("documents", updatedDocs);
  };

  // Helper pour afficher le statut de tarification
  const getPeriodDisplay = (item: OrganigrammeItem) => {
    if (!item.pricingPeriodId) return "Aucune";
    const partialCount =
      item.partialPricings?.filter((p) => p.isPartial).length || 0;
    return partialCount > 0 ? `${partialCount} partielle(s)` : "Complète";
  };

  if (!hasItems) return null;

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
        classNames={{ title: "text-white", content: "overflow-x-auto" }}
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
              <th className="p-2 border">Periode</th>
              <th className="p-2 border">Nbre de places</th>
              <th className="p-2 border"></th>
            </tr>
          </thead>
          <tbody className="text-center">
            {groupKeys.map((groupType, groupIdx) => {
              const isExpanded = expandedGroups[groupType] || false;
              const groupItems = grouped[groupType];
              const displayItems = isExpanded ? groupItems : [groupItems[0]];

              const groupBg = groupIdx % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

              return (
                <React.Fragment key={groupType}>
                  {displayItems.map((item) => {
                    const idx = orderedItems.findIndex(
                      (i) =>
                        `${i.section}-${i.id}` === `${item.section}-${item.id}`
                    );
                    const isFirst = idx === 0;
                    const isLast = idx === orderedItems.length - 1;

                    const type = getItemType(item);
                    const globalId = `${item.section}-${item.id}`;

                    return (
                      <tr key={globalId} className={groupBg}>
                        <td className="p-2 border">
                          <div className="flex flex-col">
                            <Button
                              variant="transparent"
                              onClick={() => handleMove(idx, "up")}
                              disabled={isFirst}
                              className={`p-1 ${
                                isFirst
                                  ? "opacity-30 cursor-not-allowed"
                                  : "hover:bg-gray-200"
                              }`}
                            >
                              <ChevronUp size={16} />
                            </Button>
                            <Button
                              variant="transparent"
                              onClick={() => handleMove(idx, "down")}
                              disabled={isLast}
                              className={`p-1 ${
                                isLast
                                  ? "opacity-30 cursor-not-allowed"
                                  : "hover:bg-gray-200"
                              }`}
                            >
                              <ChevronDown size={16} />
                            </Button>
                          </div>
                        </td>
                        <td
                          className={`p-2 border font-bold ${getRowColor(
                            type
                          )}`}
                        >
                          {/* Toggle expand on first of group */}
                          {groupItems.length > 1 &&
                            displayItems[0] === item && (
                              <Button
                                variant="transparent"
                                onClick={() => toggleGroupExpansion(groupType)}
                                className="p-1 hover:bg-gray-200 mb-1"
                              >
                                {isExpanded ? (
                                  <ChevronUp size={16} />
                                ) : (
                                  <ChevronDown size={16} />
                                )}
                              </Button>
                            )}
                          {type}
                          {!isExpanded &&
                            groupItems.length > 1 &&
                            displayItems[0] === item && (
                              <span className="ml-1">
                                ({groupItems.length})
                              </span>
                            )}
                        </td>
                        <td className="p-2 border">
                          {item.departureDate
                            ? format(
                                new Date(item.departureDate as string),
                                "dd/MM",
                                { locale: fr }
                              )
                            : item.checkInDate
                            ? format(
                                new Date(item.checkInDate as string),
                                "dd/MM",
                                { locale: fr }
                              )
                            : ""}
                        </td>
                        <td className="p-2 border text-center">
                          <CategoryImage section={item.section} item={item} />
                        </td>
                        <td className="p-2 border">
                          {item.departureCity
                            ? (item.departureCity as string)
                            : item.title
                            ? (item.title as string)
                            : item.city
                            ? (item.city as string)
                            : ""}
                        </td>
                        <td className="p-2 border">
                          {item.departureAirport
                            ? (item.departureAirport as string)
                            : ""}
                        </td>
                        <td className="p-2 border text-center">➡️</td>
                        <td className="p-2 border">
                          {item.arrivalCity
                            ? (item.arrivalCity as string)
                            : item.city
                            ? (item.city as string)
                            : ""}
                        </td>
                        <td className="p-2 border">
                          {item.arrivalAirport
                            ? (item.arrivalAirport as string)
                            : ""}
                        </td>
                        <td className="p-2 border">
                          {item.section === "transport" ? (
                            <div className="flex justify-center">
                              <BaggageSection
                                handLuggageCount={
                                  (item.handLuggageCount as number) || 0
                                }
                                holdLuggageCount={
                                  (item.holdLuggageCount as number) || 0
                                }
                                classNames={{
                                  handLuggageIcon: "text-black-500",
                                  holdLuggageIcon: "text-black-500",
                                  handLuggageText: "text-black-500",
                                  holdLuggageText: "text-black-500",
                                }}
                              />
                            </div>
                          ) : item.baggage ? (
                            `${item.baggage} kg`
                          ) : (
                            ""
                          )}
                        </td>
                        <td className="p-2 border">
                          {item.section === "hebergement" && (
                            <div
                              onClick={() => {
                                setSelectedAccommodation(item);
                                setPeriodModalOpen(true);
                              }}
                              className="cursor-pointer hover:text-blue-600"
                            >
                              {getPeriodDisplay(item)}
                            </div>
                          )}
                        </td>
                        <td className="p-2 border">
                          {(item.pax as number) || 0}
                        </td>
                        <td className="p-2 border">
                          <div className="flex items-center justify-center gap-2">
                            <div
                              onClick={() =>
                                onRemoveItem(item.section, item.id)
                              }
                              className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                              aria-label="Supprimer"
                            >
                              <ImageIcon
                                src="/svgs/icons/delete.svg"
                                alt="Supprimer"
                                className="w-5 h-5 text-red-500"
                              />
                            </div>
                            {canHaveTransfert(item) && (
                              <div
                                onClick={() => openTransfertModal(item)}
                                className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                                aria-label="Ajouter un transfert"
                              >
                                <ImageIcon
                                  src="/svgs/icons/edit.svg"
                                  alt="Ajouter un transfert"
                                  className="w-5 h-5 text-blue-500"
                                />
                              </div>
                            )}
                            <div
                              onClick={() => openCreatePage(item.section, item)}
                              className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                              aria-label="Créer un élément similaire"
                            >
                              <ImageIcon
                                src="/svgs/icons/plus.svg"
                                alt="Créer un élément similaire"
                                className="w-5 h-5 text-green-500"
                              />
                            </div>
                            <Link target="_blank" href={getEditUrl(item)}>
                              <Search size={16} />
                            </Link>

                            {(item.flightId || item.autocarId || (item.hostingId && item.pricingPeriodId)) && (
                              <div
                                onClick={() => openDocumentsModal(item)}
                                className="p-1 rounded hover:bg-gray-100 cursor-pointer relative"
                                aria-label="Gérer les documents"
                              >
                                <div className="relative">
                                  <FileText
                                    size={16}
                                    className="text-gray-600 hover:text-blue-600"
                                  />
                                  {(() => {
                                    const key = `${item.section}-${item.id}`;
                                    const docCount = documentsCounts[key] || 0;
                                    return docCount > 0 ? (
                                      <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                                        {docCount}
                                      </span>
                                    ) : null;
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </BlockTitle>

      {selectedAccommodation && (
        <PeriodSelectionModal
          isOpen={periodModalOpen}
          onClose={() => setPeriodModalOpen(false)}
          hostingId={
            selectedAccommodation.hostingId || selectedAccommodation.id
          }
          pricingPeriodId={selectedAccommodation.pricingPeriodId || null}
          partialPricings={selectedAccommodation.partialPricings || []}
          onSave={(periodId, partialPricings) => {
            updateAccommodationPeriod(
              selectedAccommodation.id!,
              periodId,
              partialPricings
            );
            setPeriodModalOpen(false);
          }}
        />
      )}

      {documentsModal.isOpen && documentsModal.item && (
        <DocumentsModal
          isOpen={documentsModal.isOpen}
          onClose={() =>
            setDocumentsModal({
              isOpen: false,
              item: null,
              documents: [],
              loading: false,
            })
          }
          setValue={setValue}
          watch={watch}
          onDeleteDocument={handleDeleteDocument}
          submitLabel="Enregistrer les documents"
          isSubmitting={documentsModal.loading}
          entityType={getEntityInfo(documentsModal.item)?.type}
          entityId={getEntityInfo(documentsModal.item)?.id}
          initialDocuments={documentsModal.documents}
          onSaveDocuments={handleSaveDocuments}
        />
      )}
    </div>
  );
}
