import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PricingPeriodFormData,
  pricingPeriodSchema,
} from "@/types/hostingPricingPeriod";
import { toast } from "@/components/ui/use-toast";

interface UsePricingPeriodFormProps {
  pricingPeriod?: PricingPeriodFormData;
  hostingId?: string;
}

export function usePricingPeriodForm({
  pricingPeriod,
  hostingId,
}: UsePricingPeriodFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(Boolean(pricingPeriod?.id));
  const [pricingPeriods, setPricingPeriods] = useState<PricingPeriodFormData[]>(
    []
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(
    pricingPeriod?.id || null
  );

  const form = useForm<PricingPeriodFormData>({
    resolver: zodResolver(pricingPeriodSchema),
    defaultValues: {
      ...pricingPeriod,
      startDate: pricingPeriod?.startDate
        ? new Date(pricingPeriod.startDate).toISOString().split("T")[0]
        : "",
      endDate: pricingPeriod?.endDate
        ? new Date(pricingPeriod.endDate).toISOString().split("T")[0]
        : "",
      minStay: pricingPeriod?.minStay || 1,
      maxStay: pricingPeriod?.maxStay || 30,
      currency: pricingPeriod?.currency || "EUR",
    },
  });

  // Load existing pricing periods
  async function loadPricingPeriods() {
    if (!hostingId) return;
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/pricing/periods?hostingId=${hostingId}`
      );
      if (!response.ok) throw new Error(`Error: ${response.status}`);
      const data: PricingPeriodFormData[] = await response.json();
      setPricingPeriods(data);
    } catch (err) {
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les périodes tarifaires",
        status: "error",
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadPricingPeriods();
  }, [hostingId]);

  function handleEditPeriod(period: PricingPeriodFormData) {
    setSelectedPeriodId(period.id || null);
    form.reset({
      ...period,
      startDate: new Date(period.startDate).toISOString().split("T")[0],
      endDate: new Date(period.endDate).toISOString().split("T")[0],
    });
    setShowForm(true);
  }

  function handleAddNewPeriod() {
    setSelectedPeriodId(null);
    form.reset({
      startDate: "",
      endDate: "",
      name: "",
      minStay: 1,
      maxStay: 30,
      currency: "EUR",
    });
    setShowForm(true);
  }

  async function onSubmit(data: PricingPeriodFormData) {
    setIsSubmitting(true);
    try {
      const formatted: PricingPeriodFormData = {
        ...data,
        minStay: Number(data.minStay),
        maxStay: Number(data.maxStay),
        hostingId,
      };
      const method = selectedPeriodId ? "PUT" : "POST";
      const url = selectedPeriodId
        ? `/api/pricing/periods/${selectedPeriodId}`
        : "/api/pricing/periods";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formatted),
      });

      if (response.status === 409) {
        const err = await response.json();
        toast({
          title: "Période invalide",
          description: err.message,
          status: "error",
        });
        return;
      }
      if (!response.ok) throw new Error(`Erreur: ${response.status}`);

      toast({
        title: selectedPeriodId ? "Mise à jour réussie" : "Création réussie",
        status: "success",
      });
      await loadPricingPeriods();
      setShowForm(false);
      setSelectedPeriodId(null);
      form.reset();
    } catch (err) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Inconnue",
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function formatDateRange(start: string | Date, end: string | Date) {
    const d1 = new Date(start);
    const d2 = new Date(end);
    return `${d1.toLocaleDateString()} - ${d2.toLocaleDateString()}`;
  }

  return {
    form,
    pricingPeriods,
    isLoading,
    isSubmitting,
    showForm,
    selectedPeriodId,
    loadPricingPeriods,
    handleEditPeriod,
    handleAddNewPeriod,
    onSubmit,
    formatDateRange,
    setShowForm,
  };
}
