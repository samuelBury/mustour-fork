"use client";

import React, { useState } from "react";
import {
  Calendar,
  Edit,
  Plus,
  Trash2,
  Filter,
  DollarSign,
  UtensilsCrossed,
} from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import {
  PricingSubPeriodFormData,
  periodTypeOptions,
} from "@/types/hostingPricingPeriod";
import { useSubPricingPeriod } from "@/hooks/hosting/useSubPricingPeriod";
import { RestorationForm } from "../restauration/RestaurationForm";
import RoomPricingSimple from "@/components/Pricing/RoomPricingSimple";
import { Modal } from "@/components/ui/Modal";
import RestaurantSummary from "@/components/Hosting/RestaurationSummary";

interface SubPricingPeriodFormProps {
  pricingPeriodId: string;
  parentStartDate: string;
  parentEndDate: string;
  parentName: string;
  subPeriod?: PricingSubPeriodFormData;
  cachedSubPeriods?: PricingSubPeriodFormData[];
  onUpdateCache?: (subPeriods: PricingSubPeriodFormData[]) => void;
  hostingId?: string;
}

export default function SubPricingPeriodForm({
  pricingPeriodId,
  parentStartDate,
  parentEndDate,
  parentName,
  subPeriod,
  cachedSubPeriods,
  onUpdateCache,
  hostingId,
}: SubPricingPeriodFormProps) {
  const [roomPricingModalSubPeriodId, setRoomPricingModalSubPeriodId] =
    useState<string | null>(null);

  const [restaurationModalSubPeriodId, setRestorationModalSubPeriodId] =
    useState<string | null>(null);

  const {
    form: {
      register,
      handleSubmit,
      formState: { errors },
      reset,
    },
    subPeriods,
    isLoading,
    isSubmitting,
    showForm,
    selectedSubPeriodId,
    setShowForm,
    handleAddNewSubPeriod,
    handleEditSubPeriod,
    handleDeleteSubPeriod,
    onSubmit,
    formatPeriodType,
    ageTypes,
  } = useSubPricingPeriod({
    pricingPeriodId,
    subPeriod,
    parentStartDate,
    parentEndDate,
    cachedSubPeriods,
    onUpdateCache,
    hostingId,
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR");
  };

  return (
    <div className="flex flex-col gap-6 mt-6">
      <BlockTitle
        title={`Sous-périodes pour "${parentName}"`}
        icon={<Filter className="w-5 h-5 text-white" />}
        color="#6366F1"
        defaultFolded={false}
        rightElementOutside={
          <Button
            type="button"
            className="ml-4"
            onClick={handleAddNewSubPeriod}
            variant="primary"
          >
            <Plus className="w-4 h-4" /> Nouvelle sous-période
          </Button>
        }
      >
        {isLoading ? (
          <div className="py-8 text-center">Chargement...</div>
        ) : subPeriods.length === 0 ? (
          <div className="py-6 text-center bg-gray-50 rounded-md">
            <p className="text-gray-500 mb-4">
              Aucune sous-période définie pour cette période tarifaire
            </p>
            <p className="text-sm text-gray-400 mb-4">
              Les sous-périodes permettent de définir des tarifs spécifiques
              pour des plages de dates plus précises (week-ends, semaines,
              etc.).
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddNewSubPeriod}
            >
              <Plus className="w-4 h-4" /> Ajouter une sous-période
            </Button>
          </div>
        ) : (
          <div className="grid gap-5">
            {subPeriods.map((period) => (
              <div
                key={period.id}
                className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300"
              >
                <div className="flex items-stretch min-h-[120px]">
                  {/* Icône de sous-période - style maquette plus petite */}
                  <div className="flex-shrink-0 w-24 bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-600 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-black/10"></div>
                    <div className="relative z-10 text-center">
                      <Filter className="w-6 h-6 text-white mx-auto" />
                    </div>
                    {/* Effet de design */}
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white/10 rounded-full"></div>
                    <div className="absolute -top-2 -left-2 w-12 h-12 bg-white/5 rounded-full"></div>
                  </div>

                  {/* Contenu principal */}
                  <div className="flex-1 p-6 flex flex-col justify-between">
                    <div>
                      {/* Titre principal */}
                      <h4 className="text-xl font-bold text-gray-800 mb-3">
                        {formatPeriodType(period.periodType)}
                      </h4>

                      {/* Informations */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                          <Calendar className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500">
                            Période
                          </div>
                          <div className="text-base font-semibold text-gray-900">
                            Du {formatDate(period.startDate)} au{" "}
                            {formatDate(period.endDate)}
                          </div>
                        </div>
                      </div>

                      {/* Informations de restauration */}
                      <RestaurantSummary subPeriodId={period.id} />
                    </div>
                  </div>

                  {/* Boutons d'action - style maquette droite */}
                  <div className="flex flex-col justify-center p-3 bg-gray-50 border-l border-gray-200">
                    <div className="space-y-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditSubPeriod(period)}
                        title="Modifier la sous-période"
                        className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 p-1.5"
                      >
                        <Edit className="w-3 h-3" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRoomPricingModalSubPeriodId(period.id)
                        }
                        title="Configurer les tarifs des chambres"
                        className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100 p-1.5"
                      >
                        <DollarSign className="w-3 h-3" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRestorationModalSubPeriodId(period.id)
                        }
                        title="Gérer la restauration"
                        className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 p-1.5"
                      >
                        <UtensilsCrossed className="w-3 h-3" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleDeleteSubPeriod(period.id as string)
                        }
                        title="Supprimer la sous-période"
                        className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 p-1.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Modal pour la tarification des chambres de la sous-période */}
                <Modal
                  isOpen={roomPricingModalSubPeriodId === period.id}
                  onClose={() => setRoomPricingModalSubPeriodId(null)}
                  title={`Configuration des tarifs - ${formatPeriodType(
                    period.periodType
                  )}`}
                  classNames={{
                    content: "max-w-7xl",
                  }}
                >
                  <RoomPricingSimple
                    periodName={`${parentName} - ${formatPeriodType(
                      period.periodType
                    )}`}
                    periodId={pricingPeriodId}
                    subPeriodId={period.id}
                    hostingId={hostingId}
                  />
                </Modal>

                {/* Modal pour la restauration de la sous-période */}
                <Modal
                  isOpen={restaurationModalSubPeriodId === period.id}
                  onClose={() => setRestorationModalSubPeriodId(null)}
                  title={`Configuration de la restauration - ${formatPeriodType(
                    period.periodType
                  )}`}
                  classNames={{
                    content: "max-w-7xl",
                  }}
                >
                  <RestorationForm
                    ageTypes={ageTypes}
                    periodId={pricingPeriodId}
                    subPeriodId={period.id}
                  />
                </Modal>
              </div>
            ))}
          </div>
        )}
      </BlockTitle>

      {/* Formulaire */}
      {showForm && (
        <BlockTitle
          title={
            selectedSubPeriodId
              ? "Modifier la sous-période"
              : "Nouvelle sous-période"
          }
          icon={<Filter className="w-5 h-5 text-white" />}
          color="#4F46E5"
          defaultFolded={false}
        >
          <div className="space-y-6">
            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-6">
              <LabelBlock
                label="Date de début"
                error={errors.startDate?.message}
                icon={Calendar}
              >
                <Input
                  {...register("startDate")}
                  type="date"
                  min={parentStartDate}
                  max={parentEndDate}
                />
              </LabelBlock>
              <LabelBlock
                label="Date de fin"
                error={errors.endDate?.message}
                icon={Calendar}
              >
                <Input
                  {...register("endDate")}
                  type="date"
                  min={parentStartDate}
                  max={parentEndDate}
                />
              </LabelBlock>
            </div>
            {/* Type de période */}
            <div>
              <LabelBlock
                label="Type de période"
                error={errors.periodType?.message}
                icon={Filter}
              >
                <Select
                  {...register("periodType")}
                  options={periodTypeOptions}
                />
              </LabelBlock>
              <p className="text-sm text-gray-500 mt-2">
                Le type de période détermine comment les tarifs seront calculés
                et affichés.
              </p>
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
                  : selectedSubPeriodId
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
