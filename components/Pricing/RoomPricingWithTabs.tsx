import React, { useState, useCallback, useEffect } from "react";
import { FieldErrors } from "react-hook-form";
import {
  Trash2,
  Package,
  ShoppingCart,
  Building,
  CheckSquare,
  Square,
} from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import AllotmentManager from "@/components/Hosting/Allotment/AllotmentManager";
import { AllotmentProvider } from "@/contexts/AllotmentContext";
import UnifiedRoomPricingForm from "@/components/Pricing/UnifiedRoomPricingForm";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { useRoomAvailability } from "@/hooks/useRoomAvailability";
import {
  RoomPricingFormData,
  RoomPricingSimpleProps,
  RoomCardProps,
  AllotmentData,
  allotmentsArraySchema,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";
import { MessageDisplay } from "./RoomPricingComponents";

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
  const [selectedAllotmentIndex, setSelectedAllotmentIndex] = useState<
    number | null
  >(null);
  const [selectedSubPeriodIndex, setSelectedSubPeriodIndex] = useState<
    number | null
  >(null);

  const [periodDates, setPeriodDates] = useState<{
    startDate?: Date;
    endDate?: Date;
  }>({});
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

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

  // Fetch period dates
  useEffect(() => {
    const fetchPeriodDates = async () => {
      if (periodId) {
        try {
          const response = await fetch(`/api/pricing/periods/${periodId}`);
          if (response.ok) {
            const data = await response.json();
            setPeriodDates({
              startDate: new Date(data.startDate),
              endDate: new Date(data.endDate),
            });
          }
        } catch (error) {
          console.error("Error fetching period dates:", error);
        }
      }
    };

    fetchPeriodDates();
  }, [periodId]);

  // Hook pour la gestion des prix
  const {
    rooms,
    ageTypes,
    roomsPricing,
    isLoading: isLoadingPricing,
    control,
    setValue,
    getValues,
    initializeRoomPricing,
    updateBasePrice,
    updateMinimumPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    updateAgeTypeSelection,
    removeRoom,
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

  const handleRemoveRoom = async (roomId: string) => {
    setMessage(null);

    try {
      await removeRoom(roomId);
      showMessage("success", "Configuration de la chambre supprimée");
    } catch (err) {
      showMessage("error", err.message || "Erreur lors de la suppression");
      scrollToTop();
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
    // Initialiser toutes les chambres sélectionnées si elles ne le sont pas
    selectedRoomIds.forEach((roomId) => {
      const exists = roomsPricing.find((rp) => rp.roomId === roomId);
      if (!exists) {
        initializeRoomPricing(roomId);
      }
    });

    setShowBulkPricing(true);
  }, [selectedRoomIds, roomsPricing, initializeRoomPricing]);

  const renderRoomCountDisplay = useCallback(() => {
    return (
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
    );
  }, [filteredRooms.length, selectedRoomIds.length, activeTab]);

  const getTabIcon = (type: PricingType) => {
    switch (type) {
      case PricingType.PURCHASE:
        return <Package className="w-4 h-4" />;
      case PricingType.SALE:
        return <ShoppingCart className="w-4 h-4" />;
      case PricingType.ALLOTMENT:
        return <Building className="w-4 h-4" />;
    }
  };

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
              onClick={() => {
                setActiveTab(type);
              }}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-all ${
                activeTab === type
                  ? "border-blue-500 text-blue-600 font-medium"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {getTabIcon(type)}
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
            availableRooms={rooms.map((room) => {
              // Pour les allotements, on récupère les disponibilités depuis toutes les sources

              return {
                id: room.id,
                name: room.name,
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
          {/* Button to edit availabilities */}
          <div className="flex justify-between items-center">
            {renderRoomCountDisplay()}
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

          {/* Affichage du formulaire de tarification groupé ou de la liste des chambres */}
          {showBulkPricing && selectedRoomIds.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-semibold text-blue-900">
                    Configuration groupée des tarifs
                  </h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Appliquer les mêmes tarifs à {selectedRoomIds.length}{" "}
                    chambre{selectedRoomIds.length > 1 ? "s" : ""} sélectionnée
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
                const roomPricing = roomsPricing.find(
                  (rp) => rp.roomId === room.id
                );
                const isInitialized = !!roomPricing;
                const availability = availabilitiesByType?.find(
                  (a) => a.roomTypeId === room.id
                );
                const totalQuantity = availability?.quantity || 0;
                const isSelected = selectedRoomIds.includes(room.id);

                return (
                  <RoomCard
                    key={room.id}
                    room={room}
                    roomPricing={roomPricing}
                    isInitialized={isInitialized}
                    isSelected={isSelected}
                    ageTypes={ageTypes}
                    control={control}
                    roomsPricing={roomsPricing}
                    onInitialize={initializeRoomPricing}
                    onRemove={handleRemoveRoom}
                    onSelect={handleRoomSelection}
                    updateBasePrice={updateBasePrice}
                    updateMinimumPrice={updateMinimumPrice}
                    addAgeType={addAgeType}
                    removeAgeType={removeAgeType}
                    updateAgeTypePrice={updateAgeTypePrice}
                    updateAgeTypeSelection={updateAgeTypeSelection}
                    getAgeTypeLabel={getAgeTypeLabel}
                    getAgeTypePosition={getAgeTypePosition}
                    organizeAgeTypes={organizeAgeTypes}
                    setValue={setValue}
                    quantity={totalQuantity}
                    periodStartDate={periodDates.startDate}
                    periodEndDate={periodDates.endDate}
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

      {/* Modal de tarification pour les allotements - TODO: À réintégrer avec le nouveau système */}
    </div>
  );
};

export default RoomPricingWithTabs;

const RoomCard: React.FC<
  RoomCardProps & {
    quantity?: number;
    isSelected?: boolean;
    onSelect?: (roomId: string) => void;
    setValue: (name: string, value: unknown) => void;
    periodStartDate?: Date;
    periodEndDate?: Date;
  }
> = ({
  room,
  roomPricing,
  isInitialized,
  isSelected = false,
  ageTypes,
  control,
  roomsPricing,
  onInitialize,
  onRemove,
  onSelect,
  updateBasePrice,
  updateMinimumPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  getAgeTypeLabel,
  getAgeTypePosition,
  organizeAgeTypes,
  setValue,
  quantity,
  periodStartDate,
  periodEndDate,
}) => {
  const roomTitle = `Chambre ${room.name} (${room.adults || 0} adulte${
    (room.adults || 0) > 1 ? "s" : ""
  }, ${room.children || 0} enfant${(room.children || 0) > 1 ? "s" : ""})`;

  return (
    <div
      className={`relative ${
        isSelected ? "ring-2 ring-blue-500 rounded-lg" : ""
      }`}
    >
      <BlockTitle
        title={roomTitle}
        classNames={{
          title: "text-lg text-white font-bold",
        }}
        forceCanBeFolded
        rightElementOutside={
          <div className="flex items-center gap-4 pl-4">
            {periodStartDate && (
              <span className="text-sm text-gray-600">
                Date de début : {periodStartDate.toLocaleDateString()}
              </span>
            )}
            {periodEndDate && (
              <span className="text-sm text-gray-600">
                Date de fin : {periodEndDate.toLocaleDateString()}
              </span>
            )}
          </div>
        }
        rightElement={
          <div className="flex items-center gap-4 mr-4">
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(room.id)}
                className="p-1 hover:bg-gray-200 rounded transition-colors"
              >
                {isSelected ? (
                  <CheckSquare className="w-5 h-5 text-blue-600" />
                ) : (
                  <Square className="w-5 h-5 text-gray-400" />
                )}
              </button>
            )}
            {quantity !== undefined && (
              <span className="text-sm text-gray-500">
                Quantité: {quantity}
              </span>
            )}
          </div>
        }
      >
        <div className="flex justify-between items-start mb-4">
          {isInitialized && roomPricing && (
            <UnifiedRoomPricingForm
              mode={{ type: "single", roomIds: [room.id] }}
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
          )}
          {isInitialized ? (
            <Button
              variant="transparent"
              size="sm"
              onClick={() => onRemove(room.id)}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => onInitialize(room.id)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Configurer
            </Button>
          )}
        </div>
      </BlockTitle>
    </div>
  );
};
