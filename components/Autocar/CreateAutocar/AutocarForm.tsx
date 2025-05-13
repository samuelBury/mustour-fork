"use client";

import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { autocarSchema, AutocarFormData } from "@/types/autocar";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import AutocarInfo from "@/components/Autocar/AutocarInfo";
import { AutocarFormProps } from "@/components/Autocar/types";
import DepartureSection from "./DepartureSection";
import ArrivalSection from "./ArrivalSection";
import StopoverSection from "./StopoverSection";
import GeneralInfoSection from "./GeneralInfoSection";
import AutocarClassesSection from "./AutocarClassesSection";
import OptionsSection from "./OptionsSection";
import SeatPurchaseForm from "./SeatPurchaseForm";
import SeatsInfo from "../SeatInfos";
import { useSetAtom } from "jotai";
import { store } from "@/providers/JotaiProvider";
import { editModesAtom } from "@/atoms/transport";

const AutocarForm = ({
  initialData,
  onSubmit,
  isEdit = false,
}: AutocarFormProps) => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const setEditModesAtom = useSetAtom(editModesAtom, { store });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch,
    getValues,
  } = useForm<AutocarFormData>({
    resolver: zodResolver(autocarSchema),
    defaultValues: initialData || {
      autocarClasses: [
        { name: "economy", availableSeats: 0, price: 0, baggageWeight: 0 },
      ],
      autocarOptions: [{ type: "regular" }],
      stopovers: [],
      documents: initialData?.documents || [],
      seatPurchases: initialData?.seatPurchases || [],
    },
  });

  const {
    fields: classFields,
    append: appendClass,
    remove: removeClass,
  } = useFieldArray({
    control,
    name: "autocarClasses",
  });

  const {
    fields: optionFields,
    append: appendOption,
    remove: removeOption,
  } = useFieldArray({
    control,
    name: "autocarOptions",
  });

  const {
    fields: stopoverFields,
    append: appendStopover,
    remove: removeStopover,
  } = useFieldArray({
    control,
    name: "stopovers",
  });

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
      // Met à jour l'ordre pour chaque ligne si nécessaire (l'ordre sera index + 1)
      if (field.order !== index + 1) {
        setValue(`seatPurchases.${index}.order`, index + 1);
      }
    });
  }, [seatPurchasesFields, setValue]);

  const documents = watch("documents");

  // Fonction pour vérifier si les dates d'escales sont valides
  const validateStopoverDates = (
    stopoverIndex: number
  ): { isValid: boolean; errorMessage?: string } => {
    const values = getValues();
    const stopover = values.stopovers?.[stopoverIndex];

    if (
      !stopover ||
      !stopover.departureDate ||
      !stopover.arrivalDate ||
      !stopover.departureTime ||
      !stopover.arrivalTime
    )
      return { isValid: true };

    const autocarDepartureDate = new Date(
      `${values.departureDate}T${values.departureTime}`
    );
    const autocarArrivalDate = new Date(
      `${values.arrivalDate}T${values.arrivalTime}`
    );

    const stopoverArrivalDate = new Date(
      `${stopover.arrivalDate}T${stopover.arrivalTime}`
    );
    const stopoverDepartureDate = new Date(
      `${stopover.departureDate}T${stopover.departureTime}`
    );

    if (stopoverArrivalDate < autocarDepartureDate) {
      return {
        isValid: false,
        errorMessage:
          "L'arrivée à l'escale doit être postérieure au départ de l'autocar",
      };
    }

    if (stopoverDepartureDate > autocarArrivalDate) {
      return {
        isValid: false,
        errorMessage:
          "Le départ de l'escale doit être antérieur à l'arrivée de l'autocar",
      };
    }

    if (stopoverArrivalDate >= stopoverDepartureDate) {
      return {
        isValid: false,
        errorMessage:
          "La date/heure de départ de l'escale doit être postérieure à la date/heure d'arrivée de l'escale ",
      };
    }

    return { isValid: true };
  };

  const handleFormSubmit = async (data: AutocarFormData) => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await onSubmit(data, documentsToDelete);

      if (!result.success) {
        setFormError(result.error || "Une erreur est survenue");
        setIsSubmitting(false);
        return;
      }

      // reset(result.autocar);
      setEditModesAtom({});
      toast({
        title: `Autocar ${initialData ? "mis à jour" : "créé"} avec succès`,
        status: "success",
      });
    } catch (error) {
      setFormError("Une erreur inattendue est survenue");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const seatPurchases = watch("seatPurchases");

  const handLuggageCount = seatPurchases
    .filter((b) =>
      b.seatBaggages?.some((sb) => sb.baggageType === "handLuggage")
    )
    .reduce((acc, b) => {
      const maxHandLuggageWeight = Math.max(
        ...(b.seatBaggages
          ?.filter((sb) => sb.baggageType === "handLuggage")
          .map((sb) => sb.weight || 0) || [0])
      );
      return Math.max(acc, maxHandLuggageWeight);
    }, 0);

  const holdLuggageCount = seatPurchases
    .filter((b) =>
      b.seatBaggages?.some((sb) => sb.baggageType === "holdLuggage")
    )
    .reduce((acc, b) => {
      const maxHoldLuggageWeight = Math.max(
        ...(b.seatBaggages
          ?.filter((sb) => sb.baggageType === "holdLuggage")
          .map((sb) => sb.weight || 0) || [0])
      );
      return Math.max(acc, maxHoldLuggageWeight);
    }, 0);

  const availableSeats = initialData?.seatPurchases.reduce(
    (acc, seat) => acc + seat.quantity,
    0
  );

  return (
    <div className="flex flex-col gap-4">
      <AutocarInfo
        departureCountry={watch("departureCountry")}
        departureCity={watch("departureCity")}
        departureAirport={watch("departureAirport")}
        departureTerminal={watch("departureTerminal")}
        departureDate={watch("departureDate")}
        departureTime={watch("departureTime")}
        arrivalCountry={watch("arrivalCountry")}
        arrivalCity={watch("arrivalCity")}
        arrivalAirport={watch("arrivalAirport")}
        arrivalTerminal={watch("arrivalTerminal")}
        arrivalDate={watch("arrivalDate")}
        arrivalTime={watch("arrivalTime")}
        autocarNumber={watch("autocarNumber")}
        airline={watch("airline")}
        handLuggageCount={handLuggageCount}
        holdLuggageCount={holdLuggageCount}
      />

      <SeatsInfo
        totalSeats={initialData?.totalSeats}
        availableSeats={availableSeats}
        allocatedSeats={initialData?.totalAllocatedSeats}
        remainingSeats={
          (availableSeats ?? 0) - (initialData?.totalAllocatedSeats ?? 0)
        }
      />
      <form
        onSubmit={handleSubmit(handleFormSubmit, (errors) => {
          console.log("errors", errors);
          const errorMessages = Object.values(errors)
            .map((error) => error.message)
            .join("\n");

          toast({
            title: "Erreur",
            description: errorMessages,
            status: "error",
          });
        })}
        className="space-y-8"
      >
        <DocumentsModal
          isOpen={isDocumentsModalOpen}
          onClose={() => setIsDocumentsModalOpen(false)}
          setValue={setValue}
          watch={watch}
          onDeleteDocument={(id) =>
            setDocumentsToDelete((prev) => [...prev, id])
          }
        />

        <DepartureSection
          register={register}
          control={control}
          errors={errors}
          documentsCount={documents?.length || 0}
          onOpenDocumentsModal={() => setIsDocumentsModalOpen(true)}
        />

        <ArrivalSection register={register} control={control} errors={errors} />

        <StopoverSection
          register={register}
          control={control}
          errors={errors}
          fields={stopoverFields}
          append={appendStopover}
          remove={removeStopover}
          validateStopoverDates={validateStopoverDates}
        />

        <SeatPurchaseForm
          register={register}
          control={control}
          errors={errors}
          fields={seatPurchasesFields}
          append={appendSeatPurchase}
          remove={removeSeatPurchase}
          setValue={setValue}
          insert={insertSeatPurchase}
        />

        <GeneralInfoSection
          register={register}
          control={control}
          errors={errors}
        />

        <AutocarClassesSection
          register={register}
          control={control}
          errors={errors}
          fields={classFields}
          append={appendClass}
          remove={removeClass}
        />

        <OptionsSection
          register={register}
          control={control}
          errors={errors}
          fields={optionFields}
          append={appendOption}
          remove={removeOption}
        />

        {formError && (
          <div className="bg-red-50 p-4 rounded-md border border-red-200">
            <h3 className="text-red-700 font-bold mb-2">Erreur</h3>
            <p className="text-red-600">{formError}</p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-6 rounded-md"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-6 rounded-md disabled:opacity-50"
          >
            {isSubmitting
              ? "Enregistrement..."
              : isEdit
              ? "Mettre à jour"
              : "Enregistrer l'autocar"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AutocarForm;
