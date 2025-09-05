import React, { useState, useCallback, useMemo, useReducer } from "react";
import { FieldErrors } from "react-hook-form";
import { Package, ShoppingCart, Building } from "lucide-react";
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import Button from "@/components/Button";
import AllotmentManager from "@/components/Hosting/Allotment/AllotmentManager";
import { AllotmentProvider } from "@/contexts/AllotmentContext";
import UnifiedRoomPricingForm from "@/components/Pricing/UnifiedRoomPricingForm";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { useRoomAvailability } from "@/hooks/hosting/useRoomAvailability";
import { usePricingDates } from "@/hooks/usePricingDates";
import { useSalePricingFromPurchase } from "@/hooks/hosting/useSalePricingFromPurchase";
import { MessageDisplay } from "@/components/Pricing/RoomPricingComponents";
import PricingDateManager from "@/components/Pricing/PricingDateManager";
import DateBasedPricingView from "@/components/Pricing/DateBasedPricingView";
import SaleFromPurchaseDates from "@/components/Pricing/SaleFromPurchaseDates";
import PricingContent from "@/components/Pricing/PricingContent";
import {
  RoomPricingFormData,
  RoomPricingSimpleProps,
  AllotmentData,
  allotmentsArraySchema,
  RoomSelectionsByDate,
  PricingDate,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";
import { isEmpty } from "@/utils/checker";

// ========================================
// REDUCER pour gérer l'état UI
// ========================================
interface UIState {
  isSaving: boolean;
  message: { type: "error" | "success"; text: string } | null;
  showAvailabilityForm: boolean;
  showBulkPricing: boolean;
  selectedRoomForPricing: string | null;
  validationErrors: Record<string, string>;
}

type UIAction =
  | { type: "SET_SAVING"; payload: boolean }
  | { type: "SET_MESSAGE"; payload: UIState["message"] }
  | { type: "TOGGLE_AVAILABILITY_FORM" }
  | { type: "TOGGLE_BULK_PRICING" }
  | { type: "SET_SELECTED_ROOM"; payload: string | null }
  | { type: "SET_VALIDATION_ERRORS"; payload: Record<string, string> }
  | { type: "RESET" };

const uiReducer = (state: UIState, action: UIAction): UIState => {
  switch (action.type) {
    case "SET_SAVING":
      return { ...state, isSaving: action.payload };
    case "SET_MESSAGE":
      return { ...state, message: action.payload };
    case "TOGGLE_AVAILABILITY_FORM":
      return { ...state, showAvailabilityForm: !state.showAvailabilityForm };
    case "TOGGLE_BULK_PRICING":
      return { ...state, showBulkPricing: !state.showBulkPricing };
    case "SET_SELECTED_ROOM":
      return { ...state, selectedRoomForPricing: action.payload };
    case "SET_VALIDATION_ERRORS":
      return { ...state, validationErrors: action.payload };
    case "RESET":
      return {
        ...state,
        showBulkPricing: false,
        selectedRoomForPricing: null,
        message: null,
      };
    default:
      return state;
  }
};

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

  // === Wrapper pour changer de vue lors de la sélection ===
  const wrapWithViewChange = useCallback(
    <T extends { selectDate: (id: string) => void }>(dateHook: T) => ({
      ...dateHook,
      selectDate: (id: string) => {
        dateHook.selectDate(id);
        if (id) setViewMode("pricing");
      },
    }),
    []
  );

  // === Hooks de dates wrappés séparément ===
  const purchaseDatesWrapped = useMemo(
    () => wrapWithViewChange(purchaseDates),
    [purchaseDates, wrapWithViewChange]
  );

  const allotmentDatesWrapped = useMemo(
    () => wrapWithViewChange(allotmentDates),
    [allotmentDates, wrapWithViewChange]
  );

  const saleDatesWrapped = useMemo(
    () => wrapWithViewChange(saleDatesFromPurchase),
    [saleDatesFromPurchase, wrapWithViewChange]
  );

  // === Sélection du hook selon l'onglet actif ===
  const getCurrentDatesHook = () => {
    if (activeTab === PricingType.PURCHASE) return purchaseDatesWrapped;
    if (activeTab === PricingType.ALLOTMENT) return allotmentDatesWrapped;
    if (activeTab === PricingType.SALE && purchaseDatesData?.length > 0)
      return saleDatesWrapped;
    return null;
  };

  const currentPricingDate = useMemo(() => {
    const hook = getCurrentDatesHook();
    const dateId = hook?.activeDateId;
    const date = hook?.dates.find((d: PricingDate) => d.id === dateId);
    return {
      dateId,
      date: date?.date.toISOString(),
    };
  }, [
    activeTab,
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    purchaseDatesData,
  ]);

  const currentSelectedRoomIds = useMemo(() => {
    const hook = getCurrentDatesHook();
    const activeDateId = hook?.activeDateId || "NO_DATE";
    return selectedRoomIdsByDate[activeDateId] || [];
  }, [
    selectedRoomIdsByDate,
    activeTab,
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    purchaseDatesData,
  ]);

  const isSaleFromPurchase =
    activeTab === PricingType.SALE &&
    purchaseDatesData &&
    purchaseDatesData.length > 0 &&
    saleDatesWrapped?.activeDateId;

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

  const handleTabChange = useCallback((type: PricingType) => {
    setActiveTab(type);
    setViewMode(type === PricingType.SALE ? "pricing" : "dates");
    dispatch({ type: "RESET" });
  }, []);

  const handleSave = useCallback(
    async (data: RoomPricingFormData) => {
      dispatch({ type: "SET_SAVING", payload: true });

      try {
        // Filtrer les chambres selon la sélection
        if (!isEmpty(currentSelectedRoomIds)) {
          data.roomsPricing = data.roomsPricing.filter((rp) =>
            currentSelectedRoomIds.includes(rp.roomId)
          );
        } else if (ui.selectedRoomForPricing) {
          data.roomsPricing = data.roomsPricing.filter(
            (rp) => rp.roomId === ui.selectedRoomForPricing
          );
        }

        // Ajouter les dates si nécessaire
        let dataToSubmit = data;
        if (
          activeTab === PricingType.SALE &&
          isSaleFromPurchase &&
          saleDatesWrapped?.activeDate
        ) {
          dataToSubmit = {
            ...data,
            pricingDate: saleDatesWrapped.activeDate.date.toISOString(),
          };
        } else if (
          activeTab === PricingType.PURCHASE &&
          purchaseDatesWrapped?.activeDate
        ) {
          dataToSubmit = {
            ...data,
            pricingDateId: purchaseDatesWrapped.activeDateId,
            pricingDate: purchaseDatesWrapped.activeDate.date.toISOString(),
          };
        } else if (
          activeTab === PricingType.ALLOTMENT &&
          allotmentDatesWrapped?.activeDate
        ) {
          dataToSubmit = {
            ...data,
            pricingDateId: allotmentDatesWrapped.activeDateId,
            pricingDate: allotmentDatesWrapped.activeDate.date.toISOString(),
          };
        }

        await onSubmit(dataToSubmit);

        // Marquer la date comme ayant des données
        const hook = getCurrentDatesHook();
        if (hook?.activeDateId) {
          hook.markDateAsHavingData(hook.activeDateId);
        }

        showMessage("success", "Tarification sauvegardée avec succès");
      } catch (err) {
        showMessage(
          "error",
          err instanceof Error ? err.message : "Erreur lors de la sauvegarde"
        );
        scrollToTop();
      } finally {
        dispatch({ type: "SET_SAVING", payload: false });
        dispatch({ type: "SET_SELECTED_ROOM", payload: null });
      }
    },
    [
      activeTab,
      currentSelectedRoomIds,
      ui.selectedRoomForPricing,
      purchaseDatesWrapped,
      allotmentDatesWrapped,
      saleDatesWrapped,
      isSaleFromPurchase,
      onSubmit,
      showMessage,
      scrollToTop,
    ]
  );

  const handleFormError = useCallback(
    (errors: FieldErrors<RoomPricingFormData>) => {
      if (process.env.NODE_ENV === "development") {
        console.error("Validation errors:", errors);
      }
      showMessage("error", "Veuillez corriger les erreurs dans le formulaire");
      scrollToTop();
    },
    [showMessage, scrollToTop]
  );

  const handleAvailabilitySuccess = useCallback(async () => {
    await refreshAvailabilities();
    dispatch({ type: "TOGGLE_AVAILABILITY_FORM" });
    showMessage("success", "Disponibilités mises à jour avec succès");
  }, [refreshAvailabilities, showMessage]);

  const handleSaveAllotments = useCallback(
    async (updatedAllotments: AllotmentData[]) => {
      const validationData = {
        allotments: updatedAllotments,
        existingAvailabilities: (availabilitiesByType || []).map((av) => ({
          roomTypeId: av.roomTypeId,
          quantity: av.quantity,
          pricingType: av.pricingType,
          allotmentId: av.id || undefined,
        })),
        availableRooms: rooms.map((room) => ({
          id: room.id,
          name: room.name || "",
          maxQuantity: getAvailableRoomCount(
            room,
            periodDates.startDate,
            periodDates.endDate
          ),
          totalRooms: room.totalRooms,
        })),
      };

      try {
        allotmentsArraySchema.parse(validationData);

        const response = await fetch("/api/allotments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hostingId,
            periodId,
            subPeriodId,
            allotments: updatedAllotments,
          }),
        });

        const data = await response.json();
        if (!response.ok) throw new Error(JSON.stringify(data));

        showMessage(
          "success",
          data.message || "Allotements sauvegardés avec succès"
        );
        scrollToTop();
      } catch (error) {
        if (error && typeof error === "object" && "errors" in error) {
          const errorMap: Record<string, string> = {};
          (error.errors as { path: string[]; message: string }[]).forEach(
            (err) => {
              if (err.path?.length) {
                errorMap[err.path.join(".")] = err.message || "";
              }
            }
          );
          dispatch({ type: "SET_VALIDATION_ERRORS", payload: errorMap });
        }
        showMessage(
          "error",
          error instanceof Error
            ? error.message
            : "Erreur lors de la sauvegarde"
        );
        scrollToTop();
      }
    },
    [
      availabilitiesByType,
      rooms,
      getAvailableRoomCount,
      periodDates,
      hostingId,
      periodId,
      subPeriodId,
      showMessage,
      scrollToTop,
    ]
  );

  const handleSelectAll = useCallback(() => {
    const hook = getCurrentDatesHook();
    const activeDateId = hook?.activeDateId || "NO_DATE";
    const allRoomIds = filteredRooms.map((room) => room.id);
    const currentSelection = selectedRoomIdsByDate[activeDateId] || [];
    const isAllSelected = currentSelection.length === allRoomIds.length;

    setSelectedRoomIdsByDate((prev) => ({
      ...prev,
      [activeDateId]: isAllSelected ? [] : allRoomIds,
    }));
  }, [
    filteredRooms,
    selectedRoomIdsByDate,
    activeTab,
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    purchaseDatesData,
  ]);

  const handleRoomSelection = useCallback(
    (roomId: string) => {
      const hook = getCurrentDatesHook();
      const activeDateId = hook?.activeDateId || "NO_DATE";
      setSelectedRoomIdsByDate((prev) => {
        const currentSelection = prev[activeDateId] || [];
        return {
          ...prev,
          [activeDateId]: currentSelection.includes(roomId)
            ? currentSelection.filter((id) => id !== roomId)
            : [...currentSelection, roomId],
        };
      });
    },
    [
      activeTab,
      purchaseDatesWrapped,
      allotmentDatesWrapped,
      saleDatesWrapped,
      purchaseDatesData,
    ]
  );

  const handleBulkInitialize = useCallback(() => {
    currentSelectedRoomIds.forEach((roomId) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      const roomData = {
        roomId,
        basePrice: 0,
        minimumPrice: 0,
        ageTypePrices: [],
      };

      if (roomIndex !== -1) {
        setValue(`roomsPricing.${roomIndex}`, roomData);
      } else {
        setValue("roomsPricing", [...roomsPricing, roomData]);
      }
    });
    dispatch({ type: "TOGGLE_BULK_PRICING" });
  }, [currentSelectedRoomIds, roomsPricing, setValue]);

  const handlePricingClick = useCallback(
    (roomId: string) => {
      if (!roomsPricing.find((rp) => rp.roomId === roomId)) {
        initializeRoomPricing(roomId);
      }
      dispatch({ type: "SET_SELECTED_ROOM", payload: roomId });
    },
    [roomsPricing, initializeRoomPricing]
  );

  const handleDeselectDate = useCallback(() => {
    const hook = getCurrentDatesHook();
    if (hook) {
      hook.selectDate("");
      setViewMode("dates");
    }
  }, [
    activeTab,
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    purchaseDatesData,
  ]);

  // === Props pour le formulaire ===
  const pricingFormProps = {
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
  };

  // === Loading ===
  if (isLoadingAvailabilities || isLoadingPricing) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  // === Render du contenu selon l'onglet ===
  const renderContent = () => {
    // PURCHASE
    if (activeTab === PricingType.PURCHASE && purchaseDatesWrapped) {
      if (viewMode === "dates" || !purchaseDatesWrapped.activeDate) {
        return (
          <PricingDateManager
            mode="purchase"
            pricingDates={purchaseDatesWrapped}
          />
        );
      }
      return (
        <DateBasedPricingView
          activePricingDate={currentPricingDate}
          onBackToDates={handleDeselectDate}
          mode="purchase"
          showAvailabilityForm={ui.showAvailabilityForm}
          hasAvailabilities={hasAvailabilities}
          availabilityData={availabilityData}
          periodId={periodId}
          subPeriodId={subPeriodId}
          pricingType={activeTab}
          onAvailabilitySuccess={handleAvailabilitySuccess}
          onShowAvailabilityForm={() =>
            dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
          }
          filteredRooms={filteredRooms}
          selectedRoomIds={currentSelectedRoomIds}
          roomsPricing={roomsPricing}
          availabilitiesByType={availabilitiesByType}
          onSelectAll={handleSelectAll}
          onRoomSelection={handleRoomSelection}
          onBulkInitialize={handleBulkInitialize}
          onPricingClick={handlePricingClick}
          onSave={handleSubmit(handleSave, handleFormError)}
          isSaving={ui.isSaving}
          showBulkPricing={ui.showBulkPricing}
          onShowBulkPricing={() => dispatch({ type: "TOGGLE_BULK_PRICING" })}
          pricingFormProps={pricingFormProps}
        />
      );
    }

    // ALLOTMENT
    if (activeTab === PricingType.ALLOTMENT && allotmentDatesWrapped) {
      return (
        <div className="bg-gray-50 rounded-lg p-6">
          <AllotmentProvider
            hostingId={hostingId}
            periodId={periodId}
            subPeriodId={subPeriodId}
            periodName={periodName}
            availableRooms={rooms.map((room) => ({
              id: room.id,
              name: room.name,
              type: room.type,
              totalRooms: room.totalRooms,
              adults: room.adults,
              children: room.children,
              infants: room.infants,
              photo: room.photo,
            }))}
            getAvailableRoomCount={getAvailableRoomCount}
            periodStartDate={periodDates.startDate}
            periodEndDate={periodDates.endDate}
            getFieldError={(field) => ui.validationErrors[field]}
            onSave={handleSaveAllotments}
          >
            <AllotmentManager />
          </AllotmentProvider>
        </div>
      );
    }

    // SALE
    if (activeTab === PricingType.SALE) {
      // Avec dates d'achat
      if (purchaseDatesData?.length > 0 && saleDatesWrapped) {
        if (viewMode === "dates" || !saleDatesWrapped.activeDate) {
          return (
            <SaleFromPurchaseDates
              dates={saleDatesWrapped.dates}
              activeDateId={saleDatesWrapped.activeDateId}
              onSelectDate={saleDatesWrapped.selectDate}
            />
          );
        }
        return (
          <div className="space-y-4">
            <Button
              type="button"
              onClick={handleDeselectDate}
              variant="outline"
              className="mb-4"
            >
              ← Retour aux dates
            </Button>
            <PricingContent
              showAvailabilityForm={ui.showAvailabilityForm}
              hasAvailabilities={hasAvailabilities}
              availabilityData={availabilityData}
              periodId={periodId}
              subPeriodId={subPeriodId}
              pricingType={activeTab}
              onAvailabilitySuccess={handleAvailabilitySuccess}
              onShowAvailabilityForm={() =>
                dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
              }
              filteredRooms={filteredRooms}
              selectedRoomIds={currentSelectedRoomIds}
              roomsPricing={roomsPricing}
              availabilitiesByType={availabilitiesByType}
              onSelectAll={handleSelectAll}
              onRoomSelection={handleRoomSelection}
              onBulkInitialize={handleBulkInitialize}
              onPricingClick={handlePricingClick}
              handleSubmit={handleSubmit}
              onSave={handleSave}
              handleFormError={handleFormError}
              isSaving={ui.isSaving}
              showBulkPricing={ui.showBulkPricing}
              onShowBulkPricing={() =>
                dispatch({ type: "TOGGLE_BULK_PRICING" })
              }
              pricingFormProps={pricingFormProps}
              readOnlyAvailabilities={true}
            />
          </div>
        );
      }

      // Sans dates d'achat
      return (
        <PricingContent
          showAvailabilityForm={ui.showAvailabilityForm}
          hasAvailabilities={hasAvailabilities}
          availabilityData={availabilityData}
          periodId={periodId}
          subPeriodId={subPeriodId}
          pricingType={activeTab}
          onAvailabilitySuccess={handleAvailabilitySuccess}
          onShowAvailabilityForm={() =>
            dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
          }
          filteredRooms={filteredRooms}
          selectedRoomIds={currentSelectedRoomIds}
          roomsPricing={roomsPricing}
          availabilitiesByType={availabilitiesByType}
          onSelectAll={handleSelectAll}
          onRoomSelection={handleRoomSelection}
          onBulkInitialize={handleBulkInitialize}
          onPricingClick={handlePricingClick}
          handleSubmit={handleSubmit}
          onSave={handleSave}
          handleFormError={handleFormError}
          isSaving={ui.isSaving}
          showBulkPricing={ui.showBulkPricing}
          onShowBulkPricing={() => dispatch({ type: "TOGGLE_BULK_PRICING" })}
          pricingFormProps={pricingFormProps}
        />
      );
    }

    return null;
  };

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
                onClick={() => handleTabChange(type)}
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
      {renderContent()}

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
