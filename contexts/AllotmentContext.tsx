"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import useSWR from "swr";
import { AllotmentData, RoomType } from "@/types/hostingPricing";
import { isDateInInterval } from "@/utils/date";
import { fetcher } from "@/utils/request";

interface AllotmentContextType {
  allotments: AllotmentData[];
  isLoading: boolean;
  isSaving: boolean;
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  periodName?: string;
  availableRooms: Array<{
    id: string;
    name: string;
    totalRooms: number;
    adults?: number;
    children?: number;
    infants?: number;
    photo?: string;
  }>;
  getAvailableRoomCount: (
    room: RoomType,
    startDate: Date,
    endDate: Date
  ) => number;
  periodStartDate?: Date;
  periodEndDate?: Date;
  getFieldError?: (fieldPath: string) => string | undefined;
  handleAddAllotment: () => void;
  handleRemoveAllotment: (index: number) => void;
  handleUpdateAllotment: (
    allotmentIndex: number,
    field: keyof AllotmentData,
    value: any
  ) => void;
  handleAddSubPeriod: (allotmentIndex: number) => void;
  handleRemoveSubPeriod: (
    allotmentIndex: number,
    subPeriodIndex: number
  ) => void;
  handleUpdateSubPeriod: (
    allotmentIndex: number,
    subPeriodIndex: number,
    field: string,
    value: any
  ) => void;
  handleUpdateRoom: (
    allotmentIndex: number,
    subPeriodIndex: number,
    roomIndex: number,
    field: "quantity" | "price",
    value: number
  ) => void;
  handleUpdateSubPeriodRoomSelection: (
    allotmentIndex: number,
    subPeriodIndex: number,
    selectedRoomIds: string[]
  ) => void;
  handleUpdateRoomPricing?: (
    allotmentIndex: number,
    subPeriodIndex: number,
    roomsPricing: Array<{
      roomId: string;
      basePrice: number;
      minimumPrice: number;
      ageTypePrices: Array<{
        ageTypeId: string;
        price: number;
        position: number;
      }>;
    }>
  ) => void;
  handleSave: () => Promise<void>;
}

const AllotmentContext = createContext<AllotmentContextType | undefined>(
  undefined
);

interface AllotmentProviderProps {
  children: React.ReactNode;
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  periodName?: string;
  availableRooms: Array<{
    id: string;
    name: string;
    totalRooms: number;
  }>;
  periodStartDate?: Date;
  periodEndDate?: Date;
  getFieldError?: (fieldPath: string) => string | undefined;
  getAvailableRoomCount: (
    room: RoomType,
    startDate: Date,
    endDate: Date
  ) => number;
  onSave: (allotments: AllotmentData[]) => Promise<void>;
}

