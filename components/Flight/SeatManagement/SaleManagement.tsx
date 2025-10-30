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
import BaggagePolicyModal from "@/components/Flight/Bagages/BaggagePolicyModal";
import {
  useFlightAgeTypes,
  formatAgeTypeDisplay,
} from "@/hooks/flight/useFlightAgeTypes";

import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import { getRowStyleForAgeType } from "@/utils/ageTypeColors";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { DeleteIcon } from "@/components/icons";
import { EditIcon } from "@/components/icons";
import { NewFolderIcon } from "@/components/icons";

interface SaleManagementProps {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
  flightInfo?: {
    transportNumber: string;
    transportCompany: string;
    departureDate: string;
  };
  flightId?: string;
  purchaseData: SeatPurchaseData;
  reservationClasses: { label: string; value: string }[];
}

export const SaleManagement = ({
  control,
  setValue,
  getValues,
  errors,
  flightInfo,
  flightId,
  purchaseData,
  reservationClasses,
}: SaleManagementProps) => {
  const { ageTypes } = useFlightAgeTypes(flightId);
  const editModes = useAtomValue(editModesAtom, { store });
  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const [baggageRow, setBaggageRow] = useState<number | null>(null);
  const {
    fields: saleFields,
    append: appendSale,
    remove: removeSale,
  } = useFieldArray({
    control,
    name: "transportAgencySeats",
    keyName: "fieldId",
  });

  // Crée une ligne vierge en mode 'sale'
  const makeNewSaleItem = (
    order: number,
    businessId?: string
  ): FlightAgencySeatFormData => ({
    id: businessId || "",
    isAllAges: true,
    ageTypeId: undefined,
    seatClass: "all",
    category: "standard",
    basePrice: 0,
    tax: 0,
    quantityBase: 1,
    quantityMax: 0,
    baggages: [],
    date: new Date().toISOString().split("T")[0],
    order,
  });

  const handleAddSale = () => {
    const newId = crypto.randomUUID();
    const newItem = makeNewSaleItem(saleFields.length + 1, newId);
    appendSale(newItem);
    setEditModesAtom((m) => ({
      ...m,
      [newId]: true,
    }));
  };

  const columns = useMemo(
    () =>
      saleColumns({
        control,
        transportAgencySeatsFields: saleFields,
        editModes,
        setBaggageRow,
        setValue,
        getValues,
        ageTypes,
        formatAgeTypeDisplay,
        purchaseData,
        reservationClasses,
      }),
    [
      control,
      saleFields,
      editModes,
      setBaggageRow,
      setValue,
      getValues,
      ageTypes,
      purchaseData,
      reservationClasses,
    ]
  );

  const getRowStyle = (item: FlightAgencySeatFormData): React.CSSProperties => {
    return getRowStyleForAgeType(
      item,
      ageTypes.map((at) => at.ageType)
    );
  };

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
        <div className="pl-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabelBlock
            label="Responsable"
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
                    { value: "transportCompany", label: "Compagnie aérienne" },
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
        onAdd={handleAddSale}
        onRemove={(i) => removeSale(i)}
        addButtonText="+ Créer une vente"
        getRowStyle={getRowStyle}
        classNames={{
          tableClassName: "w-full",
          headerClassName: "border text-center",
          rowClassName: "border-b hover:bg-gray-50",
          cellClassName: "p-2",
          addButtonClassName:
            "mt-4 px-4 py-2 bg-primary-700 text-white rounded",
        }}
        errors={errors}
        arrayFieldName="transportAgencySeats"
        actions={(item, i) => (
          <div className="flex gap-2">
            <Button
              variant="transparent"
              onClick={() => removeSale(i)}
              className="p-1 text-red-600"
            >
              <DeleteIcon size="md" />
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
              <EditIcon size="md" />
            </Button>
            <Button
              variant="transparent"
              onClick={handleAddSale}
              className="p-1 text-green-600"
            >
              <NewFolderIcon size="md" />
            </Button>
          </div>
        )}
      />

      <BaggagePolicyModal
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`transportAgencySeats.${baggageRow}.baggages`}
        onClose={() => setBaggageRow(null)}
        passengerInfo={
          baggageRow !== null && saleFields[baggageRow]
            ? {
                type: saleFields[baggageRow].isAllAges
                  ? "all"
                  : saleFields[baggageRow].ageTypeId,
                category: saleFields[baggageRow].category,
                seatClass: saleFields[baggageRow].seatClass,
              }
            : undefined
        }
        flightInfo={flightInfo}
      />
    </BlockTitle>
  );
};

export default SaleManagement;
