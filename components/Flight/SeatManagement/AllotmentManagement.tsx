"use client";

import { useState } from "react";
import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  FieldErrors,
} from "react-hook-form";
import { FlightAgencySeatFormData, FlightFormData } from "@/types/flight";
import { TableForm } from "@/components/Form/TableForm";
import Button from "@/components/Button";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { allotmentColumns } from "@/components/Flight/utils";
import { useSetAtom, useAtomValue } from "jotai";
import { editModesAtom } from "@/atoms/transport";
import { store } from "@/providers/JotaiProvider";
import BaggagePolicyModal from "@/components/Flight/Bagages/BaggagePolicyModal";
import BlockTitle from "@/components/BlockTitle";

interface AllotmentManagementProps {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
  flightInfo?: {
    flightNumber: string;
    airline: string;
    departureDate: string;
  };
}

export const AllotmentManagement = ({
  control,
  setValue,
  getValues,
  errors,
  flightInfo,
}: AllotmentManagementProps) => {
  const editModes = useAtomValue(editModesAtom, { store });
  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const [baggageRow, setBaggageRow] = useState<number | null>(null);

  const {
    fields: allotmentSeatsFields,
    append: appendSeat,
    remove: removeSeat,
  } = useFieldArray({
    control,
    name: "flightAgencySeatsAllotment",
    keyName: "fieldId",
  });

  // Crée une ligne vierge en mode 'allotment'
  const makeNewAllotmentItem = (
    businessId?: string
  ): FlightAgencySeatFormData => ({
    id: businessId || "",
    clientType: "adult",
    seatClass: "economy",
    category: "standard",
    basePrice: 0,
    airportTax: 0,
    quantityBase: 1,
    quantityMax: 0,
    baggages: [],
  });

  const handleAddAllotment = () => {
    const newId = crypto.randomUUID();
    const newItem = makeNewAllotmentItem(newId);
    appendSeat(newItem);
    setEditModesAtom((m) => ({
      ...m,
      [newId]: true,
    }));
  };

  const columns = allotmentColumns({
    control,
    flightAgencySeatsFields: allotmentSeatsFields.map((field, idx) => ({
      ...field,
      id: field.id || `temp_${idx}`,
    })) as FlightAgencySeatFormData[],
    editModes,
    setBaggageRow,
    fieldPrefix: "flightAgencySeatsAllotment",
    setValue,
    getValues,
  });

  return (
    <BlockTitle
      title="GESTION DES ALLOTEMENTS"
      color="#8B7355"
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "space-y-4",
      }}
    >
      <TableForm<FlightAgencySeatFormData>
        columns={columns}
        data={allotmentSeatsFields as unknown as FlightAgencySeatFormData[]}
        onAdd={handleAddAllotment}
        onRemove={(i) => removeSeat(i)}
        addButtonText="+ Créer un allotement"
        classNames={{
          tableClassName: "w-full",
          headerClassName: "border text-center",
          rowClassName: "border-b hover:bg-gray-50",
          cellClassName: "p-2",
          addButtonClassName:
            "mt-4 px-4 py-2 bg-primary-700 text-white rounded",
        }}
        errors={errors}
        arrayFieldName="flightAgencySeatsAllotment"
        actions={(item, i) => (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="transparent"
              onClick={() => removeSeat(i)}
              className="p-1 text-red-600"
            >
              <Trash2 size={16} />
            </Button>
            <Button
              type="button"
              variant="transparent"
              onClick={() => {
                const seatId = allotmentSeatsFields[i]?.id || `temp_${i}`;
                setEditModesAtom((prev) => ({
                  ...prev,
                  [seatId]: !prev[seatId],
                }));
              }}
              className="p-1 text-blue-600"
            >
              <Pencil size={16} />
            </Button>
            <Button
              type="button"
              variant="transparent"
              onClick={handleAddAllotment}
              className="p-1 text-green-600"
            >
              <Plus size={16} />
            </Button>
          </div>
        )}
      />

      <BaggagePolicyModal
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`flightAgencySeatsAllotment.${baggageRow}.baggages`}
        onClose={() => setBaggageRow(null)}
        passengerInfo={
          baggageRow !== null && allotmentSeatsFields[baggageRow]
            ? {
                type: allotmentSeatsFields[baggageRow].clientType,
                category: allotmentSeatsFields[baggageRow].category,
                seatClass: allotmentSeatsFields[baggageRow].seatClass,
              }
            : undefined
        }
        flightInfo={flightInfo}
      />
    </BlockTitle>
  );
};

export default AllotmentManagement;
