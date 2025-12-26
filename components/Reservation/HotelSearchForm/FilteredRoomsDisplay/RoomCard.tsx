import { useMemo } from "react";
import { BedDouble, Eye, Check, Users } from "lucide-react";
import Button from "@/components/Button";
import OptionsIcon from "@/components/Hosting/OptionsIcon";
import { RoomWithPrices } from "@/types/reservation/hotelSearch";
import { PassengerInfo } from "../types";
import { calculateRoomPriceForPassengers } from "../roomPriceCalculator";
import { getRoomTypeLabel, getViewLabel, getEquipmentLabel } from "./utils";

interface RoomCardProps {
  room: RoomWithPrices;
  assignedPassengers: PassengerInfo[];
  nights: number;
  onSelect?: () => void;
  isSelected?: boolean;
}

/**
 * Affiche une carte de chambre dans les resultats filtres.
 */
export const RoomCard = ({
  room,
  assignedPassengers,
  nights,
  onSelect,
  isSelected,
}: RoomCardProps) => {
  const priceCalculation = useMemo(
    () => calculateRoomPriceForPassengers(room.prices, assignedPassengers),
    [room.prices, assignedPassengers]
  );

  const hasPassengers = assignedPassengers.length > 0;
  const totalStayPrice = priceCalculation.totalPerNight * nights;

  return (
    <div
      className={`border rounded-lg p-4 bg-white hover:shadow-md transition-shadow ${
        isSelected
          ? "border-emerald-500 ring-2 ring-emerald-200"
          : "border-gray-200"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-gray-800">{room.name}</h4>
        {isSelected && (
          <span className="flex items-center gap-1 text-emerald-600 text-sm">
            <Check className="w-4 h-4" />
            Selectionnee
          </span>
        )}
      </div>

      <div className="flex gap-4">
        <div className="w-40 h-40 bg-gray-100 rounded-lg relative overflow-hidden flex-shrink-0">
          {room.photo ? (
            <img
              src={room.photo}
              alt={room.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BedDouble className="w-8 h-8 text-gray-300" />
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex gap-4 text-sm text-gray-600 mb-3">
            {room.type && (
              <span className="flex items-center gap-1.5">
                <BedDouble className="w-4 h-4" />
                {getRoomTypeLabel(room.type)}
              </span>
            )}
            {room.view && (
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                {getViewLabel(room.view)}
              </span>
            )}
          </div>

          {room.equipmentOptions.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {room.equipmentOptions.map((eq) => (
                <span
                  key={eq.code}
                  className="text-gray-500 text-base"
                  title={eq.label || getEquipmentLabel(eq.code)}
                >
                  <OptionsIcon value={eq.code} />
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-6 text-sm text-gray-600">
            <span>Capacite: {room.capacity} pers.</span>
            <span>Dispo: {room.quantity}</span>
          </div>
        </div>

        <div className="w-80 flex flex-col border-l border-gray-100 pl-4">
          {hasPassengers ? (
            <>
              <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-2">
                <Users className="w-4 h-4" />
                <span>Prix par passager:</span>
              </div>
              <div className="space-y-1 mb-3">
                {priceCalculation.passengers.map((p) => (
                  <div
                    key={p.passengerId}
                    className="flex justify-between text-sm"
                  >
                    <span className="text-gray-700">
                      {p.passengerLabel}
                      {p.isOutsideParentRoom && (
                        <span className="ml-1 text-xs text-orange-500">
                          (seul)
                        </span>
                      )}
                      {p.isSingleRoomSupplement && (
                        <span className="ml-1 text-xs text-blue-500">
                          (individuel)
                        </span>
                      )}
                    </span>
                    <span className="text-gray-900 font-medium">
                      {p.pricePerNight > 0 ? (
                        p.isSingleRoomSupplement && p.baseAdultPrice ? (
                          <span className="flex flex-col items-end">
                            <span>{p.pricePerNight.toFixed(2)} EUR</span>
                            <span className="text-xs text-gray-500">
                              {p.baseAdultPrice.toFixed(2)}€ +{" "}
                              {p.singleRoomSupplementPercent
                                ? `${p.singleRoomSupplementPercent}%`
                                : `${p.singleRoomFixedSupplement?.toFixed(2)}€`}
                            </span>
                          </span>
                        ) : (
                          `${p.pricePerNight.toFixed(2)} EUR`
                        )
                      ) : (
                        "-"
                      )}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-600 text-sm">Total/nuit</span>
                <span className="text-gray-800 font-medium">
                  {priceCalculation.totalPerNight.toFixed(2)} EUR
                </span>
              </div>
              {nights > 0 && (
                <div className="flex justify-between pt-2 mt-2 border-t border-gray-200">
                  <span className="font-semibold text-gray-800 text-sm">
                    {nights} nuit{nights > 1 ? "s" : ""}
                  </span>
                  <span className="font-bold text-emerald-600 text-lg">
                    {totalStayPrice.toFixed(2)} EUR
                  </span>
                </div>
              )}
              {!priceCalculation.hasAllPrices && (
                <p className="text-xs text-orange-500 mt-2">
                  Prix incomplet - certains passagers sans tarif
                </p>
              )}
            </>
          ) : (
            <div className="text-sm text-gray-500 flex items-center justify-center h-full">
              Assignez des passagers pour voir les prix
            </div>
          )}

          {onSelect && (
            <Button
              onClick={onSelect}
              className={`w-full py-2 rounded-lg text-sm mt-auto ${
                isSelected
                  ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  : "bg-emerald-500 hover:bg-emerald-600 text-white"
              }`}
            >
              Selectionner
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
