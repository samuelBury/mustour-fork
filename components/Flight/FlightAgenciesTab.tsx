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
import { SeatPurchaseItem } from "@/types/seatPurchase";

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

  // Calcul et mise à jour des sièges disponibles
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
                  (s: any) => s.flightClassId === seatPurchase.id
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

  // Gestion du mode création/édition
  const startCreatingAgency = () => {
    setIsCreating(true);
    setEditingAgencyId(null);
    setAgencyMode(hasSeatPurchases ? "classes" : "global");
  };

  const startEditingAgency = (agency: any) => {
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
    data: FlightAgencyFormData,
    newAgency: FlightAgencyFormData
  ): Promise<FlightAgencyFormData> => {
    setIsSubmitting(true);
    try {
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

      setIsCreating(false);
      setEditingAgencyId(null);

      // if (data.id) {
      //   setAgencies(
      //     agencies.map((agency) => (agency.id === data.id ? newAgency : agency))
      //   );
      // } else {
      //   setAgencies([...agencies, newAgency]);
      // }
      return newAgency;
    } catch (error) {
      console.error("Erreur lors de la soumission du formulaire", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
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

      setIsCreating(false);
      setEditingAgencyId(null);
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

  if (isSubmitting) {
    return <div>Loading...</div>;
  }
  console.log(
    "flight agency",
    agencies,
    agencies.find((a) => a.id === editingAgencyId)
  );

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
        availableSeats={flight.totalSeats - flight.totalAllocatedSeats}
        allocatedSeats={flight.totalAllocatedSeats}
      />

      {/* Formulaire d'ajout/édition */}
      {(isCreating || editingAgencyId) && (
        <AgencyForm
          seatPurchases={seatPurchases}
          availableSeats={availableSeats}
          globalAvailableSeats={globalAvailableSeats}
          agencyMode={agencyMode}
          isEditing={!!editingAgencyId}
          initialData={
            editingAgencyId
              ? agencies.find((a) => a.id === editingAgencyId)
              : undefined
          }
          onCancel={cancelForm}
          onSubmit={handleAgencyFormSubmit}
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
