"use client";

import { useState } from "react";
import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  FieldErrors,
} from "react-hook-form";
import {
  FlightAgencySeatFormData,
  FlightFormData,
  AllotmentAgency,
} from "@/types/flight";

import { TableForm } from "@/components/Form/TableForm";
import Button from "@/components/Button";
import { Building2, Trash2 } from "lucide-react";
import { allotmentColumns } from "@/components/Flight/utils";
import { useSetAtom, useAtomValue } from "jotai";
import { editModesAtom } from "@/atoms/transport";
import { store } from "@/providers/JotaiProvider";
import BaggagePolicyModal from "@/components/Flight/Bagages/BaggagePolicyModal";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import Input from "@/components/Form/Input";
import Image from "@/components/Image/Image";
import { DeleteIcon, EditIcon, NewFolderIcon } from "@/components/icons";
import { contactOptions } from "@/app/constants/hosting";
import Select from "@/components/Form/Select";
import { getRowStyleForAgeType } from "@/utils/ageTypeColors";
import { AgeType, FlightAgeType } from "@/types";
import { SeatPurchaseData } from "@/types/seatPurchase";

interface AllotmentAgencyBlockProps {
  agency: AllotmentAgency;
  agencyIndex: number;
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
  onRemoveAgency: (index: number) => void;
  flightInfo?: {
    transportNumber: string;
    transportCompany: string;
    departureDate: string;
  };
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
  purchaseData?: SeatPurchaseData;
  reservationClasses: { label: string; value: string }[];
}

