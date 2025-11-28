"use client";

import { Plane, User, Baby, Bus } from "lucide-react";
import { formatDate } from "@/utils/date";
import {
  TransformedSelection,
  TransformedAssignment,
  PassengerType,
} from "@/types/reservation/passengerSelection";
import { seatCategoryOptions } from "@/types/seatPurchase";
import { formatCurrency } from "@/utils/format";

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
  <div className="flex justify-between gap-6 items-center text-sm py-2 border-b border-gray-200 last:border-b-0">
    <div className="flex items-center gap-2">
      <PassengerIcon type={assignment.passengerType} />
      <span>{assignment.passengerLabel}</span>
    </div>
    <div className="flex items-center gap-4">
      <div className="border-l border-gray-300 pl-4">
        <div className="text-xs text-gray-400">Classe</div>
        <span className="text-gray-500">{assignment.seatClass}</span>
      </div>
      <div className="border-l border-gray-300 pl-4">
        <div className="text-xs text-gray-400">Catégorie</div>
        <span className="text-gray-500">
          {seatCategoryOptions.find(
            (category) => category.value === assignment.category
          )?.label || assignment.category}
        </span>
      </div>
      <span className="font-medium border-l border-gray-300 pl-4">
        {formatCurrency(assignment.price)}
      </span>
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
    <div className="border rounded p-3 bg-gray-50 flex flex-col justify-between">
      {/* En-tête avec infos du trajet */}
      <div className="flex justify-between items-center mb-2 pb-2 border-b border-gray-300">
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
            <span className="text-sm text-gray-500 border-l border-gray-300 pl-2 ml-2">
              {formatDate(new Date(flightInfo.departureDate), "d MMM yyyy")}
            </span>
          )}

          {/* Badge direction Aller/Retour */}
          <span
            className={`px-2 py-0.5 rounded text-xs ml-2 ${
              direction === "aller"
                ? "bg-blue-100 text-blue-700"
                : "bg-orange-100 text-orange-700"
            }`}
          >
            {direction === "aller" ? "Aller" : "Retour"}
          </span>
        </div>
      </div>

      {/* Liste des passagers assignés */}
      <div className="pl-6 mb-3">
        {assignments.map((assignment, index) => (
          <AssignmentRow
            key={`${assignment.passengerType}-${assignment.passengerIndex}-${index}`}
            assignment={assignment}
          />
        ))}
      </div>

      {/* Prix total en bas */}
      <div className="border-t pt-2 mt-2 flex justify-between items-center">
        <span className="text-sm font-medium text-gray-700">Total</span>
        <span className="font-semibold">{formatCurrency(totalPrice)}</span>
      </div>
    </div>
  );
};

export default SeatAssignmentCard;
