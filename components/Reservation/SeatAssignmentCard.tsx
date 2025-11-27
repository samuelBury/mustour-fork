"use client";

import { Plane, User, Baby, Bus } from "lucide-react";
import { formatDate } from "@/utils/date";
import {
  TransformedSelection,
  TransformedAssignment,
  PassengerType,
} from "@/types/reservation/passengerSelection";

type CardType = "flight" | "transfer";

interface SeatAssignmentCardProps {
  selection: TransformedSelection;
  type: CardType;
}

// Constantes de style pour les différents types de cartes
const CARD_STYLES = {
  flight: {
    iconColor: "text-blue-600",
    label: null, // Pas de label supplémentaire pour les vols
  },
  transfer: {
    iconColor: "text-green-600",
    label: "Transfert",
  },
} as const;

/**
 * Retourne l'icône appropriée selon le type de passager.
 */
const PassengerIcon = ({ type }: { type: PassengerType }) => {
  if (type === "baby") {
    return <Baby className="w-4 h-4 text-pink-500" />;
  }
  return <User className="w-4 h-4 text-gray-600" />;
};

/**
 * Retourne l'icône de transport selon le type de carte.
 */
const TransportIcon = ({
  type,
  direction,
}: {
  type: CardType;
  direction: "aller" | "retour";
}) => {
  const colorClass = CARD_STYLES[type].iconColor;
  if (type === "transfer") {
    return <Bus className={`w-4 h-4 ${colorClass}`} />;
  }
  return direction === "aller" ? (
    <Plane className={`w-4 h-4 ${colorClass}`} />
  ) : (
    <Plane className={`w-4 h-4 ${colorClass} transform scale-x-[-1]`} />
  );
};

/**
 * Ligne d'affichage d'un passager assigné.
 */
const AssignmentRow = ({
  assignment,
}: {
  assignment: TransformedAssignment;
}) => (
  <div className="flex justify-between items-center text-sm">
    <div className="flex items-center gap-2">
      <PassengerIcon type={assignment.passengerType} />
      <span>{assignment.passengerLabel}</span>
    </div>
    <div className="flex items-center gap-4">
      <span className="text-gray-500">
        {assignment.seatClass} / {assignment.category}
      </span>
      <span className="font-medium">{assignment.price} EUR</span>
    </div>
  </div>
);

/**
 * Carte affichant les assignations de places pour un vol ou transfert.
 * Affiche les informations du trajet et la liste des passagers avec leurs places.
 */
export const SeatAssignmentCard = ({
  selection,
  type,
}: SeatAssignmentCardProps) => {
  const { flightInfo, direction, totalPrice, assignments } = selection;
  const cardStyle = CARD_STYLES[type];

  return (
    <div className="border rounded p-3 bg-gray-50">
      {/* En-tête avec infos du trajet */}
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <TransportIcon type={type} direction={direction} />

          {/* Label spécial pour les transferts */}
          {cardStyle.label && (
            <span className={`text-xs font-medium ${cardStyle.iconColor}`}>
              {cardStyle.label}
            </span>
          )}

          {/* Villes de départ et d'arrivée */}
          <span className="font-medium">
            {flightInfo.departureCity || "N/A"} →{" "}
            {flightInfo.arrivalCity || "N/A"}
          </span>

          {/* Date de départ */}
          {flightInfo.departureDate && (
            <span className="text-sm text-gray-500">
              {formatDate(new Date(flightInfo.departureDate), "d MMM yyyy")}
            </span>
          )}

          {/* Badge direction Aller/Retour */}
          <span
            className={`px-2 py-0.5 rounded text-xs ${
              direction === "aller"
                ? "bg-blue-100 text-blue-700"
                : "bg-orange-100 text-orange-700"
            }`}
          >
            {direction === "aller" ? "Aller" : "Retour"}
          </span>
        </div>

        {/* Prix total */}
        <span className="font-semibold">{totalPrice} EUR</span>
      </div>

      {/* Liste des passagers assignés */}
      <div className="space-y-1 pl-6">
        {assignments.map((assignment, index) => (
          <AssignmentRow
            key={`${assignment.passengerType}-${assignment.passengerIndex}-${index}`}
            assignment={assignment}
          />
        ))}
      </div>
    </div>
  );
};

export default SeatAssignmentCard;
