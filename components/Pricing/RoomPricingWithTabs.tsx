import React, { useState, useCallback, useEffect, useMemo } from "react";
import { FieldErrors } from "react-hook-form";
import {
  Package,
  ShoppingCart,
  Building,
  CheckSquare,
  Square,
} from "lucide-react";
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import Button from "@/components/Button";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import AllotmentManager from "@/components/Hosting/Allotment/AllotmentManager";
import { AllotmentProvider } from "@/contexts/AllotmentContext";
import UnifiedRoomPricingForm from "@/components/Pricing/UnifiedRoomPricingForm";
import RoomCard from "@/components/RoomCard/RoomCard";
import { Modal } from "@/components/ui/Modal";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { useRoomAvailability } from "@/hooks/hosting/useRoomAvailability";
import {
  RoomPricingFormData,
  RoomPricingSimpleProps,
  AllotmentData,
  allotmentsArraySchema,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";
import { MessageDisplay } from "./RoomPricingComponents";
import BlockTitle from "@/components/BlockTitle";

const RoomPricingWithTabs: React.FC<
  RoomPricingSimpleProps & {
    onScrollToTop?: () => void;
  }
> = ({ hostingId, periodId, subPeriodId, periodName, onScrollToTop }) => {
  const [activeTab, setActiveTab] = useState<PricingType>(PricingType.SALE);
  const [showAvailabilityForm, setShowAvailabilityForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // État pour la modal de tarification
  const [selectedRoomForPricing, setSelectedRoomForPricing] = useState<
    string | null
  >(null);

  // URL pour récupérer les dates de période
  const periodDatesUrl = useMemo(() => {
    return periodId ? `/api/pricing/periods/${periodId}` : null;
  }, [periodId]);

  // Récupération des dates de période avec useSWR
  const { data: periodDatesData } = useSWR(periodDatesUrl, fetcher, {
    revalidateOnFocus: true,
  });

  const periodDates = useMemo(() => {
    if (!periodDatesData) return {};
    return {
      startDate: new Date(periodDatesData.startDate),
      endDate: new Date(periodDatesData.endDate),
    };
  }, [periodDatesData]);

  // Function helper pour récupérer l'erreur d'un champ
  const getFieldError = (fieldPath: string): string | undefined => {
    return validationErrors[fieldPath];
  };

  // Hook pour la gestion des disponibilités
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

  // Reset showAvailabilityForm when hasAvailabilities changes
  useEffect(() => {
    setShowAvailabilityForm(!hasAvailabilities);
  }, [hasAvailabilities, activeTab]);

  // Hook pour la gestion des prix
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

  const showMessage = useCallback((type: "error" | "success", text: string) => {
    setMessage({ type, text });
    if (type === "success") {
      setTimeout(() => setMessage(null), 3000);
    }
  }, []);

  const scrollToTop = () => {
    if (onScrollToTop) {
      onScrollToTop();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  const handleSave = async (data: RoomPricingFormData) => {
    setIsSaving(true);
    setMessage(null);

    try {
      await onSubmit(data);
      showMessage("success", "Tarification sauvegardée avec succès");
    } catch (err) {
      showMessage("error", err.message || "Erreur lors de la sauvegarde");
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

  const handleSaveAllotments = async (updatedAllotments: AllotmentData[]) => {
    const existingAvailabilities = availabilitiesByType || [];

    // Préparer les données pour validation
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

    // Reset des erreurs précédentes
    setValidationErrors({});

    // Validation Zod côté client
    try {
      allotmentsArraySchema.parse(validationData);
    } catch (zodError: any) {
      if (zodError.errors) {
        // Mapper les erreurs Zod aux champs du formulaire
        const errorMap: Record<string, string> = {};
        zodError.errors.forEach((err: any) => {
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
        headers: {
          "Content-Type": "application/json",
        },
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
      let parsedData: {
        validationErrors: { path: string[]; message: string }[];
      } | null = null;
      try {
        parsedData = JSON.parse(error.message);
      } catch {
        parsedData = null;
      }

      if (parsedData && parsedData.validationErrors) {
        // Mapper les erreurs de validation aux champs
        const errorMap: Record<string, string> = {};

        parsedData.validationErrors.forEach((err: any) => {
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
      } else if (error.details && Array.isArray(error.details)) {
        // Erreurs de validation de l'API (ancien format)
        const errorMessages = error.details
          .map((detail: any) =>
            typeof detail === "string" ? detail : detail.message
          )
          .join(", ");
        showMessage("error", `Erreurs de validation: ${errorMessages}`);
      } else {
        showMessage(
          "error",
          error.message || "Erreur lors de la sauvegarde des allotements"
        );
      }
      scrollToTop();
    }
  };

  // Filtrer les chambres disponibles selon le type de tarification actif
  const filteredRooms = React.useMemo(() => {
    const availableRoomIds =
      availabilitiesByType?.map((a) => a.roomTypeId) || [];
    return hasAvailabilities
      ? rooms.filter((room) => availableRoomIds.includes(room.id))
      : [];
  }, [hasAvailabilities, rooms, availabilitiesByType]);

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
    // Réinitialiser TOUTES les chambres sélectionnées à zéro pour le mode bulk
    selectedRoomIds.forEach((roomId) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);

      if (roomIndex !== -1) {
        // Chambre existe déjà - la réinitialiser à zéro
        setValue(`roomsPricing.${roomIndex}`, {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          ageTypePrices: [],
        });
      } else {
        // Chambre n'existe pas - l'initialiser
        const newRoomPricing = {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          ageTypePrices: [],
        };
        setValue("roomsPricing", [...roomsPricing, newRoomPricing]);
      }
    });

    setShowBulkPricing(true);
  }, [selectedRoomIds, roomsPricing, setValue]);

  // Fonctions de gestion de la modal de tarification
  const handlePricingClick = useCallback(
    (roomId: string) => {
      // Initialiser la tarification si elle n'existe pas
      const exists = roomsPricing.find((rp) => rp.roomId === roomId);
      if (!exists) {
        initializeRoomPricing(roomId);
      }
      setSelectedRoomForPricing(roomId);
    },
    [roomsPricing, initializeRoomPricing]
  );

  const handleClosePricingModal = useCallback(() => {
    setSelectedRoomForPricing(null);
  }, []);

  if (isLoadingAvailabilities || isLoadingPricing) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Tarification des chambres - période : {periodName}
        </h2>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {Object.values(PricingType).map((type) => (
            <button
              key={type}
              onClick={() => setActiveTab(type)}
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
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <MessageDisplay message={message} />

      {/* Content based on availability state and active tab */}
      {activeTab === PricingType.ALLOTMENT ? (
        // Pour les allotements, afficher le gestionnaire d'allotements
        <div className="bg-gray-50 rounded-lg p-6">
          <AllotmentProvider
            hostingId={hostingId}
            periodId={periodId}
            subPeriodId={subPeriodId}
            periodName={periodName}
            availableRooms={rooms.map((room) => {
              // Pour les allotements, on récupère les disponibilités depuis toutes les sources

              return {
                id: room.id,
                name: room.name,
                type: room.type,
                totalRooms: room.totalRooms,
                adults: room.adults,
                children: room.children,
                infants: room.infants,
                photo: room.photo,
              };
            })}
            getAvailableRoomCount={getAvailableRoomCount}
            periodStartDate={periodDates.startDate}
            periodEndDate={periodDates.endDate}
            getFieldError={getFieldError}
            onSave={handleSaveAllotments}
          >
            <AllotmentManager />
          </AllotmentProvider>
        </div>
      ) : showAvailabilityForm || !hasAvailabilities ? (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Sélection des chambres disponibles -{" "}
              {pricingTypeLabels[activeTab]}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Sélectionnez les chambres disponibles et définissez leurs
              quantités pour ce type de tarification.
            </p>
          </div>

          {availabilityData && (
            <RoomAvailabilityForm
              periodId={periodId}
              subPeriodId={subPeriodId}
              initialData={{
                ...availabilityData,
                pricingType: activeTab,
              }}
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
        <>
          {/* Header avec informations et boutons */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                {filteredRooms.length} chambre
                {filteredRooms.length > 1 ? "s" : ""} disponible
                {filteredRooms.length > 1 ? "s" : ""} pour{" "}
                {pricingTypeLabels[activeTab].toLowerCase()}
              </div>
              {selectedRoomIds.length > 0 && (
                <div className="text-sm font-medium text-blue-600">
                  {selectedRoomIds.length} chambre
                  {selectedRoomIds.length > 1 ? "s" : ""} sélectionnée
                  {selectedRoomIds.length > 1 ? "s" : ""}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              {filteredRooms.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="flex items-center gap-2"
                >
                  {selectedRoomIds.length === filteredRooms.length ? (
                    <>
                      <CheckSquare className="w-4 h-4" />
                      Désélectionner tout
                    </>
                  ) : (
                    <>
                      <Square className="w-4 h-4" />
                      Sélectionner tout
                    </>
                  )}
                </Button>
              )}

              {selectedRoomIds.length > 0 && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleBulkInitialize}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Configurer les tarifs ({selectedRoomIds.length})
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAvailabilityForm(true)}
              >
                Modifier la sélection
              </Button>

              {roomsPricing.length > 0 && (
                <Button
                  type="button"
                  onClick={handleSubmit(handleSave, handleFormError)}
                  disabled={isSaving}
                  className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                >
                  {isSaving ? "Sauvegarde..." : "Sauvegarder tout"}
                </Button>
              )}
            </div>
          </div>

          {/* Configuration groupée ou liste des chambres */}
          {showBulkPricing && selectedRoomIds.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-semibold text-blue-900">
                    Configuration groupée des tarifs
                  </h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Appliquer les mêmes tarifs à {selectedRoomIds.length}{" "}
                    chambre
                    {selectedRoomIds.length > 1 ? "s" : ""} sélectionnée
                    {selectedRoomIds.length > 1 ? "s" : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBulkPricing(false)}
                >
                  Retour à la vue individuelle
                </Button>
              </div>

              <UnifiedRoomPricingForm
                mode={{ type: "bulk", roomIds: selectedRoomIds }}
                ageTypes={ageTypes}
                roomsPricing={roomsPricing}
                control={control}
                setValue={setValue}
                actions={{
                  updateBasePrice,
                  updateMinimumPrice,
                  addAgeType,
                  removeAgeType,
                  updateAgeTypePrice,
                }}
                getAgeTypeLabel={getAgeTypeLabel}
                getAgeTypePosition={getAgeTypePosition}
                organizeAgeTypes={organizeAgeTypes}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredRooms.map((room) => {
                const availability = availabilitiesByType?.find(
                  (a) => a.roomTypeId === room.id
                );
                const maxQuantity = availability?.quantity || 0;
                const isSelected = selectedRoomIds.includes(room.id);

                return (
                  <RoomCard
                    key={room.id}
                    room={{
                      ...room,
                      roomTypeId: room.id,
                      quantity: availability?.quantity || 0,
                    }}
                    maxQuantity={maxQuantity}
                    onSelectionChange={handleRoomSelection}
                    onPricingClick={handlePricingClick}
                    isSelected={isSelected}
                  />
                );
              })}
            </div>
          )}

          {filteredRooms.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Aucune chambre sélectionnée pour{" "}
              {pricingTypeLabels[activeTab].toLowerCase()}.
            </div>
          )}
        </>
      )}

      {/* Modal de tarification */}
      <Modal
        isOpen={!!selectedRoomForPricing}
        onClose={handleClosePricingModal}
        title=""
        classNames={{
          content: "max-w-6xl",
        }}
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
              rightElementOutside={
                <div className="flex gap-2 text-sm ml-4 text-gray-600">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">📅</span>
                    <span className="font-medium">Période : {periodName}</span>
                    {periodDates?.startDate && periodDates?.endDate && (
                      <span>
                        ({formatDate(periodDates.startDate)} -{" "}
                        {formatDate(periodDates.endDate)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      Mode : {pricingTypeLabels[activeTab]}
                    </span>
                  </div>
                </div>
              }
            >
              <div className="space-y-6">
                <UnifiedRoomPricingForm
                  mode={{ type: "single", roomIds: [selectedRoomForPricing] }}
                  ageTypes={ageTypes}
                  roomsPricing={roomsPricing}
                  control={control}
                  setValue={setValue}
                  actions={{
                    updateBasePrice,
                    updateMinimumPrice,
                    addAgeType,
                    removeAgeType,
                    updateAgeTypePrice,
                  }}
                  getAgeTypeLabel={getAgeTypeLabel}
                  getAgeTypePosition={getAgeTypePosition}
                  organizeAgeTypes={organizeAgeTypes}
                />

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClosePricingModal}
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
