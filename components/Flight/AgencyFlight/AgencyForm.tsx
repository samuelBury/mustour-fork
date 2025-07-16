"use client";

import React, { useEffect, useMemo } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { flightAgencySchema, FlightAgencyFormData } from "@/types/flight";
import { toast } from "@/components/ui/use-toast";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import { Plus, Save, Trash2, Users } from "lucide-react";
import Select from "@/components/Form/Select";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import {
  clientTypeOptions,
  seatClassOptions,
  seatCategoryOptions,
} from "@/types/seatPurchase";
import { contactOptions } from "@/app/constants/hosting";

interface AgencyFormProps {
  seatPurchases: SeatPurchaseItem[];
  globalAvailableSeats: number;
  agencyMode: "global" | "classes";
  isEditing: boolean;
  initialData?: FlightAgencyFormData;
  onSubmit: (
    data: FlightAgencyFormData,
    newAgency: FlightAgencyFormData
  ) => Promise<FlightAgencyFormData>;
  onCancel: () => void;
  getAvailableSeatsForSeat: (seatId: string) => number;
  calculateRemainingSeatsForPurchase: (seatPurchaseId: string) => number;
}

export default function AgencyForm({
  seatPurchases,
  globalAvailableSeats,
  agencyMode: initialAgencyMode,
  isEditing,
  initialData,
  onSubmit,
  onCancel,
  calculateRemainingSeatsForPurchase,
  getAvailableSeatsForSeat,
}: AgencyFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
  } = useForm<FlightAgencyFormData>({
    resolver: zodResolver(flightAgencySchema),
    defaultValues: initialData || {
      agencyName: "",
      totalSeats: 0,
      flightAgencySeats: [],
    },
  });

  const {
    fields: seatFields,
    append: appendSeat,
    remove: removeSeat,
    replace: replaceSeatFields,
  } = useFieldArray({
    control,
    name: "flightAgencySeats",
  });

  // Observer les assignations en temps réel
  const watchedSeatFields = watch("flightAgencySeats") || [];

  // Regrouper les assignations par seatPurchaseId
  const assignmentsBySeat = useMemo(() => {
    return watchedSeatFields.reduce<
      Record<string, { field: any; index: number }[]>
    >((acc, assignment, index) => {
      const key = assignment.seatPurchaseId;
      if (!acc[key]) acc[key] = [];
      acc[key].push({ field: assignment, index });
      return acc;
    }, {});
  }, [watchedSeatFields]);

  // Initialiser les assignations en mode édition
  useEffect(() => {
    if (isEditing && initialData?.flightAgencySeats?.length) {
      const formattedSeats = initialData.flightAgencySeats.map((seat) => {
        const matchingSeatPurchase = seatPurchases.find(
          (sp) =>
            sp.clientType === seat.clientType &&
            sp.seatClass === seat.seatClass &&
            sp.category === seat.category
        );
        return {
          ...seat,
          seatPurchaseId:
            seat.seatPurchaseId || matchingSeatPurchase?.id || seat.id,
          id: seat.id || seat.seatPurchaseId || matchingSeatPurchase?.id,
        };
      });
      replaceSeatFields(formattedSeats);
    }
  }, [isEditing, initialData, seatPurchases, replaceSeatFields]);

  // Mettre à jour automatiquement le total des sièges en mode "classes"
  useEffect(() => {
    const totalSeatCount = watchedSeatFields?.reduce(
      (sum, seat) => sum + (Number(seat.quantityBase) || 0),
      0
    );
    setValue("totalSeats", totalSeatCount);
  }, [JSON.stringify(watchedSeatFields), setValue]);

  const onFormSubmit = async (data: FlightAgencyFormData) => {
    if (!isEditing && data.totalSeats > globalAvailableSeats) {
      toast({
        title: "Erreur",
        description: `Vous ne pouvez pas assigner plus de ${globalAvailableSeats} sièges au total.`,
        status: "error",
      });
      return;
    }
    const normalizedData = {
      ...data,
      flightAgencySeats: data.flightAgencySeats?.map((seat) => ({
        ...seat,
        seatPurchaseId: seat.seatPurchaseId,
      })),
    };
    await onSubmit(normalizedData, {
      ...normalizedData,
      id: normalizedData.id || new Date().getTime().toString(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit, (errors) => console.log(errors))}
      className="mb-8"
    >
      <BlockTitle
        title={isEditing ? "MODIFIER L'AGENCE" : "NOUVELLE AGENCE"}
        icon={<Users className="w-5 h-5" />}
        color="#C7B198"
        classNames={{
          container: "bg-white shadow-md rounded-lg p-6",
          content: "grid grid-cols-1 md:grid-cols-2 gap-4",
          rightElement: "gap-2 ml-4",
        }}
        outside
        rightElement={
          <>
            <LabelBlock
              className={{
                label: "bg-primary-1000 after:bg-primary-1000 text-black-500",
              }}
              error={errors.agencyName?.message}
              label="Nom de l'agence"
            >
              <Input
                type="text"
                {...register("agencyName")}
                placeholder="Nom de l'agence"
                className="w-full"
              />
            </LabelBlock>
            <LabelBlock
              className={{
                label: "bg-primary-1000 after:bg-primary-1000 text-black-500",
              }}
              error={errors.responsibleName?.message}
              label="Nom du responsable"
            >
              <Input
                type="text"
                {...register("responsibleName")}
                placeholder="Nom du responsable"
                className="w-full"
              />
              <Controller
                name="responsibleRole"
                control={control}
                defaultValue="Manager"
                render={({ field }) => (
                  <Select
                    {...field}
                    className="w-full bg-white p-2 outline-none"
                    options={contactOptions}
                  />
                )}
              />
            </LabelBlock>
          </>
        }
      >
        <div className="md:col-span-2">
          {initialAgencyMode === "classes" ? (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                {/* En-tête de la grille */}
                <div className="grid grid-cols-8 items-center bg-primary-950 text-white font-semibold">
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Type client
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Classe
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Catégorie
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Disponibilité
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Prix de base
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Taxe aéroport
                  </div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2"></div>
                  <div className="text-center border-r border-gray-300 rounded-md p-2">
                    Actions
                  </div>
                </div>
                {seatPurchases.map((seat) => {
                  const assignments = assignmentsBySeat[seat.id] || [];
                  return (
                    <div key={`seat-${seat.id}`} className="mb-4">
                      {/* Ligne principale du siège */}
                      <div className="grid grid-cols-8 items-center border border-black-500 rounded-lg bg-primary-100 font-semibold">
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {clientTypeOptions.find(
                            (opt) => opt.value === seat.clientType
                          )?.label || seat.clientType}
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {seatClassOptions.find(
                            (opt) => opt.value === seat.seatClass
                          )?.label || seat.seatClass}
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {seatCategoryOptions.find(
                            (opt) => opt.value === seat.category
                          )?.label || seat.category}
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          <span className="text-sm font-medium">
                            {calculateRemainingSeatsForPurchase(seat.id) > 0
                              ? `${calculateRemainingSeatsForPurchase(
                                  seat.id
                                )} assignation(s) restante(s)`
                              : "Complet"}
                          </span>
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {seat.basePrice} €
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {seat.airportTax} €
                        </div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2"></div>
                        <div className="text-center border-r border-gray-300 rounded-md p-2">
                          {calculateRemainingSeatsForPurchase(seat.id) > 0 && (
                            <Button
                              type="button"
                              onClick={() =>
                                appendSeat({
                                  clientType: seat.clientType,
                                  seatClass: seat.seatClass,
                                  category: seat.category,
                                  basePrice: seat.basePrice,
                                  airportTax: seat.airportTax,
                                  quantityBase: 0,
                                  seatPurchaseId: seat.id,
                                  sellingPrice:
                                    seat.basePrice + seat.airportTax,
                                  id: seat.id,
                                })
                              }
                              variant="transparent"
                              className="text-blue-500 hover:text-blue-700 mx-1"
                              title="Ajouter ce type de siège"
                            >
                              <Plus size={18} />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Assignations pour le siège */}
                      {assignments.length > 0 && (
                        <div className="ml-8 mr-8 mt-2">
                          {/* En-tête des assignations */}
                          <div className="grid grid-cols-8 items-center bg-[#fff9e0] text-base">
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Type client
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Classe
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Catégorie
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Quantité
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Base
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Taxe
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Prix de vente
                            </div>
                            <div className="text-center border-r border-gray-300 rounded-md p-2">
                              Actions
                            </div>
                          </div>
                          {assignments.map(({ field, index: fieldIndex }) => (
                            <div
                              key={`assignment-${fieldIndex}`}
                              className="grid grid-cols-8 items-center text-lg"
                            >
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.clientType`
                                  )}
                                  options={clientTypeOptions}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.clientType && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .clientType.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.seatClass`
                                  )}
                                  options={seatClassOptions}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.seatClass && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .seatClass.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.category`
                                  )}
                                  options={seatCategoryOptions}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.category && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .category.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Input
                                  type="number"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.quantityBase`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                  placeholder="1"
                                  className="w-full border text-center"
                                  min={1}
                                  max={getAvailableSeatsForSeat(seat.id)}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.quantityBase && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .quantityBase.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                {seat.basePrice} €
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Input
                                  type="number"
                                  step="0.01"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.airportTax`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                  placeholder="0.00"
                                  className="w-full border text-center"
                                  min={0}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.airportTax && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .airportTax.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <Input
                                  type="number"
                                  step="0.01"
                                  {...register(
                                    `flightAgencySeats.${fieldIndex}.sellingPrice`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                  placeholder="0.00"
                                  className="w-full border text-center"
                                  min={0}
                                />
                                {errors.flightAgencySeats?.[fieldIndex]
                                  ?.sellingPrice && (
                                  <span className="text-red-500 text-xs">
                                    {
                                      errors.flightAgencySeats[fieldIndex]
                                        .sellingPrice.message
                                    }
                                  </span>
                                )}
                              </div>
                              <div className="text-center border-r border-gray-300 rounded-md p-2">
                                <button
                                  type="button"
                                  onClick={() => removeSeat(fieldIndex)}
                                  className="text-red-500 hover:text-red-700"
                                  title="Supprimer cette assignation"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            // Mode "global"
            <div className="space-y-4">
              <div className="p-4 border rounded-md">
                <LabelBlock
                  className={{ label: "bg-primary-950 after:bg-primary-950" }}
                  error={errors.totalSeats?.message}
                  label="Nombre total de sièges"
                >
                  <Input
                    type="number"
                    {...register("totalSeats", { valueAsNumber: true })}
                    placeholder="0"
                    className="w-full"
                    min={1}
                    max={globalAvailableSeats}
                  />
                </LabelBlock>
              </div>
            </div>
          )}

          {errors.totalSeats?.message && (
            <div className="text-red-500 text-sm mt-1">
              {errors.totalSeats.message}
            </div>
          )}
          <div className="md:col-span-2 mt-4 flex gap-2 justify-end">
            <Button type="button" onClick={onCancel} variant="secondary">
              Annuler
            </Button>
            <Button type="submit" variant="primary" icon={Save}>
              Enregistrer
            </Button>
          </div>
        </div>
      </BlockTitle>
    </form>
  );
}
