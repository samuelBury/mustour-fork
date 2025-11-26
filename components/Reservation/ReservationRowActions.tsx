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
  const pricesByClassAndCategory = prices.reduce<
    Record<string, FlightSeatPrice[]>
  >((acc, price) => {
    const key = `${price.seatClass}-${price.category}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(price);
    return acc;
  }, {});

  const classCategories = Object.keys(pricesByClassAndCategory);

  if (classCategories.length === 0) return null;

  const ageTypes = [...new Set(prices.map((p) => p.ageTypeLabel))];

  return (
    <div className="text-xs">
      <table className="border-collapse">
        <thead>
          <tr>
            <th className="px-1 py-0.5 border text-left">Classe</th>
            <th className="px-1 py-0.5 border text-left">Catégorie</th>
            {ageTypes.map((age) => (
              <th key={age} className="px-1 py-0.5 border">
                {age}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classCategories.map((classCategory) => {
            const [seatClass, category] = classCategory.split("-");
            return (
              <tr key={classCategory}>
                <td className="px-1 py-0.5 border font-medium capitalize">
                  {seatClass}
                </td>
                <td className="px-1 py-0.5 border capitalize">{category}</td>
                {ageTypes.map((age) => {
                  const price = pricesByClassAndCategory[classCategory]?.find(
                    (p) => p.ageTypeLabel === age
                  );
                  return (
                    <td key={age} className="px-1 py-0.5 border text-right">
                      {price ? `${price.basePrice}€` : "-"}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
