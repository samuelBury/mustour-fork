import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/components/ui/use-toast";
import {
  PeriodType,
  PricingSubPeriodFormData,
  pricingSubPeriodSchema,
  periodTypeOptions,
} from "@/types/hostingPricingPeriod";
import useSWR from "swr";
import { AgeType } from "@prisma/client";
interface UseSubPricingPeriodParams {
  pricingPeriodId: string;
  subPeriod?: PricingSubPeriodFormData;
  parentStartDate?: string;
  parentEndDate?: string;
  cachedSubPeriods?: PricingSubPeriodFormData[];
  onUpdateCache?: (subPeriods: PricingSubPeriodFormData[]) => void;
  hostingId?: string;
}

export function useSubPricingPeriod({
  pricingPeriodId,
  subPeriod,
  parentStartDate,
  parentEndDate,
  cachedSubPeriods,
  onUpdateCache,
  hostingId,
}: UseSubPricingPeriodParams) {
  const [subPeriods, setSubPeriods] = useState<PricingSubPeriodFormData[]>(
    cachedSubPeriods || []
  );
  const [isLoading, setIsLoading] = useState(!cachedSubPeriods);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSubPeriodId, setSelectedSubPeriodId] = useState<string | null>(
    subPeriod?.id || null
  );
  const [showForm, setShowForm] = useState(!!subPeriod);
  const hasLoadedData = useRef(!!cachedSubPeriods);

  const fetcher = (url: string) =>
    fetch(url).then((res) => {
      if (!res.ok) throw new Error("Erreur lors du chargement des données");
      return res.json();
    });

  const ageTypesUrl = hostingId
    ? `/api/hostings/ageTypes?hostingId=${hostingId}`
    : null;
  const { data: ageTypes = [], error: ageTypesError } = useSWR<AgeType[]>(
    ageTypesUrl,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  // Initialiser le formulaire avec react-hook-form
  const form = useForm<PricingSubPeriodFormData>({
    resolver: zodResolver(pricingSubPeriodSchema),
    defaultValues: subPeriod || {
      startDate: parentStartDate || "",
      endDate: parentEndDate || "",
      periodType: PeriodType.WEEKDAYS,
      pricingPeriodId,
    },
  });

  useEffect(() => {
    if (!pricingPeriodId || hasLoadedData.current) return;

    const fetchSubPeriods = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(
          `/api/pricing/periods/${pricingPeriodId}/subperiods`
        );

        if (!response.ok) {
          throw new Error("Erreur lors du chargement des sous-périodes");
        }

        const data = await response.json();
        setSubPeriods(data);

        // Mise à jour du cache parent
        if (onUpdateCache) {
          onUpdateCache(data);
        }

        hasLoadedData.current = true;
      } catch (error) {
        toast({
          title: "Erreur",
          description:
            "Impossible de charger les sous-périodes. Veuillez réessayer.",
          status: "error",
        });
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSubPeriods();
  }, [pricingPeriodId, onUpdateCache]);

  // Gérer la création/mise à jour d'une sous-période
  const onSubmit = async (data: PricingSubPeriodFormData) => {
    setIsSubmitting(true);

    try {
      // S'assurer que l'ID de la période principale est défini
      data.pricingPeriodId = pricingPeriodId;

      const isUpdate = !!selectedSubPeriodId;
      const url = isUpdate
        ? `/api/pricing/periods/${pricingPeriodId}/subperiods/${selectedSubPeriodId}`
        : `/api/pricing/periods/${pricingPeriodId}/subperiods`;

      const response = await fetch(url, {
        method: isUpdate ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.status === 409) {
        const error = await response.json();
        toast({
          title: "Conflit de dates",
          description: error.message,
          status: "error",
        });
        return;
      }

      if (response.status === 400) {
        const error = await response.json();
        toast({
          title: "Erreur de validation",
          description: error.message,
          status: "error",
        });
        return;
      }

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const result = await response.json();

      // Mettre à jour la liste des sous-périodes
      const updatedSubPeriods = isUpdate
        ? subPeriods.map((p) => (p.id === selectedSubPeriodId ? result : p))
        : [...subPeriods, result];

      setSubPeriods(updatedSubPeriods);

      // Mise à jour du cache parent
      if (onUpdateCache) {
        onUpdateCache(updatedSubPeriods);
      }

      toast({
        title: isUpdate ? "Sous-période mise à jour" : "Sous-période créée",
        description: "Les modifications ont été enregistrées avec succès.",
        status: "success",
      });

      // Réinitialiser le formulaire et l'état
      form.reset();
      setSelectedSubPeriodId(null);
      setShowForm(false);
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          "Une erreur est survenue lors de l'enregistrement. Veuillez réessayer.",
        status: "error",
      });
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Supprimer une sous-période
  const handleDeleteSubPeriod = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette sous-période ?")) {
      return;
    }

    try {
      const response = await fetch(
        `/api/pricing/periods/${pricingPeriodId}/subperiods/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Erreur lors de la suppression");
      }

      // Mettre à jour la liste des sous-périodes
      const updatedSubPeriods = subPeriods.filter((p) => p.id !== id);
      setSubPeriods(updatedSubPeriods);

      // Mise à jour du cache parent
      if (onUpdateCache) {
        onUpdateCache(updatedSubPeriods);
      }

      toast({
        title: "Sous-période supprimée",
        description: "La sous-période a été supprimée avec succès.",
        status: "success",
      });

      // Si c'était la sous-période en cours d'édition, réinitialiser
      if (selectedSubPeriodId === id) {
        form.reset();
        setSelectedSubPeriodId(null);
        setShowForm(false);
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          "Une erreur est survenue lors de la suppression. Veuillez réessayer.",
        status: "error",
      });
      console.error(error);
    }
  };

  // Modifier une sous-période existante
  const handleEditSubPeriod = (subPeriod: PricingSubPeriodFormData) => {
    form.reset(subPeriod);
    setSelectedSubPeriodId(subPeriod.id);
    setShowForm(true);
  };

  // Ajouter une nouvelle sous-période
  const handleAddNewSubPeriod = () => {
    form.reset({
      startDate: parentStartDate || "",
      endDate: parentEndDate || "",
      periodType: PeriodType.WEEKDAYS,
      pricingPeriodId,
    });
    setSelectedSubPeriodId(null);
    setShowForm(true);
  };

  // Formater le type de période pour l'affichage
  const formatPeriodType = (type: string): string => {
    const option = periodTypeOptions.find((opt) => opt.value === type);
    return option ? option.label : type;
  };

  return {
    form,
    subPeriods,
    isLoading,
    isSubmitting,
    showForm,
    selectedSubPeriodId,
    setShowForm,
    handleDeleteSubPeriod,
    handleEditSubPeriod,
    handleAddNewSubPeriod,
    onSubmit,
    ageTypes,
    formatPeriodType,
  };
}
