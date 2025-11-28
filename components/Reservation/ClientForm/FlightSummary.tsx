"use client";

import Image from "next/image";
import { SeatSummaryData } from "@/types/reservation/passengerSelection";
import { SeatAssignmentCard } from "../SeatAssignmentCard";
import { formatCurrency } from "@/utils/format";

interface FlightSummaryProps {
  seatSummaryData: SeatSummaryData;
}

export const FlightSummary = ({ seatSummaryData }: FlightSummaryProps) => {
  const allerFlights = seatSummaryData.flights.filter(
    (f) => f.direction === "aller"
  );
  const retourFlights = seatSummaryData.flights.filter(
    (f) => f.direction === "retour"
  );

  const allerTotal = allerFlights.reduce((sum, f) => sum + f.totalPrice, 0);
  const retourTotal = retourFlights.reduce((sum, f) => sum + f.totalPrice, 0);

  if (!seatSummaryData.hasSelections) return null;

  return (
    <div className="w-full flex gap-3 flex-wrap">
      {/* Section Aller */}
      {allerFlights.length > 0 && (
        <div className="border rounded-lg p-4 bg-white shadow-sm flex-wrap">
          <div className="flex gap-3 flex-wrap">
            <div className="flex max-h-fit items-center gap-2 bg-white p-3 rounded-lg shadow-md mb-3 w-fit">
              <span className="text-sm font-semibold mr-3 text-gray-700">
                Aller
              </span>
              <Image
                src="/svgs/plane.svg"
                alt="Avion aller"
                width={80}
                height={80}
              />
            </div>
            <div className="flex gap-3 flex-wrap">
              {allerFlights.map((selection) => (
                <SeatAssignmentCard
                  key={`flight-${selection.flightId}`}
                  selection={selection}
                  type="flight"
                />
              ))}
              {allerFlights.length > 0 && (
                <TotalSummary
                  total={allerTotal}
                  color="green"
                  direction="aller"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Section Retour */}
      {retourFlights.length > 0 && (
        <div className="border rounded-lg p-4 bg-white shadow-sm">
          <div className="flex gap-3">
            <div className="flex items-center max-h-fit gap-2 bg-orange-50 p-3 rounded-lg shadow-md mb-3 w-fit border border-orange-200">
              <span className="text-sm font-semibold mr-3 text-orange-700">
                Retour
              </span>
              <Image
                src="/svgs/plane.svg"
                alt="Avion retour"
                width={80}
                height={80}
                className="transform scale-x-[-1]"
              />
            </div>
            <div className="flex gap-3 flex-wrap">
              {retourFlights.map((selection) => (
                <SeatAssignmentCard
                  key={`flight-${selection.flightId}`}
                  selection={selection}
                  type="flight"
                />
              ))}
              {retourFlights.length > 0 && (
                <TotalSummary
                  total={retourTotal}
                  color="orange"
                  direction="retour"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transferts */}
      {seatSummaryData.transfers.length > 0 && (
        <div className="border rounded-lg p-4 bg-white shadow-sm">
          <div className="flex gap-3 flex-wrap">
            {seatSummaryData.transfers.map((selection) => (
              <SeatAssignmentCard
                key={`transfer-${selection.flightId}`}
                selection={selection}
                type="transfer"
              />
            ))}
          </div>
        </div>
      )}

      {/* Passagers non assignés */}
      {seatSummaryData.unassigned.length > 0 && (
        <div className="rounded-lg p-4 bg-white shadow-sm self-end">
          <div className="text-sm text-gray-500">
            Non assignés:{" "}
            {seatSummaryData.unassigned.map((p) => p.label).join(", ")}
          </div>
        </div>
      )}
    </div>
  );
};

const TotalSummary = ({
  total,
  color,
  direction,
}: {
  total: number;
  color: string;
  direction: "aller" | "retour";
}) => {
  return (
    <div
      className={`flex items-center justify-center bg-${color}-50 border border-${color}-200 rounded-lg p-4 self-end`}
    >
      <div className="text-center">
        <div className="text-xs text-${color}-600 font-medium">
          Total {direction}
        </div>
        <div className="text-lg font-bold text-${color}-700">
          {formatCurrency(total)}
        </div>
      </div>
    </div>
  );
};
