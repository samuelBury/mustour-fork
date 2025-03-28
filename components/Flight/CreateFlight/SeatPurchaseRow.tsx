import React, { useEffect, useState } from "react";
import { Control, useWatch } from "react-hook-form";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import {
  clientTypeOptions,
  seatClassOptions,
  seatCategoryOptions,
} from "@/types/seatPurchase";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { FlightFormData } from "@/types/flight";

interface SeatPurchaseRowProps {
  index: number;
  item: SeatPurchaseItem;
  control: Control<FlightFormData>;
  register: any;
  remove: (index: number) => void;
  errors: any;
}

const SeatPurchaseRow: React.FC<SeatPurchaseRowProps> = ({
  index,
  item,
  control,
  register,
  remove,
  errors,
}) => {
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [pricePerPax, setPricePerPax] = useState<number>(0);

  // Surveiller les changements dans les champs qui affectent les calculs
  const basePrice = useWatch({
    control,
    name: `seatPurchases.${index}.basePrice`,
    defaultValue: item.basePrice || 0,
  });

  const airportTax = useWatch({
    control,
    name: `seatPurchases.${index}.airportTax`,
    defaultValue: item.airportTax || 0,
  });

  const quantity = useWatch({
    control,
    name: `seatPurchases.${index}.quantity`,
    defaultValue: item.quantity || 1,
  });

  // Calculer les prix automatiquement
  useEffect(() => {
    const calculatedPricePerPax = Number(basePrice) + Number(airportTax);
    setPricePerPax(calculatedPricePerPax);

    const calculatedTotalPrice = calculatedPricePerPax * Number(quantity);
    setTotalPrice(calculatedTotalPrice);
  }, [basePrice, airportTax, quantity]);

  // Formater la date
  const formattedDate = item.date
    ? format(new Date(item.date), "dd/MM/yyyy", { locale: fr })
    : format(new Date(), "dd/MM/yyyy", { locale: fr });

  const getFieldClass = (fieldPath: string) =>
    errors?.seatPurchases?.[index]?.[fieldPath]
      ? "border-red-500"
      : "border-gray-300";

  return (
    <tr className="border-b">
      <td className="py-2 px-3 text-center">
        <div className="flex items-center justify-center">
          <span className="mr-1">📅</span>
          <span>{formattedDate}</span>
        </div>
      </td>
      <td className="py-2 px-3">
        <select
          {...register(`seatPurchases.${index}.clientType`)}
          className="w-fit p-2 border rounded"
        >
          {clientTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className="py-2 px-3">
        <select
          {...register(`seatPurchases.${index}.category`)}
          className="w-fit p-2 border rounded"
        >
          {seatCategoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className="py-2 px-3">
        <select
          {...register(`seatPurchases.${index}.seatClass`)}
          className="w-fit p-2 border rounded"
        >
          {seatClassOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className="py-2 px-3 text-center font-bold">
        {totalPrice.toLocaleString("fr-FR")} €
      </td>
      <td className="py-2 px-3">
        <input
          type="number"
          step={0.01}
          {...register(`seatPurchases.${index}.basePrice`)}
          className={`w-full p-2 border rounded text-center ${getFieldClass(
            "basePrice"
          )} `}
        />
      </td>
      <td className="py-2 px-3">
        <input
          type="number"
          step={0.01}
          {...register(`seatPurchases.${index}.airportTax`)}
          className={`w-full p-2 border rounded text-center ${getFieldClass(
            "airportTax"
          )} `}
        />
      </td>
      <td className="py-2 px-3 text-center font-bold">
        {pricePerPax.toLocaleString("fr-FR")} €
      </td>
      <td className="py-2 px-3">
        <input
          type="number"
          step={0.01}
          {...register(`seatPurchases.${index}.quantity`)}
          className={`w-full p-2 border rounded text-center ${getFieldClass(
            "quantity"
          )} `}
        />
      </td>
      <td className="py-2 px-3 text-center">
        <span className="text-lg">✈️</span>
      </td>
      <td className="py-2 px-3 text-center">
        <div className="flex justify-center gap-1">
          <span>👜 10kg</span>
          <span>🧳 20kg</span>
        </div>
      </td>
      <td className="py-2 px-3 text-center">
        <div className="flex justify-center gap-1">
          <span>🚨</span>
          <span>🗓️</span>
        </div>
      </td>
      <td className="py-2 px-3">
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => remove(index)}
            className="p-1 text-red-600 hover:text-red-800"
          >
            🗑️
          </button>
        </div>
      </td>
    </tr>
  );
};

export default SeatPurchaseRow;
