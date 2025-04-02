"use client";

import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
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

interface AgencyFormProps {
  seatPurchases: SeatPurchaseItem[];
  availableSeats: Record<string, number>;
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
  availableSeats,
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
    getValues,
  } = useForm<FlightAgencyFormData>({
    resolver: zodResolver(flightAgencySchema),
    defaultValues: initialData || {
      agencyName: "",
      totalSeats: 0,
      flightAgencySeats:
        seatPurchases.length > 0
          ? [
              {
                id: undefined,
                clientType: "adult",
                seatClass: "economy",
                category: "standard",
                basePrice: 0,
                airportTax: 0,
                quantity: 0,
                sellingPrice: 0,
                seatPurchaseId: seatPurchases[0].id,
              },
            ]
          : [],
    },
  });

  const {
    fields: seatFields,
    append: appendSeat,
    remove: removeSeat,
  } = useFieldArray({
    control,
    name: "flightAgencySeats",
  });

  const watchedSeatFields = watch("flightAgencySeats");
  // Mise à jour automatique du nombre total de sièges en mode "classes"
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

    // Normalisation des données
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

  const availableSeatsCheck = (seat: any) => {
    // Si on a un ID direct, l'utiliser
    if (
      seat.seatPurchaseId &&
      availableSeats[seat.seatPurchaseId] !== undefined
    ) {
      return availableSeats[seat.seatPurchaseId];
    }

    // Si on a juste l'ID
    if (typeof seat === "string" && availableSeats[seat] !== undefined) {
      return availableSeats[seat];
    }

    // Rechercher par propriétés
    if (seat.clientType && seat.seatClass && seat.category) {
      const matchingSeatPurchase = seatPurchases.find(
        (sp) =>
          sp.clientType === seat.clientType &&
          sp.seatClass === seat.seatClass &&
          sp.category === seat.category
      );

      if (matchingSeatPurchase?.id) {
        return availableSeats[matchingSeatPurchase.id] || 0;
      }
    }

    return 0;
  };

  const toggleAgencyMode = () => {
    const currentTotalSeats = getValues("totalSeats");
    if (
      initialAgencyMode === "global" &&
      seatFields.length === 0 &&
      seatPurchases.length > 0
    ) {
      appendSeat({
        clientType: "adult",
        seatClass: "economy",
        category: "standard",
        basePrice: 0,
        airportTax: 0,
        quantity: currentTotalSeats,
        sellingPrice: 0,
      });
    }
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
        }}
      >
        <LabelBlock
          className={{ label: "bg-primary-950 after:bg-primary-950" }}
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
          className={{ label: "bg-primary-950 after:bg-primary-950" }}
          error={errors.responsibleName?.message}
          label="Nom du responsable"
        >
          <Input
            type="text"
            {...register("responsibleName")}
            placeholder="Nom du responsable"
            className="w-full"
          />
        </LabelBlock>

        <LabelBlock
          className={{ label: "bg-primary-950 after:bg-primary-950" }}
          error={errors.responsibleRole?.message}
          label="Poste du responsable"
        >
          <Input
            type="text"
            {...register("responsibleRole")}
            placeholder="Poste du responsable"
            className="w-full"
          />
        </LabelBlock>

        <LabelBlock
          className={{ label: "bg-primary-950 after:bg-primary-950" }}
          error={errors.notes?.message}
          label="Notes"
        >
          <Input
            type="text"
            {...register("notes")}
            placeholder="Notes additionnelles"
            className="w-full"
          />
        </LabelBlock>

        <div className="md:col-span-2">
          <LabelBlock
            className={{ label: "bg-primary-950 after:bg-primary-950" }}
            error={errors.hasAccess?.message}
            label="Accès à l'agence"
          >
            <div className="flex items-center gap-2">
              <Input
                type="checkbox"
                {...register("hasAccess")}
                className="w-4 h-4"
              />
              <span>Autoriser l'accès à cette agence</span>
            </div>
          </LabelBlock>
        </div>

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
                      <th className="py-2 px-3 text-sm border text-center">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {seatPurchases.map((seat) => {
                      // Vérifier si cette configuration est déjà attribuée à l'agence
                      const existingIndex = seatFields.findIndex(
                        (field) => field.id === seat.id
                      );
                      const isAssigned = existingIndex >= 0;

                      return (
                        <tr
                          key={seat.id}
                          className={`border ${
                            isAssigned ? "bg-green-50" : ""
                          }`}
                        >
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
                            {calculateRemainingSeatsForPurchase(seat.id)} places
                            disponibles
                          </td>
                          <td className="p-2 border text-center">
                            {seat.basePrice} €
                          </td>
                          <td className="p-2 border text-center">
                            {seat.airportTax} €
                          </td>
                          <td className="p-2 border text-center">
                            {isAssigned ? (
                              <button
                                type="button"
                                onClick={() => removeSeat(existingIndex)}
                                className="text-red-500 hover:text-red-700 mx-1"
                                title="Retirer ce type de siège"
                              >
                                <Trash2 size={18} />
                              </button>
                            ) : (
                              <button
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
                                className="text-blue-500 hover:text-blue-700 mx-1"
                                title="Ajouter ce type de siège"
                              >
                                <Plus size={18} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {seatFields.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-md font-semibold mb-2">
                    Sièges sélectionnés pour l'agence
                  </h4>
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
                            Nombre de sièges
                          </th>
                          <th className="py-2 px-3 text-sm border text-center">
                            Prix de vente (€)
                          </th>
                          <th className="py-2 px-3 text-sm border text-center">
                            Prix total (€)
                          </th>
                          <th className="py-2 px-3 text-sm border text-center">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {seatFields.map((field, index) => {
                          return (
                            <tr key={field.id} className="border">
                              <td className="p-2 border">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${index}.clientType`
                                  )}
                                  options={clientTypeOptions}
                                />
                                {
                                  errors.flightAgencySeats?.[index]?.clientType
                                    ?.message
                                }
                              </td>
                              <td className="p-2 border">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${index}.seatClass`
                                  )}
                                  options={seatClassOptions}
                                />
                                {
                                  errors.flightAgencySeats?.[index]?.seatClass
                                    ?.message
                                }
                              </td>
                              <td className="p-2 border">
                                <Select
                                  className="w-full"
                                  {...register(
                                    `flightAgencySeats.${index}.category`
                                  )}
                                  options={seatCategoryOptions}
                                />
                                {
                                  errors.flightAgencySeats?.[index]?.category
                                    ?.message
                                }
                              </td>
                              <td className="p-2 border">
                                <Input
                                  type="number"
                                  {...register(
                                    `flightAgencySeats.${index}.quantity`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                  placeholder="0"
                                  className="w-full"
                                  min={1}
                                  max={availableSeatsCheck(field)}
                                />
                              </td>
                              <td className="p-2 border">
                                <Input
                                  type="number"
                                  step="0.01"
                                  {...register(
                                    `flightAgencySeats.${index}.sellingPrice`,
                                    {
                                      valueAsNumber: true,
                                    }
                                  )}
                                  placeholder="0.00"
                                  className="w-full"
                                  min={0}
                                />
                              </td>
                              <td className="p-2 border text-right font-semibold">
                                {(
                                  (watchedSeatFields[index]?.sellingPrice ||
                                    0) *
                                  (watchedSeatFields[index]?.quantity || 0)
                                ).toFixed(2)}
                                €
                              </td>
                              <td className="p-2 border text-center">
                                <button
                                  type="button"
                                  onClick={() => removeSeat(index)}
                                  className="text-red-500 hover:text-red-700"
                                  title="Supprimer cette ligne"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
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

          <div className="mt-4">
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
          </div>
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
