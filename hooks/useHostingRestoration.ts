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
  subPeriodId?: string;
}

export function useHostingRestoration({
  ageTypes,
  periodId,
  subPeriodId,
}: UseHostingRestorationProps) {
  const [columns, setColumns] = useState<string[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<string>("");
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [summary, setSummary] = useState<string>("");
  const [isSaving, setIsSaving] = useState<boolean>(false);
  // Utiliser SWR pour récupérer les types de repas
  const { data: mealTypesData } = useSWR("/api/meals/types", fetcher, {
    revalidateOnFocus: false,
    onError: () =>
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les données de restauration",
        variant: "destructive",
      }),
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
    reset,
    formState: { errors },
  } = methods;

  // Utiliser SWR pour récupérer les données de restauration si un periodId est fourni
  const url = subPeriodId
    ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
    : periodId
    ? `/api/meals?periodId=${periodId}`
    : null;

  const { data, error, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    onSuccess: (res) => {
      const fd = res.data.formattedData;
      if (!fd) return;
      reset({ data: fd, halfBoardVariant: res.data.halfBoardVariant });
      const firstId = Object.keys(fd)[0]!;
      setColumns(Object.keys(fd[firstId]));
      generateSummary(fd);
    },
  });

  const watchData = watch("data") || {};
  const watchHalfBoardVariant = watch("halfBoardVariant");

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

    let mealName: string;

    if (selectedMeal === "custom") {
      const customMeal = prompt("Entrez le nom du repas personnalisé :");
      if (!customMeal) return;
      mealName = customMeal; // on garde le vrai nom
    } else {
      mealName = selectedMeal; // on garde le nom standard
    }

    // 1) On ajoute la colonne affichée
    setColumns((prev) => [...prev, mealName]);

    // 2) On initialise les données sous mealName (et non "custom")
    ageTypes.forEach((ageType) => {
      setValue(`data.${ageType.id}.${mealName}`, {
        included: false,
        buyingPrice: null,
        sellingPrice: null,
      });
    });

    // 3) On réinitialise la sélection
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

  const onSave = async (formData: RestorationFormData) => {
    if (!periodId && !subPeriodId) {
      toast({
        title: "Erreur",
        description: "Un souci est survenu lors de l'enregistrement",
        variant: "destructive",
      });
      return;
    }
    const url = subPeriodId
      ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
      : periodId
      ? `/api/meals?periodId=${periodId}`
      : null;

    try {
      setIsSaving(true);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          periodId,
          formData: formData.data,
          subPeriodId,
          halfBoardVariant: formData.halfBoardVariant,
        }),
      });

      if (!response.ok || response.status !== 200) {
        // const error = response.json ? await response.json() : {};
        let errorMessage = "Erreur lors de l'enregistrement";
        try {
          const error = await response.json();
          if (error.error) {
            errorMessage = error.error;
          }
        } catch (e) {
          // Si on ne peut pas parser la réponse, on garde le message d'erreur par défaut
        }
        throw new Error(errorMessage);
      }

      toast({
        title: "Succès",
        description: `Configuration enregistrée: des repas enregistés`,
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
    } finally {
      setIsSaving(false);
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
    isSaving,
    watchHalfBoardVariant,
    addMeal,
    removeMeal,
    onSave,
    setIsEditing,
    setSelectedMeal,
    isLoading: !data && !error && periodId !== undefined,
    error,
    mealTypes,
  };
}
