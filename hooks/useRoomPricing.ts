import { useCallback } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  RoomType,
  AgeTypeFormData,
  RoomPricingFormData,
  RoomPricing,
  roomsPricingFormSchema,
} from "@/types/hostingRestoration";
import useSWR from "swr";
import { fetcher } from "@/utils/request";

export const useRoomPricing = (
  hostingId: string,
  periodId?: string,
  subPeriodId?: string
) => {
  // Charger les chambres (roomTypes)
  const { data: rooms, isLoading: isLoadingRooms } = useSWR<RoomType[]>(
    hostingId ? `/api/hostings/roomType?hostingId=${hostingId}` : null,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  // Charger les ageTypes
  const { data: ageTypes, isLoading: isLoadingAgeTypes } = useSWR<
    AgeTypeFormData[]
  >(
    hostingId ? `/api/hostings/ageTypes?hostingId=${hostingId}` : null,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  const availableAgeTypes = ageTypes?.filter((at) => at.isActive) || [];
  const isLoading = isLoadingRooms || isLoadingAgeTypes;

  // Form avec RHF + Zod
  const form = useForm<RoomPricingFormData>({
    resolver: zodResolver(roomsPricingFormSchema),
    defaultValues: {
      hostingId,
      periodId,
      subPeriodId,
      roomsPricing: [],
    },
  });

  const { control, watch, setValue, getValues, handleSubmit } = form;

  const { append, remove } = useFieldArray({
    control,
    name: "roomsPricing",
  });

  const roomsPricing = watch("roomsPricing");

  // Initialiser le pricing pour une chambre
  const initializeRoomPricing = useCallback(
    (roomId: string) => {
      const existingIndex = roomsPricing.findIndex(
        (rp) => rp.roomId === roomId
      );

      if (existingIndex === -1 && availableAgeTypes.length > 0) {
        // Sélectionner automatiquement le premier ageType disponible
        const firstAgeType = availableAgeTypes[0];

        const newRoomPricing: RoomPricing = {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          ageTypePrices: [
            { ageTypeId: firstAgeType.id, price: 0, position: 1 },
          ],
        };
        append(newRoomPricing);
      }
    },
    [roomsPricing, availableAgeTypes, append]
  );

  // Mettre à jour le prix de base
  const updateBasePrice = useCallback(
    (roomId: string, basePrice: number) => {
      const index = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (index !== -1) {
        setValue(`roomsPricing.${index}.basePrice`, basePrice);
      }
    },
    [roomsPricing, setValue]
  );

  // Mettre à jour le prix minimum
  const updateMinimumPrice = useCallback(
    (roomId: string, minimumPrice: number) => {
      const index = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (index !== -1) {
        setValue(`roomsPricing.${index}.minimumPrice`, minimumPrice);
      }
    },
    [roomsPricing, setValue]
  );

  // Ajouter un type d'âge
  const addAgeType = useCallback(
    (roomIndex: number) => {
      const currentRoom = roomsPricing[roomIndex];
      if (currentRoom && availableAgeTypes.length > 0) {
        // Sélectionner automatiquement le premier ageType disponible
        const firstAgeType = availableAgeTypes[0];

        const newAgeType = {
          ageTypeId: firstAgeType.id,
          price: 0,
          position: currentRoom.ageTypePrices.length + 1,
        };
        const newAgeTypePrices = [...currentRoom.ageTypePrices, newAgeType];

        setValue(`roomsPricing.${roomIndex}.ageTypePrices`, newAgeTypePrices);
      }
    },
    [roomsPricing, availableAgeTypes, setValue]
  );

  // Mettre à jour le type d'âge sélectionné
  const updateAgeTypeSelection = useCallback(
    (roomIndex: number, ageTypeIndex: number, ageTypeId: string) => {
      setValue(
        `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.ageTypeId`,
        ageTypeId
      );
      const numberOfAgeTypes = roomsPricing[roomIndex].ageTypePrices.filter(
        (atp, index) => atp.ageTypeId === ageTypeId && index < ageTypeIndex
      );

      setValue(
        `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.position`,
        numberOfAgeTypes.length + 1
      );
    },
    [roomsPricing, setValue]
  );

  // Supprimer un type d'âge
  const removeAgeType = useCallback(
    (roomIndex: number, ageTypeIndex: number) => {
      const currentRoom = roomsPricing[roomIndex];
      if (currentRoom) {
        const newAgeTypePrices = [...currentRoom.ageTypePrices];
        newAgeTypePrices.splice(ageTypeIndex, 1);

        setValue(`roomsPricing.${roomIndex}.ageTypePrices`, newAgeTypePrices);
      }
    },
    [roomsPricing, setValue]
  );

  // Mettre à jour le prix d'un type d'âge
  const updateAgeTypePrice = useCallback(
    (roomIndex: number, ageTypeIndex: number, price: number) => {
      setValue(
        `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.price`,
        price
      );
    },
    [setValue]
  );

  // Supprimer une chambre
  const removeRoom = useCallback(
    (roomId: string) => {
      const index = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (index !== -1) {
        remove(index);
      }
    },
    [roomsPricing, remove]
  );

  // Calculer le label avec position pour un type d'âge
  const getAgeTypeLabel = useCallback(
    (
      ageType: AgeTypeFormData | undefined,
      roomPricing: RoomPricing,
      currentIndex: number
    ) => {
      if (!ageType) return "";

      // Compter les types d'âge du même baseType qui viennent avant
      let position = 1;
      for (let i = 0; i < currentIndex; i++) {
        const prevAgeType = availableAgeTypes.find(
          (at) => at.id === roomPricing.ageTypePrices[i].ageTypeId
        );
        if (prevAgeType && prevAgeType.baseType === ageType.baseType) {
          position++;
        }
      }

      if (ageType.baseType === "adulte") {
        return `Adulte ${position}`;
      }
      return `${ageType.label} ${position}`;
    },
    [availableAgeTypes]
  );

  // Organiser les types d'âge par groupe d'affichage
  const organizeAgeTypes = useCallback(
    (roomPricing: RoomPricing) => {
      const regularTypes = [];
      const outsideParentRoomTypes = [];

      roomPricing.ageTypePrices.forEach((ageTypePrice, index) => {
        const ageType = availableAgeTypes.find(
          (at) => at.id === ageTypePrice.ageTypeId
        );
        const item = { ageTypePrice, index, ageType };

        if (
          ageType?.outsideParentRoom &&
          (ageType.baseType === "enfant" || ageType.baseType === "adolescent")
        ) {
          outsideParentRoomTypes.push(item);
        } else {
          regularTypes.push(item);
        }
      });

      return { regularTypes, outsideParentRoomTypes };
    },
    [availableAgeTypes]
  );

  const onSubmit = (data: RoomPricingFormData) => {
    console.log("data", data);
  };

  return {
    // Données
    rooms: rooms || [],
    ageTypes: availableAgeTypes,
    roomsPricing,
    isLoading,

    // Form RHF
    form,
    control,
    watch,
    setValue,
    getValues,

    // Actions
    initializeRoomPricing,
    updateBasePrice,
    updateMinimumPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    updateAgeTypeSelection,
    removeRoom,
    getAgeTypeLabel,
    organizeAgeTypes,
    onSubmit,
    handleSubmit,
  };
};
