"use client";
import { useCallback } from "react";
import { FieldErrors } from "react-hook-form";
import {
  RoomPricingFormData,
  AllotmentData,
  allotmentsArraySchema,
  RoomType as RoomTypeFromPricing,
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { isEmpty } from "@/utils/checker";
import { HandlersProps } from "./types";
import { mutate } from "swr";

// ========================================
// HANDLERS pour gérer les actions
// ========================================

export const useHandlers = ({
  activeTab,
  currentSelectedRoomIds,
  selectedRoomForPricing,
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
  hostingId,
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
}: HandlersProps) => {
  const invalidatePurchasePreload = useCallback(async () => {
    if (!hostingId || !periodId) return;

    const baseIds =
      purchaseDatesData?.filter((d) => d.hasData).map((d) => d.id) ?? [];
    const ids = Array.from(new Set([...baseIds])).sort();

    const key: readonly (string | undefined)[] = [
      "purchase-preload",
      hostingId,
      periodId,
      subPeriodId ?? "",
      ...ids,
    ];

    await mutate(key, undefined, { revalidate: true });
    return;
  }, [hostingId, periodId, subPeriodId, purchaseDatesData]);

  const handleSave = useCallback(
    async (data: RoomPricingFormData) => {
      dispatch({ type: "SET_SAVING", payload: true });

      try {
        // Filtrer les chambres selon la sélection
        if (!isEmpty(currentSelectedRoomIds)) {
          data.roomsPricing = data.roomsPricing.filter((rp) =>
            currentSelectedRoomIds.includes(rp.roomId)
          );
        } else if (selectedRoomForPricing) {
          data.roomsPricing = data.roomsPricing.filter(
            (rp) => rp.roomId === selectedRoomForPricing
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

        if (activeTab === PricingType.PURCHASE) {
          await invalidatePurchasePreload();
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
      selectedRoomForPricing,
      purchaseDatesWrapped,
      allotmentDatesWrapped,
      saleDatesWrapped,
      isSaleFromPurchase,
      onSubmit,
      showMessage,
      scrollToTop,
      dispatch,
      getCurrentDatesHook,
      invalidatePurchasePreload,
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
  }, [refreshAvailabilities, dispatch, showMessage]);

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
        availableRooms: rooms.map((room: RoomTypeFromPricing) => ({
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
      dispatch,
    ]
  );

  const handleSelectAll = useCallback(() => {
    const hook = getCurrentDatesHook();
    const activeDateId = hook?.activeDateId || "NO_DATE";
    const allRoomIds = filteredRooms.map(
      (room: RoomTypeFromPricing) => room.id
    );
    const currentSelection = selectedRoomIdsByDate[activeDateId] || [];
    const isAllSelected = currentSelection.length === allRoomIds.length;

    setSelectedRoomIdsByDate((prev) => ({
      ...prev,
      [activeDateId]: isAllSelected ? [] : allRoomIds,
    }));
  }, [
    filteredRooms,
    selectedRoomIdsByDate,
    getCurrentDatesHook,
    setSelectedRoomIdsByDate,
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
    [getCurrentDatesHook, setSelectedRoomIdsByDate]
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
  }, [currentSelectedRoomIds, roomsPricing, setValue, dispatch]);

  const handlePricingClick = useCallback(
    (roomId: string) => {
      if (!roomsPricing.find((rp) => rp.roomId === roomId)) {
        initializeRoomPricing(roomId);
      }
      dispatch({ type: "SET_SELECTED_ROOM", payload: roomId });
    },
    [roomsPricing, initializeRoomPricing, dispatch]
  );

  const handleDeselectDate = useCallback(() => {
    const hook = getCurrentDatesHook();
    if (hook && "selectDate" in hook) {
      hook.selectDate("");
      setViewMode("dates");
    }
  }, [getCurrentDatesHook, setViewMode]);

  const handleTabChange = useCallback(
    (_type: PricingType) => {
      dispatch({ type: "RESET" });
    },
    [dispatch]
  );

  return {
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
  };
};
