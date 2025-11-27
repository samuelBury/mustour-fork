import { useMemo } from "react";
import {
  ReservationSelections,
  PassengerInfo,
  SeatSummaryData,
  TransformedSelection,
  PASSENGER_TYPE_LABELS,
  PassengerType,
} from "@/types/reservation/passengerSelection";

/**
 * Hook pour calculer le récapitulatif des places assignées aux passagers.
 * Transforme les sélections de vols/transferts en données prêtes à l'affichage.
 *
 * @param passengerSelections - Les sélections de places pour vols et transferts
 * @param passengerInfoList - La liste des passagers avec leurs informations
 * @returns SeatSummaryData avec vols, transferts transformés et passagers non assignés
 */
export const useSeatSummary = (
  passengerSelections: ReservationSelections | undefined,
  passengerInfoList: PassengerInfo[]
): SeatSummaryData => {
  return useMemo(() => {
    // Retour par défaut si pas de sélections
    if (!passengerSelections) {
      return {
        flights: [],
        transfers: [],
        unassigned: [],
        hasSelections: false,
      };
    }

    const allFlights = passengerSelections.flights || [];
    const allTransfers = passengerSelections.transfers || [];
    const hasSelections = allFlights.length > 0 || allTransfers.length > 0;

    /**
     * Trouve le label d'un passager à partir de son type et index.
     * Le label est déjà calculé par createPassengerInfoList.
     */
    const findPassengerLabel = (type: PassengerType, index: number): string => {
      const passenger = passengerInfoList.find(
        (p) => p.type === type && p.index === index
      );
      return passenger?.label || `${PASSENGER_TYPE_LABELS[type]} ${index + 1}`;
    };

    /**
     * Transforme une sélection de vol/transfert en format d'affichage.
     * Ajoute les infos du vol et les labels des passagers.
     */
    const transformSelection = (
      selection: ReservationSelections["flights"][number]
    ): TransformedSelection => ({
      flightId: selection.flightId,
      direction: selection.direction,
      totalPrice: selection.totalPrice,
      flightInfo: {
        departureCity: selection.departureCity || "",
        arrivalCity: selection.arrivalCity || "",
        departureDate: selection.departureDate || "",
      },
      assignments: selection.assignments.map((assignment) => ({
        ...assignment,
        passengerLabel: findPassengerLabel(
          assignment.passengerType,
          assignment.passengerIndex
        ),
      })),
    });

    // Transformer les vols
    const flights = allFlights.map(transformSelection);

    // Transformer les transferts
    const transfers = allTransfers.map(transformSelection);

    // Trouver les passagers non assignés à aucun vol/transfert
    const assignedPassengerKeys = new Set<string>();
    [...allFlights, ...allTransfers].forEach((selection) => {
      selection.assignments.forEach((assignment) => {
        assignedPassengerKeys.add(
          `${assignment.passengerType}-${assignment.passengerIndex}`
        );
      });
    });

    const unassigned = passengerInfoList.filter(
      (passenger) =>
        !assignedPassengerKeys.has(`${passenger.type}-${passenger.index}`)
    );

    return { flights, transfers, unassigned, hasSelections };
  }, [passengerSelections, passengerInfoList]);
};
