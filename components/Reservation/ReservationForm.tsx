"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/components/ui/use-toast";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { TripSelector } from "@/components/Reservation/TripSelector";
import { ClientSelector } from "@/components/Reservation/ClientSelector";
import { TemporaryClientForm } from "@/components/Reservation/TemporaryClientForm";
import {
  ReservationFormSchema,
  ReservationFormData,
  ReservationStatus,
} from "@/types/reservation";
import { createReservation } from "@/actions/createReservation";
import { updateReservation } from "@/actions/updateReservation";
import { Save, ArrowLeft } from "lucide-react";
import { Reservation, Trip, Client, TemporaryClient } from "@prisma/client";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
};

interface ReservationFormProps {
  initialData?: ReservationWithRelations;
}

export default function ReservationForm({ initialData }: ReservationFormProps) {
  const router = useRouter();
  const [showTemporaryClient, setShowTemporaryClient] = useState(
    initialData?.temporaryClient ? true : false
  );

  const isNewReservation = !initialData?.id;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormData>({
    resolver: zodResolver(ReservationFormSchema),
    defaultValues: {
      tripId: initialData?.tripId || "",
      clientId: initialData?.clientId || undefined,
      temporaryClient: initialData?.temporaryClient
        ? {
            firstName: initialData.temporaryClient.firstName,
            lastName: initialData.temporaryClient.lastName,
            email: initialData.temporaryClient.email || "",
            phone: initialData.temporaryClient.phone || "",
          }
        : undefined,
    },
  });

  const onSubmit = async (data: ReservationFormData) => {
    try {
      const result = isNewReservation
        ? await createReservation(data)
        : await updateReservation(initialData?.id, data);
      console.log("result", result, initialData);
      if (result.success && result.data) {
        toast({
          title: isNewReservation
            ? "Réservation créée!"
            : "Réservation mise à jour!",
          description: isNewReservation
            ? "La réservation a été créée avec succès"
            : "La réservation a été mise à jour avec succès",
        });
        router.push(`/dashboard/reservation/${result.data.id}`);
      } else {
        toast({
          title: "Erreur",
          description: result.error || "Une erreur est survenue",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error in ReservationForm", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
    }
  };

  const handleClientChange = (clientId: string | undefined) => {
    setValue("clientId", clientId);
    if (clientId) {
      setValue("temporaryClient", undefined);
      setShowTemporaryClient(false);
    }
  };

  const handleCreateTemporary = () => {
    setShowTemporaryClient(true);
    setValue("clientId", undefined);
  };

  const handleCancelTemporary = () => {
    setShowTemporaryClient(false);
    setValue("temporaryClient", undefined);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const statusInfo = initialData
    ? ReservationStatus[initialData.status]
    : ReservationStatus.REQUEST;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <Button
          type="button"
          variant="transparent"
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <BlockTitle
          title={
            isNewReservation
              ? "Nouvelle Réservation"
              : `Réservation #${initialData?.id.slice(0, 8)}`
          }
          icon={<span className="text-2xl">📋</span>}
          color="#1B4965"
          defaultFolded={false}
        >
          <div className="space-y-6">
            {/* Trip selection */}
            <div>
              <TripSelector
                onChange={(tripId) => setValue("tripId", tripId)}
                error={errors.tripId?.message}
              />
            </div>

            {/* Client selection or creation */}
            <div>
              {!showTemporaryClient ? (
                <ClientSelector
                  value={watch("clientId")}
                  onChange={handleClientChange}
                  onCreateTemporary={handleCreateTemporary}
                  error={errors.clientId?.message}
                />
              ) : (
                <TemporaryClientForm
                  register={register}
                  errors={errors}
                  onCancel={handleCancelTemporary}
                />
              )}
            </div>

            {/* Reservation information */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">
                Informations de la réservation
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Statut:</span>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusInfo.bgLight} ${statusInfo.textColor}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Devise:</span>
                  <span className="font-medium">
                    {initialData?.currency || "EUR"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Date de réservation:</span>
                  <span className="font-medium">
                    {initialData
                      ? formatDate(initialData.bookingDate)
                      : formatDate(new Date())}
                  </span>
                </div>
                {initialData?.totalPrice !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Prix total:</span>
                    <span className="font-medium">
                      {initialData.totalPrice
                        ? `${initialData.totalPrice.toFixed(2)} ${
                            initialData.currency
                          }`
                        : "Non défini"}
                    </span>
                  </div>
                )}

                {/* Trip information */}
                {initialData?.trip && (
                  <>
                    <div className="border-t border-blue-200 pt-2 mt-3">
                      <h4 className="font-medium text-gray-700 mb-2">
                        Voyage sélectionné
                      </h4>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Nom:</span>
                          <span className="font-medium">
                            {initialData.trip.name}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Dates:</span>
                          <span className="font-medium">
                            {formatDate(initialData.trip.startDate)} -{" "}
                            {formatDate(initialData.trip.endDate)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Client information */}
                {(initialData?.client || initialData?.temporaryClient) && (
                  <>
                    <div className="border-t border-blue-200 pt-2 mt-3">
                      <h4 className="font-medium text-gray-700 mb-2">
                        {initialData.client ? "Client" : "Client temporaire"}
                      </h4>
                      <div className="space-y-1">
                        {initialData.client ? (
                          <>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-600">Nom:</span>
                              <span className="font-medium">
                                {initialData.client.civility}{" "}
                                {initialData.client.firstName}{" "}
                                {initialData.client.lastName}
                              </span>
                            </div>
                            {initialData.client.reference && (
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">
                                  Référence:
                                </span>
                                <span className="font-medium">
                                  {initialData.client.reference}
                                </span>
                              </div>
                            )}
                            {initialData.client.email && (
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">Email:</span>
                                <span className="font-medium">
                                  {initialData.client.email}
                                </span>
                              </div>
                            )}
                            {initialData.client.phone && (
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">
                                  Téléphone:
                                </span>
                                <span className="font-medium">
                                  {initialData.client.phone}
                                </span>
                              </div>
                            )}
                          </>
                        ) : (
                          initialData.temporaryClient && (
                            <>
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">Nom:</span>
                                <span className="font-medium">
                                  {initialData.temporaryClient.firstName}{" "}
                                  {initialData.temporaryClient.lastName}
                                </span>
                              </div>
                              {initialData.temporaryClient.email && (
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-600">Email:</span>
                                  <span className="font-medium">
                                    {initialData.temporaryClient.email}
                                  </span>
                                </div>
                              )}
                            </>
                          )
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </BlockTitle>

        <div className="mt-6 flex justify-end gap-4">
          <Button
            variant="secondary"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isSubmitting
              ? isNewReservation
                ? "Création en cours..."
                : "Mise à jour en cours..."
              : isNewReservation
              ? "Créer la réservation"
              : "Mettre à jour la réservation"}
          </Button>
        </div>
      </form>
    </div>
  );
}
