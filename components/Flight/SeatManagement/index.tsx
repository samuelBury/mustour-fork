"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  FieldErrors,
} from "react-hook-form";
import { FlightFormData } from "@/types/flight";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import { TableForm } from "@/components/Form/TableForm";
import BaggageModal from "@/components/Flight/BaggageModal";
import Button from "@/components/Button";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { seatColumns } from "@/components/Flight/utils";
import { useSetAtom, useAtomValue } from "jotai";
import { editModesAtom } from "@/atoms/transport";
import { store } from "@/providers/JotaiProvider";
import SaleManagement from "./SaleManagement";

interface SeatManagementProps {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
}

const SeatManagement = ({
  control,
  setValue,
  getValues,
  errors,
}: SeatManagementProps) => {
  const [activeTab, setActiveTab] = useState<"purchase" | "sale" | "allotment">(
    "sale"
  );
  const [baggageRow, setBaggageRow] = useState<number | null>(null);

  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const editModes = useAtomValue(editModesAtom, { store });

  const {
    fields: seatPurchasesFields,
    append: appendSeatPurchase,
    remove: removeSeatPurchase,
    insert: insertSeatPurchase,
  } = useFieldArray({
    control,
    name: "seatPurchases",
  });

  useEffect(() => {
    seatPurchasesFields.forEach((field, index) => {
      if (field.order !== index + 1) {
        setValue(`seatPurchases.${index}.order`, index + 1);
      }
    });
  }, [seatPurchasesFields, setValue]);

  const makeNewItem = (order: number): SeatPurchaseItem => ({
    id: "",
    clientType: "adult",
    seatClass: "economy",
    category: "standard",
    basePrice: 0,
    airportTax: 0,
    quantity: 1,
    commissions: [],
    seatBaggages: [],
    date: new Date().toISOString().split("T")[0],
    order,
  });

  const tabs = [
    { id: "purchase" as const, label: "Achat" },
    { id: "sale" as const, label: "Vente" },
    { id: "allotment" as const, label: "Allotement" },
  ];

  const purchaseColumns = useMemo(
    () =>
      seatColumns({
        setBaggageRow,
        control,
        editModes,
        seatPurchasesFields,
      }),
    [setBaggageRow, control, editModes, seatPurchasesFields]
  );

  return (
    <div className="space-y-4">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant="transparent"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? "border-teal-500 text-teal-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </nav>
      </div>

      <div className="mt-4">
        {activeTab === "purchase" && (
          <TableForm<SeatPurchaseItem>
            columns={purchaseColumns}
            data={seatPurchasesFields as unknown as SeatPurchaseItem[]}
            onAdd={() =>
              appendSeatPurchase(makeNewItem(seatPurchasesFields.length + 1))
            }
            errors={errors}
            arrayFieldName="seatPurchases"
            onRemove={(i) => removeSeatPurchase(i)}
            actions={(item, i) => (
              <div className="flex gap-2">
                <Button
                  variant="transparent"
                  onClick={() => removeSeatPurchase(i)}
                  className="p-1 text-red-600"
                >
                  <Trash2 size={16} />
                </Button>
                <Button
                  variant="transparent"
                  onClick={() =>
                    setEditModesAtom((m) => ({
                      ...m,
                      [item.id!]: !m[item.id!],
                    }))
                  }
                  className="p-1 text-blue-600"
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  variant="transparent"
                  onClick={() =>
                    insertSeatPurchase?.(i + 1, makeNewItem(i + 2))
                  }
                  className="p-1 text-green-600"
                >
                  <Plus size={16} />
                </Button>
              </div>
            )}
            classNames={{
              tableClassName: "w-full",
              headerClassName: "border text-center",
              rowClassName: "border-b hover:bg-gray-50",
              cellClassName: "p-2",
              addButtonClassName:
                "mt-4 px-4 py-2 bg-primary-700 text-white rounded",
            }}
            addButtonText="+ Ajouter un siège"
          />
        )}

        {activeTab === "sale" && (
          <SaleManagement
            errors={errors}
            control={control}
            setValue={setValue}
            getValues={getValues}
          />
        )}

        {activeTab === "allotment" && (
          <div className="p-8 text-center text-gray-500">Allotement</div>
        )}
      </div>

      <BaggageModal
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`seatPurchases.${baggageRow}.seatBaggages`}
        onClose={() => setBaggageRow(null)}
      />
    </div>
  );
};

export default SeatManagement;
