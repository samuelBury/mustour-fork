import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/use-toast";
import { AgeType } from "@prisma/client";
import useSWR from "swr";

// Fetcher pour SWR
const fetcher = (url: string) =>
  fetch(url).then(async (res) => {
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Erreur ${res.status}: ${errorText}`);
    }
    return res.json();
  });

interface UseHostingRestorationProps {
  ageTypes: AgeType[];
  periodId?: string;
  subPeriodId?: string;
}

interface MealData {
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

// Types de restauration disponibles
export const MEAL_OPTIONS = {
  breakfast: {
    value: "breakfast",
    label: "Petit-déjeuner",
    meals: ["petit-dejeuner"],
  },
  halfBoard: {
    value: "demi-pension",
    label: "Demi-pension",
    meals: ["petit-dejeuner", "dejeuner", "diner"],
  },
  fullBoard: {
    value: "pension-complete",
    label: "Pension complète",
    meals: ["petit-dejeuner", "dejeuner", "diner"],
  },
  allInclusive: {
    value: "all-inclusive",
    label: "All inclusive",
    meals: ["petit-dejeuner", "dejeuner", "diner", "all"],
  },
  special: {
    value: "special",
    label: "Repas spécial",
    meals: [],
  },
} as const;

interface RestorationLine {
  id: string;
  type: string;
  label: string;
  meals: Record<string, Record<string, MealData>>;
}

export function useHostingRestoration({
  ageTypes,
  periodId,
  subPeriodId,
}: UseHostingRestorationProps) {
  const [restorationLines, setRestorationLines] = useState<RestorationLine[]>(
    []
  );
  const [selectedMealOption, setSelectedMealOption] = useState<string>("");
  const [currentEditingType, setCurrentEditingType] = useState<string>("");
  const [currentEditingLineId, setCurrentEditingLineId] = useState<
    string | null
  >(null);
  const [currentMeals, setCurrentMeals] = useState<string[]>([]);
  const [customMealNames, setCustomMealNames] = useState<
    Record<string, string>
  >({});
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Form pour l'édition temporaire
  const methods = useForm<{
    tempData: Record<string, Record<string, MealData>>;
  }>({
    defaultValues: { tempData: {} },
  });

  const { register, watch, setValue, reset: resetTemp } = methods;

  // Récupération des données
  const url = subPeriodId
    ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
    : periodId
    ? `/api/meals?periodId=${periodId}`
    : null;

  const { data, error, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    onSuccess: (res) => {
      if (res.data?.restorationLines) {
        setRestorationLines(res.data.restorationLines);
      }
    },
  });

  const watchTempData = watch("tempData") || {};

  // Calculer les totaux en temps réel
  const currentTotals = currentMeals.reduce(
    (acc, meal) => {
      ageTypes.forEach((ageType) => {
        const mealData = watchTempData[ageType.id]?.[meal];
        if (mealData) {
          acc.buying += mealData.buyingPrice || 0;
          acc.selling += mealData.sellingPrice || 0;
        }
      });
      return acc;
    },
    { buying: 0, selling: 0 }
  );

  // Calculer les totaux généraux
  const grandTotals = restorationLines.reduce(
    (acc, line) => {
      Object.values(line.meals).forEach((ageTypeData) => {
        Object.values(ageTypeData).forEach((mealData) => {
          acc.buying += mealData.buyingPrice || 0;
          acc.selling += mealData.sellingPrice || 0;
        });
      });
      return acc;
    },
    { buying: 0, selling: 0 }
  );

  // Récupérer tous les repas déjà utilisés pour éviter les doublons
  const getUsedMealTypes = (): string[] => {
    const used = new Set<string>();
    restorationLines.forEach((line) => {
      // Ignorer la ligne en cours d'édition
      if (currentEditingLineId && line.id === currentEditingLineId) {
        return;
      }
      used.add(line.type);
    });
    return Array.from(used);
  };

  // Sélectionner un type de restauration
  const selectRestorationTypeForEdit = () => {
    if (!selectedMealOption) return;

    let meals: string[] = [];
    let editingType = selectedMealOption;

    if (selectedMealOption === "special") {
      const customMeal = prompt("Entrez le nom du repas spécial :");
      if (!customMeal) return;
      meals = [customMeal];
      editingType = `special-${customMeal}`;
    } else {
      const option = Object.values(MEAL_OPTIONS).find(
        (opt) => opt.value === selectedMealOption
      );
      if (option) {
        meals = [...option.meals];
      }
    }

    setCurrentEditingType(editingType);
    setCurrentMeals(meals);

    // Initialiser les données temporaires
    const tempData: Record<string, Record<string, MealData>> = {};
    ageTypes.forEach((ageType) => {
      tempData[ageType.id] = {};
      meals.forEach((meal) => {
        tempData[ageType.id][meal] = {
          included: true,
          buyingPrice: null,
          sellingPrice: null,
        };
      });
    });

    resetTemp({ tempData });
  };

  // Supprimer un repas individuel
  const removeCurrentMeal = (mealToRemove: string) => {
    const newMeals = currentMeals.filter((meal) => meal !== mealToRemove);
    setCurrentMeals(newMeals);

    ageTypes.forEach((ageType) => {
      setValue(`tempData.${ageType.id}.${mealToRemove}`, undefined);
    });
  };

  // Ajouter un repas à la configuration actuelle
  const addCustomMeal = () => {
    const standardMeals = [
      { key: "petit-dejeuner", label: "Petit-déjeuner" },
      { key: "dejeuner", label: "Déjeuner" },
      { key: "diner", label: "Dîner" },
      { key: "all", label: "All" },
    ];

    // Filtrer les repas standards qui ne sont pas déjà présents
    const availableStandardMeals = standardMeals.filter(
      (meal) => !currentMeals.includes(meal.key)
    );

    let options = "";
    let optionsList: { key: string; label: string; isCustom: boolean }[] = [];

    // Ajouter les repas standards disponibles
    availableStandardMeals.forEach((meal, index) => {
      options += `${index + 1}. ${meal.label}\n`;
      optionsList.push({ ...meal, isCustom: false });
    });

    // Ajouter l'option pour un repas personnalisé
    if (availableStandardMeals.length > 0) {
      options += `${availableStandardMeals.length + 1}. Repas personnalisé\n`;
      optionsList.push({
        key: "custom",
        label: "Repas personnalisé",
        isCustom: true,
      });
    } else {
      options += "1. Repas personnalisé\n";
      optionsList.push({
        key: "custom",
        label: "Repas personnalisé",
        isCustom: true,
      });
    }

    const choice = prompt(
      `Choisissez le type de repas à ajouter :\n${options}\nEntrez le numéro :`
    );
    if (!choice || !choice.trim()) return;

    const choiceIndex = parseInt(choice.trim()) - 1;
    if (choiceIndex < 0 || choiceIndex >= optionsList.length) {
      toast({
        title: "Erreur",
        description: "Choix invalide",
        variant: "destructive",
      });
      return;
    }

    const selectedOption = optionsList[choiceIndex];
    let mealKey: string;
    let mealLabel: string;

    if (selectedOption.isCustom) {
      // Repas personnalisé
      const customMealName = prompt("Entrez le nom du repas personnalisé :");
      if (!customMealName || !customMealName.trim()) return;

      mealKey = customMealName.toLowerCase().replace(/\s+/g, "-");
      mealLabel = customMealName.trim();
    } else {
      // Repas standard
      mealKey = selectedOption.key;
      mealLabel = selectedOption.label;
    }

    // Vérifier si le repas n'existe pas déjà
    if (currentMeals.includes(mealKey)) {
      toast({
        title: "Erreur",
        description: "Ce repas existe déjà dans la configuration",
        variant: "destructive",
      });
      return;
    }

    const newMeals = [...currentMeals, mealKey];
    setCurrentMeals(newMeals);

    // Sauvegarder le nom personnalisé seulement si c'est un repas personnalisé
    if (selectedOption.isCustom) {
      setCustomMealNames((prev) => ({
        ...prev,
        [mealKey]: mealLabel,
      }));
    }

    // Initialiser les données pour ce nouveau repas
    ageTypes.forEach((ageType) => {
      setValue(`tempData.${ageType.id}.${mealKey}`, {
        included: true,
        buyingPrice: null,
        sellingPrice: null,
      });
    });
  };

  // Éditer une ligne existante
  const editExistingLine = (lineId: string) => {
    const line = restorationLines.find((l) => l.id === lineId);
    if (!line) return;

    const option = Object.values(MEAL_OPTIONS).find(
      (opt) => opt.value === line.type
    );
    if (option) {
      setSelectedMealOption(option.value);
    } else {
      setSelectedMealOption("special");
    }

    setCurrentEditingType(line.type);
    setCurrentEditingLineId(lineId);
    setCurrentMeals(Object.keys(line.meals));

    // Détecter les repas personnalisés (repas qui ne sont pas dans mealLabels standards)
    const customNames: Record<string, string> = {};
    Object.keys(line.meals).forEach((mealName) => {
      const standardMealLabels = ["petit-dejeuner", "dejeuner", "diner", "all"];
      if (!standardMealLabels.includes(mealName)) {
        // C'est un repas personnalisé, utiliser la première lettre en majuscule comme nom d'affichage
        customNames[mealName] = mealName
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      }
    });
    setCustomMealNames(customNames);

    // Charger les données dans le formulaire
    const tempData: Record<string, Record<string, MealData>> = {};
    Object.entries(line.meals).forEach(([mealName, ageTypeData]) => {
      Object.entries(ageTypeData).forEach(([ageTypeId, mealData]) => {
        if (!tempData[ageTypeId]) {
          tempData[ageTypeId] = {};
        }
        tempData[ageTypeId][mealName] = mealData;
      });
    });

    resetTemp({ tempData });
  };

  // Valider la configuration
  const validateCurrentEdit = () => {
    if (!currentEditingType || currentMeals.length === 0) return;

    const option = Object.values(MEAL_OPTIONS).find(
      (opt) => opt.value === selectedMealOption
    );
    const label = option ? option.label : currentMeals[0];

    // Restructurer les données par repas
    const mealsByName: Record<string, Record<string, MealData>> = {};
    currentMeals.forEach((meal) => {
      mealsByName[meal] = {};
      ageTypes.forEach((ageType) => {
        const mealData = watchTempData[ageType.id]?.[meal];
        if (mealData) {
          mealsByName[meal][ageType.id] = mealData;
        }
      });
    });

    if (currentEditingLineId) {
      // Modifier
      setRestorationLines((prev) =>
        prev.map((line) =>
          line.id === currentEditingLineId
            ? { ...line, label, meals: mealsByName }
            : line
        )
      );
    } else {
      // Créer
      const newLine: RestorationLine = {
        id: Date.now().toString(),
        type: currentEditingType,
        label,
        meals: mealsByName,
      };
      setRestorationLines((prev) => [...prev, newLine]);
    }

    // Reset
    setCurrentEditingType("");
    setCurrentEditingLineId(null);
    setCurrentMeals([]);
    setCustomMealNames({});
    resetTemp({ tempData: {} });
  };

  // Supprimer une ligne
  const removeRestorationLine = (id: string) => {
    setRestorationLines((prev) => prev.filter((line) => line.id !== id));
  };

  // Annuler l'édition
  const cancelCurrentEdit = () => {
    setCurrentEditingType("");
    setCurrentEditingLineId(null);
    setCurrentMeals([]);
    setCustomMealNames({});
    setSelectedMealOption("");
    resetTemp({ tempData: {} });
  };

  // Sauvegarder
  const onSave = async () => {
    if (!periodId && !subPeriodId) {
      toast({
        title: "Erreur",
        description: "Paramètres manquants",
        variant: "destructive",
      });
      return;
    }

    const saveUrl = subPeriodId
      ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
      : `/api/meals?periodId=${periodId}`;

    try {
      setIsSaving(true);
      const response = await fetch(saveUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodId,
          subPeriodId,
          restorationLines,
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'enregistrement");
      }

      toast({
        title: "Succès",
        description: "Configuration sauvegardée",
      });

      mutate();
      setIsEditing(false);
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur inconnue",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return {
    restorationLines,
    selectedMealOption,
    currentEditingType,
    currentEditingLineId,
    currentMeals,
    customMealNames,
    currentTotals,
    grandTotals,
    isEditing,
    methods,
    register,
    isSaving,
    getUsedMealTypes,
    selectRestorationTypeForEdit,
    editExistingLine,
    removeCurrentMeal,
    addCustomMeal,
    validateCurrentEdit,
    removeRestorationLine,
    cancelCurrentEdit,
    onSave,
    setIsEditing,
    setSelectedMealOption,
    isLoading: !data && !error && periodId !== undefined,
    error,
  };
}
