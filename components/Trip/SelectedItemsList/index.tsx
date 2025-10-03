import React, { useState, useMemo, useCallback } from "react";
import { useFormContext } from "react-hook-form";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import OrganigrammeModal from "../OrganigrammeModal";
import ProductSelectorModal from "../ProductSelectorModal";
import PeriodSelectionModal from "../PeriodSelectionModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { useSelectedItems } from "@/hooks/organigram/useSelectedItems";
import { useStepNavigation } from "@/hooks/organigram/useStepNavigation";
import { useOrganigrammeWithTemporary } from "@/hooks/organigram/useOrganigrammeWithTemporary";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import { SelectedItemsListProps } from "./types";
import { TableHeader, TableRow } from "./components";
import ItemDetailsModal from "./ItemDetailsModal";
import { useDocumentsManagement, useItemOrdering } from "./hooks";
import { Plus } from "lucide-react";
import Image from "@/components/Image/Image";
import { deleteTemporaryProduct } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onReorderItems,
}: SelectedItemsListProps) {
  const { selectedItems, addItem, removeItem, updateAccommodationPeriod } =
    useOrganigramme();
  const { watch } = useFormContext();
  const tripData = watch("trip");
  const formData = watch();

  // Merge real items with temporary products
  const mergedItemsData = useOrganigrammeWithTemporary({
    ...formData,
    temporaryProducts: tripData?.temporaryProducts,
  });

  // Convert merged data to flat array for display
  const allMergedItems = useMemo(() => {
    const itemsArray: OrganigrammeItem[] = [];
    Object.entries(mergedItemsData).forEach(([section, sectionItems]) => {
      sectionItems.forEach((item) => {
        itemsArray.push({
          ...item,
          section: section as OrganigrammeSection,
        });
      });
    });
    return itemsArray.sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [mergedItemsData]);

  // Use merged items instead of props items
  const displayItems = allMergedItems.length > 0 ? allMergedItems : items;

  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [selectedAccommodation, setSelectedAccommodation] =
    useState<OrganigrammeItem | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedDetailsItem, setSelectedDetailsItem] =
    useState<OrganigrammeItem | null>(null);
  const [temporaryItemToEdit, setTemporaryItemToEdit] =
    useState<OrganigrammeItem | null>(null);

  // Navigation hook for product selector
  const {
    navigationStack,
    currentSection,
    currentSubType,
    productSelectorOpen,
    searchModalOpen,
    openProductSelector,
    closeProductSelector,
    selectProduct,
    goBackToSelector,
    closeSearchModal,
    openEditModal,
  } = useStepNavigation();

  // Custom hooks
  const {
    documentsModal,
    documentsCounts,
    setDocumentsModal,
    openDocumentsModal,
    handleSaveDocuments,
    handleDeleteDocument,
    getEntityInfo,
    setValue,
    watch: documentsWatch,
  } = useDocumentsManagement(displayItems);

  const { orderedItems, grouped, handleMove } = useItemOrdering(
    displayItems,
    onReorderItems
  );

  const {
    modalState: { isOpen: modalOpen, linkedItem, close: closeModal },
    expandedGroups,
    actions: { openTransfertModal, toggleGroupExpansion },
  } = useSelectedItems(displayItems, onRemoveItem, onReorderItems);

  // État pour gérer l'expansion des transferts liés
  const [expandedLinkedTransfers, setExpandedLinkedTransfers] = useState<
    Record<string, boolean>
  >({});

  const toggleLinkedTransfers = useCallback((itemKey: string) => {
    setExpandedLinkedTransfers((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  }, []);

  const groupKeys = useMemo(() => Object.keys(grouped), [grouped]);

  const formatDateRange = useMemo(() => {
    if (!tripData.startDate || !tripData.endDate) return "";
    const options: Intl.DateTimeFormatOptions = {
      day: "2-digit",
      month: "short",
      year: "numeric",
    };
    const start = new Date(tripData.startDate).toLocaleDateString(
      "fr-FR",
      options
    );
    const end = new Date(tripData.endDate).toLocaleDateString("fr-FR", options);
    return (
      <>
        <span className="bg-[#1B4965] text-white p-2 rounded-lg font-semibold">
          DU
        </span>{" "}
        {start}{" "}
        <span className="bg-[#1B4965] text-white p-2 rounded-lg font-semibold">
          AU
        </span>{" "}
        {end}
      </>
    );
  }, [tripData.startDate, tripData.endDate]);

  const openPeriodModal = useCallback((item: OrganigrammeItem) => {
    setSelectedAccommodation(item);
    setPeriodModalOpen(true);
  }, []);

  const handleProductSelect = useCallback(
    (section: OrganigrammeSection, subType?: string) => {
      selectProduct(section, subType);
    },
    [selectProduct]
  );

  const handleEditItem = useCallback(
    (section: OrganigrammeSection, item?: OrganigrammeItem) => {
      if (item?.isTemporary) {
        // Pour les items temporaires, stocker l'item et ouvrir le modal
        setTemporaryItemToEdit(item);
      }
      openEditModal(section);
    },
    [openEditModal]
  );

  const handleOpenDetails = useCallback((item: OrganigrammeItem) => {
    setSelectedDetailsItem(item);
    setDetailsModalOpen(true);
  }, []);

  // Custom remove handler that handles both temporary and regular products
  const handleRemoveItem = useCallback(
    async (section: OrganigrammeSection, id: string) => {
      // Find the item to check if it's temporary
      const itemToRemove = displayItems.find(
        (item) => item.section === section && item.id === id
      );

      if (itemToRemove?.isTemporary) {
        // Handle temporary product deletion
        try {
          const result = await deleteTemporaryProduct({
            tripId: tripData.id,
            tempProductId: id,
          });

          if (result.success) {
            toast({
              title: "Produit temporaire supprimé",
              description: "Le produit temporaire a été supprimé avec succès",
            });
            // Trigger SWR revalidation to refresh the data
          } else {
            toast({
              title: "Erreur",
              description:
                result.error || "Impossible de supprimer le produit temporaire",
              variant: "destructive",
            });
          }
        } catch (error) {
          toast({
            title: "Erreur",
            description: "Une erreur est survenue lors de la suppression",
            variant: "destructive",
          });
        }
      } else {
        // Handle regular product deletion
        onRemoveItem(section, id);
      }
    },
    [displayItems, tripData.id, onRemoveItem]
  );

  return (
    <div className="bg-white rounded-lg shadow mt-6">
      {/* Product Selector Modal */}
      <ProductSelectorModal
        isOpen={productSelectorOpen}
        onClose={closeProductSelector}
        onSelectProduct={handleProductSelect}
      />

      {/* Organigramme Modal for creating new items */}
      <OrganigrammeModal
        isOpen={searchModalOpen && navigationStack === "search" && !linkedItem}
        onClose={() => {
          closeSearchModal();
          setTemporaryItemToEdit(null); // Reset temporary item
        }}
        currentSection={currentSection}
        selectedTransportType={currentSubType}
        selectedItems={selectedItems}
        addItem={addItem}
        removeItem={removeItem}
        tripId={tripData.id}
        onBack={goBackToSelector}
        showBackButton={true}
        temporaryItem={temporaryItemToEdit}
      />

      {/* Organigramme Modal for transfert */}
      {linkedItem && (
        <OrganigrammeModal
          isOpen={modalOpen}
          onClose={closeModal}
          currentSection="transfert"
          selectedItems={selectedItems}
          addItem={addItem}
          tripId={tripData.id}
          removeItem={removeItem}
          linkedItemId={linkedItem.id}
          linkedItemType={linkedItem.type}
          linkedItemSection={linkedItem.section}
          linkedFlightData={linkedItem.flightData}
        />
      )}

      <BlockTitle
        title="Éléments sélectionnés"
        color="#1B4965"
        rightElementOutside={
          <div className="flex items-center gap-4 ml-4">
            <div className="flex items-center gap-3">
              {tripData.name && (
                <div className="px-4 py-2 bg-[#1B4965] text-white text-lg font-semibold rounded-lg capitalize">
                  {tripData.name}
                </div>
              )}
              {formatDateRange && (
                <div className="px-4 py-2 bg-gray-100 text-gray-700 text-lg font-medium rounded-lg">
                  {formatDateRange}
                </div>
              )}
            </div>
            <Button variant="transparent" onClick={openProductSelector}>
              <Image
                src="/svgs/icons/creation2.svg"
                alt="creation"
                width={72}
                height={72}
                className="w-[4.5rem] h-[4.5rem]"
              />
            </Button>
          </div>
        }
        classNames={{
          title: "text-white",
          content: "overflow-x-auto",
        }}
        defaultFolded={false}
      >
        {displayItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-gray-500 mb-4">Aucun élément sélectionné</p>
            <Button
              variant="primary"
              onClick={openProductSelector}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Créer une étape
            </Button>
          </div>
        ) : (
          <table className="min-w-full border-collapse">
            <TableHeader />
            <tbody className="text-center">
              {/* Itération sur les types de groupes pour créer les lignes du tableau */}
              {groupKeys.map((groupType, groupIdx) => {
                // Détermine si ce groupe est expandé ou réduit
                const isExpanded = expandedGroups[groupType] || false;
                // Récupère tous les éléments de ce groupe
                const groupItems = grouped[groupType];
                // Pour les transferts, toujours afficher qu'une seule ligne SAUF si temporaire
                // Pour les autres, respecter l'état d'expansion
                const isTransferGroup = groupItems[0]?.section === "transfert";
                const hasTemporaryItem = groupItems.some(
                  (item) => item.isTemporary
                );

                // Si c'est un groupe de transferts avec au moins un item temporaire, permettre l'expansion
                // mais commencer fermé par défaut (sauf si explicitement ouvert)
                const displayItems =
                  isTransferGroup && !hasTemporaryItem
                    ? [groupItems[0]]
                    : isExpanded
                    ? groupItems
                    : [groupItems[0]];
                // Alterne la couleur de fond pour chaque groupe
                const groupBg =
                  groupIdx % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

                return (
                  <React.Fragment key={groupType}>
                    {/* Rendu des éléments visibles du groupe */}
                    {displayItems.map((item) => {
                      // Trouve l'index de cet élément dans la liste ordonnée complète
                      const idx = orderedItems.findIndex(
                        (i) =>
                          `${i.section}-${i.id}` ===
                          `${item.section}-${item.id}`
                      );
                      // Clé unique pour identifier cet élément
                      const key = `${item.section}-${item.id}`;
                      // Vérifie si les transferts liés de cet élément sont affichés
                      const showLinkedTransfers =
                        expandedLinkedTransfers[key] || false;

                      return (
                        <React.Fragment key={key}>
                          {/* Ligne principale de l'élément */}
                          <TableRow
                            item={item}
                            index={idx}
                            isFirst={idx === 0}
                            isLast={idx === orderedItems.length - 1}
                            isExpanded={isExpanded}
                            isFirstOfGroup={displayItems[0] === item}
                            groupLength={groupItems.length}
                            groupBg={groupBg}
                            groupHasTemporary={hasTemporaryItem}
                            onMove={handleMove}
                            onRemove={handleRemoveItem}
                            onToggleExpansion={toggleGroupExpansion}
                            onToggleLinkedTransfers={toggleLinkedTransfers}
                            onOpenTransfert={openTransfertModal}
                            onOpenCreate={() =>
                              handleEditItem(
                                item.section as OrganigrammeSection,
                                item
                              )
                            }
                            onOpenDocuments={openDocumentsModal}
                            onOpenPeriod={openPeriodModal}
                            onOpenDetails={handleOpenDetails}
                            documentCount={documentsCounts[key] || 0}
                            showLinkedTransfers={showLinkedTransfers}
                          />

                          {/* Affichage conditionnel des transferts liés */}
                          {showLinkedTransfers &&
                            item.linkedTransfers?.map((transfer) => (
                              <TableRow
                                key={`transfer-${transfer.id}`}
                                item={transfer}
                                index={-1} // Index -1 pour indiquer que c'est un transfert lié
                                isFirst={false}
                                isLast={false}
                                isExpanded={false}
                                isFirstOfGroup={false}
                                groupLength={1}
                                groupBg="bg-orange-50" // Couleur spéciale pour les transferts
                                onMove={handleMove}
                                onRemove={handleRemoveItem}
                                onToggleExpansion={() => {}} // Pas d'expansion pour les transferts
                                onOpenTransfert={openTransfertModal}
                                onOpenCreate={() =>
                                  handleEditItem(
                                    transfer.section as OrganigrammeSection,
                                    transfer
                                  )
                                }
                                onOpenDocuments={openDocumentsModal}
                                onOpenPeriod={openPeriodModal}
                                onOpenDetails={handleOpenDetails}
                                documentCount={0} // Pas de documents pour les transferts liés
                              />
                            ))}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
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
          watch={documentsWatch}
          onDeleteDocument={handleDeleteDocument}
          submitLabel="Enregistrer les documents"
          isSubmitting={documentsModal.loading}
          entityType={getEntityInfo(documentsModal.item)?.type}
          entityId={getEntityInfo(documentsModal.item)?.id}
          initialDocuments={documentsModal.documents}
          onSaveDocuments={handleSaveDocuments}
        />
      )}

      <ItemDetailsModal
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedDetailsItem(null);
        }}
        item={selectedDetailsItem}
      />
    </div>
  );
}
