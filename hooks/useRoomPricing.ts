"use client";

import { useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AgeTypeFormData,
  RoomPricingFormData,
  RoomPricing,
  roomsPricingFormSchema,
  RoomPricingApiResponse,
  OrganizedAgeTypes,
  AgeTypeWithIndex,
} from "@/types/hostingPricing";
import useSWR from "swr";
import { fetcher } from "@/utils/request";

export const useRoomPricing = ({
  hostingId,
  periodId,
  subPeriodId,
  pricingType,
  pricingDateId,
  pricingDateIso,
}: {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  pricingType?: "PURCHASE" | "SALE" | "ALLOTMENT";
  pricingDateId?: string;
  pricingDateIso?: string;
}) => {
  // URLs pour les deux requêtes possibles
  const subPeriodUrl = useMemo(() => {
    if (!hostingId || !subPeriodId || !periodId) return null;
    const dateParam = pricingDateId
      ? `&pricingDateId=${pricingDateId}`
      : pricingDateIso
      ? `&pricingDateIso=${encodeURIComponent(pricingDateIso)}`
      : "";
    return `/api/room-pricing?hostingId=${hostingId}&periodId=${periodId}&subPeriodId=${subPeriodId}&pricingType=${pricingType}${dateParam}`;
  }, [
    hostingId,
    periodId,
    subPeriodId,
    pricingType,
    pricingDateId,
    pricingDateIso,
  ]);

  const periodUrl = useMemo(() => {
    if (!hostingId || !periodId) return null;
    const dateParam = pricingDateId
      ? `&pricingDateId=${pricingDateId}`
      : pricingDateIso
      ? `&pricingDateIso=${encodeURIComponent(pricingDateIso)}`
      : "";
    return `/api/room-pricing?hostingId=${hostingId}&periodId=${periodId}&pricingType=${pricingType}${dateParam}`;
  }, [hostingId, periodId, pricingType, pricingDateId, pricingDateIso]);

  // Charger les données de la sous-période si elle existe
  const {
    data: subPeriodData,
    isLoading: isLoadingSubPeriod,
    mutate: mutateSubPeriod,
  } = useSWR<RoomPricingApiResponse>(subPeriodUrl, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });

  // Charger les données de la période parent
  const {
    data: periodData,
    isLoading: isLoadingPeriod,
    mutate: mutatePeriod,
  } = useSWR<RoomPricingApiResponse>(periodUrl, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });

  // Combiner les données avec fallback
  const roomPricingData = useMemo(() => {
    if (subPeriodId && subPeriodData && periodData) {
      // Cas sous-période : merger les données avec fallback
      const mergedRoomsPricing: RoomPricing[] = [];

      // Pour chaque chambre, utiliser les données de la sous-période si disponibles, sinon celles de la période
      const allRooms = subPeriodData.rooms;

      allRooms.forEach((room) => {
        // Chercher d'abord dans les données de sous-période
        const subPeriodRoomPricing = subPeriodData.roomsPricing.find(
          (rp) => rp.roomId === room.id
        );

        if (subPeriodRoomPricing) {
          // Utiliser les données de la sous-période
          mergedRoomsPricing.push(subPeriodRoomPricing);
        } else {
          // Fallback vers les données de la période parent
          const periodRoomPricing = periodData.roomsPricing.find(
            (rp) => rp.roomId === room.id
          );
          if (periodRoomPricing) {
            mergedRoomsPricing.push(periodRoomPricing);
          }
        }
      });

      return {
        rooms: allRooms,
        ageTypes: subPeriodData.ageTypes,
        roomsPricing: mergedRoomsPricing,
      };
    } else if (periodData) {
      // Cas période simple
      return periodData;
    }

    return null;
  }, [subPeriodId, subPeriodData, periodData]);

  const isLoading = useMemo(() => {
    if (subPeriodId) {
      return isLoadingSubPeriod || isLoadingPeriod;
    }
    return isLoadingPeriod;
  }, [subPeriodId, isLoadingSubPeriod, isLoadingPeriod]);

  const mutate = useCallback(async () => {
    await Promise.all([mutateSubPeriod(), mutatePeriod()]);
  }, [mutateSubPeriod, mutatePeriod]);

  // Memoization des données pour éviter les re-renders
  const rooms = useMemo(
    () => roomPricingData?.rooms || [],
    [roomPricingData?.rooms]
  );

  // Convertir AgeType vers AgeTypeFormData pour compatibilité
  const availableAgeTypes: AgeTypeFormData[] = useMemo(
    () =>
      (roomPricingData?.ageTypes || []).map((ageType) => ({
        ...ageType,
        // Ajouter les champs manquants si nécessaire
      })),
    [roomPricingData?.ageTypes]
  );

  const initialRoomsPricing = useMemo(
    () => roomPricingData?.roomsPricing || [],
    [roomPricingData?.roomsPricing]
  );

  // Fonction utilitaire pour obtenir le premier ageType disponible
  const getDefaultAgeType = useCallback(() => {
    return (
      availableAgeTypes.find((at) => at.baseType === "adulte") ||
      availableAgeTypes[0]
    );
  }, [availableAgeTypes]);

  // Fonction utilitaire pour créer des ageTypePrices par défaut
  const createDefaultAgeTypePrices = useCallback(
    (ageType: AgeTypeFormData | undefined) => {
      if (!ageType) return [];

      if (ageType.baseType === "adulte") {
        return [
          { ageTypeId: ageType.id, price: 0, position: 1 },
          { ageTypeId: ageType.id, price: 0, position: 2 },
        ];
      }

      return [{ ageTypeId: ageType.id, price: 0, position: 1 }];
    },
    []
  );

  // Générer les valeurs par défaut de manière réactive
  const defaultRoomsPricing = useMemo(() => {
    if (initialRoomsPricing.length > 0) {
      return initialRoomsPricing;
    }

    return rooms.map((room) => {
      const defaultAgeType = getDefaultAgeType();
      return {
        roomId: room.id,
        basePrice: 0,
        minimumPrice: 0,
        ageTypePrices: createDefaultAgeTypePrices(defaultAgeType),
      };
    });
  }, [
    initialRoomsPricing,
    rooms,
    getDefaultAgeType,
    createDefaultAgeTypePrices,
  ]);
  // Form avec RHF + Zod - utilisation des valeurs par défaut réactives
  const form = useForm<RoomPricingFormData>({
    resolver: zodResolver(roomsPricingFormSchema),
    defaultValues: {
      hostingId,
      periodId,
      subPeriodId,
      pricingType,
      roomsPricing: [],
    },
    values: {
      hostingId,
      periodId,
      subPeriodId,
      pricingType,
      roomsPricing: defaultRoomsPricing,
    },
  });

  const { control, watch, setValue, getValues, handleSubmit } = form;

  const roomsPricing = watch("roomsPricing");

  // Initialiser le pricing pour une chambre
  const initializeRoomPricing = useCallback(
    (roomId: string) => {
      const existingIndex = roomsPricing.findIndex(
        (rp) => rp.roomId === roomId
      );

      if (existingIndex === -1 && availableAgeTypes.length > 0) {
        const defaultAgeType = getDefaultAgeType();
        if (!defaultAgeType) return;

        const newRoomPricing: RoomPricing = {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          ageTypePrices: createDefaultAgeTypePrices(defaultAgeType),
        };
        setValue("roomsPricing", [...roomsPricing, newRoomPricing]);
      }
    },
    [
      roomsPricing,
      availableAgeTypes,
      setValue,
      getDefaultAgeType,
      createDefaultAgeTypePrices,
    ]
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
    (roomIndex: number, ageTypeId?: string, position?: number) => {
      const currentRoom = roomsPricing[roomIndex];

      if (currentRoom && availableAgeTypes.length > 0) {
        // Utiliser l'ageTypeId fourni ou prendre celui par défaut
        const selectedAgeType = ageTypeId
          ? availableAgeTypes.find((at) => at.id === ageTypeId)
          : getDefaultAgeType();

        if (!selectedAgeType) return;

        const newAgeType = {
          ageTypeId: selectedAgeType.id,
          price: 0,
          position: position || currentRoom.ageTypePrices.length + 1,
        };
        const newAgeTypePrices = [...currentRoom.ageTypePrices, newAgeType];

        setValue(`roomsPricing.${roomIndex}.ageTypePrices`, newAgeTypePrices);
      }
    },
    [roomsPricing, availableAgeTypes, setValue, getDefaultAgeType]
  );

  // Mettre à jour le type d'âge sélectionné
  const updateAgeTypeSelection = useCallback(
    (roomIndex: number, ageTypeIndex: number, ageTypeId: string) => {
      setValue(
        `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.ageTypeId`,
        ageTypeId
      );

      // Calculer la position basée sur le nombre d'ageTypes du même type avant celui-ci
      const currentRoom = roomsPricing[roomIndex];
      const numberOfSameTypesBefore = currentRoom.ageTypePrices
        .slice(0, ageTypeIndex)
        .filter((atp) => atp.ageTypeId === ageTypeId).length;

      setValue(
        `roomsPricing.${roomIndex}.ageTypePrices.${ageTypeIndex}.position`,
        numberOfSameTypesBefore + 1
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
    async (roomId: string) => {
      try {
        // Supprimer de la base de données
        const response = await fetch(`/api/room-pricing/${roomId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            periodId,
            subPeriodId,
            pricingType,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Erreur lors de la suppression");
        }

        // Supprimer du formulaire local
        const index = roomsPricing.findIndex((rp) => rp.roomId === roomId);
        if (index !== -1) {
          const updatedRoomsPricing = roomsPricing.filter(
            (_, i) => i !== index
          );
          setValue("roomsPricing", updatedRoomsPricing);
        }

        // Actualiser les données
        await mutate();
      } catch (error) {
        console.error("Erreur lors de la suppression de la chambre:", error);
        throw error;
      }
    },
    [roomsPricing, setValue, periodId, subPeriodId, mutate]
  );

  const getAgeTypePosition = useCallback(
    (
      ageTypeId: string,
      roomPricing: RoomPricing,
      currentIndex: number
    ): number => {
      let position = 1;
      for (let i = 0; i < currentIndex; i++) {
        if (roomPricing.ageTypePrices[i].ageTypeId === ageTypeId) {
          position++;
        }
      }
      return position;
    },
    []
  );

  const formatAgeTypeInfo = useCallback((ageType: AgeTypeFormData): string => {
    // Si displayLabel est disponible, l'utiliser directement
    if (ageType.displayLabel) {
      return ageType.displayLabel;
    }
    // Sinon, fallback sur l'ancien format simple
    const unitLabel = ageType.ageUnit === "MONTHS" ? "mois" : "ans";
    return `${ageType.label} (${ageType.minAge} - ${ageType.maxAge} ${unitLabel})`;
  }, []);

  const getAgeTypeLabel = useCallback(
    (
      ageType: AgeTypeFormData | undefined,
      roomPricing: RoomPricing,
      currentIndex: number
    ): string | null => {
      if (!ageType) return null;

      const position = getAgeTypePosition(
        ageType.id,
        roomPricing,
        currentIndex
      );

      // Utiliser displayLabel s'il est disponible, sinon utiliser formatAgeTypeInfo
      const label = ageType.displayLabel || formatAgeTypeInfo(ageType);

      return `${position} ${label}`;
    },
    [getAgeTypePosition, formatAgeTypeInfo]
  );

  // Organiser les types d'âge par groupe d'affichage
  const organizeAgeTypes = useCallback(
    (roomPricing: RoomPricing): OrganizedAgeTypes => {
      const adultTypes: AgeTypeWithIndex[] = [];
      const regularTypes: AgeTypeWithIndex[] = []; // Enfants dans la chambre des parents
      const outsideParentRoomTypes: AgeTypeWithIndex[] = []; // Enfants en dehors de la chambre des parents

      roomPricing.ageTypePrices.forEach((ageTypePrice, index) => {
        const ageType = availableAgeTypes.find(
          (at) => at.id === ageTypePrice.ageTypeId
        );
        const item = { ageTypePrice, index, ageType };

        if (
          ageType?.outsideParentRoom &&
          (ageType.baseType === "enfant" || ageType.baseType === "adolescent")
        ) {
          // Enfants/adolescents en dehors de la chambre des parents
          outsideParentRoomTypes.push(item);
        } else if (ageType?.baseType === "adulte") {
          // Adultes
          adultTypes.push(item);
        } else {
          // Enfants/adolescents dans la chambre des parents + autres types
          regularTypes.push(item);
        }
      });

      return { adultTypes, regularTypes, outsideParentRoomTypes };
    },
    [availableAgeTypes]
  );

  const onSubmit = async (data: RoomPricingFormData) => {
    try {
      // Validation côté client
      if (!data.hostingId) {
        throw new Error("Données invalides pour la sauvegarde");
      }
      if (data.roomsPricing.length === 0) {
        return;
      }

      const response = await fetch("/api/room-pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erreur lors de la sauvegarde");
      }

      // Actualiser les données
      await mutate();

      return { success: true };
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      throw error;
    }
  };

  return {
    // Données
    rooms: rooms || [],
    ageTypes: availableAgeTypes,
    roomsPricing,
    isLoading,

    // Form RHF - uniquement le nécessaire
    control,
    handleSubmit,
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
    getAgeTypePosition,
    formatAgeTypeInfo,
    organizeAgeTypes,
    onSubmit,
  };
};
