"use client";

import { useState, useMemo } from "react";
import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  Controller,
  FieldErrors,
} from "react-hook-form";
import { FlightAgencySeatFormData, FlightFormData } from "@/types/flight";
import { TableForm } from "@/components/Form/TableForm";
import Button from "@/components/Button";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { saleColumns } from "@/components/Flight/utils";
import { useSetAtom, useAtomValue } from "jotai";
import { editModesAtom } from "@/atoms/transport";
import { store } from "@/providers/JotaiProvider";
import BaggageModal from "@/components/Flight/BaggageModal";
import BaggagePolicyModalV2 from "@/components/Flight/Bagages/BaggagePolicyModal";

import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";

interface SaleManagementProps {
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

export const SaleManagement = ({
  control,
  setValue,
  getValues,
  errors,
  flightInfo,
}: SaleManagementProps) => {
  const editModes = useAtomValue(editModesAtom, { store });
  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const [baggageRow, setBaggageRow] = useState<number | null>(null);
  const [useNewBaggageModal, setUseNewBaggageModal] = useState(true);
  const {
    fields: saleFields,
    append: appendSale,
    remove: removeSale,
  } = useFieldArray({
    control,
    name: "flightAgencySeats",
  });

  console.log("SaleManagement rendered", saleFields);

  // Crée une ligne vierge en mode 'sale'
  const makeNewSaleItem = (order: number): FlightAgencySeatFormData => ({
    id: "",
    clientType: "adult",
    seatClass: "economy",
    category: "standard",
    basePrice: 0,
    airportTax: 0,
    quantity: 1,
    baggages: [],
  });

  const columns = useMemo(
    () =>
      saleColumns({
        control,
        flightAgencySeatsFields: saleFields,
        editModes,
        setBaggageRow,
      }),
    [control, saleFields, editModes, setBaggageRow]
  );

  return (
    <BlockTitle
      title="GESTION DES VENTES"
      color="#C7B198"
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "space-y-4",
      }}
      rightElementOutside={
        <div className=" pl-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabelBlock
            label="Type de métier"
            className={{
              label: "after:bg-primary-700 bg-primary-700  font-semibold",
            }}
          >
            <Controller
              name="responsibleAndNames.0.key"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <Select
                  {...field}
                  options={[
                    { value: "travel_agent", label: "Agent de voyage" },
                    { value: "tour_operator", label: "Tour opérateur" },
                    { value: "airline", label: "Compagnie aérienne" },
                    { value: "broker", label: "Courtier" },
                    { value: "corporate", label: "Entreprise" },
                  ]}
                  className="w-full"
                />
              )}
            />
            <Controller
              name="responsibleAndNames.0.value"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <Input
                  {...field}
                  type="text"
                  placeholder="Nom du responsable"
                  className="w-full"
                />
              )}
            />
          </LabelBlock>
        </div>
      }
    >
      <TableForm<FlightAgencySeatFormData>
        columns={columns}
        data={saleFields as unknown as FlightAgencySeatFormData[]}
        onAdd={() => appendSale(makeNewSaleItem(saleFields.length + 1))}
        onRemove={(i) => removeSale(i)}
        addButtonText="+ Ajouter une vente"
        classNames={{
          tableClassName: "w-full",
          headerClassName: "border text-center",
          rowClassName: "border-b hover:bg-gray-50",
          cellClassName: "p-2",
          addButtonClassName:
            "mt-4 px-4 py-2 bg-primary-700 text-white rounded",
        }}
        errors={errors}
        arrayFieldName="flightAgencySeats"
        actions={(item, i) => (
          <div className="flex gap-2">
            <Button
              variant="transparent"
              onClick={() => removeSale(i)}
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
              onClick={() => appendSale(makeNewSaleItem(saleFields.length + 1))}
              className="p-1 text-green-600"
            >
              <Plus size={16} />
            </Button>
          </div>
        )}
      />

      <BaggagePolicyModalV2
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`flightAgencySeats.${baggageRow}.baggages`}
        onClose={() => setBaggageRow(null)}
        passengerInfo={
          baggageRow !== null && saleFields[baggageRow]
            ? {
                type: saleFields[baggageRow].clientType,
                category: saleFields[baggageRow].category,
                seatClass: saleFields[baggageRow].seatClass,
              }
            : undefined
        }
        flightInfo={flightInfo}
      />

      {/* <BaggageModal
          isOpen={baggageRow !== null}
          setValue={setValue}
          getValues={getValues}
          baggageFieldPath={`flightAgencySeats.${baggageRow}.baggages`}
          onClose={() => setBaggageRow(null)}
        /> */}
    </BlockTitle>
  );
};

export default SaleManagement;
