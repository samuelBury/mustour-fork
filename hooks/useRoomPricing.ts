import { useCallback, useEffect, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AgeTypeFormData,
  RoomPricingFormData,
  RoomPricing,
  roomsPricingFormSchema,
} from "@/types/hostingRestoration";
import { RoomPricingApiResponse } from "@/types/hostingRestoration";
import useSWR from "swr";
import { fetcher } from "@/utils/request";

export const useRoomPricing = (
  hostingId: string,
  periodId?: string,
  subPeriodId?: string
) => {
  // Construire l'URL avec les paramètres - utiliser useMemo pour éviter les re-renders
  const roomPricingUrl = useMemo(() => {
    if (!hostingId) return null;

    let url = `/api/room-pricing?hostingId=${hostingId}`;
    if (periodId) url += `&periodId=${periodId}`;
    if (subPeriodId) url += `&subPeriodId=${subPeriodId}`;

    return url;
  }, [hostingId, periodId, subPeriodId]);

  // Charger toutes les données du pricing en une seule requête
  const {
    data: roomPricingData,
    isLoading,
    mutate,
  } = useSWR<RoomPricingApiResponse>(roomPricingUrl, fetcher, {
    revalidateOnFocus: false, // Désactiver le revalidate sur focus pour éviter les appels multiples
    dedupingInterval: 5000, // Éviter les requêtes duplicata pendant 5 secondes
  });

  const rooms = roomPricingData?.rooms || [];
  // Convertir AgeType vers AgeTypeFormData pour compatibilité
  const availableAgeTypes: AgeTypeFormData[] = (
    roomPricingData?.ageTypes || []
  ).map((ageType) => ({
    ...ageType,
    // Ajouter les champs manquants si nécessaire
  }));
  const initialRoomsPricing = roomPricingData?.roomsPricing || [];

  // Form avec RHF + Zod
  const form = useForm<RoomPricingFormData>({
    resolver: zodResolver(roomsPricingFormSchema),
    defaultValues: {
      hostingId,
      periodId,
      subPeriodId,
      roomsPricing:
        initialRoomsPricing.length > 0
          ? initialRoomsPricing
          : rooms.map((room) => {
              const adultAgeType = availableAgeTypes.find(
                (at) => at.baseType === "adulte"
              );
              if (adultAgeType) {
                return {
                  roomId: room.id,
                  basePrice: 0,
                  minimumPrice: 0,
                  ageTypePrices: [
                    { ageTypeId: adultAgeType.id, price: 0, position: 1 },
                    { ageTypeId: adultAgeType.id, price: 0, position: 2 },
                  ],
                };
              }
              // Fallback si pas d'adulte trouvé
              const firstAgeType = availableAgeTypes[0];
              return {
                roomId: room.id,
                basePrice: 0,
                minimumPrice: 0,
                ageTypePrices: firstAgeType
                  ? [{ ageTypeId: firstAgeType.id, price: 0, position: 1 }]
                  : [],
              };
            }),
    },
  });

  const { control, watch, setValue, getValues, handleSubmit } = form;

  const { append, remove } = useFieldArray({
    control,
    name: "roomsPricing",
  });

  const roomsPricing = watch("roomsPricing");

  // Réinitialiser le form quand les données sont chargées
  useEffect(() => {
    if (initialRoomsPricing.length > 0 && !isLoading) {
      // Ne réinitialiser que si le form est différent des données serveur
      const currentData = getValues("roomsPricing");
      if (JSON.stringify(currentData) !== JSON.stringify(initialRoomsPricing)) {
        setValue("roomsPricing", initialRoomsPricing);
      }
    }
  }, [initialRoomsPricing, isLoading, setValue, getValues]);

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
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Erreur lors de la suppression");
        }

        // Supprimer du formulaire local
        const index = roomsPricing.findIndex((rp) => rp.roomId === roomId);
        if (index !== -1) {
          remove(index);
        }

        // Actualiser les données
        await mutate();
      } catch (error) {
        console.error("Erreur lors de la suppression de la chambre:", error);
        throw error;
      }
    },
    [roomsPricing, remove, periodId, subPeriodId, mutate]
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
      const adultTypes = [];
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
        } else if (ageType?.baseType === "adulte") {
          adultTypes.push(item);
        } else {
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
      if (!data.hostingId || data.roomsPricing.length === 0) {
        throw new Error("Données invalides pour la sauvegarde");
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
