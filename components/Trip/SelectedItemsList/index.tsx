import React, { useState, useMemo, useCallback } from "react";
import BlockTitle from "@/components/BlockTitle";
import OrganigrammeModal from "../OrganigrammeModal";
import PeriodSelectionModal from "../PeriodSelectionModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { useSelectedItems } from "@/hooks/organigram/useSelectedItems";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { OrganigrammeItem } from "@/types/trip";
import { SelectedItemsListProps } from "./types";
import { TableHeader, TableRow } from "./components";
import { useDocumentsManagement, useItemOrdering } from "./hooks";
import { createProductUrl } from "./utils";

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onReorderItems,
}: SelectedItemsListProps) {
  const { selectedItems, addItem, removeItem, updateAccommodationPeriod } =
    useOrganigramme();
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [selectedAccommodation, setSelectedAccommodation] =
    useState<OrganigrammeItem | null>(null);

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
    watch,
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

  const groupKeys = useMemo(() => Object.keys(grouped), [grouped]);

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

  if (!items.length) return null;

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
          <TableHeader />
          <tbody className="text-center">
            {groupKeys.map((groupType, groupIdx) => {
              const isExpanded = expandedGroups[groupType] || false;
              const groupItems = grouped[groupType];
              const displayItems = isExpanded
                ? groupItems
                : [groupItems[0]];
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

                    return (
                      <TableRow
                        key={key}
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
                        onOpenTransfert={openTransfertModal}
                        onOpenCreate={openCreatePage}
                        onOpenDocuments={openDocumentsModal}
                        onOpenPeriod={openPeriodModal}
                        documentCount={documentsCounts[key] || 0}
                      />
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