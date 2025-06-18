import { useState, useEffect } from "react";
import { UseFormSetValue, UseFormGetValues, FieldPath } from "react-hook-form";
import { SeatBaggage } from "@/types/seatPurchase";

export interface BaggagePolicyLine {
  id: string;
  baggageType: string;
  handLuggageIcon?: string;
  handLuggage: {
    weight: number;
    isIncluded: boolean;
    price: number;
    info?: string;
  };
  holdLuggage: {
    weight: number;
    isIncluded: boolean;
    price: number;
    info?: string;
  };
  otherBaggage?: {
    weight: number;
    price: number;
    info?: string;
  };
}

export const baggageTypeOptions = [
  { value: "standard", label: "Standard" },
  { value: "premium", label: "Premium" },
  { value: "business", label: "Business" },
];

export const otherBaggageOptions = [
  { value: "sport", label: "Matériel sportif" },
  { value: "musical", label: "Matériel de Musique" },
  { value: "special", label: "Équipement spécial" },
];

export const handLuggageIconOptions = [
  {
    value: "handLuggage",
    label: "Valise à main",
    icon: "/svgs/icons/handLuggage.svg",
  },
  { value: "backpack", label: "Sac à dos", icon: "/svgs/icons/backpack.svg" },
];

interface UseBaggagePolicyProps<T extends Record<string, unknown>> {
  setValue: UseFormSetValue<T>;
  getValues: UseFormGetValues<T>;
  baggageFieldPath: FieldPath<T>;
  onClose: () => void;
}

