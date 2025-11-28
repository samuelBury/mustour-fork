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
import { TripRowActions, PeriodCell } from "./TripRowActions";
import ItemDetailsModal from "./ItemDetailsModal";
import { useDocumentsManagement } from "./hooks";
import { Plus } from "lucide-react";
import Image from "@/components/Image/Image";
import { deleteTemporaryProduct } from "@/actions/tripActions";
import { toast } from "@/components/ui/use-toast";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { RowActionProps } from "@/components/shared/OrganigrammeTable/types";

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
    mutate,
  } = useOrganigramme();
  const { watch } = useFormContext();
  const tripData = watch("trip");
  const formData = watch();

  // Merge real items with temporary products
  // Use selectedItems from context (source of truth) instead of formData
  const { getAllItemsFlat } = useOrganigrammeWithTemporary({
    flights: selectedItems.transport,
    transfers: selectedItems.transfert,
    accommodations: selectedItems.hebergement,
    temporaryProducts: tripData?.temporaryProducts,
  });

  // Convert merged data to flat array for display
  const allMergedItems = useMemo(() => {
    return getAllItemsFlat();
  }, [getAllItemsFlat]);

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

  const {
    modalState: { isOpen: modalOpen, linkedItem, close: closeModal },
    expandedGroups,
    actions: { openTransfertModal, toggleGroupExpansion },
  } = useSelectedItems(displayItems, onRemoveItem, onReorderItems);

  // State for linked transfers expansion
  const [expandedLinkedTransfers, setExpandedLinkedTransfers] = useState<
    Record<string, boolean>
  >({});

  const toggleLinkedTransfers = useCallback((itemKey: string) => {
    setExpandedLinkedTransfers((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  }, []);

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
    async (section: string, id: string) => {
      const itemToRemove = displayItems.find(
        (item) => item.section === section && item.id === id
      );

      if (itemToRemove?.isTemporary) {
        const confirm = window.confirm(
          "Voulez-vous vraiment supprimer ce produit temporaire ?"
        );

        if (!confirm) return;

        try {
          const result = await deleteTemporaryProduct({
            tripId: tripData.id,
            tempProductId: id,
          });

          if (mutate) {
            mutate(undefined, { revalidate: true });
          }

          if (result.success) {
            toast({
              title: "Produit temporaire supprimé",
              description: "Le produit temporaire a été supprimé avec succès",
            });
          } else {
            toast({
              title: "Erreur",
              description:
                result.error || "Impossible de supprimer le produit temporaire",
              variant: "destructive",
            });
          }
        } catch {
          toast({
            title: "Erreur",
            description: "Une erreur est survenue lors de la suppression",
            variant: "destructive",
          });
        }
      } else {
        onRemoveItem(section as OrganigrammeSection, id);
      }
    },
    [displayItems, tripData.id, onRemoveItem, mutate]
  );

  // Render row actions using TripRowActions component
  const renderRowActions = useCallback(
    ({ item, isTemporary, onRemove }: RowActionProps) => {
      const key = `${item.section}-${item.id}`;
      return (
        <TripRowActions
          item={item}
          isTemporary={isTemporary}
          onRemove={onRemove}
          onOpenTransfert={openTransfertModal}
          onOpenCreate={handleEditItem}
          onOpenDocuments={openDocumentsModal}
          onOpenPeriod={openPeriodModal}
          onOpenDetails={handleOpenDetails}
          documentCount={documentsCounts[key] || 0}
        />
      );
    },
    [
      openTransfertModal,
      handleEditItem,
      openDocumentsModal,
      openPeriodModal,
      handleOpenDetails,
      documentsCounts,
    ]
  );

  // Render period cell
  const renderPeriodCell = useCallback(
    (item: OrganigrammeItem) => {
      return <PeriodCell item={item} onOpenPeriod={openPeriodModal} />;
    },
    [openPeriodModal]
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
          setTemporaryItemToEdit(null);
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
          <OrganigrammeTable
            items={displayItems}
            onReorderItems={onReorderItems}
            onRemoveItem={handleRemoveItem}
            renderRowActions={renderRowActions}
            renderPeriodCell={renderPeriodCell}
            expandedGroups={expandedGroups}
            onToggleExpansion={toggleGroupExpansion}
            expandedLinkedTransfers={expandedLinkedTransfers}
            onToggleLinkedTransfers={toggleLinkedTransfers}
            emptyMessage="Aucun élément sélectionné"
          />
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
