import React from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { OrganigrammeItem } from "@/types/trip";
import { FlightSeatPrice } from "@/types/reservation/flightSearch";
import { getEditUrl } from "@/components/shared/OrganigrammeTable/utils";

interface ReservationRowActionsProps {
  item: OrganigrammeItem;
  isFromTrip: boolean;

  prices?: FlightSeatPrice[];
}

export const ReservationRowActions = ({
  item,
  isFromTrip,
  prices,
}: ReservationRowActionsProps) => {
  if (isFromTrip) {
    return (
      <div className="flex items-center justify-center gap-2">
        <Link href={getEditUrl(item)} target="_blank">
          <div className="p-1 rounded hover:bg-gray-100 cursor-pointer">
            <Eye size={16} className="text-blue-600" />
          </div>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {prices && prices.length > 0 && <PriceMatrix prices={prices} />}
    </div>
  );
};

interface PriceMatrixProps {
  prices: FlightSeatPrice[];
}

const PriceMatrix = ({ prices }: PriceMatrixProps) => {
  const pricesByClass = prices.reduce<Record<string, FlightSeatPrice[]>>(
    (acc, price) => {
      const key = price.seatClass;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(price);
      return acc;
    },
    {}
  );

  const classes = Object.keys(pricesByClass);

  if (classes.length === 0) return null;

  const ageTypes = [...new Set(prices.map((p) => p.ageTypeLabel))];

  return (
    <div className="text-xs">
      <table className="border-collapse">
        <thead>
          <tr>
            <th className="px-1 py-0.5 border text-left">Classe</th>
            {ageTypes.map((age) => (
              <th key={age} className="px-1 py-0.5 border">
                {age}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((seatClass) => (
            <tr key={seatClass}>
              <td className="px-1 py-0.5 border font-medium capitalize">
                {seatClass}
              </td>
              {ageTypes.map((age) => {
                const price = pricesByClass[seatClass]?.find(
                  (p) => p.ageTypeLabel === age
                );
                return (
                  <td key={age} className="px-1 py-0.5 border text-right">
                    {price ? `${price.basePrice}€` : "-"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
