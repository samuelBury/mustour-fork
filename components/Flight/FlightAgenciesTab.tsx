"use client";

import { useState, useEffect } from "react";
import {
  FlightAgencyFormData,
  FlightWithMaxBaggageWeight,
} from "@/types/flight";
import { toast } from "@/components/ui/use-toast";
import FlightInfo from "./FlightInfo";
import SeatsInfo from "./SeatInfos";
import AgencyForm from "./AgencyFlight/AgencyForm";
import AgenciesList from "./AgencyFlight/AgencyList";
import Button from "@/components/Button";
import { Plus } from "lucide-react";
import {
  deleteFlightAgency,
  toggleAgencyAccess,
  getAssignedSeatsCount,
  saveFlightAgency,
} from "@/actions/flightAgency.actions";
import {
  SeatClass,
  SeatCategory,
  SeatPurchaseItem,
  ClientType,
} from "@/types/seatPurchase";

interface FlightAgenciesTabProps {
  flight: FlightWithMaxBaggageWeight;
  seatPurchases: SeatPurchaseItem[];
  initialAgencies: FlightAgencyFormData[];
}

export default function FlightAgenciesTab({
  flight,
  seatPurchases = [],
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

  const hasSeatPurchases = seatPurchases.length > 0;

  const [agencyMode, setAgencyMode] = useState<"global" | "classes">(
    hasSeatPurchases ? "classes" : "global"
  );

  useEffect(() => {
    const fetchAvailableSeats = async () => {
      let totalAssignedSeats = 0;
      for (const agency of agencies) {
        if (agency.id !== editingAgencyId) {
          totalAssignedSeats += agency.totalSeats || 0;
        }
      }
      const globalAvailable = flight.totalSeats - totalAssignedSeats;
      setGlobalAvailableSeats(globalAvailable);

      if (hasSeatPurchases) {
        const availableSeatsMap: Record<string, number> = {};
        for (const seatPurchase of seatPurchases) {
          if (seatPurchase.id) {
            const assignedCount = await getAssignedSeatsCount(
              flight.id,
              seatPurchase.id
            );
            const totalAvailable = seatPurchase.quantity || 0;
            availableSeatsMap[seatPurchase.id] = totalAvailable - assignedCount;
            if (editingAgencyId) {
              const editingAgency = agencies.find(
                (a) => a.id === editingAgencyId
              );
              if (editingAgency) {
                const agencyClassSeat = editingAgency?.flightAgencySeats?.find(
                  (s: any) => s.seatPurchaseId === seatPurchase.id
                );
                if (agencyClassSeat) {
                  availableSeatsMap[seatPurchase.id] +=
                    agencyClassSeat.quantity || 0;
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
    agencies,
    editingAgencyId,
    flight.id,
    flight.totalSeats,
    seatPurchases,
    hasSeatPurchases,
  ]);

  const startCreatingAgency = () => {
    setIsCreating(true);
    setEditingAgencyId(null);
    setAgencyMode(hasSeatPurchases ? "classes" : "global");
  };

  const startEditingAgency = (agency: FlightAgencyFormData) => {
    setIsCreating(false);
    setEditingAgencyId(agency.id);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingAgencyId(null);
  };

  const handleDeleteAgency = async (agencyId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette agence ?")) return;
    try {
      const result = await deleteFlightAgency(flight.id, agencyId);
      if (!result.success) {
        toast({ title: "Erreur", description: result.error, status: "error" });
        return;
      }
      toast({
        title: "Succès",
        description: "Agence supprimée avec succès",
        status: "success",
      });
      setAgencies(agencies.filter((agency) => agency.id !== agencyId));
      if (editingAgencyId === agencyId) cancelForm();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la suppression",
        status: "error",
      });
      console.error(error);
    }
  };

  const calculateRemainingSeatsForPurchase = (
    seatPurchaseId: string
  ): number => {
    // Trouver l'achat de siège correspondant
    const seatPurchase = seatPurchases.find(
      (seat) => seat.id === seatPurchaseId
    );
    console.log("seatPurchase", seatPurchase);
    if (!seatPurchase) return 0;

    // Nombre total de sièges disponibles pour cet achat
    const totalSeats = seatPurchase.quantity || 0;

    // Calculer le nombre de sièges déjà alloués aux agences
    const allocatedSeats = agencies.reduce((total, agency) => {
      // Si on est en train d'éditer cette agence, ne pas compter ses allocations
      // if (editingAgencyId && agency.id === editingAgencyId) return total;

      // Additionner toutes les allocations pour ce type de siège
      const agencyAllocated =
        agency.flightAgencySeats?.reduce((sum, seatAllocation) => {
          if (seatAllocation.seatPurchaseId === seatPurchaseId) {
            return sum + (seatAllocation.quantity || 0);
          }
          return sum;
        }, 0) || 0;

      return total + agencyAllocated;
    }, 0);

    // Retourner le nombre de sièges restants
    return Math.max(0, totalSeats - allocatedSeats);
  };

  const getAvailableSeatsForSeat = (seatId: string): number => {
    const seatPurchase = seatPurchases.find((seat) => seat.id === seatId);
    if (!seatPurchase) return 0;

    let available = seatPurchase.quantity || 0;

    agencies.forEach((agency) => {
      if (editingAgencyId && agency.id === editingAgencyId) return;
      agency.flightAgencySeats?.forEach((seatAllocation) => {
        const currentSeatId = seatAllocation.seatPurchaseId;
        if (currentSeatId === seatId) {
          available -= seatAllocation.quantity || 0;
        }
      });
    });

    return available;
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
        toast({ title: "Erreur", description: result.error, status: "error" });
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

  const handleAgencyFormSubmit = async (
    data: FlightAgencyFormData
  ): Promise<FlightAgencyFormData> => {
    setIsSubmitting(true);
    try {
      // Normalisation des données avant envoi
      const normalizedData = {
        ...data,
        flightAgencySeats: data.flightAgencySeats?.map((seat) => ({
          ...seat,
          seatPurchaseId: seat.seatPurchaseId || seat.id,
          clientType: seat.clientType as "adult" | "child" | "infant",
          seatClass: seat.seatClass as
            | "economy"
            | "business"
            | "firstClass"
            | "premium",
          category: seat.category as "premium" | "standard" | "flexible",
        })),
      };

      const result = await saveFlightAgency(flight.id, normalizedData);

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return Promise.reject(new Error(result.error));
      }

      const updatedAgency = result.agency || data;

      if (data.id) {
        setAgencies(
          agencies.map((agency) =>
            agency.id === data.id
              ? {
                  ...agency,
                  ...updatedAgency,
                  flightAgencySeats: updatedAgency.flightAgencySeats?.map(
                    (seat) => ({
                      ...seat,
                      id: seat.id,
                      seatPurchaseId: seat.seatPurchaseId || seat.id,
                      clientType: seat.clientType as
                        | "adult"
                        | "child"
                        | "infant",
                      seatClass: seat.seatClass as
                        | "economy"
                        | "business"
                        | "firstClass"
                        | "premium",
                      category: seat.category as
                        | "premium"
                        | "standard"
                        | "flexible",
                    })
                  ),
                }
              : agency
          )
        );
      } else {
        setAgencies([
          ...agencies,
          {
            ...updatedAgency,
            flightAgencySeats: updatedAgency.flightAgencySeats?.map((seat) => ({
              ...seat,
              id: seat.id,
              seatPurchaseId: seat.seatPurchaseId || seat.id,
              clientType: seat.clientType as "adult" | "child" | "infant",
              seatClass: seat.seatClass as
                | "economy"
                | "business"
                | "firstClass"
                | "premium",
              category: seat.category as "premium" | "standard" | "flexible",
            })),
          },
        ]);
      }

      toast({
        title: "Succès",
        description: `Agence ${
          data.id ? "mise à jour" : "ajoutée"
        } avec succès`,
        variant: "default",
      });

      setIsCreating(false);
      setEditingAgencyId(null);

      return {
        ...updatedAgency,
        flightAgencySeats: updatedAgency.flightAgencySeats?.map((seat) => ({
          ...seat,
          clientType: seat.clientType as "adult" | "child" | "infant",
          seatClass: seat.seatClass as
            | "economy"
            | "business"
            | "firstClass"
            | "premium",
          category: seat.category as "premium" | "standard" | "flexible",
        })),
      };
    } catch (error) {
      console.error("Erreur lors de la soumission du formulaire", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!editingAgencyId || !hasSeatPurchases) return;

    const calculateEditingSeats = async () => {
      const editingAgency = agencies.find((a) => a.id === editingAgencyId);
      if (!editingAgency) return;

      const updatedAvailableSeats: Record<string, number> = {};

      for (const seatPurchase of seatPurchases) {
        if (seatPurchase.id) {
          const assignedCount = await getAssignedSeatsCount(
            flight.id,
            seatPurchase.id
          );
          updatedAvailableSeats[seatPurchase.id] =
            (seatPurchase.quantity || 0) - assignedCount;
        }
      }

      if (editingAgency.flightAgencySeats) {
        for (const seat of editingAgency.flightAgencySeats) {
          const seatId = seat.seatPurchaseId;
          if (seatId) {
            updatedAvailableSeats[seatId] += seat.quantity || 0;
          }
        }
      }

      setAvailableSeats(updatedAvailableSeats);
    };

    calculateEditingSeats();
  }, [editingAgencyId, agencies, hasSeatPurchases, flight.id, seatPurchases]);

  const availableSeatsPurchases = flight?.seatPurchases.reduce(
    (acc, seat) => acc + seat.quantity,
    0
  );

  if (isSubmitting) {
    return <div>Loading...</div>;
  }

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
        handLuggageCount={flight.maxHandLuggageWeight}
        holdLuggageCount={flight.maxHoldLuggageWeight}
      />

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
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
        availableSeats={availableSeatsPurchases}
        allocatedSeats={flight.totalAllocatedSeats}
        remainingSeats={availableSeatsPurchases - flight.totalAllocatedSeats}
      />

      {/* Formulaire d'ajout/édition */}
      {(isCreating || editingAgencyId) && (
        <AgencyForm
          seatPurchases={seatPurchases}
          availableSeats={availableSeats}
          globalAvailableSeats={globalAvailableSeats}
          agencyMode={agencyMode}
          isEditing={!!editingAgencyId}
          calculateRemainingSeatsForPurchase={
            calculateRemainingSeatsForPurchase
          }
          initialData={
            editingAgencyId
              ? agencies.find((a) => a.id === editingAgencyId)
              : undefined
          }
          onCancel={cancelForm}
          onSubmit={handleAgencyFormSubmit}
          getAvailableSeatsForSeat={getAvailableSeatsForSeat}
        />
      )}

      {/* Affichage de la liste des agences */}
      {agencies.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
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
        <AgenciesList
          agencies={agencies}
          seatPurchases={flight.seatPurchases}
          onEdit={startEditingAgency}
          onDelete={handleDeleteAgency}
          onToggleAccess={handleToggleAccess}
        />
      )}
    </div>
  );
}
