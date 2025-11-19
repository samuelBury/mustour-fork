"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Control,
  UseFormSetValue,
  UseFormGetValues,
  useFieldArray,
  FieldErrors,
} from "react-hook-form";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { FlightFormData, flightSchema } from "@/types/flight";
import { TransportType } from "@/types/transportConfig";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import { TableForm } from "@/components/Form/TableForm";
import BaggagePolicyModal from "@/components/Flight/Bagages/BaggagePolicyModal";

import Button from "@/components/Button";
import { seatColumns } from "@/components/Flight/utils";
import { useSetAtom, useAtomValue } from "jotai";
import { editModesAtom } from "@/atoms/transport";
import { store } from "@/providers/JotaiProvider";
import SaleManagement from "./SaleManagement";
import AllotmentManagement from "./AllotmentManagement";
import FlightInfo from "@/components/Flight/FlightInfo";
import SeatsInfos from "@/components/Flight/SeatInfos";
import { updateFlightSeats } from "@/actions/flight.actions";
import { toast } from "@/components/ui/use-toast";
import { logger } from "@/utils/logger";
import {
  useFlightAgeTypes,
  formatAgeTypeDisplay,
} from "@/hooks/flight/useFlightAgeTypes";
import { getRowStyleForAgeType } from "@/utils/ageTypeColors";
import useSWR from "swr";
import { getOrganizations } from "@/actions/user.actions";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { useSeatPurchaseData } from "@/hooks/flight/useSeatPurchaseData";
import { fetcher } from "@/utils/request";
import { DeleteIcon } from "@/components/icons";
import { EditIcon } from "@/components/icons";
import { NewFolderIcon } from "@/components/icons";

interface SeatManagementProps {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
  flightInfo?: {
    departureCountry: string;
    departureCity: string;
    departureLocation: string;
    departureTerminal: string;
    departureDate: string;
    departureTime: string;
    arrivalCountry: string;
    arrivalCity: string;
    arrivalLocation: string;
    arrivalTerminal: string;
    arrivalDate: string;
    arrivalTime: string;
    transportNumber: string;
    transportCompany: string;
    transportMode?: string;
    handLuggageCount: number;
    holdLuggageCount: number;
  };
  seatsInfo?: {
    totalSeats?: number;
    availableSeats?: number;
    allocatedSeats?: number;
    remainingSeats: number;
  };
  flightId?: string;
}

type SeatTab = "purchase" | "sale" | "allotment";

