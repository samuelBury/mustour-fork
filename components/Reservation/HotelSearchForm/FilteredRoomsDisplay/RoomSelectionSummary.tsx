import { useMemo } from "react";
import { Edit2 } from "lucide-react";
import Button from "@/components/Button";
import { RoomWithPrices } from "@/types/reservation/hotelSearch";
import { RoomSlot, PassengerInfo } from "../types";
import { calculateRoomPriceForPassengers } from "../roomPriceCalculator";

interface RoomSelectionSummaryProps {
  roomSlots: RoomSlot[];
  roomSelections: Map<string, RoomWithPrices>;
  passengers: PassengerInfo[];
  nights: number;
  onModify: (stepIndex: number) => void;
  onValidate: () => void;
}

/**
 * Composant recapitulatif des selections.
 */
export const RoomSelectionSummary = ({
  roomSlots,
  roomSelections,
  passengers,
  nights,
  onModify,
  onValidate,
}: RoomSelectionSummaryProps) => {
  const { roomPrices, totalStayPrice } = useMemo(() => {
    const prices: {
      slotId: string;
      pricePerNight: number;
      totalPrice: number;
    }[] = [];
    let total = 0;

    roomSlots.forEach((slot) => {
      const room = roomSelections.get(slot.id);
      if (room) {
        const assignedPassengers = passengers.filter((p) => {
          const passengerId = `${p.type}-${p.index}`;
          return slot.assignedPassengerIds.includes(passengerId);
        });
        const priceCalc = calculateRoomPriceForPassengers(
          room.prices,
          assignedPassengers
        );
        const totalPrice = priceCalc.totalPerNight * nights;
        prices.push({
          slotId: slot.id,
          pricePerNight: priceCalc.totalPerNight,
          totalPrice,
        });
        total += totalPrice;
      }
    });

    return { roomPrices: prices, totalStayPrice: total };
  }, [roomSlots, roomSelections, passengers, nights]);

  return (
    <div className="border border-gray-200 rounded-xl p-6 bg-white">
      <h3 className="font-semibold text-xl text-gray-800 mb-6">
        Recapitulatif des chambres
      </h3>

      <div className="space-y-4 mb-6">
        {roomSlots.map((slot, index) => {
          const room = roomSelections.get(slot.id);
          const assignedPassengers = passengers.filter((p) => {
            const passengerId = `${p.type}-${p.index}`;
            return slot.assignedPassengerIds.includes(passengerId);
          });
          const priceData = roomPrices.find((p) => p.slotId === slot.id);

          return (
            <div
              key={slot.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-800">
                    Chambre {index + 1}
                  </span>
                  {room && (
                    <span className="text-emerald-600 text-sm">
                      - {room.name}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  {assignedPassengers.map((p) => p.label).join(", ")}
                </p>
                {priceData && (
                  <p className="text-sm text-gray-600 mt-1">
                    {priceData.pricePerNight.toFixed(2)} EUR/nuit x {nights}{" "}
                    nuit
                    {nights > 1 ? "s" : ""}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4">
                {priceData && (
                  <span className="font-semibold text-emerald-600">
                    {priceData.totalPrice.toFixed(2)} EUR
                  </span>
                )}
                <Button
                  onClick={() => onModify(index)}
                  className="flex text-white items-center gap-1 px-3 py-1.5 text-sm rounded"
                >
                  <Edit2 className="w-4 h-4 text-white" />
                  Modifier
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-gray-200 pt-4">
        <div className="flex items-center justify-between mb-4">
          <span className="text-lg font-semibold text-gray-800">
            Total sejour ({nights} nuit{nights > 1 ? "s" : ""})
          </span>
          <span className="text-2xl font-bold text-emerald-600">
            {totalStayPrice.toFixed(2)} EUR
          </span>
        </div>

        <Button
          onClick={onValidate}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-lg font-medium"
        >
          Valider la selection
        </Button>
      </div>
    </div>
  );
};
