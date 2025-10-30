"use client";

import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  FieldErrors,
} from "react-hook-form";
import { FlightFormData, AllotmentAgency } from "@/types/flight";
import Button from "@/components/Button";
import { Plus } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import AllotmentAgencyBlock from "./AllotmentAgencyBlock";
import {
  formatAgeTypeDisplay,
  useFlightAgeTypes,
} from "@/hooks/flight/useFlightAgeTypes";
import { SeatPurchaseData } from "@/types/seatPurchase";

interface AllotmentManagementProps {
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

export const AllotmentManagement = ({
  control,
  setValue,
  getValues,
  errors,
  flightInfo,
  flightId,
  purchaseData,
  reservationClasses,
}: AllotmentManagementProps) => {
  const { ageTypes } = useFlightAgeTypes(flightId);
  // Fonction pour formater l'affichage des types d'âge

  const {
    fields: agencyFields,
    append: appendAgency,
    remove: removeAgency,
  } = useFieldArray({
    control,
    name: "allotmentAgencies",
    keyName: "fieldId",
  });

  const makeNewAllotmentAgency = (): AllotmentAgency => ({
    id: crypto.randomUUID(),
    agencyName: "",
    responsibleName: "",
    responsibleRole: "",
    totalSeats: 0,
    hasAccess: false,
    transportAgencySeats: [],
  });

  const handleAddAgency = () => {
    const newAgency = makeNewAllotmentAgency();
    appendAgency(newAgency);
  };

  const handleRemoveAgency = (index: number) => {
    removeAgency(index);
  };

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
      <div className="space-y-4">
        {agencyFields.map((agency, index) => (
          <AllotmentAgencyBlock
            key={agency.fieldId}
            agency={agency as AllotmentAgency}
            agencyIndex={index}
            control={control}
            setValue={setValue}
            getValues={getValues}
            errors={errors}
            onRemoveAgency={handleRemoveAgency}
            flightInfo={flightInfo}
            ageTypes={ageTypes}
            formatAgeTypeDisplay={formatAgeTypeDisplay}
            purchaseData={purchaseData}
            reservationClasses={reservationClasses}
          />
        ))}

        <Button
          type="button"
          onClick={handleAddAgency}
          className="mt-4 px-4 py-2 rounded flex items-center gap-2"
        >
          <Plus size={20} />
          Ajouter une agence d'allotement
        </Button>

        {agencyFields.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Aucune agence d'allotement. Cliquez sur le bouton ci-dessus pour en
            ajouter une.
          </div>
        )}
      </div>
    </BlockTitle>
  );
};

export default AllotmentManagement;
