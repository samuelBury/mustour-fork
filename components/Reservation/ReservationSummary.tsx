"use client";

import { useMemo } from "react";
import {
  ClipboardList,
  Plane,
  Hotel,
  FileText,
  Save,
  MapPin,
  Building2,
  Calendar,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Button from "@/components/Button";
import { Passenger } from "@/types/reservation";
import {
  ReservationSelections,
  PassengerInfo,
  PASSENGER_TYPE_LABELS,
} from "@/types/reservation/passengerSelection";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";

const TYPE_LABELS: Record<string, string> = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bebe",
};

const TYPE_COLORS: Record<string, string> = {
  adult: "text-slate-600",
  child: "text-blue-500",
  baby: "text-pink-500",
};

interface ReservationSummaryProps {
  passengers: Passenger[];
  passengerSelections: ReservationSelections;
  passengerInfoList: PassengerInfo[];
  wizardHotelSelections: WizardHotelSelection[];
  onRemoveHotelSelection?: (id: string) => void;
  onCreateQuote: () => void;
  onSave: () => void;
  isSubmitting: boolean;
  isCreating: boolean;
  isNewReservation: boolean;
}

export default function ReservationSummary({
  passengers,
  passengerSelections,
  passengerInfoList,
  wizardHotelSelections,
  onRemoveHotelSelection,
  onCreateQuote,
  onSave,
  isSubmitting,
  isCreating,
  isNewReservation,
}: ReservationSummaryProps) {
  // Calculate flights data
  const flightsData = useMemo(() => {
    const flights = passengerSelections.flights || [];
    const totalFlightPrice = flights.reduce((sum, f) => sum + f.totalPrice, 0);
    return { flights, count: flights.length, totalPrice: totalFlightPrice };
  }, [passengerSelections.flights]);

  // Calculate hotels data
  const hotelsData = useMemo(() => {
    const totalHotelPrice = wizardHotelSelections.reduce(
      (sum, h) => sum + h.totalStayPrice,
      0
    );
    return {
      hotels: wizardHotelSelections,
      count: wizardHotelSelections.length,
      totalPrice: totalHotelPrice,
    };
  }, [wizardHotelSelections]);

  // Calculate transfers data
  const transfersData = useMemo(() => {
    const transfers = passengerSelections.transfers || [];
    const totalTransferPrice = transfers.reduce(
      (sum, t) => sum + t.totalPrice,
      0
    );
    return {
      transfers,
      count: transfers.length,
      totalPrice: totalTransferPrice,
    };
  }, [passengerSelections.transfers]);

  // Calculate total price
  const totalPrice = useMemo(() => {
    return (
      flightsData.totalPrice + hotelsData.totalPrice + transfersData.totalPrice
    );
  }, [flightsData.totalPrice, hotelsData.totalPrice, transfersData.totalPrice]);

  // Get passenger label from passengerInfoList
  const getPassengerLabel = (type: string, index: number): string => {
    const passenger = passengerInfoList.find(
      (p) => p.type === type && p.index === index
    );
    return (
      passenger?.label ||
      `${PASSENGER_TYPE_LABELS[type as keyof typeof PASSENGER_TYPE_LABELS]} ${
        index + 1
      }`
    );
  };

  // Format date with error handling
  const formatDateSafe = (dateStr: string, formatStr: string): string => {
    try {
      return format(new Date(dateStr), formatStr, { locale: fr });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-4">
      {/* Header */}
      <h3 className="text-lg font-bold text-[#1e3a5f] mb-4 flex items-center gap-2">
        <ClipboardList className="w-5 h-5" />
        Recapitulatif
      </h3>

      {/* Passagers */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">Passagers</span>
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
            {passengers.length}
          </span>
        </div>
        {passengers.length === 0 ? (
          <p className="text-sm text-slate-400 italic">Aucun passager</p>
        ) : (
          <div className="space-y-1 mt-2">
            {passengers.map((passenger, index) => (
              <div
                key={passenger.linkedClientId || `passenger-${index}`}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-700 truncate max-w-[140px]">
                  {passenger.firstName || passenger.lastName
                    ? `${passenger.firstName || ""} ${
                        passenger.lastName || ""
                      }`.trim()
                    : "Sans nom"}
                </span>
                <span
                  className={`text-xs font-medium ${
                    TYPE_COLORS[passenger.type]
                  }`}
                >
                  {TYPE_LABELS[passenger.type]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Vols */}
      <div className="mb-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">
            <Plane className="w-4 h-4 text-orange-500 inline mr-2" />
            Vols
          </span>
          <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded-full">
            {flightsData.count}
          </span>
        </div>
        {flightsData.count === 0 ? (
          <p className="text-sm text-slate-400 italic">Aucun vol reserve</p>
        ) : (
          <div className="space-y-3 mt-2">
            {flightsData.flights.map((flight) => (
              <div
                key={`${flight.flightId}-${flight.direction}`}
                className="bg-orange-50 rounded-lg p-2"
              >
                <div className="flex items-center gap-1 text-xs text-orange-700 font-medium mb-1">
                  <MapPin className="w-3 h-3" />
                  {flight.departureCity} → {flight.arrivalCity}
                  <span className="ml-auto text-orange-600 uppercase text-[10px]">
                    {flight.direction}
                  </span>
                </div>
                <div className="space-y-1">
                  {flight.assignments.map((assignment, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-600 truncate max-w-[120px]">
                        {getPassengerLabel(
                          assignment.passengerType,
                          assignment.passengerIndex
                        )}
                      </span>
                      <span className="text-orange-600 font-medium">
                        {assignment.price}€
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end mt-1 pt-1 border-t border-orange-200">
                  <span className="text-xs font-semibold text-orange-700">
                    {flight.totalPrice}€
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hotels */}
      <div className="mb-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">
            <Hotel className="w-4 h-4 text-blue-500 inline mr-2" />
            Hebergement
          </span>
          <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
            {hotelsData.count}
          </span>
        </div>
        {hotelsData.count === 0 ? (
          <p className="text-sm text-slate-400 italic">Aucun hotel reserve</p>
        ) : (
          <div className="space-y-3 mt-2">
            {hotelsData.hotels.map((hotelSelection) => (
              <div
                key={hotelSelection.id}
                className="bg-blue-50 rounded-lg p-2 relative"
              >
                {/* Bouton suppression en haut à droite */}
                {onRemoveHotelSelection && (
                  <Button
                    variant="transparent"
                    onClick={() => onRemoveHotelSelection(hotelSelection.id)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-100 p-1 rounded transition-colors"
                    title="Supprimer cette sélection"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}

                {/* Nom hôtel */}
                <span className="text-sm font-semibold text-blue-900 block mb-1">
                  {hotelSelection.hotel.title}
                </span>

                {/* Dates */}
                <div className="flex items-center gap-1 text-xs text-blue-700 mb-2">
                  <Calendar className="w-3 h-3" />
                  {formatDateSafe(hotelSelection.checkInDate, "d MMM")} →{" "}
                  {formatDateSafe(hotelSelection.checkOutDate, "d MMM yyyy")}
                  {hotelSelection.nights > 0 &&
                    ` (${hotelSelection.nights} nuit${
                      hotelSelection.nights > 1 ? "s" : ""
                    })`}
                </div>

                {/* Chambres */}
                <div className="space-y-1 mb-2">
                  {hotelSelection.roomSelections.map((roomSelection, idx) => (
                    <div key={idx} className="text-xs text-slate-600">
                      {roomSelection.room.name} -{" "}
                      {roomSelection.pricePerNight.toFixed(2)}€/nuit
                    </div>
                  ))}
                </div>

                {/* Prix total */}
                <div className="flex justify-end pt-1 border-t border-blue-200">
                  <span className="text-xs font-semibold text-blue-700">
                    {hotelSelection.totalStayPrice.toFixed(2)}€
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transferts */}
      <div className="mb-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">
            <Building2 className="w-4 h-4 text-green-500 inline mr-2" />
            Transferts
          </span>
          <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
            {transfersData.count}
          </span>
        </div>
        {transfersData.count === 0 ? (
          <p className="text-sm text-slate-400 italic">
            Aucun transfert reserve
          </p>
        ) : (
          <div className="space-y-3 mt-2">
            {transfersData.transfers.map((transfer) => (
              <div
                key={`${transfer.flightId}-${transfer.direction}`}
                className="bg-green-50 rounded-lg p-2"
              >
                {/* Villes */}
                <div className="flex items-center gap-1 text-xs text-green-700 font-medium mb-1">
                  <MapPin className="w-3 h-3" />
                  {transfer.departureCity} → {transfer.arrivalCity}
                  <span className="ml-auto text-green-600 uppercase text-[10px]">
                    {transfer.direction}
                  </span>
                </div>

                {/* Passagers assignés */}
                <div className="space-y-1">
                  {transfer.assignments.map((assignment, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-600 truncate max-w-[120px]">
                        {getPassengerLabel(
                          assignment.passengerType,
                          assignment.passengerIndex
                        )}
                      </span>
                      <span className="text-green-600 font-medium">
                        {assignment.price}€
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="flex justify-end mt-1 pt-1 border-t border-green-200">
                  <span className="text-xs font-semibold text-green-700">
                    {transfer.totalPrice}€
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Total */}
      <div className="border-t-2 border-slate-200 pt-4 mt-4">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-slate-700">Total</span>
          <span className="text-xl font-bold text-[#1e3a5f]">
            {totalPrice.toFixed(2)}€
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 space-y-2">
        {!isNewReservation && (
          <Button
            type="button"
            onClick={onCreateQuote}
            disabled={isCreating || isSubmitting}
            className="w-full px-4 py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 transition-colors flex items-center justify-center gap-2 shadow-md"
          >
            <FileText className="w-4 h-4" />
            {isCreating ? "Creation..." : "Creer le devis"}
          </Button>
        )}

        <Button
          type="submit"
          form="reservation-form"
          onClick={onSave}
          disabled={isSubmitting}
          variant="outline"
          className="w-full px-4 py-2 border border-slate-300 text-slate-600 font-medium rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          {isSubmitting
            ? isNewReservation
              ? "Creation..."
              : "Sauvegarde..."
            : "Sauvegarder"}
        </Button>
      </div>
    </div>
  );
}
