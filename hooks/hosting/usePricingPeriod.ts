import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PricingPeriodFormData,
  pricingPeriodSchema,
  PricingSubPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { toast } from "@/components/ui/use-toast";
import useSWR from "swr";
import { AgeType } from "@prisma/client";

// Type pour les types de chambre
interface RoomType {
  id: string;
  name: string;
  type?: string;
  capacity?: number;
  adults?: number;
  children?: number;
  photo?: string;
  price?: number;
}

// Fetcher global pour SWR
const fetcher = (url: string) =>
  fetch(url).then((res) => {
    if (!res.ok) {
      throw new Error(`Erreur ${res.status}: ${res.statusText}`);
    }
    return res.json();
  });

interface UsePricingPeriodFormProps {
  pricingPeriod?: PricingPeriodFormData;
  hostingId?: string;
}

export function usePricingPeriodForm({
  pricingPeriod,
  hostingId,
}: UsePricingPeriodFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(Boolean(pricingPeriod?.id));
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(
    pricingPeriod?.id || null
  );
  const [selectedPeriodForSubPeriods, setSelectedPeriodForSubPeriods] =
    useState<PricingPeriodFormData | null>(null);
  
  // State pour la modal de confirmation des chevauchements
  const [overlapModal, setOverlapModal] = useState<{
    isOpen: boolean;
    overlappingPeriods: Array<{
      id: string;
      name: string;
      startDate: string;
      endDate: string;
    }>;
    pendingData: PricingPeriodFormData | null;
  }>({ isOpen: false, overlappingPeriods: [], pendingData: null });

  // Cache pour les sous-périodes
  const [cachedSubPeriods, setCachedSubPeriods] = useState<
    Record<string, PricingSubPeriodFormData[]>
  >({});

  // Utiliser SWR pour récupérer les périodes tarifaires
  const periodsUrl = hostingId
    ? `/api/pricing/periods?hostingId=${hostingId}`
    : null;
  const {
    data: pricingPeriods = [],
    error: periodsError,
    isLoading: isPeriodsLoading,
    mutate: mutatePeriodsData,
  } = useSWR<PricingPeriodFormData[]>(periodsUrl, fetcher, {
    revalidateOnFocus: false,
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

  // Afficher les erreurs de chargement des périodes
  useEffect(() => {
    if (periodsError) {
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les périodes tarifaires",
        status: "error",
      });
    }
  }, [periodsError]);

  // ---- Gestion des types de chambre avec un seul chargement ----
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [isLoadingRoomTypes, setIsLoadingRoomTypes] = useState(false);
  const roomTypesLoadedRef = useRef(false);

  // Fonction pour charger les types de chambre une seule fois
  const loadRoomTypes = async () => {
    // Si nous avons déjà chargé les types de chambre ou qu'il n'y a pas d'ID d'hébergement, on ne fait rien
    if (roomTypesLoadedRef.current || !hostingId) return;

    setIsLoadingRoomTypes(true);
    try {
      const response = await fetch(
        `/api/hostings/roomType?hostingId=${hostingId}`
      );
      if (!response.ok) {
        throw new Error(`Erreur lors du chargement des types de chambre`);
      }
      const data = await response.json();
      setRoomTypes(data);
      roomTypesLoadedRef.current = true;
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de charger les types de chambre",
        status: "error",
      });
      console.error(error);
    } finally {
      setIsLoadingRoomTypes(false);
    }
  };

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

  const updateSubPeriodsCache = (
    periodId: string,
    subPeriods: PricingSubPeriodFormData[]
  ) => {
    setCachedSubPeriods((prev) => ({
      ...prev,
      [periodId]: subPeriods,
    }));
  };

  const handleShowSubPeriods = (period: PricingPeriodFormData) => {
    if (selectedPeriodForSubPeriods?.id === period.id) {
      setSelectedPeriodForSubPeriods(null);
    } else {
      setSelectedPeriodForSubPeriods(period);

      // Charger les types de chambre si ce n'est pas déjà fait
      if (!roomTypesLoadedRef.current) {
        loadRoomTypes();
      }
    }
  };

  async function onSubmit(data: PricingPeriodFormData, forceOverlap: boolean = false) {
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
        ? `/api/pricing/periods/${selectedPeriodId}${forceOverlap ? '?forceOverlap=true' : ''}`
        : `/api/pricing/periods${forceOverlap ? '?forceOverlap=true' : ''}`;
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formatted),
      });

      if (response.status === 409) {
        const err = await response.json();
        
        // Vérifier si c'est une erreur de chevauchement nécessitant confirmation
        try {
          const errorData = JSON.parse(err.message);
          if (errorData.type === "OVERLAP_CONFIRMATION_NEEDED") {
            // Ouvrir la modal de confirmation
            setOverlapModal({
              isOpen: true,
              overlappingPeriods: errorData.overlaps,
              pendingData: formatted,
            });
            return;
          }
        } catch (parseError) {
          // Si ce n'est pas un JSON, afficher l'erreur normalement
          toast({
            title: "Période invalide",
            description: err.message,
            status: "error",
          });
          return;
        }
      }
      if (!response.ok) throw new Error(`Erreur: ${response.status}`);

      toast({
        title: selectedPeriodId ? "Mise à jour réussie" : "Création réussie",
        status: "success",
      });

      // Utiliser mutate pour mettre à jour les données
      await mutatePeriodsData();
      setShowForm(false);
      setSelectedPeriodId(null);
      form.reset();
      
      // Fermer la modal si elle était ouverte
      setOverlapModal({ isOpen: false, overlappingPeriods: [], pendingData: null });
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
  
  // Fonction pour confirmer et sauvegarder malgré le chevauchement
  const confirmOverlap = () => {
    if (overlapModal.pendingData) {
      onSubmit(overlapModal.pendingData, true);
    }
  };
  
  // Fonction pour fermer la modal de chevauchement
  const closeOverlapModal = () => {
    setOverlapModal({ isOpen: false, overlappingPeriods: [], pendingData: null });
    setIsSubmitting(false);
  };

  function formatDateRange(start: string | Date, end: string | Date) {
    const d1 = new Date(start);
    const d2 = new Date(end);
    return `Du ${d1.toLocaleDateString()} au ${d2.toLocaleDateString()}`;
  }

  return {
    form,
    pricingPeriods,
    isLoading: isPeriodsLoading,
    isSubmitting,
    showForm,
    selectedPeriodId,
    selectedPeriodForSubPeriods,
    cachedSubPeriods,
    updateSubPeriodsCache,
    handleEditPeriod,
    handleAddNewPeriod,
    handleShowSubPeriods,
    onSubmit,
    formatDateRange,
    setShowForm,
    setSelectedPeriodForSubPeriods,
    // Propriétés pour les types de chambre
    roomTypes,
    isLoadingRoomTypes,
    ageTypes,
    ageTypesError,
    // Propriétés pour la modal de chevauchement
    overlapModal,
    confirmOverlap,
    closeOverlapModal,
  };
}
