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
import { useSubPricingPeriod } from "@/hooks/useSubPricingPeriod";
import { RestorationForm } from "../restauration/RestaurationForm";
import RoomPricingSimple from "@/components/Pricing/RoomPricingSimple";
import { Modal } from "@/components/ui/Modal";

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
          <div className="grid gap-6">
            {subPeriods.map((period) => (
              <div
                key={period.id}
                className="border rounded-md bg-white shadow-sm overflow-hidden"
              >
                <div className="p-4 flex justify-between items-center border-b">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {formatPeriodType(period.periodType)}
                    </h3>
                    <div className="mt-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Du {formatDate(period.startDate)} au{" "}
                        {formatDate(period.endDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleEditSubPeriod(period)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRoomPricingModalSubPeriodId(period.id)}
                      title="Configurer les tarifs des chambres pour cette sous-période"
                    >
                      <DollarSign className="w-4 h-4" />
                      Tarifs chambres
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRestorationModalSubPeriodId(period.id)}
                      title="Gérer la restauration de cette sous-période"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      Restauration
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="text-red-500 hover:text-red-600 border-red-500 hover:border-red-600"
                      onClick={() => handleDeleteSubPeriod(period.id as string)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
