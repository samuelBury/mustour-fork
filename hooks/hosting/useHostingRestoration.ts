import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/use-toast";
import { AgeType } from "@prisma/client";
import { MEAL_OPTIONS, MealData } from "@/types/restoration";
import { useHostingRestorationData } from "./restauration/useHostingRestorationData";
import { useRestorationReducer } from "./restauration/useRestorationReducer";
import { useMealModal } from "./restauration/useMealModal";
import { useRestorationCalculations } from "./restauration/useRestorationCalculations";
import { RestorationService } from "@/services/hosting/restoration.service";

interface UseHostingRestorationProps {
  ageTypes: AgeType[];
  periodId?: string;
  subPeriodId?: string;
}

export function useHostingRestoration({
  ageTypes,
  periodId,
  subPeriodId,
}: UseHostingRestorationProps) {
  const [isEditing, setIsEditing] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Hooks modulaires
  const { restorationLines, isLoading, error, mutate } =
    useHostingRestorationData({
      periodId,
      subPeriodId,
    });

  const { state, dispatch } = useRestorationReducer(restorationLines);
  const modalProps = useMealModal();

  const methods = useForm<{
    tempData: Record<string, Record<string, MealData>>;
  }>({
    defaultValues: { tempData: {} },
  });

  const { register, watch, setValue, reset: resetTemp } = methods;
  const watchTempData = watch("tempData") || {};

  // Calculs
  const calculations = useRestorationCalculations({
    restorationLines: state.restorationLines,
    currentMeals: state.currentMeals,
    tempData: watchTempData,
    ageTypes,
  });

  // Synchroniser les données chargées
  useEffect(() => {
    if (restorationLines.length > 0) {
      dispatch({ type: "SET_RESTORATION_LINES", payload: restorationLines });
    }
  }, [restorationLines, dispatch]);

  // Actions
  const selectRestorationTypeForEdit = () => {
    if (!state.selectedMealOption) return;

    let meals: string[] = [];
    let editingType = state.selectedMealOption;

    if (state.selectedMealOption === "special") {
      const customMeal = prompt("Entrez le nom du repas spécial :");
      if (!customMeal) return;
      meals = [customMeal];
      editingType = `special-${customMeal}`;
    } else {
      const option = Object.values(MEAL_OPTIONS).find(
        (opt) => opt.value === state.selectedMealOption
      );
      if (option) {
        meals = [...option.meals];
      }
    }

    dispatch({ type: "SET_CURRENT_EDITING_TYPE", payload: editingType });
    dispatch({ type: "SET_CURRENT_MEALS", payload: meals });

    const tempData = RestorationService.initializeTempData(ageTypes, meals);
    resetTemp({ tempData });
  };

  const editExistingLine = (lineId: string) => {
    const line = state.restorationLines.find((l) => l.id === lineId);
    if (!line) return;

    const option = Object.values(MEAL_OPTIONS).find(
      (opt) => opt.value === line.type
    );

    dispatch({
      type: "SET_SELECTED_MEAL_OPTION",
      payload: option ? option.value : "special",
    });
    dispatch({ type: "SET_CURRENT_EDITING_TYPE", payload: line.type });
    dispatch({ type: "SET_CURRENT_EDITING_LINE_ID", payload: lineId });
    dispatch({ type: "SET_CURRENT_MEALS", payload: Object.keys(line.meals) });

    const customNames = RestorationService.detectCustomMealNames(line.meals);
    dispatch({ type: "SET_CUSTOM_MEAL_NAMES", payload: customNames });

    const tempData = RestorationService.loadLineDataIntoTemp(line);
    resetTemp({ tempData });
  };

  const handleStandardMealSelection = (mealKey: string, mealLabel: string) => {
    if (state.currentMeals.includes(mealKey)) {
      toast({
        title: "Erreur",
        description: "Ce repas existe déjà dans la configuration",
        variant: "destructive",
      });
      return;
    }

    dispatch({
      type: "SET_CURRENT_MEALS",
      payload: [...state.currentMeals, mealKey],
    });

    ageTypes.forEach((ageType) => {
      setValue(`tempData.${ageType.id}.${mealKey}`, {
        included: true,
        buyingPrice: null,
        sellingPrice: null,
      });
    });

    modalProps.closeMealModal();
  };

  const handleCustomMealSubmit = () => {
    const validated = modalProps.validateCustomMealName();
    if (!validated) return;

    const { mealKey, mealLabel } = validated;

    if (state.currentMeals.includes(mealKey)) {
      toast({
        title: "Erreur",
        description: "Ce repas existe déjà dans la configuration",
        variant: "destructive",
      });
      return;
    }

    dispatch({
      type: "SET_CURRENT_MEALS",
      payload: [...state.currentMeals, mealKey],
    });
    dispatch({
      type: "ADD_CUSTOM_MEAL_NAME",
      payload: { key: mealKey, name: mealLabel },
    });

    ageTypes.forEach((ageType) => {
      setValue(`tempData.${ageType.id}.${mealKey}`, {
        included: true,
        buyingPrice: null,
        sellingPrice: null,
      });
    });

    modalProps.closeMealModal();
  };

  const removeCurrentMeal = (mealToRemove: string) => {
    dispatch({ type: "REMOVE_CURRENT_MEAL", payload: mealToRemove });
    ageTypes.forEach((ageType) => {
      setValue(`tempData.${ageType.id}.${mealToRemove}`, undefined);
    });
  };

  const validateCurrentEdit = () => {
    if (!state.currentEditingType || state.currentMeals.length === 0) return;

    const label = RestorationService.getMealOptionLabel(
      state.selectedMealOption,
      state.currentMeals
    );

    const meals = RestorationService.restructureTempDataByMeals(
      state.currentMeals,
      watchTempData,
      ageTypes
    );

    if (state.currentEditingLineId) {
      const updatedLine = RestorationService.createRestorationLine(
        state.currentEditingLineId,
        state.currentEditingType,
        label,
        meals
      );
      dispatch({
        type: "UPDATE_RESTORATION_LINE",
        payload: { id: state.currentEditingLineId, line: updatedLine },
      });
    } else {
      const newLine = RestorationService.createRestorationLine(
        Date.now().toString(),
        state.currentEditingType,
        label,
        meals
      );
      dispatch({ type: "ADD_RESTORATION_LINE", payload: newLine });
    }

    dispatch({ type: "RESET_EDITING" });
    resetTemp({ tempData: {} });
  };

  const cancelCurrentEdit = () => {
    dispatch({ type: "RESET_EDITING" });
    resetTemp({ tempData: {} });
  };

  const removeRestorationLine = (id: string) => {
    dispatch({ type: "REMOVE_RESTORATION_LINE", payload: id });
  };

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
      await RestorationService.saveRestoration(
        saveUrl,
        periodId,
        subPeriodId,
        state.restorationLines
      );

      toast({
        title: "Succès",
        description: "Configuration sauvegardée",
      });

      mutate();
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
    // État
    restorationLines: state.restorationLines,
    selectedMealOption: state.selectedMealOption,
    currentEditingType: state.currentEditingType,
    currentEditingLineId: state.currentEditingLineId,
    currentMeals: state.currentMeals,
    customMealNames: state.customMealNames,
    ...calculations,
    isEditing,
    isSaving,
    isLoading,
    error,
    methods,
    register,

    // Modal
    ...modalProps,

    // Actions
    setSelectedMealOption: (value: string) =>
      dispatch({ type: "SET_SELECTED_MEAL_OPTION", payload: value }),
    setIsEditing,
    getUsedMealTypes: () =>
      RestorationService.getUsedMealTypes(
        state.restorationLines,
        state.currentEditingLineId
      ),
    getAvailableStandardMeals: () =>
      RestorationService.getAvailableStandardMeals(state.currentMeals),
    selectRestorationTypeForEdit,
    editExistingLine,
    removeCurrentMeal,
    addCustomMeal: modalProps.openMealModal,
    handleStandardMealSelection,
    handleCustomMealSubmit,
    validateCurrentEdit,
    cancelCurrentEdit,
    removeRestorationLine,
    onSave,
  };
}
