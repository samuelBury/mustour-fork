// PricingPeriodForm.tsx
"use client";

import {
  Calendar,
  DollarSign,
  Clock,
  Edit,
  Plus,
  ChevronRight,
} from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import {
  currencyOptions,
  PricingPeriodFormData,
  PricingSubPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { usePricingPeriodForm } from "@/hooks/usePricingPeriod";
import SubPricingPeriodForm from "./SubPricingPeriodForm";
import { useState, useEffect } from "react";
import { toast } from "@/components/ui/use-toast";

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

interface PricingPeriodFormProps {
  pricingPeriod?: PricingPeriodFormData;
  hostingId?: string;
}

export default function PricingPeriodForm({
  pricingPeriod,
  hostingId,
}: PricingPeriodFormProps) {
  const {
    form: {
      register,
      handleSubmit,
      formState: { errors },
      reset,
    },
    pricingPeriods,
    isLoading,
    isSubmitting,
    showForm,
    selectedPeriodId,
    handleAddNewPeriod,
    handleEditPeriod,
    onSubmit,
    formatDateRange,
    setShowForm,
  } = usePricingPeriodForm({ pricingPeriod, hostingId });

  const [selectedPeriodForSubPeriods, setSelectedPeriodForSubPeriods] =
    useState<PricingPeriodFormData | null>(null);

  // Cache pour les sous-périodes
  const [cachedSubPeriods, setCachedSubPeriods] = useState<
    Record<string, PricingSubPeriodFormData[]>
  >({});

  // Nouvel état pour le cache des types de chambre
  const [cachedRoomTypes, setCachedRoomTypes] = useState<RoomType[]>([]);
  const [isLoadingRoomTypes, setIsLoadingRoomTypes] = useState(false);
  const [roomTypesLoaded, setRoomTypesLoaded] = useState(false);

  const updateSubPeriodsCache = (
    periodId: string,
    subPeriods: PricingSubPeriodFormData[]
  ) => {
    setCachedSubPeriods((prev) => ({
      ...prev,
      [periodId]: subPeriods,
    }));
  };

  // Fonction pour charger les types de chambre
  useEffect(() => {
    if (hostingId && !roomTypesLoaded && selectedPeriodForSubPeriods) {
      fetchRoomTypes();
    }
  }, [hostingId, selectedPeriodForSubPeriods, roomTypesLoaded]);

  const fetchRoomTypes = async () => {
    if (!hostingId || roomTypesLoaded) return;

    setIsLoadingRoomTypes(true);
    try {
      const response = await fetch(
        `/api/hostings/roomType?hostingId=${hostingId}`
      );

      if (!response.ok) {
        throw new Error("Erreur lors du chargement des types de chambre");
      }

      const data = await response.json();
      setCachedRoomTypes(data);
      setRoomTypesLoaded(true);
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          "Impossible de charger les types de chambre. Veuillez réessayer.",
        status: "error",
      });
      console.error(error);
    } finally {
      setIsLoadingRoomTypes(false);
    }
  };

  const handleShowSubPeriods = (period: PricingPeriodFormData) => {
    if (selectedPeriodForSubPeriods?.id === period.id) {
      setSelectedPeriodForSubPeriods(null);
    } else {
      setSelectedPeriodForSubPeriods(period);

      // Lancer le chargement des types de chambre si nécessaire
      if (hostingId && !roomTypesLoaded) {
        fetchRoomTypes();
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Liste des périodes tarifaires */}
      <BlockTitle
        title="Périodes tarifaires"
        icon={<Calendar className="w-5 h-5 text-white" />}
        color="#C7B198"
        defaultFolded={false}
        rightElementOutside={
          <Button
            type="button"
            className="ml-4"
            onClick={handleAddNewPeriod}
            variant="primary"
          >
            <Plus className="w-4 h-4" /> Nouvelle période
          </Button>
        }
      >
        {isLoading ? (
          <div className="py-8 text-center">Chargement...</div>
        ) : pricingPeriods.length === 0 ? (
          <div className="py-6 text-center bg-gray-50 rounded-md">
            <p className="text-gray-500">Aucune période tarifaire définie</p>
            <Button
              variant="secondary"
              type="button"
              onClick={handleAddNewPeriod}
            >
              <Plus className="w-4 h-4" /> Ajouter une période
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {pricingPeriods.map((period) => (
              <div
                key={period.id}
                className="flex flex-col border rounded-md bg-white shadow-sm"
              >
                <div className="p-4 flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-lg">{period.name}</h3>
                    <div className="mt-1 text-sm text-gray-600 space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {formatDateRange(period.startDate, period.endDate)}
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        {period.currency}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {period.minStay} à {period.maxStay} nuits
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleEditPeriod(period)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleShowSubPeriods(period)}
                    >
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          selectedPeriodForSubPeriods?.id === period.id
                            ? "rotate-90"
                            : ""
                        }`}
                      />
                    </Button>
                  </div>
                </div>

                {selectedPeriodForSubPeriods?.id === period.id && (
                  <div className="border-t p-4 bg-gray-50">
                    <SubPricingPeriodForm
                      pricingPeriodId={period.id as string}
                      parentStartDate={period.startDate}
                      parentEndDate={period.endDate}
                      parentName={period.name}
                      cachedSubPeriods={cachedSubPeriods[period.id as string]}
                      onUpdateCache={(subPeriods) =>
                        updateSubPeriodsCache(period.id as string, subPeriods)
                      }
                      hostingId={hostingId}
                      roomTypes={cachedRoomTypes}
                      isLoadingRoomTypes={isLoadingRoomTypes}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </BlockTitle>

      {/* Formulaire */}
      {showForm && (
        <BlockTitle
          title={selectedPeriodId ? "Modifier la période" : "Nouvelle période"}
          icon={<DollarSign className="w-5 h-5 text-white" />}
          color="#4F46E5"
          defaultFolded={false}
        >
          <div className="space-y-6">
            {/* Nom & Devise */}
            <div className="grid md:grid-cols-2 gap-6">
              <LabelBlock
                label="Nom de la période"
                error={errors.name?.message}
              >
                <Input
                  type="text"
                  {...register("name")}
                  placeholder="Ex: Haute Saison Été 2025"
                />
              </LabelBlock>
              <LabelBlock
                label="Devise"
                error={errors.currency?.message}
                icon={DollarSign}
              >
                <Select {...register("currency")} options={currencyOptions} />
              </LabelBlock>
            </div>
            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-6">
              <LabelBlock
                label="Date de début"
                error={errors.startDate?.message}
                icon={Calendar}
              >
                <Input {...register("startDate")} type="date" />
              </LabelBlock>
              <LabelBlock
                label="Date de fin"
                error={errors.endDate?.message}
                icon={Calendar}
              >
                <Input {...register("endDate")} type="date" />
              </LabelBlock>
            </div>
            {/* Séjours */}
            <div className="grid md:grid-cols-2 gap-6">
              <LabelBlock
                label="Durée min. (nuits)"
                error={errors.minStay?.message}
                icon={Clock}
              >
                <Input
                  {...register("minStay", { valueAsNumber: true })}
                  type="number"
                  min="1"
                />
              </LabelBlock>
              <LabelBlock
                label="Durée max. (nuits)"
                error={errors.maxStay?.message}
                icon={Clock}
              >
                <Input
                  {...register("maxStay", { valueAsNumber: true })}
                  type="number"
                  min="1"
                />
              </LabelBlock>
            </div>
            {/* Actions */}
            <div className="flex justify-end gap-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  reset();
                }}
              >
                Annuler
              </Button>
              <Button
                type="button"
                onClick={handleSubmit(onSubmit)}
                variant="primary"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Enregistrement..."
                  : selectedPeriodId
                  ? "Mettre à jour"
                  : "Enregistrer"}
              </Button>
            </div>
          </div>
        </BlockTitle>
      )}
    </div>
  );
}
