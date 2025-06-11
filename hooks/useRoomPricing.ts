import { useCallback } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface AgeType {
  id: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive: boolean;
  iconClass?: string;
  baseType: string;
  outsideParentRoom?: boolean;
}

interface RoomType {
  id: string;
  name: string;
  type?: string;
  capacity?: number;
  maxOccupancy?: number;
}

// Schéma Zod pour validation
const adultPriceSchema = z.object({
  price: z.number().min(0, "Le prix doit être positif"),
  position: z.number().min(1),
});

const additionalAgeTypeSchema = z.object({
  ageTypeId: z.string().min(1, "Type d'âge requis"),
  price: z.number().min(0, "Le prix doit être positif"),
  position: z.number().min(1),
});

const roomPricingSchema = z.object({
  roomId: z.string().min(1, "ID de chambre requis"),
  basePrice: z.number().min(0, "Le prix de base doit être positif"),
  minimumPrice: z.number().min(0, "Le prix minimum doit être positif"),
  adultsCount: z
    .number()
    .min(1, "Au moins 1 adulte requis")
    .max(10, "Maximum 10 adultes"),
  adultPrices: z.array(adultPriceSchema),
  additionalAgeTypes: z.array(additionalAgeTypeSchema),
});

const roomsPricingFormSchema = z.object({
  hostingId: z.string().min(1),
  periodId: z.string().optional().nullable(),
  subPeriodId: z.string().optional().nullable(),
  roomsPricing: z.array(roomPricingSchema),
});

export type RoomPricingFormData = z.infer<typeof roomsPricingFormSchema>;
export type RoomPricing = z.infer<typeof roomPricingSchema>;

export const useRoomPricing = (
  hostingId: string,
  periodId?: string,
  subPeriodId?: string
) => {
  // Charger les chambres (roomTypes)
  const { data: rooms, isLoading: isLoadingRooms } = useSWR<RoomType[]>(
    hostingId ? `/api/hostings/roomType?hostingId=${hostingId}` : null,
    fetcher
  );

  // Charger les ageTypes
  const { data: ageTypes, isLoading: isLoadingAgeTypes } = useSWR<AgeType[]>(
    hostingId ? `/api/hostings/ageTypes?hostingId=${hostingId}` : null,
    fetcher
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

  const {
    fields: roomsPricingFields,
    append,
    remove,
    update,
  } = useFieldArray({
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

      if (existingIndex === -1) {
        const newRoomPricing: RoomPricing = {
          roomId,
          basePrice: 0,
          minimumPrice: 0,
          adultsCount: 2,
          adultPrices: [
            { price: 0, position: 1 },
            { price: 0, position: 2 },
          ],
          additionalAgeTypes: [],
        };
        append(newRoomPricing);
      }
    },
    [roomsPricing, append]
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

  // Mettre à jour le prix d'un adulte spécifique
  const updateAdultPrice = useCallback(
    (roomId: string, adultIndex: number, price: number) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        setValue(
          `roomsPricing.${roomIndex}.adultPrices.${adultIndex}.price`,
          price
        );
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

  // Mettre à jour le nombre d'adultes
  const updateAdultsCount = useCallback(
    (roomId: string, adultsCount: number) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        const currentRoom = roomsPricing[roomIndex];
        const currentAdultPrices = [...currentRoom.adultPrices];

        // Ajuster le tableau selon le nouveau nombre
        if (adultsCount > currentAdultPrices.length) {
          // Ajouter des adultes
          for (let i = currentAdultPrices.length; i < adultsCount; i++) {
            currentAdultPrices.push({ price: 0, position: i + 1 });
          }
        } else if (adultsCount < currentAdultPrices.length) {
          // Retirer des adultes
          currentAdultPrices.splice(adultsCount);
        }

        setValue(`roomsPricing.${roomIndex}.adultsCount`, adultsCount);
        setValue(`roomsPricing.${roomIndex}.adultPrices`, currentAdultPrices);
      }
    },
    [roomsPricing, setValue]
  );

  // Ajouter un type d'âge supplémentaire
  const addAgeType = useCallback(
    (roomId: string, ageTypeId: string) => {
      const ageType = availableAgeTypes.find((at) => at.id === ageTypeId);
      if (!ageType) return;

      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        const currentRoom = roomsPricing[roomIndex];

        // Calculer la position selon le type et compter les existants
        const existingOfSameType = currentRoom.additionalAgeTypes.filter(
          (aat) => {
            const at = availableAgeTypes.find((a) => a.id === aat.ageTypeId);
            return at?.baseType === ageType.baseType;
          }
        );

        let position = 1;
        if (ageType.baseType === "adulte") {
          position = currentRoom.adultsCount + existingOfSameType.length + 1;
        } else {
          position = existingOfSameType.length + 1;
        }

        const newAgeType = { ageTypeId, price: 0, position };
        const newAdditionalAgeTypes = [
          ...currentRoom.additionalAgeTypes,
          newAgeType,
        ];

        setValue(
          `roomsPricing.${roomIndex}.additionalAgeTypes`,
          newAdditionalAgeTypes
        );
      }
    },
    [roomsPricing, availableAgeTypes, setValue]
  );

  // Supprimer un type d'âge supplémentaire
  const removeAgeType = useCallback(
    (roomId: string, ageTypeIndex: number) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        const currentRoom = roomsPricing[roomIndex];
        const newAdditionalAgeTypes = [...currentRoom.additionalAgeTypes];
        newAdditionalAgeTypes.splice(ageTypeIndex, 1);

        setValue(
          `roomsPricing.${roomIndex}.additionalAgeTypes`,
          newAdditionalAgeTypes
        );
      }
    },
    [roomsPricing, setValue]
  );

  // Mettre à jour le prix d'un type d'âge supplémentaire
  const updateAgeTypePrice = useCallback(
    (roomId: string, ageTypeIndex: number, price: number) => {
      const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (roomIndex !== -1) {
        setValue(
          `roomsPricing.${roomIndex}.additionalAgeTypes.${ageTypeIndex}.price`,
          price
        );
      }
    },
    [roomsPricing, setValue]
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

  // Obtenir le label pour un type d'âge avec position
  const getAgeTypeLabel = useCallback((ageType: AgeType, position: number) => {
    if (ageType.baseType === "adulte") {
      return `Adulte ${position}`;
    }
    return `${ageType.label} ${position}`;
  }, []);

  // Sauvegarder (avec validation RHF)
  // const savePricing = useCallback(() => {
  //   return handleSubmit(async (data: RoomPricingFormData) => {
  //     console.log("data", data);
  //     try {
  //       console.log("Sauvegarde du pricing:", data);
  //       // TODO: Implémenter l'API call
  //       alert("Pricing sauvegardé avec succès !");
  //     } catch (error) {
  //       console.error("Erreur lors de la sauvegarde:", error);
  //       alert("Erreur lors de la sauvegarde");
  //     }
  //   })();
  // }, [handleSubmit]);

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
    updateAdultsCount,
    updateAdultPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    removeRoom,
    getAgeTypeLabel,
    onSubmit,
    handleSubmit,
  };
};
