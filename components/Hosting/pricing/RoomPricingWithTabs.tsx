import React, { useState, useCallback, useMemo } from "react";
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

/**
 * Composant principal de tarification avec onglets
 * Simplifié avec le hook usePricingDates pour la gestion des dates
 */
const RoomPricingWithTabs: React.FC<
  RoomPricingSimpleProps & {
    onScrollToTop?: () => void;
  }
> = ({ hostingId, periodId, subPeriodId, periodName, onScrollToTop }) => {
  // === États principaux ===
  const [activeTab, setActiveTab] = useState<PricingType>(PricingType.SALE);
  // Valeur dérivée au lieu d'un état séparé
  const [showAvailabilityForm, setShowAvailabilityForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  // Sélections de chambres par date pour séparer les sélections entre dates
  const [selectedRoomIdsByDate, setSelectedRoomIdsByDate] =
    useState<RoomSelectionsByDate>({});
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [selectedRoomForPricing, setSelectedRoomForPricing] = useState<
    string | null
  >(null);
  // Déterminer le mode de vue initial selon l'onglet
  const getInitialViewMode = (tab: PricingType) => {
    if (tab === PricingType.SALE) return "pricing" as const;
    return "dates" as const;
  };

  const [viewMode, setViewMode] = useState<"dates" | "pricing">(
    getInitialViewMode(activeTab)
  );
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // === Récupération des dates de prix existantes avec SWR ===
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

  // Transformer les données pour le hook
  const purchaseDatesFormatted = useMemo(() => {
    if (!purchaseDatesData) return [];
    return purchaseDatesData.map((date: PricingDate) => ({
      id: date.id,
      date: new Date(date.date),
      type: "purchase" as const,
      isActive: false,
      hasData: date.hasData,
    }));
  }, [purchaseDatesData]);

  const allotmentDatesFormatted = useMemo(() => {
    if (!allotmentDatesData) return [];
    return allotmentDatesData.map((date: PricingDate) => ({
      id: date.id,
      date: new Date(date.date),
      type: "allotment" as const,
      isActive: false,
      hasData: date.hasData,
    }));
  }, [allotmentDatesData]);

  // === Hook pour gérer les dates de tarification ===
  const purchaseDates = usePricingDates("purchase", purchaseDatesFormatted);
  const allotmentDates = usePricingDates("allotment", allotmentDatesFormatted);

  // Hook pour les dates de vente basées sur l'achat
  const saleDatesFromPurchase = useSalePricingFromPurchase(
    purchaseDatesData || []
  );

  // Créer des versions enrichies qui changent le mode de vue lors de la sélection
  const purchaseDatesWithViewChange = useMemo(
    () => ({
      ...purchaseDates,
      selectDate: (id: string) => {
        purchaseDates.selectDate(id);
        setViewMode("pricing"); // Changer automatiquement vers la vue pricing
      },
    }),
    [purchaseDates]
  );

  const allotmentDatesWithViewChange = useMemo(
    () => ({
      ...allotmentDates,
      selectDate: (id: string) => {
        allotmentDates.selectDate(id);
        setViewMode("pricing"); // Changer automatiquement vers la vue pricing
      },
    }),
    [allotmentDates]
  );

  const saleDatesWithViewChange = useMemo(
    () => ({
      ...saleDatesFromPurchase,
      selectDate: (id: string) => {
        saleDatesFromPurchase.selectDate(id);
        setViewMode("pricing"); // Changer automatiquement vers la vue pricing
      },
    }),
    [saleDatesFromPurchase]
  );

  // Sélectionner le hook de dates selon l'onglet actif
  const currentDatesHook =
    activeTab === PricingType.PURCHASE
      ? purchaseDatesWithViewChange
      : activeTab === PricingType.ALLOTMENT
      ? allotmentDatesWithViewChange
      : activeTab === PricingType.SALE &&
        purchaseDatesData &&
        purchaseDatesData.length > 0
      ? saleDatesWithViewChange
      : null;

  const currentPricingDate = useMemo(() => {
    const dateId = currentDatesHook?.activeDateId;
    return {
      dateId,
      date: currentDatesHook?.dates
        .find((date) => date.id === dateId)
        ?.date.toISOString(),
    };
  }, [currentDatesHook]);

  // Helper pour obtenir les chambres sélectionnées pour la date active
  const currentSelectedRoomIds = useMemo(() => {
    const activeDateId = currentDatesHook?.activeDateId || "NO_DATE";
    return selectedRoomIdsByDate[activeDateId] || [];
  }, [selectedRoomIdsByDate, currentDatesHook?.activeDateId]);

  // === Récupération des dates de période ===
  const periodDatesUrl = useMemo(() => {
    return periodId ? `/api/pricing/periods/${periodId}` : null;
  }, [periodId]);

  const { data: periodDatesData } = useSWR(periodDatesUrl, fetcher, {
    revalidateOnFocus: true,
  });

  const periodDates = useMemo(() => {
    if (!periodDatesData) return { startDate: new Date(), endDate: new Date() };
    return {
      startDate: new Date(periodDatesData.startDate),
      endDate: new Date(periodDatesData.endDate),
    };
  }, [periodDatesData]);

  // Déterminer si on est en mode SALE avec dates d'achat
  const isSaleFromPurchase =
    activeTab === PricingType.SALE &&
    purchaseDatesData &&
    purchaseDatesData.length > 0 &&
    currentDatesHook?.activeDateId;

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
    pricingTypes: (activeTab === PricingType.SALE ||
      activeTab === PricingType.ALLOTMENT) && [
      PricingType.SALE,
      PricingType.ALLOTMENT,
    ],
    pricingDate: isSaleFromPurchase
      ? currentPricingDate.date
      : activeTab === PricingType.PURCHASE ||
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
      isSaleFromPurchase && saleDatesWithViewChange.activeDate
        ? saleDatesWithViewChange.activeDate.date.toISOString()
        : undefined,
  });

  // === Gestion du changement d'onglet ===

  // === Fonction pour getFieldError ===
  const getFieldError = (fieldPath: string): string | undefined => {
    return validationErrors[fieldPath];
  };

  // === Fonctions utilitaires ===
  const showMessage = useCallback((type: "error" | "success", text: string) => {
    setMessage({ type, text });
    if (type === "success") {
      setTimeout(() => setMessage(null), 3000);
    }
  }, []);

  const scrollToTop = useCallback(() => {
    if (onScrollToTop) {
      onScrollToTop();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [onScrollToTop]);

  // === Filtrage des chambres ===
  const filteredRooms = React.useMemo(() => {
    const availableRoomIds =
      availabilitiesByType?.map((a) => a.roomTypeId) || [];
    return hasAvailabilities
      ? rooms.filter((room) => availableRoomIds.includes(room.id))
      : [];
  }, [hasAvailabilities, rooms, availabilitiesByType]);

  // === Handlers de sauvegarde ===
  const handleSave = async (data: RoomPricingFormData) => {
    setIsSaving(true);
    setMessage(null);

    try {
      // Ajouter la date de tarification pour les modes avec dates
      let dataToSubmit: RoomPricingFormData = data;

      !isEmpty(currentSelectedRoomIds)
        ? (data.roomsPricing = data.roomsPricing.filter((rp) =>
            currentSelectedRoomIds.includes(rp.roomId)
          ))
        : (data.roomsPricing = data.roomsPricing.filter(
            (rp) => rp.roomId === selectedRoomForPricing
          ));

      // Pour SALE avec dates d'achat, on passe la date mais pas le pricingDateId
      // car il faut créer/récupérer une PricingDate de type SALE
      if (
        activeTab === PricingType.SALE &&
        isSaleFromPurchase &&
        saleDatesWithViewChange.activeDate
      ) {
        dataToSubmit = {
          ...data,
          pricingDate: saleDatesWithViewChange.activeDate.date.toISOString(),
          // pricingDateId sera géré côté backend
        };
      }
      // Pour PURCHASE et ALLOTMENT, on utilise le pricingDateId existant
      else if (
        (activeTab === PricingType.PURCHASE ||
          activeTab === PricingType.ALLOTMENT) &&
        currentDatesHook?.activeDate
      ) {
        dataToSubmit = {
          ...data,
          pricingDateId: currentDatesHook.activeDateId,
          pricingDate: currentDatesHook.activeDate.date.toISOString(),
        };
      }

      await onSubmit(dataToSubmit);

      // Marquer la date comme ayant des données
      const requiresDate =
        activeTab === PricingType.PURCHASE ||
        activeTab === PricingType.ALLOTMENT;
      if (requiresDate && currentDatesHook?.activeDateId) {
        currentDatesHook.markDateAsHavingData(currentDatesHook.activeDateId);
      }

      // Pour SALE, marquer aussi la date comme ayant des données
      if (
        activeTab === PricingType.SALE &&
        isSaleFromPurchase &&
        saleDatesWithViewChange.activeDateId
      ) {
        saleDatesWithViewChange.markDateAsHavingData(
          saleDatesWithViewChange.activeDateId
        );
      }

      showMessage("success", "Tarification sauvegardée avec succès");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Erreur lors de la sauvegarde";
      showMessage("error", errorMessage);
      scrollToTop();
    } finally {
      setIsSaving(false);
      setSelectedRoomForPricing(null);
    }
  };

  const handleFormError = useCallback(
    (errors: FieldErrors<RoomPricingFormData>) => {
      // Log errors in development for debugging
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
    setShowAvailabilityForm(false);
    showMessage("success", "Disponibilités mises à jour avec succès");
  }, [refreshAvailabilities, showMessage]);

  // === Handlers pour les allotements ===
  const handleSaveAllotments = async (updatedAllotments: AllotmentData[]) => {
    const existingAvailabilities = availabilitiesByType || [];

    const validationData = {
      allotments: updatedAllotments,
      existingAvailabilities: existingAvailabilities.map((av) => ({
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

    setValidationErrors({});

    try {
      allotmentsArraySchema.parse(validationData);
    } catch (zodError) {
      if (zodError && typeof zodError === "object" && "errors" in zodError) {
        const errorMap: Record<string, string> = {};
        const errors = zodError.errors as Array<{
          path?: string[];
          message?: string;
        }>;
        errors.forEach((err) => {
          if (err.path && Array.isArray(err.path)) {
            const fieldPath = err.path.join(".");
            errorMap[fieldPath] = err.message || "";
          }
        });
        console.log("Validation errors:", errorMap);
        setValidationErrors(errorMap);
        showMessage(
          "error",
          "Veuillez corriger les erreurs dans le formulaire"
        );
        scrollToTop();
        return;
      }
    }

    try {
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
      if (!response.ok) {
        throw new Error(JSON.stringify(data));
      }

      showMessage(
        "success",
        data.message || "Allotements sauvegardés avec succès"
      );
      scrollToTop();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur lors de la sauvegarde";
      showMessage("error", errorMessage);
      scrollToTop();
    }
  };

  // === Handlers pour la sélection de chambres ===
  const handleSelectAll = useCallback(() => {
    const activeDateId = currentDatesHook?.activeDateId || "NO_DATE";

    const allRoomIds = filteredRooms.map((room) => room.id);
    const currentSelection = selectedRoomIdsByDate[activeDateId] || [];
    const isAllSelected = currentSelection.length === allRoomIds.length;

    setSelectedRoomIdsByDate((prev) => ({
      ...prev,
      [activeDateId]: isAllSelected ? [] : allRoomIds,
    }));
  }, [filteredRooms, selectedRoomIdsByDate, currentDatesHook?.activeDateId]);

  const handleRoomSelection = useCallback(
    (roomId: string) => {
      const activeDateId = currentDatesHook?.activeDateId || "NO_DATE";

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
    [currentDatesHook?.activeDateId]
  );

  const handleBulkInitialize = useCallback(() => {
    currentSelectedRoomIds.forEach((roomId) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        setValue(`roomsPricing.${roomIndex}`, {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          ageTypePrices: [],
        });
      } else {
        setValue("roomsPricing", [
          ...roomsPricing,
          {
            roomId,
            basePrice: 0,
            minimumPrice: 0,
            ageTypePrices: [],
          },
        ]);
      }
    });
    setShowBulkPricing(true);
  }, [currentSelectedRoomIds, roomsPricing, setValue]);

  const handlePricingClick = useCallback(
    (roomId: string) => {
      const exists = roomsPricing.find((rp) => rp.roomId === roomId);
      if (!exists) {
        initializeRoomPricing(roomId);
      }
      setSelectedRoomForPricing(roomId);
    },
    [roomsPricing, initializeRoomPricing]
  );

  // === Handlers pour le changement d'onglet ===
  const handleTabChange = useCallback((type: PricingType) => {
    setActiveTab(type);
    // Ne pas réinitialiser les sélections - elles sont maintenant par date
    setShowBulkPricing(false);
    setMessage(null);

    // Réinitialiser le mode de vue selon l'onglet
    setViewMode(getInitialViewMode(type));

    // Gérer l'affichage du formulaire d'availability
    // Sera mis à jour automatiquement au prochain rendu si nécessaire
  }, []);

  // === Handler pour désélection de date ===
  const handleDeselectDate = useCallback(() => {
    if (currentDatesHook) {
      currentDatesHook.selectDate("");
      setViewMode("dates");
    }
  }, [currentDatesHook]);

  // === Props pour le formulaire de pricing ===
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

  // === Loading state ===
  if (isLoadingAvailabilities || isLoadingPricing) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // === Render ===
  return (
    <div className="w-full space-y-6">
      {/* Header avec période */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Tarification des chambres - {periodName}
        </h2>

        {/* Tabs de navigation */}
        <div className="flex border-b border-gray-200">
          {Object.values(PricingType).map((type) => (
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
              {type === PricingType.PURCHASE && <Package className="w-4 h-4" />}
              {type === PricingType.SALE && (
                <ShoppingCart className="w-4 h-4" />
              )}
              {type === PricingType.ALLOTMENT && (
                <Building className="w-4 h-4" />
              )}
              {pricingTypeLabels[type]}
            </Button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <MessageDisplay message={message} />

      {/* Contenu selon l'onglet actif */}
      {activeTab === PricingType.PURCHASE && purchaseDatesWithViewChange ? (
        // Mode PURCHASE avec gestion des dates
        viewMode === "dates" || !purchaseDatesWithViewChange.activeDate ? (
          <PricingDateManager
            mode="purchase"
            pricingDates={purchaseDatesWithViewChange}
          />
        ) : (
          <DateBasedPricingView
            activePricingDate={currentPricingDate}
            onBackToDates={handleDeselectDate}
            mode="purchase"
            showAvailabilityForm={showAvailabilityForm}
            hasAvailabilities={hasAvailabilities}
            availabilityData={availabilityData}
            periodId={periodId}
            subPeriodId={subPeriodId}
            pricingType={activeTab}
            onAvailabilitySuccess={handleAvailabilitySuccess}
            onShowAvailabilityForm={setShowAvailabilityForm}
            filteredRooms={filteredRooms}
            selectedRoomIds={currentSelectedRoomIds}
            roomsPricing={roomsPricing}
            availabilitiesByType={availabilitiesByType}
            onSelectAll={handleSelectAll}
            onRoomSelection={handleRoomSelection}
            onBulkInitialize={handleBulkInitialize}
            onPricingClick={handlePricingClick}
            onSave={handleSubmit(handleSave, handleFormError)}
            isSaving={isSaving}
            showBulkPricing={showBulkPricing}
            onShowBulkPricing={setShowBulkPricing}
            pricingFormProps={pricingFormProps}
          />
        )
      ) : activeTab === PricingType.ALLOTMENT ? (
        // Mode ALLOTMENT - Gestion des sociétés avec AllotmentManager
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
            getFieldError={getFieldError}
            onSave={handleSaveAllotments}
          >
            <AllotmentManager />
          </AllotmentProvider>
        </div>
      ) : activeTab === PricingType.SALE ? (
        // Mode SALE - Avec ou sans dates d'achat
        purchaseDatesData &&
        purchaseDatesData.length > 0 &&
        currentDatesHook ? (
          // Si des dates d'achat existent, utiliser le mode avec dates
          viewMode === "dates" || !currentDatesHook.activeDate ? (
            <SaleFromPurchaseDates
              dates={saleDatesWithViewChange.dates}
              activeDateId={saleDatesWithViewChange.activeDateId}
              onSelectDate={saleDatesWithViewChange.selectDate}
            />
          ) : (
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
                showAvailabilityForm={showAvailabilityForm}
                hasAvailabilities={hasAvailabilities}
                availabilityData={availabilityData}
                periodId={periodId}
                subPeriodId={subPeriodId}
                pricingType={activeTab}
                onAvailabilitySuccess={handleAvailabilitySuccess}
                onShowAvailabilityForm={setShowAvailabilityForm}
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
                isSaving={isSaving}
                showBulkPricing={showBulkPricing}
                onShowBulkPricing={setShowBulkPricing}
                pricingFormProps={pricingFormProps}
                readOnlyAvailabilities={true}
              />
            </div>
          )
        ) : (
          // Mode SALE classique sans dates d'achat
          <PricingContent
            showAvailabilityForm={showAvailabilityForm}
            hasAvailabilities={hasAvailabilities}
            availabilityData={availabilityData}
            periodId={periodId}
            subPeriodId={subPeriodId}
            pricingType={activeTab}
            onAvailabilitySuccess={handleAvailabilitySuccess}
            onShowAvailabilityForm={setShowAvailabilityForm}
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
            isSaving={isSaving}
            showBulkPricing={showBulkPricing}
            onShowBulkPricing={setShowBulkPricing}
            pricingFormProps={pricingFormProps}
          />
        )
      ) : // Autres onglets restent inchangés
      null}

      {/* Modal de tarification individuelle */}
      <Modal
        isOpen={!!selectedRoomForPricing}
        onClose={() => setSelectedRoomForPricing(null)}
        title=""
        classNames={{ content: "max-w-6xl" }}
      >
        {(() => {
          const roomPricing = roomsPricing.find(
            (rp) => rp.roomId === selectedRoomForPricing
          );
          const selectedRoom = filteredRooms.find(
            (r) => r.id === selectedRoomForPricing
          );

          if (!roomPricing) {
            return (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
                  mode={{ type: "single", roomIds: [selectedRoomForPricing] }}
                />

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedRoomForPricing(null)}
                  >
                    Fermer
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSubmit(handleSave, handleFormError)}
                    disabled={isSaving}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    {isSaving ? "Sauvegarde..." : "Sauvegarder"}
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
