import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/use-toast";
import { AgeType } from "@prisma/client";
import useSWR from "swr";
import { RestorationFormData, MealData } from "@/types/hostingRestoration";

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
}

export function useHostingRestoration({
  ageTypes,
  periodId,
}: UseHostingRestorationProps) {
  const [columns, setColumns] = useState<string[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<string>("");
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [summary, setSummary] = useState<string>("");
  const [halfBoardOptions, setHalfBoardOptions] = useState<string[]>([
    "dîner",
    "petit-déjeuner",
  ]);

  // Utiliser SWR pour récupérer les données de restauration si un periodId est fourni
  const { data, error, mutate } = useSWR(
    periodId ? `/api/meals?periodId=${periodId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  // Utiliser SWR pour récupérer les types de repas
  const { data: mealTypesData } = useSWR<{
    success: boolean;
    data: Array<{ id: string; name: string }>;
  }>("/api/meals/types", fetcher, {
    revalidateOnFocus: false,
  });

  const mealTypes = mealTypesData?.data || [];

  // Configurer react-hook-form
  const methods = useForm<RestorationFormData>({
    defaultValues: { data: {}, halfBoardVariant: "" },
  });

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = methods;

  const watchData = watch("data") || {};
  const watchHalfBoardVariant = watch("halfBoardVariant");

  useEffect(() => {
    if (
      data?.data?.formattedData &&
      Object.keys(data.data.formattedData).length > 0
    ) {
      setValue("data", data.data.formattedData);

      // Définir la variante demi-pension si elle existe
      if (data.data.halfBoardVariant) {
        setValue("halfBoardVariant", data.data.halfBoardVariant);
      }

      // Mettre à jour les colonnes
      const firstAgeTypeId = Object.keys(data.data.formattedData)[0];
      if (firstAgeTypeId) {
        setColumns(Object.keys(data.data.formattedData[firstAgeTypeId]));
      }

      // Générer le résumé
      generateSummary(data.data.formattedData);
    }
  }, [data, setValue]);

  useEffect(() => {
    if (error) {
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les données de restauration",
        variant: "destructive",
      });
    }
  }, [error]);

  // Fonction pour générer un résumé
  const generateSummary = (data: Record<string, Record<string, MealData>>) => {
    if (!data || Object.keys(data).length === 0) {
      setSummary("Aucune donnée de restauration configurée.");
      return;
    }

    // Simplifier le résumé pour qu'il contienne juste le nombre de types de repas
    const mealTypes = new Set<string>();
    Object.values(data).forEach((ageMeals) => {
      Object.keys(ageMeals).forEach((meal) => mealTypes.add(meal));
    });

    setSummary(`${mealTypes.size} type(s) de repas configurés.`);
  };

  // Ajouter un type de repas à la configuration
  const addMeal = () => {
    if (!selectedMeal || columns.includes(selectedMeal)) return;

    const newColumns = [...columns, selectedMeal];
    setColumns(newColumns);

    // Initialiser les valeurs pour chaque type d'âge
    ageTypes.forEach((ageType) => {
      setValue(`data.${ageType.id}.${selectedMeal}`, {
        included: false,
        buyingPrice: null,
        sellingPrice: null,
      });
    });

    setSelectedMeal("");
  };

  // Supprimer un type de repas
  const removeMeal = (mealType: string) => {
    const newColumns = columns.filter((col) => col !== mealType);
    setColumns(newColumns);

    // Supprimer les valeurs pour chaque type d'âge
    ageTypes.forEach((ageType) => {
      const currentData = { ...watchData[ageType.id] };
      if (currentData && mealType in currentData) {
        delete currentData[mealType];
        setValue(`data.${ageType.id}`, currentData);
      }
    });
  };

  // Créer un nouveau type de repas
  const createMealType = async (name: string) => {
    try {
      const response = await fetch("/api/meals/types", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de la création");
      }

      const result = await response.json();
      toast({
        title: "Succès",
        description: `Type de repas "${name}" créé`,
      });

      return result.data;
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur inconnue",
        variant: "destructive",
      });
      return null;
    }
  };

  const onSave = async (formData: RestorationFormData) => {
    if (!periodId) {
      toast({
        title: "Erreur",
        description: "ID de période manquant",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch("/api/meals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          periodId,
          formData: formData.data,
          halfBoardVariant: formData.halfBoardVariant,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de l'enregistrement");
      }

      const result = await response.json();

      const { data } = result || {};

      const { stats } = data || {};
      const { saved, deleted } = stats || {};

      toast({
        title: "Succès",
        description: `Configuration enregistrée: ${saved} repas sauvegardés, ${deleted} supprimés.`,
      });

      // Mettre à jour les données
      mutate();

      // Générer le résumé
      generateSummary(formData.data);

      // Passer en mode lecture
      setIsEditing(false);
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur inconnue",
        variant: "destructive",
      });
    }
  };

  return {
    columns,
    selectedMeal,
    isEditing,
    summary,
    methods,
    register,
    errors,
    watchData,
    watchHalfBoardVariant,
    halfBoardOptions,
    addMeal,
    removeMeal,
    onSave,
    createMealType,
    setIsEditing,
    setSelectedMeal,
    isLoading: !data && !error && periodId !== undefined,
    error,
    mealTypes,
  };
}
