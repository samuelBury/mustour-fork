import React, { useState, useCallback, useEffect, useMemo } from "react";
import { FieldErrors } from "react-hook-form";
import { Package, ShoppingCart, Building } from "lucide-react";
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import Button from "@/components/Button";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import AllotmentManager from "@/components/Hosting/Allotment/AllotmentManager";
import { AllotmentProvider } from "@/contexts/AllotmentContext";
import UnifiedRoomPricingForm from "@/components/Pricing/UnifiedRoomPricingForm";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { useRoomAvailability } from "@/hooks/hosting/useRoomAvailability";
import { MessageDisplay } from "@/components/Pricing/RoomPricingComponents";
import { PricingRoomsList } from "@/components/Pricing/PricingRoomsList";
import PricingDateManager from "@/components/Pricing/PricingDateManager";
import DateBasedPricingView from "@/components/Pricing/DateBasedPricingView";
import {
  RoomPricingFormData,
  RoomPricingSimpleProps,
  PricingDate,
  AllotmentData,
  allotmentsArraySchema,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";

const RoomPricingWithTabs: React.FC<
  RoomPricingSimpleProps & {
    onScrollToTop?: () => void;
  }
> = ({ hostingId, periodId, subPeriodId, periodName, onScrollToTop }) => {
  // === États principaux ===
  const [activeTab, setActiveTab] = useState<PricingType>(PricingType.SALE);
  const [showAvailabilityForm, setShowAvailabilityForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [selectedRoomForPricing, setSelectedRoomForPricing] = useState<
    string | null
  >(null);

  // === États pour les modes avec dates (PURCHASE et ALLOTMENT) ===
  const [pricingDates, setPricingDates] = useState<PricingDate[]>([]);
  const [activePricingDateId, setActivePricingDateId] = useState<
    string | null
  >(null);
  const [viewMode, setViewMode] = useState<"dates" | "pricing">("dates");
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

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
    pricingType: activeTab,
    pricingTypes: (activeTab === PricingType.SALE ||
      activeTab === PricingType.ALLOTMENT) && [
      PricingType.SALE,
      PricingType.ALLOTMENT,
    ],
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
  } = useRoomPricing(hostingId, periodId, subPeriodId, activeTab);

  // === Effects ===
  useEffect(() => {
    setShowAvailabilityForm(!hasAvailabilities);
  }, [hasAvailabilities, activeTab]);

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
      // Ajouter la date de tarification pour les modes PURCHASE et ALLOTMENT
      let dataToSubmit: RoomPricingFormData = data;
      const requiresDate = (activeTab === PricingType.PURCHASE || activeTab === PricingType.ALLOTMENT);

      if (requiresDate && activePricingDateId) {
        const activePricingDate = pricingDates.find(
          (pd) => pd.id === activePricingDateId
        );
        dataToSubmit = {
          ...data,
          pricingDateId: activePricingDateId,
          pricingDate: activePricingDate?.date?.toISOString(),
          // Garder la compatibilité pour PURCHASE
          ...(activeTab === PricingType.PURCHASE && {
            purchaseDateId: activePricingDateId,
            purchaseDate: activePricingDate?.date?.toISOString(),
          }),
        };
      }

      // Log pour debug
      console.log("=== SAVING PRICING DATA ===");
      console.log("Mode:", activeTab);
      console.log("Active Pricing Date ID:", activePricingDateId);
      console.log(
        "Active Pricing Date:",
        pricingDates.find((pd) => pd.id === activePricingDateId)?.date
      );
      console.log("Data to submit:", JSON.stringify(dataToSubmit, null, 2));
      console.log("========================");

      await onSubmit(dataToSubmit);

      // Marquer la date comme ayant des données
      if (requiresDate && activePricingDateId) {
        setPricingDates((prev) =>
          prev.map((pd) =>
            pd.id === activePricingDateId ? { ...pd, hasData: true } : pd
          )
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
    }
  };

  const handleFormError = useCallback(
    (validationErrors: FieldErrors<RoomPricingFormData>) => {
      console.error("Erreurs de validation:", validationErrors);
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
            errorMap[fieldPath] = err.message;
          }
        });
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
    const allRoomIds = filteredRooms.map((room) => room.id);
    const isAllSelected = selectedRoomIds.length === allRoomIds.length;
    setSelectedRoomIds(isAllSelected ? [] : allRoomIds);
  }, [filteredRooms, selectedRoomIds]);

  const handleRoomSelection = useCallback((roomId: string) => {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : [...prev, roomId]
    );
  }, []);

  const handleBulkInitialize = useCallback(() => {
    selectedRoomIds.forEach((roomId) => {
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
  }, [selectedRoomIds, roomsPricing, setValue]);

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

  // === Handlers pour les dates de tarification ===
  const handleAddPricingDate = useCallback(
    (date: Date) => {
      const newId = `date_${Date.now()}`;
      const dateType = activeTab === PricingType.PURCHASE ? 'purchase' : 'allotment';
      const newDate: PricingDate = {
        id: newId,
        date,
        isActive: false,
        hasData: false,
        type: dateType,
      };
      setPricingDates((prev) => [...prev, newDate]);
      setActivePricingDateId(newId);
      setViewMode("pricing");
    },
    [activeTab]
  );

  const handleUpdatePricingDate = useCallback((id: string, date: Date) => {
    setPricingDates((prev) =>
      prev.map((pd) => (pd.id === id ? { ...pd, date } : pd))
    );
  }, []);

  const handleDeletePricingDate = useCallback(
    (id: string) => {
      setPricingDates((prev) => prev.filter((pd) => pd.id !== id));
      if (activePricingDateId === id) {
        setActivePricingDateId(null);
        setViewMode("dates");
      }
    },
    [activePricingDateId]
  );

  const handleSelectPricingDate = useCallback(
    (id: string) => {
      console.log("=== SELECTING PRICING DATE ===");
      console.log("Date ID:", id);
      console.log(
        "Date:",
        pricingDates.find((pd) => pd.id === id)
      );
      console.log("============================");

      setActivePricingDateId(id);
      setViewMode("pricing");
    },
    [pricingDates]
  );

  const handleConfirmDeletePricingDate = useCallback(
    async (_id: string) => {
      const dateLabel = activeTab === PricingType.PURCHASE ? "d'achat" : "d'allotement";
      return confirm(
        `Êtes-vous sûr de vouloir supprimer cette date ${dateLabel} avec toutes ses données ?`
      );
    },
    [activeTab]
  );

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
              onClick={() => {
                setActiveTab(type);
                if (type === PricingType.PURCHASE) {
                  setViewMode("dates");
                  setActivePricingDateId(null);
                  // Filtrer les dates pour purchase seulement
                  setPricingDates((prev) => prev.filter(d => d.type === 'purchase'));
                }
              }}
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
      {activeTab === PricingType.PURCHASE ? (
        // Modes avec dates (PURCHASE et ALLOTMENT)
        viewMode === "dates" || !activePricingDateId ? (
          <PricingDateManager
            pricingDates={pricingDates.filter(
              d => d.type === (activeTab === PricingType.PURCHASE ? 'purchase' : 'allotment')
            )}
            activeDateId={activePricingDateId}
            mode='purchase'
            onAddDate={handleAddPricingDate}
            onUpdateDate={handleUpdatePricingDate}
            onDeleteDate={handleDeletePricingDate}
            onSelectDate={handleSelectPricingDate}
            onConfirmDelete={handleConfirmDeletePricingDate}
          />
        ) : (
          <DateBasedPricingView
            activePricingDate={
              pricingDates.find((pd) => pd.id === activePricingDateId)!
            }
            onBackToDates={() => {
              setViewMode("dates");
              setActivePricingDateId(null);
            }}
            mode='purchase'
            showAvailabilityForm={showAvailabilityForm}
            hasAvailabilities={hasAvailabilities}
            availabilityData={availabilityData}
            periodId={periodId}
            subPeriodId={subPeriodId}
            pricingType={activeTab}
            onAvailabilitySuccess={handleAvailabilitySuccess}
            onShowAvailabilityForm={setShowAvailabilityForm}
            filteredRooms={filteredRooms}
            selectedRoomIds={selectedRoomIds}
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
      ) : (
        // Mode SALE
        showAvailabilityForm || !hasAvailabilities ? (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Sélection des chambres - {pricingTypeLabels[activeTab]}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Sélectionnez les chambres et quantités disponibles
            </p>
          </div>
          {availabilityData && (
            <RoomAvailabilityForm
              periodId={periodId}
              subPeriodId={subPeriodId}
              initialData={{ ...availabilityData, pricingType: activeTab }}
              onSuccess={handleAvailabilitySuccess}
              onCancel={
                hasAvailabilities
                  ? () => setShowAvailabilityForm(false)
                  : undefined
              }
            />
          )}
        </div>
      ) : (
        <PricingRoomsList
          filteredRooms={filteredRooms}
          selectedRoomIds={selectedRoomIds}
          roomsPricing={roomsPricing}
          availabilitiesByType={availabilitiesByType}
          showBulkPricing={showBulkPricing}
          onSelectAll={handleSelectAll}
          onRoomSelection={handleRoomSelection}
          onBulkInitialize={handleBulkInitialize}
          onShowAvailabilityForm={() => setShowAvailabilityForm(true)}
          onPricingClick={handlePricingClick}
          onSave={handleSubmit(handleSave, handleFormError)}
          onShowBulkPricing={setShowBulkPricing}
          isSaving={isSaving}
          pricingFormProps={pricingFormProps}
          emptyMessage={`Aucune chambre pour ${pricingTypeLabels[
            activeTab
          ].toLowerCase()}`}
        />
      )
      )}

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