export const AllotmentAgencyBlock = ({
  agency,
  agencyIndex,
  control,
  setValue,
  getValues,
  errors,
  onRemoveAgency,
  flightInfo,
  ageTypes = [],
  formatAgeTypeDisplay,
  purchaseData,
  reservationClasses,
}: AllotmentAgencyBlockProps) => {
  const editModes = useAtomValue(editModesAtom, { store });
  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const [baggageRow, setBaggageRow] = useState<number | null>(null);

  const {
    fields: seatsFields,
    append: appendSeat,
    remove: removeSeat,
  } = useFieldArray({
    control,
    name: `allotmentAgencies.${agencyIndex}.transportAgencySeats` as any,
    keyName: "fieldId",
  });

  const makeNewAllotmentSeat = (): FlightAgencySeatFormData => ({
    id: crypto.randomUUID(),
    ageTypeId: undefined,
    isAllAges: true, // Par défaut "Tous"
    seatClass: "economy",
    category: "standard",
    basePrice: 0,
    tax: 0,
    quantityBase: 1,
    quantityMax: 0,
    baggages: [],
  });

  const handleAddSeat = () => {
    const newSeat = makeNewAllotmentSeat();
    appendSeat(newSeat);
    setEditModesAtom((m) => ({
      ...m,
      [newSeat.id!]: true,
    }));
    // Update total seats
    const currentTotal = agency.totalSeats || 0;
    setValue(`allotmentAgencies.${agencyIndex}.totalSeats`, currentTotal + 1);
  };

  const handleRemoveSeat = (seatIndex: number) => {
    removeSeat(seatIndex);
    // Update total seats
    const seats = getValues(
      `allotmentAgencies.${agencyIndex}.transportAgencySeats`
    );
    const newTotal =
      seats.reduce((sum, seat) => sum + (seat.quantityBase || 0), 0) -
      (seats[seatIndex]?.quantityBase || 0);
    setValue(`allotmentAgencies.${agencyIndex}.totalSeats`, newTotal);
  };

  const columns = allotmentColumns({
    control,
    transportAgencySeatsFields:
      seatsFields as unknown as FlightAgencySeatFormData[],
    editModes,
    setBaggageRow,
    fieldPrefix:
      `allotmentAgencies.${agencyIndex}.transportAgencySeats` as `allotmentAgencies.${number}.transportAgencySeats`,
    setValue,
    getValues,
    ageTypes,
    formatAgeTypeDisplay,
    purchaseData,
    reservationClasses,
  });

  const getRowStyle = (item: FlightAgencySeatFormData): React.CSSProperties => {
    return getRowStyleForAgeType(
      item,
      ageTypes.map((at) => at.ageType)
    );
  };

  return (
    <>
      <BlockTitle
        title={agency.agencyName || "Nouvelle agence"}
        icon={<Building2 className="w-5 h-5" />}
        color="#C7B198"
        defaultFolded={false}
        classNames={{
          container: "mb-4",
          content: "bg-white p-4",
          title: "text-white capitalize",
        }}
        rightElementOutside={
          <div className="flex items-center gap-2 ml-4">
            <Button
              type="button"
              variant="transparent"
              onClick={() => onRemoveAgency(agencyIndex)}
              className="p-1 text-red-600"
            >
              <Trash2 size={20} />
            </Button>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <LabelBlock
                  className={{
                    label: "bg-primary-1000 after:bg-primary-1000",
                  }}
                  label="Acheteur"
                >
                  <Input
                    {...control.register(
                      `allotmentAgencies.${agencyIndex}.agencyName`
                    )}
                    placeholder="Nom de l'agence"
                  />
                  <Image
                    src="/svgs/icons/search.svg"
                    alt="search"
                    width={32} // Correspond à w-8 (32px)
                    height={32} // Correspond à h-8 (32px)
                    className="w-8 h-8"
                  />
                </LabelBlock>
                <Image
                  src="/svgs/icons/creation2.svg"
                  alt="creation"
                  width={32} // Correspond à w-8
                  height={32} // Correspond à h-8
                  className="w-8 h-8"
                />
              </div>

              <div className="flex items-center gap-2">
                <LabelBlock
                  className={{
                    label: "bg-primary-1000 after:bg-primary-1000",
                  }}
                  label="Responsable"
                >
                  <Select
                    {...control.register(
                      `allotmentAgencies.${agencyIndex}.responsibleRole`
                    )}
                    options={contactOptions}
                    className="w-fit p-2 border rounded bg-white"
                  />
                  <Input
                    {...control.register(
                      `allotmentAgencies.${agencyIndex}.responsibleName`
                    )}
                    placeholder="Nom du responsable"
                    className="w-fit p-2 border rounded bg-white"
                  />
                </LabelBlock>
                <Image
                  src="/svgs/icons/search.svg"
                  alt="search"
                  width={32} // Correspond à w-8
                  height={32} // Correspond à h-8
                  className="w-8 h-8"
                />
                <Image
                  src="/svgs/icons/creation2.svg"
                  alt="creation"
                  width={32} // Correspond à w-8
                  height={32} // Correspond à h-8
                  className="w-8 h-8"
                />
              </div>
            </div>
          </div>
        }
      >
        <>
          <h4 className="text-lg font-semibold mb-3">Sièges alloués</h4>
          <TableForm<FlightAgencySeatFormData>
            columns={columns}
            data={seatsFields as unknown as FlightAgencySeatFormData[]}
            onAdd={handleAddSeat}
            onRemove={handleRemoveSeat}
            addButtonText="+ Créer un allotment"
            getRowStyle={getRowStyle}
            classNames={{
              // tableClassName: "w-full",
              headerClassName: "border text-center",
              rowClassName: "border-b hover:bg-gray-50",
              cellClassName: "p-2",
              addButtonClassName: "mt-4 ",
            }}
            errors={errors}
            arrayFieldName={`allotmentAgencies.${agencyIndex}.transportAgencySeats`}
            actions={(_, i) => (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="transparent"
                  onClick={() => handleRemoveSeat(i)}
                  className="p-1 text-red-600"
                >
                  <DeleteIcon size="md" />
                </Button>
                <Button
                  variant="transparent"
                  onClick={handleAddSeat}
                  className="p-1 text-green-600"
                >
                  <NewFolderIcon size="md" />
                </Button>
                <Button
                  type="button"
                  variant="transparent"
                  onClick={() => {
                    const seat = seatsFields[
                      i
                    ] as unknown as FlightAgencySeatFormData;
                    const seatId = seat?.id || `temp_${i}`;
                    setEditModesAtom((prev) => ({
                      ...prev,
                      [seatId]: !prev[seatId],
                    }));
                  }}
                  className="p-1 text-blue-600"
                >
                  <EditIcon size="md" />
                </Button>
              </div>
            )}
          />
        </>
      </BlockTitle>

      <BaggagePolicyModal
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`allotmentAgencies.${agencyIndex}.transportAgencySeats.${baggageRow}.baggages`}
        onClose={() => setBaggageRow(null)}
        passengerInfo={(() => {
          if (baggageRow !== null && seatsFields[baggageRow]) {
            const seat = seatsFields[
              baggageRow
            ] as unknown as FlightAgencySeatFormData;
            return {
              type: seat.isAllAges ? "all" : seat.ageTypeId,
              category: seat.category,
              seatClass: seat.seatClass,
            };
          }
          return undefined;
        })()}
        flightInfo={flightInfo}
      />
    </>
  );
};

export default AllotmentAgencyBlock;
