import React, {
  useState,
  useCallback,
  useMemo,
  useReducer,
  useEffect,
} from "react";
import { Package, ShoppingCart, Building } from "lucide-react";
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import Button from "@/components/Button";
import UnifiedRoomPricingForm from "@/components/Pricing/UnifiedRoomPricingForm";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { useRoomAvailability } from "@/hooks/hosting/useRoomAvailability";
import { usePricingDates } from "@/hooks/usePricingDates";
import { useSalePricingFromPurchase } from "@/hooks/hosting/useSalePricingFromPurchase";
import { MessageDisplay } from "@/components/Pricing/RoomPricingComponents";
import {
  RoomPricingSimpleProps,
  RoomSelectionsByDate,
  PricingDate,
  PricingFormProps,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";

import { uiReducer } from "./RoomPricingWithTabs/RoomPricingWithTabs.reducer";
import { useWrappedDates } from "./RoomPricingWithTabs/RoomPricingWithTabs.hooks";
import { useHandlers } from "./RoomPricingWithTabs/RoomPricingWithTabs.handlers";
import { RenderContent } from "./RoomPricingWithTabs/RoomPricingWithTabs.content";
import { usePreloadPurchasePricing } from "@/hooks/hosting/usePreloadPurchasePricing";

// ========================================
// COMPOSANT PRINCIPAL
// ========================================
const RoomPricingWithTabs: React.FC<
  RoomPricingSimpleProps & { onScrollToTop?: () => void }
> = ({ hostingId, periodId, subPeriodId, periodName, onScrollToTop }) => {
  // === État principal ===
  const [activeTab, setActiveTab] = useState<PricingType>(PricingType.SALE);
  const [viewMode, setViewMode] = useState<"dates" | "pricing">(
    activeTab === PricingType.SALE ? "pricing" : "dates"
  );
  const [selectedRoomIdsByDate, setSelectedRoomIdsByDate] =
    useState<RoomSelectionsByDate>({});

  // === Reducer pour l'UI ===
  const [ui, dispatch] = useReducer(uiReducer, {
    isSaving: false,
    message: null,
    showAvailabilityForm: false,
    showBulkPricing: false,
    selectedRoomForPricing: null,
    validationErrors: {},
  });

  // === Récupération des données ===
  const { data: purchaseDatesData } = useSWR(
    periodId
      ? `/api/pricing/dates?periodId=${periodId}${
          subPeriodId ? `&subPeriodId=${subPeriodId}` : ""
        }&pricingType=PURCHASE`
      : null,
    fetcher
  );

  const { data: allotmentDatesData } = useSWR(
    activeTab === PricingType.ALLOTMENT && periodId
      ? `/api/pricing/dates?periodId=${periodId}${
          subPeriodId ? `&subPeriodId=${subPeriodId}` : ""
        }&pricingType=ALLOTMENT`
      : null,
    fetcher
  );

  const { data: periodDatesData } = useSWR(
    periodId ? `/api/pricing/periods/${periodId}` : null,
    fetcher
  );

  // === Formatage des dates ===
  const formatDates = useCallback((data: PricingDate[], type: string) => {
    if (!data) return [];
    return data.map((date) => ({
      id: date.id,
      date: new Date(date.date),
      type: type as "purchase" | "allotment",
      isActive: false,
      hasData: date.hasData,
    }));
  }, []);

  const purchaseDatesFormatted = useMemo(
    () => formatDates(purchaseDatesData || [], "purchase"),
    [purchaseDatesData, formatDates]
  );

  // === Préchargement des données PURCHASE ===
  const preloadedPurchasePricing = usePreloadPurchasePricing({
    hostingId: hostingId!,
    periodId,
    subPeriodId,
    purchaseDatesData,
    enabled: true, // Always preload for better UX
  });
  console.log("🏨 preloadedPurchasePricing:", preloadedPurchasePricing);

  const allotmentDatesFormatted = useMemo(
    () => formatDates(allotmentDatesData || [], "allotment"),
    [allotmentDatesData, formatDates]
  );

  const periodDates = useMemo(() => {
    if (!periodDatesData) return { startDate: new Date(), endDate: new Date() };
    return {
      startDate: new Date(periodDatesData.startDate),
      endDate: new Date(periodDatesData.endDate),
    };
  }, [periodDatesData]);

  // === Hooks de dates ===
  const purchaseDates = usePricingDates("purchase", purchaseDatesFormatted);
  const allotmentDates = usePricingDates("allotment", allotmentDatesFormatted);
  const saleDatesFromPurchase = useSalePricingFromPurchase(
    purchaseDatesData || []
  );

  // === Hooks de dates wrappés ===
  const {
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    getCurrentDatesHook,
    currentPricingDate,
    isSaleFromPurchase,
  } = useWrappedDates(
    activeTab,
    purchaseDates,
    allotmentDates,
    saleDatesFromPurchase,
    purchaseDatesData || [],
    setViewMode
  );

  const currentSelectedRoomIds = useMemo(() => {
    const hook = getCurrentDatesHook();
    const activeDateId = hook?.activeDateId || "NO_DATE";
    return selectedRoomIdsByDate[activeDateId] || [];
  }, [selectedRoomIdsByDate, getCurrentDatesHook]);

  // === Hooks métier ===
  const {
    availabilityData,
    availabilitiesByType,
    hasAvailabilities,
    isLoading: isLoadingAvailabilities,
    refreshAvailabilities,
    getAvailableRoomCount,
  } = useRoomAvailability({
    periodId,
    subPeriodId,
    hostingId: hostingId!,
    pricingType: isSaleFromPurchase ? PricingType.PURCHASE : activeTab,
    pricingTypes:
      activeTab === PricingType.SALE || activeTab === PricingType.ALLOTMENT
        ? [PricingType.SALE, PricingType.ALLOTMENT]
        : undefined,
    pricingDate:
      isSaleFromPurchase ||
      activeTab === PricingType.PURCHASE ||
      activeTab === PricingType.ALLOTMENT
        ? currentPricingDate.date
        : null,
  });

  const {
    rooms,
    ageTypes,
    roomsPricing,
    isLoading: isLoadingPricing,
    control,
    setValue,
    initializeRoomPricing,
    updateBasePrice,
    updateMinimumPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    getAgeTypeLabel,
    getAgeTypePosition,
    organizeAgeTypes,
    onSubmit,
    handleSubmit,
  } = useRoomPricing({
    hostingId,
    periodId,
    subPeriodId,
    pricingType: activeTab,
    pricingDateId:
      activeTab === PricingType.PURCHASE || activeTab === PricingType.ALLOTMENT
        ? currentPricingDate.dateId ?? undefined
        : undefined,
    pricingDateIso:
      isSaleFromPurchase && saleDatesWrapped?.activeDate
        ? saleDatesWrapped.activeDate.date.toISOString()
        : undefined,
  });

  // === Filtrage des chambres ===
  const filteredRooms = useMemo(() => {
    const availableRoomIds =
      availabilitiesByType?.map((a) => a.roomTypeId) || [];
    return hasAvailabilities
      ? rooms.filter((room) => availableRoomIds.includes(room.id))
      : [];
  }, [hasAvailabilities, rooms, availabilitiesByType]);

  console.log("🏨 roomsPricing:", roomsPricing);
  console.log("📋 preloadedPurchasePricing:", preloadedPurchasePricing);
  // === Handlers ===
  const showMessage = useCallback((type: "error" | "success", text: string) => {
    dispatch({ type: "SET_MESSAGE", payload: { type, text } });
    if (type === "success") {
      setTimeout(() => dispatch({ type: "SET_MESSAGE", payload: null }), 3000);
    }
  }, []);

  const scrollToTop = useCallback(() => {
    onScrollToTop
      ? onScrollToTop()
      : window.scrollTo({ top: 0, behavior: "smooth" });
  }, [onScrollToTop]);

  const handleTabChangeInternal = useCallback((type: PricingType) => {
    setActiveTab(type);
    setViewMode(type === PricingType.SALE ? "pricing" : "dates");
  }, []);

  const {
    handleSave,
    handleFormError,
    handleAvailabilitySuccess,
    handleSaveAllotments,
    handleSelectAll,
    handleRoomSelection,
    handleBulkInitialize,
    handlePricingClick,
    handleDeselectDate,
    handleTabChange,
  } = useHandlers({
    activeTab,
    currentSelectedRoomIds,
    selectedRoomForPricing: ui.selectedRoomForPricing,
    purchaseDatesWrapped,
    purchaseDatesData,
    allotmentDatesWrapped,
    saleDatesWrapped,
    isSaleFromPurchase,
    onSubmit,
    showMessage,
    scrollToTop,
    dispatch,
    getCurrentDatesHook,
    availabilitiesByType,
    rooms,
    getAvailableRoomCount,
    periodDates,
    hostingId: hostingId!,
    periodId,
    subPeriodId,
    refreshAvailabilities,
    roomsPricing,
    setValue,
    initializeRoomPricing,
    filteredRooms,
    selectedRoomIdsByDate,
    setSelectedRoomIdsByDate,
    setViewMode,
  });

  const handleTabChangeCombined = useCallback(
    (type: PricingType) => {
      handleTabChangeInternal(type);
      handleTabChange(type);
    },
    [handleTabChangeInternal, handleTabChange]
  );

  // === Props pour le formulaire ===
  const pricingFormProps: PricingFormProps = {
    ageTypes,
    roomsPricing,
    control,
    setValue,
    actions: {
      updateBasePrice,
      updateMinimumPrice,
      addAgeType,
      removeAgeType,
      updateAgeTypePrice,
    },
    getAgeTypeLabel,
    getAgeTypePosition,
    organizeAgeTypes,
    purchasePricingData: preloadedPurchasePricing,
    currentDate: saleDatesWrapped?.activeDate?.date || currentPricingDate.date,
    pricingType: activeTab,
  };

  // === Loading ===
  if (isLoadingAvailabilities || isLoadingPricing) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  // === Render principal ===
  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Tarification des chambres - {periodName}
        </h2>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {Object.values(PricingType).map((type) => {
            const Icon = {
              [PricingType.PURCHASE]: Package,
              [PricingType.SALE]: ShoppingCart,
              [PricingType.ALLOTMENT]: Building,
            }[type];

            return (
              <Button
                key={type}
                onClick={() => handleTabChangeCombined(type)}
                variant="transparent"
                className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-all ${
                  activeTab === type
                    ? "border-blue-500 text-blue-600 font-medium"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                {pricingTypeLabels[type]}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Messages */}
      <MessageDisplay message={ui.message} />

      {/* Contenu */}
      <RenderContent
        activeTab={activeTab}
        viewMode={viewMode}
        purchaseDatesWrapped={purchaseDatesWrapped}
        allotmentDatesWrapped={allotmentDatesWrapped}
        saleDatesWrapped={saleDatesWrapped}
        purchaseDatesData={purchaseDatesData || []}
        currentPricingDate={currentPricingDate}
        handleDeselectDate={handleDeselectDate}
        ui={ui}
        dispatch={dispatch}
        hasAvailabilities={hasAvailabilities}
        availabilityData={availabilityData}
        periodId={periodId}
        subPeriodId={subPeriodId}
        handleAvailabilitySuccess={handleAvailabilitySuccess}
        filteredRooms={filteredRooms}
        currentSelectedRoomIds={currentSelectedRoomIds}
        roomsPricing={roomsPricing}
        availabilitiesByType={availabilitiesByType}
        handleSelectAll={handleSelectAll}
        handleRoomSelection={handleRoomSelection}
        handleBulkInitialize={handleBulkInitialize}
        handlePricingClick={handlePricingClick}
        handleSubmit={handleSubmit}
        handleSave={handleSave}
        handleFormError={handleFormError}
        pricingFormProps={pricingFormProps}
        hostingId={hostingId!}
        periodName={periodName}
        rooms={rooms}
        getAvailableRoomCount={getAvailableRoomCount}
        periodDates={periodDates}
        handleSaveAllotments={handleSaveAllotments}
      />

      {/* Modal de tarification individuelle */}
      <Modal
        isOpen={!!ui.selectedRoomForPricing}
        onClose={() => dispatch({ type: "SET_SELECTED_ROOM", payload: null })}
        title=""
        classNames={{ content: "max-w-6xl" }}
      >
        {(() => {
          const roomPricing = roomsPricing.find(
            (rp) => rp.roomId === ui.selectedRoomForPricing
          );
          const selectedRoom = filteredRooms.find(
            (r) => r.id === ui.selectedRoomForPricing
          );

          if (!roomPricing) {
            return (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            );
          }

          return (
            <BlockTitle
              title={`Tarification - ${selectedRoom?.name || "Chambre"}`}
              color="#1B4965"
              defaultFolded={false}
              forceCanBeFolded={false}
            >
              <div className="space-y-6">
                <UnifiedRoomPricingForm
                  {...pricingFormProps}
                  mode={{
                    type: "single",
                    roomIds: [ui.selectedRoomForPricing!],
                  }}
                  purchasePricingData={preloadedPurchasePricing}
                  currentDate={saleDatesWrapped?.activeDate?.date || currentPricingDate.date}
                  pricingType={activeTab}
                />

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      dispatch({ type: "SET_SELECTED_ROOM", payload: null })
                    }
                  >
                    Fermer
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSubmit(handleSave, handleFormError)}
                    disabled={ui.isSaving}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    {ui.isSaving ? "Sauvegarde..." : "Sauvegarder"}
                  </Button>
                </div>
              </div>
            </BlockTitle>
          );
        })()}
      </Modal>
    </div>
  );
};

export default RoomPricingWithTabs;
