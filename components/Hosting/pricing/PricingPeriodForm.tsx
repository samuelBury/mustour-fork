// components/Hosting/PricingPeriodForm.tsx
"use client";

import {
  Calendar,
  DollarSign,
  Clock,
  Edit,
  Plus,
  ChevronRight,
  Users,
  UtensilsCrossed, // Nouvelle icône pour la restauration
} from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import {
  currencyOptions,
  PricingPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { usePricingPeriodForm } from "@/hooks/usePricingPeriod";
import SubPricingPeriodForm from "./SubPricingPeriodForm";
import { RestorationForm } from "@/components/Hosting/restauration/RestaurationForm";
import PeriodMultiRoomPricing from "./PeriodMultiRoomPricing";
import PeriodRoomPricingDetails from "./PeriodRoomPricingDetails";
import { useState } from "react";
import RoomPricingSimple from "@/components/Pricing/RoomPricingSimple";
import { Modal } from "@/components/ui/Modal";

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
    selectedPeriodForSubPeriods,
    cachedSubPeriods,
    updateSubPeriodsCache,
    handleAddNewPeriod,
    handleEditPeriod,
    handleShowSubPeriods,
    onSubmit,
    formatDateRange,
    setShowForm,
    roomTypes,
    isLoadingRoomTypes,
    ageTypes,
  } = usePricingPeriodForm({ pricingPeriod, hostingId });

  const [
    editingMultiRoomPricingForPeriodId,
    setEditingMultiRoomPricingForPeriodId,
  ] = useState<string | null>(null);

  const [showingPriceDetailsForPeriodId, setShowingPriceDetailsForPeriodId] =
    useState<string | null>(null);

  const [roomPricingModalPeriodId, setRoomPricingModalPeriodId] = useState<
    string | null
  >(null);

  const [restaurationModalPeriodId, setRestorationModalPeriodId] = useState<
    string | null
  >(null);

  // components/Hosting/PricingPeriodForm.tsx
  const toggleMultiRoomPricingEditor = (periodId: string) => {
    setEditingMultiRoomPricingForPeriodId((currentId) => {
      const newId = currentId === periodId ? null : periodId;
      if (newId) {
        setShowingPriceDetailsForPeriodId(null);
      }
      return newId;
    });
  };

  const togglePriceDetails = (periodId: string) => {
    setShowingPriceDetailsForPeriodId((currentId) => {
      const newId = currentId === periodId ? null : periodId;
      if (newId) {
        setEditingMultiRoomPricingForPeriodId(null);
      }
      return newId;
    });
  };

  const handleShowSubPeriodsClick = (period: PricingPeriodFormData) => {
    if (selectedPeriodForSubPeriods?.id !== period.id) {
      setEditingMultiRoomPricingForPeriodId(null);
      setShowingPriceDetailsForPeriodId(null);
    }
    handleShowSubPeriods(period);
  };

  return (
    <div className="flex flex-col gap-6">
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
            {pricingPeriods.map((period) => {
              return (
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
                        title="Modifier la période"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant={
                          editingMultiRoomPricingForPeriodId === period.id
                            ? "primary"
                            : "outline"
                        }
                        onClick={() =>
                          toggleMultiRoomPricingEditor(period.id as string)
                        }
                        title="Définir les tarifs pour plusieurs chambres"
                      >
                        <Users className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant={
                          showingPriceDetailsForPeriodId === period.id
                            ? "primary"
                            : "outline"
                        }
                        onClick={() => togglePriceDetails(period.id as string)}
                        title="Voir les prix par chambre/combinaison"
                      >
                        <DollarSign className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRestorationModalPeriodId(period.id)}
                        title="Gérer la restauration"
                      >
                        <UtensilsCrossed className="w-4 h-4" />
                        Restauration
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRoomPricingModalPeriodId(period.id)}
                        title="Configurer les tarifs des chambres"
                      >
                        <DollarSign className="w-4 h-4" />
                        Tarification des chambres
                      </Button>

                      <Modal
                        isOpen={roomPricingModalPeriodId === period.id}
                        onClose={() => setRoomPricingModalPeriodId(null)}
                        title="Configuration des tarifs des chambres"
                        classNames={{
                          content: "max-w-7xl",
                        }}
                      >
                        <RoomPricingSimple
                          periodName={period.name}
                          periodId={period.id}
                          hostingId={hostingId}
                        />
                      </Modal>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleShowSubPeriodsClick(period)}
                        title="Gérer les sous-périodes et tarifs de restauration"
                      >
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${
                            selectedPeriodForSubPeriods?.id === period.id &&
                            editingMultiRoomPricingForPeriodId !== period.id &&
                            showingPriceDetailsForPeriodId !== period.id
                              ? "rotate-90"
                              : ""
                          }`}
                        />
                      </Button>
                    </div>
                  </div>

                  {editingMultiRoomPricingForPeriodId === period.id &&
                    hostingId && (
                      <div className="border-t p-0">
                        {" "}
                        {/* p-0 pour que PeriodMultiRoomPricing gère son propre padding */}
                        <PeriodMultiRoomPricing
                          hostingId={hostingId}
                          periodId={period.id as string}
                          periodName={period.name}
                          onClose={() =>
                            setEditingMultiRoomPricingForPeriodId(null)
                          }
                        />
                      </div>
                    )}

                  {showingPriceDetailsForPeriodId === period.id &&
                    hostingId && (
                      <div className="border-t p-4 bg-gray-50">
                        <PeriodRoomPricingDetails
                          hostingId={hostingId}
                          periodId={period.id as string}
                          periodName={period.name}
                        />
                      </div>
                    )}

                  <Modal
                    isOpen={restaurationModalPeriodId === period.id}
                    onClose={() => setRestorationModalPeriodId(null)}
                    title={`Configuration de la restauration - ${period.name}`}
                    classNames={{
                      content: "max-w-7xl",
                    }}
                  >
                    <RestorationForm ageTypes={ageTypes} periodId={period.id} />
                  </Modal>

                  {selectedPeriodForSubPeriods?.id === period.id &&
                    editingMultiRoomPricingForPeriodId !== period.id &&
                    showingPriceDetailsForPeriodId !== period.id && (
                      <div className="border-t p-4 bg-gray-50">
                        <SubPricingPeriodForm
                          pricingPeriodId={period.id as string}
                          parentStartDate={period.startDate}
                          parentEndDate={period.endDate}
                          parentName={period.name}
                          cachedSubPeriods={
                            cachedSubPeriods[period.id as string]
                          }
                          onUpdateCache={(subPeriods) =>
                            updateSubPeriodsCache(
                              period.id as string,
                              subPeriods
                            )
                          }
                          hostingId={hostingId}
                        />
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </BlockTitle>

      {/* Formulaire pour ajouter/modifier une période principale */}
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
                  reset(); // Réinitialise le formulaire RHF
                  // selectedPeriodId est déjà géré par usePricingPeriodForm lors de l'annulation/création
                }}
              >
                Annuler
              </Button>
              <Button
                type="button" // Important car le formulaire BlockTitle n'est pas un <form>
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
