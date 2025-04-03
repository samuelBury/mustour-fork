import React from "react";
import SeatPurchaseRow from "./SeatPurchaseRow";
import { SeatPurchaseFormProps } from "../types";
import { SeatPurchaseItem } from "@/types/seatPurchase";

interface AgnosticSeatPurchaseFormProps extends SeatPurchaseFormProps {
  title?: string;
  headers?: string[];
  tableClassName?: string;
  headerClassName?: string;
  cellClassName?: string;
  buttonClassName?: string;
}

const SeatPurchaseForm: React.FC<AgnosticSeatPurchaseFormProps> = ({
  register,
  control,
  errors,
  fields,
  append,
  remove,
  insert,
  setValue,
  title = "Achats de Sièges",
  headers = [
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
  ],
  tableClassName = "min-w-full",
  headerClassName = "py-2 px-3 text-sm border text-center",
  buttonClassName = "mt-4",
}) => {
  const handleAddRow = () => {
    append({
      id: "",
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
      order: fields.length,
    });
  };

  const handleInsertRow = (index: number) => {
    const newRow: SeatPurchaseItem = {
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
      order: index,
    };

    append(newRow);

    if (fields.length > 0) {
      fields.forEach((field, i) => {
        if (i >= index) {
          setValue(`seatPurchases.${i}.order`, i + 1);
        }
      });
    }
  };

  return (
    <div>
      <h2>{title}</h2>
      <div>
        <table className={tableClassName}>
          <thead className="bg-primary-950 text-white">
            <tr>
              {headers.map((header, index) => (
                <th key={index} className={headerClassName}>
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
                id={field.id}
                item={field}
                control={control}
                register={register}
                remove={remove}
                errors={errors}
                setValue={setValue}
                insertRow={insert}
              />
            ))}
          </tbody>
        </table>
        <button
          type="button"
          onClick={handleAddRow}
          className={buttonClassName}
        >
          + Ajouter une ligne d'achat
        </button>
      </div>
    </div>
  );
};

export default SeatPurchaseForm;
