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
      (sum, seat) => sum + (Number(seat.quantity) || 0),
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

  // Pour le mode global, on crée une assignation unique si aucun n'existe
  // const toggleAgencyMode = () => {
  //   const currentTotalSeats = getValues("totalSeats");
  //   if (
  //     initialAgencyMode === "global" &&
  //     seatFields.length === 0 &&
  //     seatPurchases.length > 0
  //   ) {
  //     const firstSeat = seatPurchases[0];
  //     appendSeat({
  //       clientType: firstSeat.clientType,
  //       seatClass: firstSeat.seatClass,
  //       category: firstSeat.category,
  //       basePrice: firstSeat.basePrice,
  //       airportTax: firstSeat.airportTax,
  //       quantity: currentTotalSeats,
  //       sellingPrice: firstSeat.basePrice + firstSeat.airportTax,
  //       seatPurchaseId: firstSeat.id,
  //       id: firstSeat.id,
  //     });
  //   }
  // };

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
        "use client"
        <div className="md:col-span-2 mt-4">
          <h3 className="text-lg font-semibold mb-2">Attribution des sièges</h3>
          {initialAgencyMode === "classes" ? (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-primary-950 text-white">
                    <tr>
                      <th className="py-2 px-3 text-sm border text-center">
                        Type client
                      </th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Classe
                      </th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Catégorie
                      </th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Disponibilité
                      </th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Prix de base
                      </th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Taxe aéroport
                      </th>
                      <th className="py-2 px-3 text-sm border text-center"></th>
                      <th className="py-2 px-3 text-sm border text-center">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {seatPurchases.map((seat) => {
                      const assignments = assignmentsBySeat[seat.id] || [];
                      return (
                        <React.Fragment key={`seat-${seat.id}`}>
                          {/* Ligne de siège disponible */}
                          <tr className="bg-primary-100 font-semibold border-t-2 border-primary-500">
                            <td className="p-2 border text-center">
                              {clientTypeOptions.find(
                                (opt) => opt.value === seat.clientType
                              )?.label || seat.clientType}
                            </td>
                            <td className="p-2 border text-center">
                              {seatClassOptions.find(
                                (opt) => opt.value === seat.seatClass
                              )?.label || seat.seatClass}
                            </td>
                            <td className="p-2 border text-center">
                              {seatCategoryOptions.find(
                                (opt) => opt.value === seat.category
                              )?.label || seat.category}
                            </td>
                            <td className="p-2 border text-center">
                              <span className="text-sm font-medium">
                                {calculateRemainingSeatsForPurchase(seat.id) > 0
                                  ? `${calculateRemainingSeatsForPurchase(
                                      seat.id
                                    )} assignation(s) restante`
                                  : "Complet"}
                              </span>
                            </td>
                            <td className="p-2 border text-center">
                              {seat.basePrice} €
                            </td>
                            <td className="p-2 border text-center">
                              {seat.airportTax} €
                            </td>
                            <td className="p-2 border text-center"></td>
                            <td className="p-2 border text-center">
                              {calculateRemainingSeatsForPurchase(seat.id) >
                                0 && (
                                <Button
                                  type="button"
                                  onClick={() =>
                                    appendSeat({
                                      clientType: seat.clientType,
                                      seatClass: seat.seatClass,
                                      category: seat.category,
                                      basePrice: seat.basePrice,
                                      airportTax: seat.airportTax,
                                      quantity: 0,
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
                            </td>
                          </tr>
                          {/* Titre des assignations */}
                          {assignments.length > 0 && (
                            <tr className="bg-green-200">
                              <td
                                colSpan={8}
                                className="p-1 border text-center text-sm font-bold"
                              >
                                Assignations pour ce type de siège (
                                {assignments.length})
                              </td>
                            </tr>
                          )}
                          {/* Lignes d'assignation */}
                          {assignments.map(({ field, index: fieldIndex }) => {
                            const fieldConfig = [
                              {
                                title: "Type client",
                                type: "select",
                                name: `flightAgencySeats.${fieldIndex}.clientType`,
                                options: clientTypeOptions,
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.clientType,
                                className: "w-full",
                              },
                              {
                                title: "Classe",
                                type: "select",
                                name: `flightAgencySeats.${fieldIndex}.seatClass`,
                                options: seatClassOptions,
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.seatClass,
                                className: "w-full",
                              },
                              {
                                title: "Catégorie",
                                type: "select",
                                name: `flightAgencySeats.${fieldIndex}.category`,
                                options: seatCategoryOptions,
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.category,
                                className: "w-full",
                              },
                              {
                                title: "Quantité",
                                type: "input",
                                name: `flightAgencySeats.${fieldIndex}.quantity`,
                                inputType: "number",
                                placeholder: "1",
                                min: 1,
                                max: getAvailableSeatsForSeat(seat.id),
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.quantity,
                                className: "w-full",
                                valueAsNumber: true,
                              },
                              {
                                title: "Prix de base",
                                type: "static",
                                value: `${seat.basePrice} €`,
                              },
                              {
                                title: "Taxe aéroport",
                                type: "input",
                                name: `flightAgencySeats.${fieldIndex}.airportTax`,
                                inputType: "number",
                                step: "0.01",
                                placeholder: "0.00",
                                min: 0,
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.airportTax,
                                className: "w-full",
                                valueAsNumber: true,
                              },
                              {
                                title: "Prix de vente",
                                type: "input",
                                name: `flightAgencySeats.${fieldIndex}.sellingPrice`,
                                inputType: "number",
                                step: "0.01",
                                placeholder: "0.00",
                                min: 0,
                                error:
                                  errors.flightAgencySeats?.[fieldIndex]
                                    ?.sellingPrice,
                                className: "w-full",
                                valueAsNumber: true,
                              },
                              {
                                title: "Actions",
                                type: "action",
                                action: () => removeSeat(fieldIndex),
                              },
                            ];

                            return (
                              <tr
                                key={`assignment-${fieldIndex}`}
                                className="bg-green-50 hover:bg-green-100 transition-colors"
                              >
                                {fieldConfig.map((config, configIndex) => (
                                  <td
                                    key={`field-${configIndex}`}
                                    className="p-2 border text-center"
                                  >
                                    {config.title && (
                                      <span className="text-lg font-bold mb-1">
                                        {config.title}
                                      </span>
                                    )}

                                    {config.type === "select" && (
                                      <>
                                        <Select
                                          className={config.className}
                                          {...register(config.name as any)}
                                          options={config.options}
                                        />
                                        {config.error && (
                                          <span className="text-red-500 text-xs">
                                            {config.error.message}
                                          </span>
                                        )}
                                      </>
                                    )}

                                    {config.type === "input" && (
                                      <>
                                        <Input
                                          type={config.inputType}
                                          step={config.step}
                                          {...register(config.name as any, {
                                            valueAsNumber: config.valueAsNumber,
                                          })}
                                          placeholder={config.placeholder}
                                          className={`${config.className} border text-center`}
                                          min={config.min}
                                          max={config.max}
                                        />
                                        {config.error && (
                                          <span className="text-red-500 text-xs">
                                            {config.error.message}
                                          </span>
                                        )}
                                      </>
                                    )}

                                    {config.type === "static" && (
                                      <span className="text-lg inline-block font-bold mb-1">
                                        {config.value}
                                      </span>
                                    )}

                                    {config.type === "action" && (
                                      <button
                                        type="button"
                                        onClick={config.action}
                                        className="text-red-500 hover:text-red-700"
                                        title="Supprimer cette assignation"
                                      >
                                        <Trash2 size={18} />
                                      </button>
                                    )}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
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

          {/* <div className="mt-4">
            <button
              type="button"
              onClick={toggleAgencyMode}
              className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <Users className="h-4 w-4" />
              {initialAgencyMode === "global"
                ? "Passer au mode d'attribution par classes"
                : "Passer au mode d'attribution global"}
            </button>
          </div> */}
        </div>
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
      </BlockTitle>
    </form>
  );
}