export const AllotmentProvider: React.FC<AllotmentProviderProps> = ({
  children,
  hostingId,
  periodId,
  subPeriodId,
  periodName,
  availableRooms,
  periodStartDate,
  periodEndDate,
  getFieldError,
  getAvailableRoomCount,
  onSave,
}) => {
  const [isSaving, setIsSaving] = useState(false);

  // Construire l'URL pour SWR
  const queryParams = new URLSearchParams({
    hostingId,
    ...(periodId && { periodId }),
    ...(subPeriodId && { subPeriodId }),
  });

  const shouldFetch = hostingId && (periodId || subPeriodId);

  // Utiliser SWR pour récupérer les allotments existants
  const { data, isLoading, mutate } = useSWR(
    shouldFetch ? `/api/allotments?${queryParams}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );

  const allotments = data?.data || [];

  // État local pour les modifications
  const [localAllotments, setLocalAllotments] = useState<AllotmentData[]>([]);

  // Synchroniser localAllotments avec les données SWR
  useEffect(() => {
    if (allotments.length > 0 && localAllotments.length === 0) {
      setLocalAllotments([...allotments]);
    }
  }, [allotments, localAllotments.length]);

  const createNewAllotment = useCallback((): AllotmentData => {
    return {
      companyName: "",
      subPeriods: [
        {
          startDate: periodStartDate || new Date(),
          endDate: periodEndDate || new Date(),
          selectedRoomIds: [],
          rooms: [],
        },
      ],
    };
  }, [periodStartDate, periodEndDate]);

  const handleAddAllotment = useCallback(() => {
    const newAllotment = createNewAllotment();
    setLocalAllotments((prev) => [...prev, newAllotment]);
  }, [createNewAllotment]);

  const handleRemoveAllotment = useCallback((index: number) => {
    setLocalAllotments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleUpdateAllotment = useCallback(
    (allotmentIndex: number, field: keyof AllotmentData, value: string) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];

        // Vérifier que l'allotment existe
        if (!updated[allotmentIndex]) {
          console.error("Allotment not found at index:", allotmentIndex);
          return prev;
        }

        updated[allotmentIndex] = {
          ...updated[allotmentIndex],
          [field]: value,
        };
        return updated;
      });
    },
    []
  );

  const handleAddSubPeriod = useCallback(
    (allotmentIndex: number) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];
        if (!updated[allotmentIndex]) {
          return prev;
        }
        updated[allotmentIndex] = {
          ...updated[allotmentIndex],
          subPeriods: [
            ...updated[allotmentIndex].subPeriods,
            {
              startDate: periodStartDate || new Date(),
              endDate: periodEndDate || new Date(),
              selectedRoomIds: [],
              rooms: [],
            },
          ],
        };
        return updated;
      });
    },
    [periodStartDate, periodEndDate]
  );

  const handleRemoveSubPeriod = useCallback(
    (allotmentIndex: number, subPeriodIndex: number) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];
        updated[allotmentIndex].subPeriods = updated[
          allotmentIndex
        ].subPeriods.filter((_, i) => i !== subPeriodIndex);
        return updated;
      });
    },
    []
  );

  const validateAndUpdateSubPeriodDate = useCallback(
    (dateValue: Date): boolean => {
      if (periodStartDate && periodEndDate) {
        return isDateInInterval(dateValue, {
          start: periodStartDate,
          end: periodEndDate,
        });
      }
      return true;
    },
    [periodStartDate, periodEndDate]
  );

  const handleUpdateSubPeriod = useCallback(
    (
      allotmentIndex: number,
      subPeriodIndex: number,
      field: string,
      value: any
    ) => {
      if (field === "startDate" || field === "endDate") {
        const dateValue = new Date(value);
        const isValid = validateAndUpdateSubPeriodDate(dateValue);

        if (!isValid) {
          // Ne plus faire d'alert, laisser la validation Zod gérer ça
          return;
        }

        setLocalAllotments((prev) => {
          const updated = [...prev];
          updated[allotmentIndex].subPeriods[subPeriodIndex][field] = dateValue;
          return updated;
        });
      }
    },
    [validateAndUpdateSubPeriodDate]
  );

  const handleUpdateRoom = useCallback(
    (
      allotmentIndex: number,
      subPeriodIndex: number,
      roomIndex: number,
      field: "quantity" | "price",
      value: number
    ) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];

        // Vérifier que l'allotment existe
        if (!updated[allotmentIndex]) {
          console.error("Allotment not found at index:", allotmentIndex);
          return prev;
        }

        // Vérifier que la sous-période existe
        if (!updated[allotmentIndex].subPeriods[subPeriodIndex]) {
          console.error("SubPeriod not found at index:", subPeriodIndex);
          return prev;
        }

        // Vérifier que la chambre existe
        if (
          !updated[allotmentIndex].subPeriods[subPeriodIndex].rooms[roomIndex]
        ) {
          console.error("Room not found at index:", roomIndex);
          return prev;
        }

        // Mettre à jour la valeur directement, laisser la validation Zod gérer les erreurs
        updated[allotmentIndex].subPeriods[subPeriodIndex].rooms[roomIndex][
          field
        ] = value;
        return updated;
      });
    },
    []
  );

  const handleUpdateSubPeriodRoomSelection = useCallback(
    (
      allotmentIndex: number,
      subPeriodIndex: number,
      selectedRoomIds: string[]
    ) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];

        // Vérifier que l'allotment existe
        if (!updated[allotmentIndex]) {
          console.error("Allotment not found at index:", allotmentIndex);
          return prev;
        }

        // Vérifier que la sous-période existe
        if (!updated[allotmentIndex].subPeriods[subPeriodIndex]) {
          console.error("SubPeriod not found at index:", subPeriodIndex);
          return prev;
        }

        const subPeriod = updated[allotmentIndex].subPeriods[subPeriodIndex];

        // Mettre à jour la sélection
        subPeriod.selectedRoomIds = selectedRoomIds;

        // Filtrer les chambres pour ne garder que celles sélectionnées
        subPeriod.rooms = subPeriod.rooms.filter((room) =>
          selectedRoomIds.includes(room.roomTypeId)
        );

        // Ajouter les nouvelles chambres sélectionnées
        const existingRoomIds = subPeriod.rooms.map((room) => room.roomTypeId);
        const newRoomIds = selectedRoomIds.filter(
          (id) => !existingRoomIds.includes(id)
        );

        newRoomIds.forEach((roomId) => {
          subPeriod.rooms.push({
            roomTypeId: roomId,
            quantity: 0,
            price: 0,
            basePrice: 0,
            minimumPrice: 0,
            // ageTypePrices: [],
          });
        });

        return updated;
      });
    },
    []
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const finalAllotments =
        localAllotments.length > 0 ? localAllotments : allotments;
      await onSave(finalAllotments);
      // Rafraîchir les données depuis l'API après sauvegarde
      // await mutate();
      // setLocalAllotments([]);
    } finally {
      setIsSaving(false);
    }
  }, [localAllotments, allotments, onSave, mutate]);

  const handleUpdateRoomPricing = useCallback(
    (
      allotmentIndex: number,
      subPeriodIndex: number,
      roomsPricing: Array<{
        roomId: string;
        basePrice: number;
        minimumPrice: number;
        ageTypePrices: Array<{
          ageTypeId: string;
          price: number;
          position: number;
        }>;
      }>
    ) => {
      setLocalAllotments((prev) => {
        const updated = [...prev];
        const subPeriod = updated[allotmentIndex].subPeriods[subPeriodIndex];

        // Mettre à jour les prix pour chaque chambre
        roomsPricing.forEach((pricing) => {
          const roomIndex = subPeriod.rooms.findIndex(
            (r) => r.roomTypeId === pricing.roomId
          );

          if (roomIndex !== -1) {
            subPeriod.rooms[roomIndex] = {
              ...subPeriod.rooms[roomIndex],
              basePrice: pricing.basePrice,
              minimumPrice: pricing.minimumPrice,
              ageTypePrices: pricing.ageTypePrices,
              price: pricing.basePrice,
            };
          }
        });

        return updated;
      });
    },
    []
  );

  const value = {
    allotments: localAllotments.length > 0 ? localAllotments : allotments,
    isLoading,
    isSaving,
    hostingId,
    periodId,
    subPeriodId,
    periodName,
    availableRooms,
    periodStartDate,
    periodEndDate,
    getFieldError,
    getAvailableRoomCount,
    handleAddAllotment,
    handleRemoveAllotment,
    handleUpdateAllotment,
    handleAddSubPeriod,
    handleRemoveSubPeriod,
    handleUpdateSubPeriod,
    handleUpdateRoom,
    handleUpdateSubPeriodRoomSelection,
    handleUpdateRoomPricing,
    handleSave,
  };

  return (
    <AllotmentContext.Provider value={value}>
      {children}
    </AllotmentContext.Provider>
  );
};

export const useAllotmentContext = () => {
  const context = useContext(AllotmentContext);
  if (context === undefined) {
    throw new Error(
      "useAllotmentContext must be used within an AllotmentProvider"
    );
  }
  return context;
};