const SeatManagement = ({
  control,
  setValue,
  getValues,
  errors,
  flightInfo,
  seatsInfo,
  flightId,
}: SeatManagementProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { ageTypes } = useFlightAgeTypes(flightId);
  const [baggageRow, setBaggageRow] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const { data: { reservationClasses } = { reservationClasses: [] } } = useSWR<{
    reservationClasses: string[];
  }>(flightId ? `/api/settings/flight/reservationClass` : null, fetcher, {
    revalidateOnFocus: true,
  });

  const reservationClassesOptions = useMemo(
    () =>
      ["Toutes", ...reservationClasses]?.map((item) => ({
        label: item,
        value: item,
      })),
    [reservationClasses]
  );

  const { data: organizations } = useSWR("organizations", getOrganizations);

  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const editModes = useAtomValue(editModesAtom, { store });

  // Utiliser le hook pour récupérer les données d'achat en temps réel
  const purchaseData = useSeatPurchaseData(control);

  const getCurrentSeatTab = (): SeatTab => {
    const seatTab = searchParams.get("seatTab");
    return seatTab === "sale" || seatTab === "allotment" ? seatTab : "purchase";
  };

  const handleTabChange = (tab: SeatTab) => {
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set("seatTab", tab);
    router.push(
      pathname + window.location.hash + "?" + newSearchParams.toString()
    );
  };

  const {
    fields: seatPurchasesFields,
    append: appendSeatPurchase,
    remove: removeSeatPurchase,
  } = useFieldArray({
    control,
    name: "seatPurchases",
    keyName: "fieldId",
  });

  useEffect(() => {
    seatPurchasesFields.forEach((field, index) => {
      if (field.order !== index + 1) {
        setValue(`seatPurchases.${index}.order`, index + 1);
      }
    });
  }, [seatPurchasesFields, setValue]);

  const makeNewItem = (
    order: number,
    businessId?: string
  ): SeatPurchaseItem => ({
    id: businessId || "", // ou renommer en businessId
    seatClass: "economy",
    category: "standard",
    basePrice: 0,
    tax: 0,
    quantity: 1,
    commissions: [],
    seatBaggages: [],
    date: new Date().toISOString().split("T")[0],
    order,
  });

  const handleAddPurchase = () => {
    const newId = crypto.randomUUID();
    const newItem = makeNewItem(seatPurchasesFields.length + 1, newId);
    appendSeatPurchase(newItem);
    setEditModesAtom((m) => ({
      ...m,
      [newId]: true,
    }));
  };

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
        setValue,
        getValues,
        ageTypes,
        reservationClasses: reservationClassesOptions,
        formatAgeTypeDisplay,
      }),
    [
      setBaggageRow,
      control,
      editModes,
      seatPurchasesFields,
      setValue,
      getValues,
      ageTypes,
      reservationClassesOptions,
    ]
  );

  const getRowStyle = (item: SeatPurchaseItem): React.CSSProperties => {
    return getRowStyleForAgeType(
      item,
      ageTypes.map((at) => at.ageType)
    );
  };

  const handleSave = async () => {
    if (!flightId) {
      toast({
        title: "Erreur",
        description: "ID du vol manquant",
        status: "error",
      });
      return;
    }

    setValidationErrors([]);
    const formData = getValues();
    const validationResult = flightSchema.safeParse(formData);

    if (!validationResult.success) {
      const seatErrors = validationResult.error.issues
        .filter(
          (issue) =>
            issue.path.includes("seatPurchases") ||
            issue.path.includes("transportAgencySeats") ||
            issue.path.includes("transportAgencySeatsAllotment")
        )
        .map((issue) => {
          let translatedPath = issue.path.join(".");

          // Traduire les chemins en français
          translatedPath = translatedPath
            .replace(/seatPurchases/g, "Achats de sièges")
            .replace(/transportAgencySeats(?!Allotment)/g, "Sièges en vente")
            .replace(/transportAgencySeatsAllotment/g, "Sièges d'allotement");

          return `${translatedPath}: ${issue.message}`;
        });

      if (seatErrors.length > 0) {
        setValidationErrors(seatErrors);
        console.log(validationResult.error.issues);
        toast({
          title: "Erreur de validation",
          description: "Veuillez corriger les erreurs ci-dessous",
          status: "error",
        });
        return;
      }
    }

    // Validation croisée pour quantityMax
    const maxValidationErrors: string[] = [];

    // Combiner toutes les lignes pour la validation
    const allSeats = [
      ...(formData.transportAgencySeats || []),
      ...(formData.transportAgencySeatsAllotment || []),
    ];

    console.log("Vérification des quantityMax pour les sièges:", allSeats);

    // Vérifier chaque ligne avec quantityMax > 0
    allSeats.forEach((seat, index) => {
      const quantityMax = Number(seat.quantityMax || 0);
      if (quantityMax > 0) {
        // Calculer la somme des quantityBase des autres lignes
        const sumOtherBase = allSeats
          .filter((_, i) => i !== index)
          .reduce((sum, s) => sum + Number(s.quantityBase || 0), 0);

        if (sumOtherBase < quantityMax) {
          const seatType = formData.transportAgencySeats?.includes(seat)
            ? "Vente"
            : "Allotement";
          maxValidationErrors.push(
            `${seatType} ligne ${
              index + 1
            }: Pas assez de places dans les autres lignes pour couvrir le max de ${quantityMax} places (total autres lignes: ${sumOtherBase})`
          );
        }
      }
    });

    if (maxValidationErrors.length > 0) {
      setValidationErrors((prev) => [...prev, ...maxValidationErrors]);
      toast({
        title: "Erreur de validation",
        description:
          "Le nombre de places max dépasse les places disponibles dans les autres lignes",
        status: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateFlightSeats(flightId, {
        seatPurchases: formData.seatPurchases || [],
        transportAgencySeats: formData.transportAgencySeats || [],
        transportAgencySeatsAllotment:
          formData.transportAgencySeatsAllotment || [],
        allotmentAgencies: formData.allotmentAgencies || [],
      });

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error || "Une erreur est survenue",
          status: "error",
        });
        return;
      }

      toast({
        title: "Succès",
        description: "Sièges mis à jour avec succès",
        status: "success",
      });
      setValidationErrors([]);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        status: "error",
      });
      logger({
        message: "Erreur lors de la mise à jour des sièges",
        context: error,
      }).error();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {flightInfo && (
        <FlightInfo
          transportType={
            (flightInfo.transportMode?.toLowerCase() ||
              "flight") as TransportType
          }
          departureCountry={flightInfo.departureCountry}
          departureCity={flightInfo.departureCity}
          departureLocation={flightInfo.departureLocation}
          departureTerminal={flightInfo.departureTerminal}
          departureDate={flightInfo.departureDate}
          departureTime={flightInfo.departureTime}
          arrivalCountry={flightInfo.arrivalCountry}
          arrivalCity={flightInfo.arrivalCity}
          arrivalLocation={flightInfo.arrivalLocation}
          arrivalTerminal={flightInfo.arrivalTerminal}
          arrivalDate={flightInfo.arrivalDate}
          arrivalTime={flightInfo.arrivalTime}
          transportNumber={flightInfo.transportNumber}
          transportCompany={flightInfo.transportCompany}
          handLuggageCount={flightInfo.handLuggageCount}
          holdLuggageCount={flightInfo.holdLuggageCount}
        />
      )}

      {seatsInfo && (
        <SeatsInfos
          totalSeats={seatsInfo.totalSeats}
          availableSeats={seatsInfo.availableSeats}
          allocatedSeats={seatsInfo.allocatedSeats}
          remainingSeats={seatsInfo.remainingSeats}
        />
      )}

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant="transparent"
              onClick={() => handleTabChange(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                getCurrentSeatTab() === tab.id
                  ? "border-teal-500 text-teal-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </nav>
      </div>

      {validationErrors.length > 0 && (
        <div className="bg-red-50 p-4 rounded-md border border-red-200">
          <h3 className="text-red-700 font-bold mb-2">Erreurs de validation</h3>
          <ul className="text-red-600 list-disc list-inside">
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4">
        {getCurrentSeatTab() === "purchase" && (
          <BlockTitle
            rightElementOutside={
              <div className="flex items-center gap-3 ml-4">
                <LabelBlock
                  label="Société"
                  className={{
                    label: "text-lg bg-primary-950 after:bg-primary-950",
                    content: "text-lg w-24 justify-center",
                  }}
                >
                  {organizations?.organizations[0]?.name || "Non définie"}
                </LabelBlock>
              </div>
            }
            title="Gestion des achats de sièges"
          >
            <TableForm<SeatPurchaseItem>
              columns={purchaseColumns}
              data={seatPurchasesFields as unknown as SeatPurchaseItem[]}
              onAdd={handleAddPurchase}
              errors={errors}
              arrayFieldName="seatPurchases"
              onRemove={(i) => removeSeatPurchase(i)}
              getRowStyle={getRowStyle}
              actions={(item, i) => (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="transparent"
                    onClick={() => removeSeatPurchase(i)}
                    className="p-1 text-red-600"
                  >
                    <DeleteIcon size="md" />
                  </Button>
                  <Button
                    type="button"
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
                    type="button"
                    variant="transparent"
                    onClick={handleAddPurchase}
                    className="p-1 text-green-600"
                  >
                    <NewFolderIcon size="md" />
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
              addButtonText="+ Créer un achat"
            />
          </BlockTitle>
        )}
        {getCurrentSeatTab() === "sale" && (
          <SaleManagement
            errors={errors}
            control={control}
            setValue={setValue}
            getValues={getValues}
            flightId={flightId}
            reservationClasses={reservationClassesOptions}
            purchaseData={purchaseData}
          />
        )}

        {getCurrentSeatTab() === "allotment" && (
          <AllotmentManagement
            errors={errors}
            control={control}
            setValue={setValue}
            getValues={getValues}
            flightInfo={flightInfo}
            flightId={flightId}
            reservationClasses={reservationClassesOptions}
            purchaseData={purchaseData}
          />
        )}
      </div>

      <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSubmitting || !flightId}
          className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-6 rounded-md disabled:opacity-50"
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>

      <BaggagePolicyModal
        isOpen={baggageRow !== null}
        setValue={setValue}
        getValues={getValues}
        baggageFieldPath={`seatPurchases.${baggageRow}.seatBaggages`}
        onClose={() => setBaggageRow(null)}
        passengerInfo={
          baggageRow !== null && seatPurchasesFields[baggageRow]
            ? {
                type: seatPurchasesFields[baggageRow].isAllAges
                  ? "all"
                  : seatPurchasesFields[baggageRow].ageTypeId,
                category: seatPurchasesFields[baggageRow].category,
                seatClass: seatPurchasesFields[baggageRow].seatClass,
              }
            : undefined
        }
        flightInfo={flightInfo}
      />
    </div>
  );
};

export default SeatManagement;
