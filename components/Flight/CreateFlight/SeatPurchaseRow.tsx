import React, { useEffect, useState } from "react";
import { Control, useWatch, UseFormSetValue } from "react-hook-form";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import {
  clientTypeOptions,
  seatClassOptions,
  seatCategoryOptions,
} from "@/types/seatPurchase";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { FlightFormData } from "@/types/flight";
import BaggageModal from "./BaggageModal";
import Button from "@/components/Button";

interface SeatPurchaseRowProps {
  index: number;
  item: SeatPurchaseItem;
  control: Control<FlightFormData>;
  register: any;
  remove: (index: number) => void;
  errors: any;
  setValue: UseFormSetValue<FlightFormData>;
}

const SeatPurchaseRow: React.FC<SeatPurchaseRowProps> = ({
  index,
  item,
  control,
  register,
  remove,
  errors,
  setValue,
}) => {
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [pricePerPax, setPricePerPax] = useState<number>(0);
  const [isBaggageModalOpen, setIsBaggageModalOpen] = useState(false);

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

  const seatBaggages = useWatch({
    control,
    name: `seatPurchases.${index}.seatBaggages`,
    defaultValue: item.seatBaggages || [],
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

  // Calculer le nombre total de bagages à main et en soute
  const handLuggageCount = seatBaggages
    .filter((b) => b.baggageType === "handLuggage")
    .reduce((acc, b) => acc + (b.weight || 0), 0);
  const holdLuggageCount = seatBaggages
    .filter((b) => b.baggageType === "holdLuggage")
    .reduce((acc, b) => acc + (b.weight || 0), 0);

  return (
    <>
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
          {errors.seatPurchases?.[index]?.basePrice && (
            <p className="text-red-500 text-sm">
              {errors.seatPurchases?.[index]?.basePrice?.message}
            </p>
          )}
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
          {errors.seatPurchases?.[index]?.airportTax && (
            <p className="text-red-500 text-sm">
              {errors.seatPurchases?.[index]?.airportTax?.message}
            </p>
          )}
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
          {errors.seatPurchases?.[index]?.quantity && (
            <p className="text-red-500 text-sm">
              {errors.seatPurchases?.[index]?.quantity?.message}
            </p>
          )}
        </td>
        <td className="py-2 px-3 text-center">
          <span className="text-lg">✈️</span>
        </td>
        <td className="">
          <Button
            type="button"
            onClick={() => setIsBaggageModalOpen(true)}
            variant="transparent"
            className="w-full flex items-center justify-center p-0  rounded"
          >
            <div className="flex flex-col items-center">
              <span className="text-sm">{handLuggageCount} kg</span>
              <span className="mx-1">👜</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-sm">{holdLuggageCount} kg</span>
              <span className="mx-1">🧳</span>
            </div>
          </Button>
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

      <BaggageModal
        isOpen={isBaggageModalOpen}
        onClose={() => setIsBaggageModalOpen(false)}
        index={index}
        control={control}
        setValue={setValue}
      />
    </>
  );
};

export default SeatPurchaseRow;
