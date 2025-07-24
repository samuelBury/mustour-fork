// hooks/useRoomPricingManager.ts
import { useMemo, useCallback } from "react";
import { UseFormSetValue, UseFormGetValues } from "react-hook-form";
import {
  RoomPricing,
  RoomPricingFormData,
  AgeTypePrice,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";
import { RoomPricingMode } from "@/components/Pricing/UnifiedRoomPricingForm";

// Type pour les actions exposées par le hook
interface RoomPricingActions {
  updatePrice: (
    roomId: string,
    priceType: "basePrice" | "minimumPrice",
    value: number
  ) => void;
  updateAgeTypePrice: (
    roomId: string,
    ageTypePriceId: string,
    price: number
  ) => void;
  addAgeType: (roomId: string, ageTypeId: string) => void;
  removeAgeType: (roomId: string, ageTypePriceId: string) => void;
  setAgeTypePrices: (roomId: string, ageTypePrices: AgeTypePrice[]) => void;
}

// Type de retour du hook
interface UseRoomPricingManagerReturn {
  actions: RoomPricingActions;
  getRoomPricing: (roomId: string) => RoomPricing | undefined;
  getOrganizedAgeTypes: (roomId: string) => OrganizedAgeTypes;
}

// Le hook custom modifié pour travailler avec react-hook-form
const useRoomPricingManager = (
  mode: RoomPricingMode,
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes,
  setValue: UseFormSetValue<RoomPricingFormData>,
  getValues: UseFormGetValues<RoomPricingFormData>
): UseRoomPricingManagerReturn => {
  // Helper pour obtenir l'index d'une chambre
  const getRoomIndex = useCallback(
    (roomId: string): number => {
      const roomsPricing = getValues("roomsPricing") || [];
      return roomsPricing.findIndex((rp) => rp.roomId === roomId);
    },
    [getValues]
  );

  // Actions de base
  const baseActions: RoomPricingActions = useMemo(
    () => ({
      updatePrice: (
        roomId: string,
        priceType: "basePrice" | "minimumPrice",
        value: number
      ) => {
        const roomIndex = getRoomIndex(roomId);
        if (roomIndex !== -1) {
          setValue(`roomsPricing.${roomIndex}.${priceType}`, value);
        }
      },

      updateAgeTypePrice: (
        roomId: string,
        ageTypePriceId: string,
        price: number
      ) => {
        const roomIndex = getRoomIndex(roomId);
        if (roomIndex === -1) return;

        const room = getValues(`roomsPricing.${roomIndex}`);
        if (!room) return;

        // Trouver l'index par ID ou par position
        const ageTypeIndex = room.ageTypePrices.findIndex((atp) =>
          atp.id
            ? atp.id === ageTypePriceId
            : room.ageTypePrices.indexOf(atp).toString() === ageTypePriceId
        );

        if (ageTypeIndex !== -1) {
          // Préserver toutes les propriétés existantes incluant l'ID
          setValue(
            `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.price`,
            price
          );
        }
      },

      addAgeType: (roomId: string, ageTypeId: string) => {
        const roomIndex = getRoomIndex(roomId);
        if (roomIndex === -1) return;

        const room = getValues(`roomsPricing.${roomIndex}`);
        if (!room) return;

        const existingPositions = room.ageTypePrices
          .filter((atp) => atp.ageTypeId === ageTypeId)
          .map((atp) => atp.position);

        const newPosition =
          existingPositions.length > 0 ? Math.max(...existingPositions) + 1 : 1;

        const newAgeTypePrice: AgeTypePrice = {
          ageTypeId,
          price: 0,
          position: newPosition,
        };

        // Créer une nouvelle référence pour tout l'objet
        const allRoomsPricing = getValues("roomsPricing");
        const updatedRoomsPricing = allRoomsPricing.map((r, idx) => {
          if (idx === roomIndex) {
            return {
              ...r,
              ageTypePrices: [...r.ageTypePrices, newAgeTypePrice],
            };
          }
          return r;
        });

        // Mettre à jour tout le tableau
        setValue("roomsPricing", updatedRoomsPricing);
      },

      removeAgeType: (roomId: string, ageTypePriceId: string) => {
        const roomIndex = getRoomIndex(roomId);
        if (roomIndex === -1) return;

        const room = getValues(`roomsPricing.${roomIndex}`);
        if (!room) return;

        const updatedAgeTypePrices = room.ageTypePrices.filter((atp) => {
          if (atp.id) {
            return atp.id !== ageTypePriceId;
          }
          // Fallback sur l'index si pas d'ID
          return room.ageTypePrices.indexOf(atp).toString() !== ageTypePriceId;
        });

        setValue(
          `roomsPricing.${roomIndex}.ageTypePrices`,
          updatedAgeTypePrices
        );
      },

      setAgeTypePrices: (roomId: string, ageTypePrices: AgeTypePrice[]) => {
        const roomIndex = getRoomIndex(roomId);
        if (roomIndex === -1) return;

        setValue(`roomsPricing.${roomIndex}.ageTypePrices`, ageTypePrices);
      },
    }),
    [getRoomIndex, setValue, getValues]
  );

  // Actions adaptées pour le mode bulk
  const actions: RoomPricingActions = useMemo(() => {
    if (mode.type !== "bulk") return baseActions;

    // Créer des versions bulk des actions
    const bulkActions: RoomPricingActions = {
      updatePrice: (
        roomId: string,
        priceType: "basePrice" | "minimumPrice",
        value: number
      ) => {
        mode.roomIds.forEach((targetRoomId) => {
          baseActions.updatePrice(targetRoomId, priceType, value);
        });
      },

      updateAgeTypePrice: (
        roomId: string,
        ageTypePriceId: string,
        price: number
      ) => {
        mode.roomIds.forEach((targetRoomId) => {
          baseActions.updateAgeTypePrice(targetRoomId, ageTypePriceId, price);
        });
      },

      addAgeType: (roomId: string, ageTypeId: string) => {
        mode.roomIds.forEach((targetRoomId) => {
          baseActions.addAgeType(targetRoomId, ageTypeId);
        });
      },

      removeAgeType: (roomId: string, ageTypePriceId: string) => {
        mode.roomIds.forEach((targetRoomId) => {
          baseActions.removeAgeType(targetRoomId, ageTypePriceId);
        });
      },

      setAgeTypePrices: (roomId: string, ageTypePrices: AgeTypePrice[]) => {
        mode.roomIds.forEach((targetRoomId) => {
          baseActions.setAgeTypePrices(targetRoomId, ageTypePrices);
        });
      },
    };

    return bulkActions;
  }, [mode, baseActions]);

  // Helpers
  const getRoomPricing = useCallback(
    (roomId: string): RoomPricing | undefined => {
      const roomsPricing = getValues("roomsPricing") || [];
      return roomsPricing.find((rp) => rp.roomId === roomId);
    },
    [getValues]
  );

  const getOrganizedAgeTypes = useCallback(
    (roomId: string): OrganizedAgeTypes => {
      const roomPricing = getRoomPricing(roomId);
      if (!roomPricing) {
        return {
          adultTypes: [],
          regularTypes: [],
          outsideParentRoomTypes: [],
        };
      }
      return organizeAgeTypes(roomPricing);
    },
    [getRoomPricing, organizeAgeTypes]
  );

  return {
    actions,
    getRoomPricing,
    getOrganizedAgeTypes,
  };
};

export default useRoomPricingManager;
export type { RoomPricingActions, UseRoomPricingManagerReturn };