export const useBaggagePolicy = <T extends Record<string, unknown>>({
  setValue,
  getValues,
  baggageFieldPath,
  onClose,
}: UseBaggagePolicyProps<T>) => {
  const [standardLines, setStandardLines] = useState<BaggagePolicyLine[]>([]);

  const [otherLines, setOtherLines] = useState<BaggagePolicyLine[]>([]);

  const [editMode, setEditMode] = useState<Record<string, boolean>>({});

  // Fonction pour convertir les SeatBaggage existants en BaggagePolicyLine
  const convertSeatBaggagesToLines = (baggages: SeatBaggage[]) => {
    const standardLinesTemp: BaggagePolicyLine[] = [];
    const otherLinesTemp: BaggagePolicyLine[] = [];

    // Grouper les bagages par paires handLuggage/holdLuggage
    const baggageGroups = new Map<
      string,
      { handLuggage?: SeatBaggage; holdLuggage?: SeatBaggage }
    >();
    const customBaggages: SeatBaggage[] = [];

    baggages.forEach((baggage) => {
      if (
        baggage.baggageType === "handLuggage" ||
        baggage.baggageType === "holdLuggage"
      ) {
        const groupKey = baggage.handLuggageIcon;

        if (!baggageGroups.has(groupKey)) {
          baggageGroups.set(groupKey, {});
        }

        const group = baggageGroups.get(groupKey)!;
        group[baggage.baggageType] = baggage;
      } else if (baggage.baggageType === "custom") {
        customBaggages.push(baggage);
      }
    });

    // Créer les lignes standard
    baggageGroups.forEach((group, key) => {
      const line: BaggagePolicyLine = {
        id: `standard-${key}-${Date.now()}-${Math.random()}`,
        baggageType: "standard",
        handLuggageIcon: key,
        handLuggage: {
          weight: group.handLuggage?.weight || 0,
          isIncluded: group.handLuggage?.isIncluded || false,
          price: group.handLuggage?.price || 0,
          info: group.handLuggage?.info || "",
        },
        holdLuggage: {
          weight: group.holdLuggage?.weight || 0,
          isIncluded: group.holdLuggage?.isIncluded || false,
          price: group.holdLuggage?.price || 0,
          info: group.holdLuggage?.info || "",
        },
      };
      standardLinesTemp.push(line);
    });

    // Créer les lignes pour les bagages personnalisés
    customBaggages.forEach((baggage) => {
      const customType = baggage.customType || "sport";
      const otherType =
        otherBaggageOptions.find((opt) => opt.label === customType)?.value ||
        "sport";

      const line: BaggagePolicyLine = {
        id: `other-${Date.now()}-${Math.random()}`,
        baggageType: otherType,
        handLuggageIcon: baggage.handLuggageIcon,
        handLuggage: { weight: 0, isIncluded: false, price: 0, info: "" },
        holdLuggage: { weight: 0, isIncluded: false, price: 0, info: "" },
        otherBaggage: {
          weight: baggage.weight,
          price: baggage.price,
          info: baggage.info || "",
        },
      };
      otherLinesTemp.push(line);
    });

    setStandardLines(standardLinesTemp);
    setOtherLines(otherLinesTemp);
  };

  // Charger les données existantes au montage du composant
  useEffect(() => {
    const existingBaggages = getValues(baggageFieldPath) as
      | SeatBaggage[]
      | undefined;
    console.log("Chargement des bagages existants:", existingBaggages);

    if (existingBaggages && existingBaggages.length > 0) {
      convertSeatBaggagesToLines(existingBaggages);
    }
  }, [getValues, baggageFieldPath]);

  const convertToSeatBaggages = (): SeatBaggage[] => {
    const baggages: SeatBaggage[] = [];

    standardLines.forEach((line) => {
      if (line.handLuggage.weight > 0) {
        baggages.push({
          baggageType: "handLuggage",
          weight: line.handLuggage.weight,
          isIncluded: line.handLuggage.isIncluded,
          price: line.handLuggage.isIncluded ? 0 : line.handLuggage.price,
          handLuggageIcon: line.handLuggageIcon,
          info: line.handLuggage.info,
        });
      }
      if (line.holdLuggage.weight > 0) {
        baggages.push({
          baggageType: "holdLuggage",
          weight: line.holdLuggage.weight,
          isIncluded: line.holdLuggage.isIncluded,
          price: line.holdLuggage.isIncluded ? 0 : line.holdLuggage.price,
          handLuggageIcon: line.handLuggageIcon,
          info: line.holdLuggage.info,
        });
      }
    });

    otherLines.forEach((line) => {
      if (line.otherBaggage && line.otherBaggage.weight > 0) {
        baggages.push({
          baggageType: "custom",
          weight: line.otherBaggage.weight,
          isIncluded: false,
          price: line.otherBaggage.price,
          handLuggageIcon: line.handLuggageIcon,
          customType: otherBaggageOptions.find(
            (opt) => opt.value === line.baggageType
          )?.label,
          info: line.otherBaggage.info,
        });
      }
    });

    return baggages;
  };

  const handleSave = () => {
    const baggages = convertToSeatBaggages();
    setValue(baggageFieldPath, baggages as any);
    onClose();
  };

  const addStandardLine = () => {
    const newLine: BaggagePolicyLine = {
      id: Date.now().toString(),
      baggageType: "standard",
      handLuggageIcon: "handLuggage", // Par défaut handLuggage
      handLuggage: { weight: 10, isIncluded: true, price: 0, info: "" },
      holdLuggage: { weight: 20, isIncluded: true, price: 0, info: "" },
    };
    setStandardLines([...standardLines, newLine]);
  };

  const addOtherLine = () => {
    const newLine: BaggagePolicyLine = {
      id: `other${Date.now()}`,
      baggageType: "sport",
      handLuggageIcon: "handLuggage", // Par défaut handLuggage
      otherBaggage: { weight: 20, price: 50, info: "" },
      handLuggage: { weight: 0, isIncluded: false, price: 0, info: "" },
      holdLuggage: { weight: 0, isIncluded: false, price: 0, info: "" },
    };
    setOtherLines([...otherLines, newLine]);
  };

  const removeLine = (id: string, isOther: boolean = false) => {
    if (isOther) {
      setOtherLines(otherLines.filter((line) => line.id !== id));
    } else {
      setStandardLines(standardLines.filter((line) => line.id !== id));
    }
  };

  const toggleEditMode = (id: string) => {
    setEditMode((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateStandardLine = (
    index: number,
    updates: Partial<BaggagePolicyLine>
  ) => {
    const lines = [...standardLines];
    lines[index] = { ...lines[index], ...updates };
    setStandardLines(lines);
  };

  const updateOtherLine = (
    index: number,
    updates: Partial<BaggagePolicyLine>
  ) => {
    const lines = [...otherLines];
    lines[index] = { ...lines[index], ...updates };
    setOtherLines(lines);
  };

  const updateWeight = (
    lineId: string,
    type: "handLuggage" | "holdLuggage" | "otherBaggage",
    increment: number,
    isOther: boolean = false
  ) => {
    if (isOther) {
      const index = otherLines.findIndex((line) => line.id === lineId);
      if (index !== -1 && type === "otherBaggage") {
        const lines = [...otherLines];
        lines[index].otherBaggage!.weight = Math.max(
          0,
          lines[index].otherBaggage!.weight + increment
        );
        setOtherLines(lines);
      }
    } else {
      const index = standardLines.findIndex((line) => line.id === lineId);
      if (index !== -1) {
        const lines = [...standardLines];
        if (type === "handLuggage" || type === "holdLuggage") {
          lines[index][type].weight = Math.max(
            0,
            lines[index][type].weight + increment
          );
        }
        setStandardLines(lines);
      }
    }
  };

  const toggleIncluded = (
    lineId: string,
    type: "handLuggage" | "holdLuggage"
  ) => {
    const index = standardLines.findIndex((line) => line.id === lineId);
    if (index !== -1) {
      const lines = [...standardLines];
      lines[index][type].isIncluded = !lines[index][type].isIncluded;
      setStandardLines(lines);
    }
  };

  const updateInfo = (
    lineId: string,
    type: "handLuggage" | "holdLuggage",
    info: string
  ) => {
    const index = standardLines.findIndex((line) => line.id === lineId);
    if (index !== -1) {
      const lines = [...standardLines];
      lines[index][type].info = info;
      setStandardLines(lines);
    }
  };

  const updateOtherBaggageInfo = (lineId: string, info: string) => {
    const index = otherLines.findIndex((line) => line.id === lineId);
    if (index !== -1) {
      const lines = [...otherLines];
      if (lines[index].otherBaggage) {
        lines[index].otherBaggage!.info = info;
        setOtherLines(lines);
      }
    }
  };

  const updateHandLuggageIcon = (lineId: string, iconValue: string) => {
    const standardIndex = standardLines.findIndex((line) => line.id === lineId);
    if (standardIndex !== -1) {
      const lines = [...standardLines];
      lines[standardIndex].handLuggageIcon = iconValue;
      setStandardLines(lines);
      return;
    }

    const otherIndex = otherLines.findIndex((line) => line.id === lineId);
    if (otherIndex !== -1) {
      const lines = [...otherLines];
      lines[otherIndex].handLuggageIcon = iconValue;
      setOtherLines(lines);
    }
  };

  return {
    standardLines,
    otherLines,
    editMode,
    handleSave,
    addStandardLine,
    addOtherLine,
    removeLine,
    toggleEditMode,
    updateStandardLine,
    updateOtherLine,
    updateWeight,
    toggleIncluded,
    updateInfo,
    updateOtherBaggageInfo,
    updateHandLuggageIcon,
  };
};
