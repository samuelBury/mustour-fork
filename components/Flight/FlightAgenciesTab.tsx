"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  flightAgencySchema,
  FlightAgencyFormData,
  FlightAgencySeatFormData,
  FlightClassFormData,
  FlightRawData,
} from "@/types/flight";
import { toast } from "@/components/ui/use-toast";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import {
  Plus,
  Save,
  Trash2,
  Users,
  Building2,
  Lock,
  Unlock,
  Eye,
  User,
  Briefcase,
} from "lucide-react";
import Select from "@/components/Form/Select";
import {
  saveFlightAgency,
  deleteFlightAgency,
  toggleAgencyAccess,
  getAssignedSeatsCount,
} from "@/actions/flightAgency.actions";
import SeatsInfo from "./SeatInfos";
import FlightInfo from "./FlightInfo";

interface FlightAgenciesTabProps {
  flight: FlightRawData;
  flightClasses: FlightClassFormData[];
  initialAgencies: any[];
}

export default function FlightAgenciesTab({
  flight,
  flightClasses,
  initialAgencies = [],
}: FlightAgenciesTabProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [editingAgencyId, setEditingAgencyId] = useState<string | null>(null);
  const [availableSeats, setAvailableSeats] = useState<Record<string, number>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agencies, setAgencies] = useState(initialAgencies);
  const [globalAvailableSeats, setGlobalAvailableSeats] = useState(0);
  const [hasFlightClasses, setHasFlightClasses] = useState(
    flightClasses.length > 0
  );
  const [agencyMode, setAgencyMode] = useState<"global" | "classes">(
    hasFlightClasses ? "classes" : "global"
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
    watch,
    setValue,
    getValues,
  } = useForm<FlightAgencyFormData>({
    resolver: zodResolver(flightAgencySchema),
    defaultValues: {
      agencyName: "",
      totalSeats: 0,
      flightAgencySeats: hasFlightClasses
        ? [
            {
              flightClassId: flightClasses[0]?.id || "",
              seatCount: 0,
              basePrice: 0,
              airportTax: 0,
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

  useEffect(() => {
    const totalSeatCount = watchedSeatFields.reduce(
      (sum, seat) => sum + (Number(seat.seatCount) || 0),
      0
    );
    if (agencyMode === "classes") {
      setValue("totalSeats", totalSeatCount);
    }
  }, [JSON.stringify(watchedSeatFields), setValue, agencyMode]);

  useEffect(() => {
    const fetchAvailableSeats = async () => {
      // Calcul des sièges globaux disponibles
      let totalAssignedSeats = 0;

      for (const agency of agencies) {
        if (agency.id !== editingAgencyId) {
          totalAssignedSeats += agency.totalSeats || 0;
        }
      }

      const globalAvailable = flight.totalSeats - totalAssignedSeats;
      setGlobalAvailableSeats(globalAvailable);

      if (hasFlightClasses) {
        const availableSeatsMap: Record<string, number> = {};

        for (const flightClass of flightClasses) {
          if (flightClass.id) {
            const assignedCount = await getAssignedSeatsCount(
              flight.id,
              flightClass.id
            );
            const totalAvailable = flightClass.availableSeats || 0;
            availableSeatsMap[flightClass.id] = totalAvailable - assignedCount;

            if (editingAgencyId) {
              const editingAgency = agencies.find(
                (a) => a.id === editingAgencyId
              );
              if (editingAgency) {
                const agencyClassSeat = editingAgency.flightAgencySeats.find(
                  (s: any) => s.flightClassId === flightClass.id
                );
                if (agencyClassSeat) {
                  availableSeatsMap[flightClass.id] +=
                    agencyClassSeat.seatCount;
                }
              }
            }
          }
        }

        setAvailableSeats(availableSeatsMap);
      }
    };

    fetchAvailableSeats();
  }, [
    flight.id,
    flightClasses,
    editingAgencyId,
    agencies,
    hasFlightClasses,
    flight.totalSeats,
  ]);

  const startCreatingAgency = () => {
    setIsCreating(true);
    setEditingAgencyId(null);
    setAgencyMode(hasFlightClasses ? "classes" : "global");
    reset({
      agencyName: "",
      totalSeats: 0,
      flightAgencySeats: hasFlightClasses
        ? [
            {
              flightClassId: flightClasses[0]?.id || "",
              seatCount: 0,
              basePrice: 0,
              airportTax: 0,
            },
          ]
        : [],
    });
  };

  const startEditingAgency = (agency: any) => {
    setIsCreating(false);
    setEditingAgencyId(agency.id);

    const hasClassSeats = agency.flightAgencySeats.length > 0;
    setAgencyMode(hasClassSeats ? "classes" : "global");

    const formattedAgency: FlightAgencyFormData = {
      id: agency.id,
      agencyName: agency.agencyName,
      responsibleName: agency.responsibleName || "",
      responsibleRole: agency.responsibleRole || "",
      totalSeats: agency.totalSeats,
      hasAccess: agency.hasAccess,
      notes: agency.notes || "",
      flightAgencySeats: agency.flightAgencySeats.map((seat: any) => ({
        id: seat.id,
        flightClassId: seat.flightClassId,
        flightClassName: seat.flightClass?.name,
        seatCount: seat.seatCount,
        basePrice: seat.basePrice,
        airportTax: seat.airportTax,
      })),
      flightClients: agency.flightClients || [],
    };

    if (hasFlightClasses && !hasClassSeats && flightClasses.length > 0) {
      formattedAgency.flightAgencySeats = [];
    }

    reset(formattedAgency);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingAgencyId(null);
    reset();
  };

  const onSubmit = async (data: FlightAgencyFormData) => {
    setIsSubmitting(true);

    try {
      // Vérifier que le total des sièges assignés ne dépasse pas le nombre global disponible
      if (data.totalSeats > globalAvailableSeats && !editingAgencyId) {
        toast({
          title: "Erreur",
          description: `Vous ne pouvez pas assigner plus de ${globalAvailableSeats} sièges au total.`,
          status: "error",
        });
        setIsSubmitting(false);
        return;
      }

      if (editingAgencyId) {
        const editingAgency = agencies.find((a) => a.id === editingAgencyId);
        if (
          editingAgency &&
          data.totalSeats > globalAvailableSeats + editingAgency.totalSeats
        ) {
          toast({
            title: "Erreur",
            description: `Vous ne pouvez pas assigner plus de ${
              globalAvailableSeats + editingAgency.totalSeats
            } sièges au total.`,
            status: "error",
          });
          setIsSubmitting(false);
          return;
        }
      }

      if (agencyMode === "global") {
        data.flightAgencySeats = [];
      }

      const result = await saveFlightAgency(flight.id, data);

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error,
          status: "error",
        });
        setIsSubmitting(false);
        return;
      }

      toast({
        title: "Succès",
        description: `Agence ${
          data.id ? "mise à jour" : "ajoutée"
        } avec succès`,
        status: "success",
      });

      if (data.id) {
        setAgencies(
          agencies.map((agency) =>
            agency.id === data.id ? result.agency : agency
          )
        );
      } else {
        setAgencies([...agencies, result.agency]);
      }

      setIsCreating(false);
      setEditingAgencyId(null);
      reset();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue",
        status: "error",
      });
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAgency = async (agencyId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette agence ?")) {
      return;
    }

    try {
      const result = await deleteFlightAgency(flight.id, agencyId);

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error,
          status: "error",
        });
        return;
      }

      toast({
        title: "Succès",
        description: "Agence supprimée avec succès",
        status: "success",
      });

      setAgencies(agencies.filter((agency) => agency.id !== agencyId));

      if (editingAgencyId === agencyId) {
        setEditingAgencyId(null);
        setIsCreating(false);
        reset();
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la suppression",
        status: "error",
      });
      console.error(error);
    }
  };

  const handleToggleAccess = async (
    agencyId: string,
    currentAccess: boolean
  ) => {
    try {
      const result = await toggleAgencyAccess(
        flight.id,
        agencyId,
        !currentAccess
      );

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error,
          status: "error",
        });
        return;
      }

      toast({
        title: "Succès",
        description: `Accès ${
          !currentAccess ? "accordé" : "retiré"
        } avec succès`,
        status: "success",
      });

      setAgencies(
        agencies.map((agency) =>
          agency.id === agencyId
            ? { ...agency, hasAccess: !currentAccess }
            : agency
        )
      );
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue",
        status: "error",
      });
      console.error(error);
    }
  };

  const calculateTotalPrice = (seat: FlightAgencySeatFormData) => {
    const basePrice = Number(seat.basePrice) || 0;
    const airportTax = Number(seat.airportTax) || 0;
    const seatCount = Number(seat.seatCount) || 0;

    return (basePrice + airportTax) * seatCount;
  };

  const getFlightClassName = (flightClassId: string) => {
    const flightClass = flightClasses.find((fc) => fc.id === flightClassId);
    return flightClass?.name || "N/A";
  };

  useEffect(() => {
    setHasFlightClasses(flightClasses.length > 0);
  }, [flightClasses]);

  return (
    <div className="space-y-6">
      <FlightInfo
        departureCountry={flight.departureCountry}
        departureCity={flight.departureCity}
        departureAirport={flight.departureAirport}
        departureTerminal={flight.departureTerminal}
        departureDate={flight.departureDate}
        departureTime={flight.departureTime}
        arrivalCountry={flight.arrivalCountry}
        arrivalCity={flight.arrivalCity}
        arrivalAirport={flight.arrivalAirport}
        arrivalTerminal={flight.arrivalTerminal}
        arrivalDate={flight.arrivalDate}
        arrivalTime={flight.arrivalTime}
        airline={flight.airline}
        flightNumber={flight.flightNumber}
      />
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Attribution de sièges aux agences de voyage
        </h2>

        {!isCreating && !editingAgencyId && (
          <Button onClick={startCreatingAgency} variant="primary" icon={Plus}>
            Ajouter une agence
          </Button>
        )}
      </div>
      <SeatsInfo
        totalSeats={flight.totalSeats}
        availableSeats={flight.totalSeats - flight.totalAllocatedSeats}
        allocatedSeats={flight.totalAllocatedSeats}
        // optionSeats={flight.optionSeats}
        // remainingSeats={flight.remainingSeats}
      />

      {/* Formulaire d'ajout/édition d'agence */}
      {(isCreating || editingAgencyId) && (
        <form
          onSubmit={handleSubmit(onSubmit, (errors) => {
            console.log(errors);
          })}
          className="mb-8"
        >
          <BlockTitle
            title={editingAgencyId ? "MODIFIER L'AGENCE" : "NOUVELLE AGENCE"}
            icon={<Building2 className="w-5 h-5" />}
            color="#C7B198"
            classNames={{
              container: "bg-white shadow-md rounded-lg p-6",
              content: "grid grid-cols-1 md:grid-cols-2 gap-4",
            }}
          >
            <LabelBlock
              className={{
                label: "bg-primary-950 after:bg-primary-950",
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
                label: "bg-primary-950 after:bg-primary-950",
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
            </LabelBlock>

            <LabelBlock
              className={{
                label: "bg-primary-950 after:bg-primary-950",
              }}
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
              className={{
                label: "bg-primary-950 after:bg-primary-950",
              }}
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
                className={{
                  label: "bg-primary-950 after:bg-primary-950",
                }}
                error={errors.hasAccess?.message}
                label="Accès à l'agence"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    {...register("hasAccess")}
                    className="w-4 h-4"
                  />
                  <span>Autoriser l'accès à cette agence</span>
                </div>
              </LabelBlock>
            </div>

            <div className="md:col-span-2 mt-4">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <Users className="h-5 w-5" />
                Attribution des sièges
              </h3>

              {agencyMode === "classes" ? (
                <div className="space-y-4">
                  {seatFields.map((field, index) => (
                    <div
                      key={field.id}
                      className="p-4 border rounded-md relative"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <LabelBlock
                          className={{
                            label: "bg-primary-950 after:bg-primary-950",
                          }}
                          error={
                            errors.flightAgencySeats?.[index]?.flightClassId
                              ?.message
                          }
                          label="Classe de vol"
                        >
                          <Select
                            {...register(
                              `flightAgencySeats.${index}.flightClassId`
                            )}
                            options={flightClasses.map((fc) => ({
                              value: fc.id || "",
                              label: `${fc.name} (${
                                availableSeats[fc.id || ""] || 0
                              } sièges disponibles)`,
                            }))}
                            // value={watch(
                            //   `flightAgencySeats.${index}.flightClassId`
                            // )}
                            onChange={(value) => {
                              const event = { target: { value } };
                              register(
                                `flightAgencySeats.${index}.flightClassId`
                              ).onChange(event);
                            }}
                            className="w-full"
                          />
                        </LabelBlock>

                        <LabelBlock
                          className={{
                            label: "bg-primary-950 after:bg-primary-950",
                          }}
                          error={
                            errors.flightAgencySeats?.[index]?.seatCount
                              ?.message
                          }
                          label="Nombre de sièges"
                        >
                          <Input
                            type="number"
                            {...register(
                              `flightAgencySeats.${index}.seatCount`,
                              {
                                valueAsNumber: true,
                              }
                            )}
                            placeholder="0"
                            className="w-full"
                            min={1}
                            max={
                              availableSeats[
                                watch(
                                  `flightAgencySeats.${index}.flightClassId`
                                )
                              ] || 0
                            }
                          />
                        </LabelBlock>

                        <LabelBlock
                          className={{
                            label: "bg-primary-950 after:bg-primary-950",
                          }}
                          error={
                            errors.flightAgencySeats?.[index]?.basePrice
                              ?.message
                          }
                          label="Prix de base (€)"
                        >
                          <Input
                            type="number"
                            step="0.01"
                            {...register(
                              `flightAgencySeats.${index}.basePrice`,
                              {
                                valueAsNumber: true,
                              }
                            )}
                            placeholder="0.00"
                            className="w-full"
                          />
                        </LabelBlock>

                        <LabelBlock
                          className={{
                            label: "bg-primary-950 after:bg-primary-950",
                          }}
                          error={
                            errors.flightAgencySeats?.[index]?.airportTax
                              ?.message
                          }
                          label="Taxe aéroport (€)"
                        >
                          <Input
                            type="number"
                            step="0.01"
                            {...register(
                              `flightAgencySeats.${index}.airportTax`,
                              { valueAsNumber: true }
                            )}
                            placeholder="0.00"
                            className="w-full"
                          />
                        </LabelBlock>

                        <LabelBlock
                          className={{
                            label: "bg-primary-950 after:bg-primary-950",
                          }}
                          label="Prix total (€)"
                        >
                          <div className="p-2 bg-gray-100 rounded-md font-semibold text-right">
                            {calculateTotalPrice(
                              watchedSeatFields[index]
                            ).toFixed(2)}{" "}
                            €
                          </div>
                        </LabelBlock>
                      </div>

                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => removeSeat(index)}
                          className="absolute top-2 right-2 text-red-500"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      appendSeat({
                        flightClassId: flightClasses[0]?.id || "",
                        seatCount: 0,
                        basePrice: 0,
                        airportTax: 0,
                      })
                    }
                    className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
                  >
                    <Plus size={18} /> Ajouter une classe de siège
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 border rounded-md">
                    <LabelBlock
                      className={{
                        label: "bg-primary-950 after:bg-primary-950",
                      }}
                      error={errors.totalSeats?.message}
                      label="Nombre total de sièges"
                    >
                      <Input
                        type="number"
                        {...register("totalSeats", {
                          valueAsNumber: true,
                        })}
                        placeholder="0"
                        className="w-full"
                        min={1}
                        max={
                          globalAvailableSeats +
                          (editingAgencyId
                            ? agencies.find((a) => a.id === editingAgencyId)
                                ?.totalSeats || 0
                            : 0)
                        }
                      />
                    </LabelBlock>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    // Conserver la valeur totalSeats lors du changement de mode
                    const currentTotalSeats = getValues("totalSeats");

                    setAgencyMode(
                      agencyMode === "global" ? "classes" : "global"
                    );

                    if (agencyMode === "global") {
                      // Passage de global à classes
                      if (seatFields.length === 0 && flightClasses.length > 0) {
                        // Ajouter une classe avec tous les sièges
                        appendSeat({
                          flightClassId: flightClasses[0]?.id || "",
                          seatCount: currentTotalSeats,
                          basePrice: 0,
                          airportTax: 0,
                        });
                      }
                    }
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <Users className="h-4 w-4" />
                  {agencyMode === "global"
                    ? "Passer au mode d'attribution par classes"
                    : "Passer au mode d'attribution global"}
                </button>
              </div>
            </div>

            <div className="md:col-span-2 mt-4 flex gap-2 justify-end">
              <Button type="button" onClick={cancelForm} variant="secondary">
                Annuler
              </Button>
              <Button
                type="submit"
                variant="primary"
                icon={Save}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </BlockTitle>
        </form>
      )}

      {/* Liste des agences */}
      {agencies.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
          <Building2 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">
            Aucune agence assignée
          </h2>
          <p className="text-gray-600 mb-6">
            Commencez par ajouter une agence pour attribuer des sièges.
          </p>
          <Button onClick={startCreatingAgency} variant="primary" icon={Plus}>
            Ajouter votre première agence
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {agencies.map((agency) => (
            <BlockTitle
              key={agency.id}
              title={agency.agencyName}
              icon={<Building2 className="w-5 h-5" />}
              color="#C7B198"
              rightElement={
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      handleToggleAccess(agency.id, agency.hasAccess)
                    }
                    className={`p-2 rounded-full ${
                      agency.hasAccess
                        ? "bg-green-100 text-green-600 hover:bg-green-200"
                        : "bg-red-100 text-red-600 hover:bg-red-200"
                    }`}
                    title={
                      agency.hasAccess ? "Retirer l'accès" : "Donner l'accès"
                    }
                  >
                    {agency.hasAccess ? (
                      <Unlock size={18} />
                    ) : (
                      <Lock size={18} />
                    )}
                  </button>
                  <button
                    onClick={() => startEditingAgency(agency)}
                    className="p-2 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200"
                    title="Modifier"
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    onClick={() => handleDeleteAgency(agency.id)}
                    className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              }
              classNames={{
                container: "bg-white shadow-md rounded-lg",
                titleContainer: "px-6 py-4 justify-between",
                content: "px-6 py-4 border-t",
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1">
                    Total des sièges
                  </h4>
                  <div className="text-lg font-bold">{agency.totalSeats}</div>
                </div>
                {agency.responsibleName && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1 flex items-center gap-1">
                      <User className="w-3 h-3" /> Responsable
                    </h4>
                    <div className="font-medium">
                      {agency.responsibleName}
                      {agency.responsibleRole && (
                        <span className="text-sm text-gray-500 ml-1">
                          ({agency.responsibleRole})
                        </span>
                      )}
                    </div>
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Statut
                  </h4>
                  <div
                    className={`font-medium ${
                      agency.hasAccess ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {agency.hasAccess ? "Accès autorisé" : "Accès non autorisé"}
                  </div>
                </div>
              </div>

              {/* Sièges attribués */}
              <div className="mt-4">
                <h4 className="text-sm font-semibold mb-2">
                  Sièges attribués par classe
                </h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th
                          scope="col"
                          className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          Classe
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          Nombre de sièges
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          Prix de base
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          Taxe aéroport
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          Prix total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {agency.flightAgencySeats.map((seat: any) => (
                        <tr key={seat.id}>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">
                            {seat.flightClass?.name ||
                              getFlightClassName(seat.flightClassId)}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">
                            {seat.seatCount}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">
                            {seat.basePrice.toFixed(2)} €
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">
                            {seat.airportTax.toFixed(2)} €
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm font-semibold">
                            {(
                              (seat.basePrice + seat.airportTax) *
                              seat.seatCount
                            ).toFixed(2)}{" "}
                            €
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-gray-50">
                        <td
                          colSpan={4}
                          className="px-4 py-2 whitespace-nowrap text-sm font-bold text-right"
                        >
                          Total
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm font-bold">
                          {agency.flightAgencySeats
                            .reduce(
                              (sum: number, seat: any) =>
                                sum +
                                (seat.basePrice + seat.airportTax) *
                                  seat.seatCount,
                              0
                            )
                            .toFixed(2)}{" "}
                          €
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Clients */}
              {agency.flightClients && agency.flightClients.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                    <Users className="w-4 h-4" /> Clients enregistrés (
                    {agency.flightClients.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th
                            scope="col"
                            className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            Nom
                          </th>
                          <th
                            scope="col"
                            className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            Email
                          </th>
                          <th
                            scope="col"
                            className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            Téléphone
                          </th>
                          <th
                            scope="col"
                            className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            Classe
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {agency.flightClients.map((client: any) => (
                          <tr key={client.id}>
                            <td className="px-4 py-2 whitespace-nowrap text-sm">
                              {client.firstName} {client.lastName}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm">
                              {client.email || "-"}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm">
                              {client.phone || "-"}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm">
                              {client.seatClass}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </BlockTitle>
          ))}
        </div>
      )}
    </div>
  );
}
