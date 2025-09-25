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
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import { SelectedItemsListProps } from "./types";
import { TableHeader, TableRow } from "./components";
import { useDocumentsManagement, useItemOrdering } from "./hooks";
import { createProductUrl } from "./utils";
import { Plus } from "lucide-react";
import Image from "@/components/Image/Image";

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onReorderItems,
}: SelectedItemsListProps) {
  const {
    selectedItems,
    addItem,
    removeItem,
    updateAccommodationPeriod,
    tripId,
  } = useOrganigramme();
  const { watch } = useFormContext();
  const tripData = watch("trip");
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [selectedAccommodation, setSelectedAccommodation] =
    useState<OrganigrammeItem | null>(null);

  // Navigation hook for product selector
  const {
    navigationStack,
    currentSection,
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
  } = useDocumentsManagement(items);

  const { orderedItems, grouped, handleMove } = useItemOrdering(
    items,
    onReorderItems
  );

  const {
    modalState: { isOpen: modalOpen, linkedItem, close: closeModal },
    expandedGroups,
    actions: { openTransfertModal, toggleGroupExpansion },
  } = useSelectedItems(items, onRemoveItem, onReorderItems);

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
    return `${start} - ${end}`;
  }, [tripData.startDate, tripData.endDate]);

  const openCreatePage = useCallback(
    (section: string, item: OrganigrammeItem) => {
      const url = createProductUrl(section, item);
      if (url) window.open(url, "_blank");
    },
    []
  );

  const openPeriodModal = useCallback((item: OrganigrammeItem) => {
    setSelectedAccommodation(item);
    setPeriodModalOpen(true);
  }, []);

  const handleProductSelect = useCallback(
    (section: OrganigrammeSection) => {
      selectProduct(section);
    },
    [selectProduct]
  );

  const handleEditItem = useCallback(
    (item: OrganigrammeItem) => {
      openEditModal(item.section as OrganigrammeSection);
    },
    [openEditModal]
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
        onClose={closeSearchModal}
        currentSection={currentSection}
        selectedItems={selectedItems}
        addItem={addItem}
        removeItem={removeItem}
        tripId={tripId}
        onBack={goBackToSelector}
        showBackButton={true}
      />

      {/* Organigramme Modal for transfert */}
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
                width={20}
                height={20}
                className="w-10 h-10"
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
        {items.length === 0 ? (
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
              {groupKeys.map((groupType, groupIdx) => {
                const isExpanded = expandedGroups[groupType] || false;
                const groupItems = grouped[groupType];
                const displayItems = isExpanded ? groupItems : [groupItems[0]];
                const groupBg =
                  groupIdx % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

                return (
                  <React.Fragment key={groupType}>
                    {displayItems.map((item) => {
                      const idx = orderedItems.findIndex(
                        (i) =>
                          `${i.section}-${i.id}` ===
                          `${item.section}-${item.id}`
                      );
                      const key = `${item.section}-${item.id}`;
                      const showLinkedTransfers =
                        expandedLinkedTransfers[key] || false;

                      return (
                        <React.Fragment key={key}>
                          <TableRow
                            item={item}
                            index={idx}
                            isFirst={idx === 0}
                            isLast={idx === orderedItems.length - 1}
                            isExpanded={isExpanded}
                            isFirstOfGroup={displayItems[0] === item}
                            groupLength={groupItems.length}
                            groupBg={groupBg}
                            onMove={handleMove}
                            onRemove={onRemoveItem}
                            onToggleExpansion={toggleGroupExpansion}
                            onToggleLinkedTransfers={toggleLinkedTransfers}
                            onOpenTransfert={openTransfertModal}
                            onOpenCreate={() => handleEditItem(item)}
                            onOpenDocuments={openDocumentsModal}
                            onOpenPeriod={openPeriodModal}
                            documentCount={documentsCounts[key] || 0}
                            showLinkedTransfers={showLinkedTransfers}
                          />

                          {/* Lignes des transferts liés */}
                          {showLinkedTransfers &&
                            item.linkedTransfers?.map((transfer) => (
                              <TableRow
                                key={`transfer-${transfer.id}`}
                                item={transfer}
                                index={-1}
                                isFirst={false}
                                isLast={false}
                                isExpanded={false}
                                isFirstOfGroup={false}
                                groupLength={1}
                                groupBg="bg-orange-50"
                                onMove={handleMove}
                                onRemove={onRemoveItem}
                                onToggleExpansion={() => {}}
                                onOpenTransfert={openTransfertModal}
                                onOpenCreate={() => handleEditItem(transfer)}
                                onOpenDocuments={openDocumentsModal}
                                onOpenPeriod={openPeriodModal}
                                documentCount={0}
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
    </div>
  );
}
