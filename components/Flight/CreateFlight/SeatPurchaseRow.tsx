import React, { useEffect, useState } from "react";
import {
  Control,
  useWatch,
  UseFormSetValue,
  Controller,
} from "react-hook-form";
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
import { Pencil, Trash2, Plus } from "lucide-react";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import { editModesAtom } from "@/atoms/transport";
import { useAtom } from "jotai";
import { store } from "@/providers/JotaiProvider";
import { BaggageSection } from "@/components/Flight/BaggageSection";

interface SeatPurchaseRowProps {
  index: number;
  item: SeatPurchaseItem;
  control: Control<FlightFormData>;
  register: any;
  remove: (index: number) => void;
  errors: any;
  setValue: UseFormSetValue<FlightFormData>;
  id: string;
  insertRow?: (index: number, item: SeatPurchaseItem) => void;
}

const SeatPurchaseRow: React.FC<SeatPurchaseRowProps> = ({
  index,
  item,
  control,
  register,
  remove,
  errors,
  setValue,
  id,
  insertRow,
}) => {
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [pricePerPax, setPricePerPax] = useState<number>(0);
  const [isBaggageModalOpen, setIsBaggageModalOpen] = useState(false);
  const [editModes, setEditModes] = useAtom(editModesAtom, { store });
  const editMode = editModes[id] || false;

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
          <Controller
            control={control}
            name={`seatPurchases.${index}.clientType`}
            render={({ field }) => (
              <Select
                {...field}
                className="w-fit p-2 border rounded"
                options={clientTypeOptions}
                disabled={!editMode}
              />
            )}
          />
        </td>
        <td className="py-2 px-3">
          <Controller
            control={control}
            name={`seatPurchases.${index}.category`}
            render={({ field }) => (
              <Select
                {...field}
                className="w-fit p-2 border rounded"
                options={seatCategoryOptions}
                disabled={!editMode}
              />
            )}
          />
        </td>
        <td className="py-2 px-3">
          <Controller
            control={control}
            name={`seatPurchases.${index}.seatClass`}
            render={({ field }) => (
              <Select
                {...field}
                className="w-fit p-2 border rounded"
                options={seatClassOptions}
                disabled={!editMode}
              />
            )}
          />
        </td>
        <td className="py-2 px-3 text-center font-bold">
          {totalPrice.toLocaleString("fr-FR")} €
        </td>
        <td className="py-2 px-3">
          <Input
            type="number"
            step={0.01}
            {...register(`seatPurchases.${index}.basePrice`)}
            className={`w-full p-2 border rounded text-center ${getFieldClass(
              "basePrice"
            )} `}
            disabled={!editMode}
          />
          {errors.seatPurchases?.[index]?.basePrice && (
            <p className="text-red-500 text-sm">
              {errors.seatPurchases?.[index]?.basePrice?.message}
            </p>
          )}
        </td>
        <td className="py-2 px-3">
          <Input
            type="number"
            step={0.01}
            {...register(`seatPurchases.${index}.airportTax`)}
            className={`w-full p-2 border rounded text-center ${getFieldClass(
              "airportTax"
            )} `}
            disabled={!editMode}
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
          <Input
            type="number"
            step={0.01}
            {...register(`seatPurchases.${index}.quantity`)}
            className={`w-full p-2 border rounded text-center ${getFieldClass(
              "quantity"
            )} `}
            disabled={!editMode}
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
            <BaggageSection
              handLuggageCount={handLuggageCount}
              holdLuggageCount={holdLuggageCount}
              classNames={{
                handLuggageText: "text-sm text-black",
                holdLuggageText: "text-sm text-black",
              }}
            />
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
            <Button
              type="button"
              onClick={() => {
                const confirm = window.confirm(
                  "Voulez-vous vraiment supprimer cette ligne ? Les allotements liés à cette ligne seront également supprimés."
                );
                if (confirm) {
                  remove(index);
                }
              }}
              variant="transparent"
              className="p-1 text-red-600 hover:text-red-800"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              onClick={() =>
                setEditModes((prev) => ({
                  ...prev,
                  [id]: !editMode,
                }))
              }
              variant="transparent"
              className="p-1 text-blue-600 hover:text-blue-800"
            >
              <Pencil className="w-4 h-4" />
            </Button>
            {insertRow && (
              <Button
                type="button"
                onClick={() =>
                  insertRow(index + 1, {
                    clientType: "adult",
                    seatClass: "economy",
                    category: "standard",
                    basePrice: 0,
                    airportTax: 0,
                    quantity: 1,
                    baggage: [],
                    seatBaggages: [],
                    commissions: [],
                    date: new Date().toISOString().split("T")[0],
                    order: index + 1,
                  })
                }
                variant="transparent"
                className="p-1 text-green-600 hover:text-green-800"
                title="Insérer une ligne en dessous"
              >
                <Plus className="w-4 h-4" />
              </Button>
            )}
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
