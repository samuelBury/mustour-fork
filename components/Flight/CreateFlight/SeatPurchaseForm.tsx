import React from "react";

import SeatPurchaseRow from "./SeatPurchaseRow";
import BlockTitle from "@/components/BlockTitle";
import { SeatPurchaseFormProps } from "./types";
import { Plus } from "lucide-react";

const SeatPurchaseForm: React.FC<SeatPurchaseFormProps> = ({
  register,
  control,
  errors,
  fields,
  append,
  remove,
  setValue,
}) => {
  const headers = [
    "Date",
    "Type client",
    "Catégorie",
    "Classe",
    "Prix Total",
    "Prix de Base",
    "Taxe Aéroport",
    "Prix Par Pax",
    "Nombre places",
    "Plan avion",
    "Bagages",
    "Commissions",
    "Actions",
  ];

  const handleAddRow = () => {
    append({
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
    });
  };

  return (
    <div className="space-y-4">
      <BlockTitle
        title="Achats de Sièges"
        classNames={{
          titleContainer: "text-white",
        }}
      >
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border-collapse">
            <thead className="bg-[#004b80] text-white">
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={index}
                    className="py-2 px-3 text-sm border border-gray-300 text-center"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <SeatPurchaseRow
                  key={field.id}
                  index={index}
                  item={field}
                  control={control}
                  register={register}
                  remove={remove}
                  errors={errors}
                  setValue={setValue}
                />
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex justify-between">
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
            >
              <Plus size={18} /> Ajouter une ligne d'achat
            </button>
          </div>
        </div>
      </BlockTitle>
    </div>
  );
};

export default SeatPurchaseForm;
