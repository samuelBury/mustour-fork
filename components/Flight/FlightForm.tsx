"use client";

import { useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { flightSchema, FlightFormData } from "@/types/flight";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import {
  PlaneTakeoff,
  PlaneLanding,
  UtensilsCrossed,
  Plus,
  Trash2,
  Files,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import InfoBlock from "@/components/Form/InfoBlock";
import Button from "@/components/Button";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import FlightInfo from "./FlightInfo";

const colorBlockTitle = "#C7B198";

const colorLabelBlock = "bg-primary-950 after:bg-primary-950";

const mealTypes = [
  { value: "regular", label: "Normale" },
  { value: "vegan", label: "Végan" },
  { value: "vegetarian", label: "Végétarien" },
  { value: "kosher", label: "Cacher" },
  { value: "halal", label: "Halal" },
  { value: "glutenFree", label: "Sans gluten" },
  { value: "other", label: "Autre" },
];

const timeOptions = Array.from({ length: 24 * 4 }, (_, i) => {
  const hour = Math.floor(i / 4);
  const minute = (i % 4) * 15;
  return {
    value: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
    label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
  };
});

const flightClasses = [
  { value: "economy", label: "Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First Class" },
];

interface FlightFormProps {
  initialData?: Partial<FlightFormData>;
  onSubmit: (
    data: FlightFormData,
    documentsToDelete: string[]
  ) => Promise<{
    success: boolean;
    error?: string;
    flight?: Partial<FlightFormData>;
  }>;
  isEdit?: boolean;
}

const FlightForm = ({
  initialData,
  onSubmit,
  isEdit = false,
}: FlightFormProps) => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<FlightFormData>({
    resolver: zodResolver(flightSchema),
    defaultValues: initialData
      ? {
          ...initialData,
          flightClasses: initialData.flightClasses.map((flightClass) => ({
            ...flightClass,
            dbId: flightClass.id,
          })),
          flightOptions: initialData.flightOptions.map((flightOption) => ({
            ...flightOption,
            dbId: flightOption.id,
          })),
        }
      : {
          flightClasses: [
            { name: "economy", availableSeats: 0, price: 0, baggageWeight: 0 },
          ],
          flightOptions: [{ type: "regular" }],
          documents: initialData?.documents || [],
        },
  });

  const {
    fields: classFields,
    append: appendClass,
    remove: removeClass,
  } = useFieldArray({
    control,
    name: "flightClasses",
  });

  const {
    fields: optionFields,
    append: appendOption,
    remove: removeOption,
  } = useFieldArray({
    control,
    name: "flightOptions",
  });

  const documents = watch("documents");

  const handleFormSubmit = async (data: FlightFormData) => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await onSubmit(data, documentsToDelete);

      if (!result.success) {
        setFormError(result.error || "Une erreur est survenue");
        setIsSubmitting(false);
        return;
      }
      reset(result.flight);
      toast({
        title: `Vol ${initialData ? "mis à jour" : "créé"} avec succès`,
        status: "success",
      });
    } catch (error) {
      setFormError("Une erreur inattendue est survenue");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  console.log("values", watch());

  return (
    <div className="flex flex-col gap-4">
      <FlightInfo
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
        flightNumber={watch("flightNumber")}
        airline={watch("airline")}
      />
      <form
        onSubmit={handleSubmit(handleFormSubmit, (errors) => {
          console.log("errors", errors);
        })}
        className="space-y-8"
      >
        {/* Departure Section */}
        <DocumentsModal
          isOpen={isDocumentsModalOpen}
          onClose={() => setIsDocumentsModalOpen(false)}
          setValue={setValue}
          watch={watch}
          onDeleteDocument={(id) =>
            setDocumentsToDelete((prev) => [...prev, id])
          }
        />

        <BlockTitle
          title="DÉPART DU VOL"
          icon={<PlaneTakeoff className="w-5 h-5" />}
          color={colorBlockTitle}
          outside
          rightElement={
            <Button
              type="button"
              variant="primary"
              className="bg-[#cbb130] w-full"
              size="md"
              icon={Files}
              onClick={() => setIsDocumentsModalOpen(true)}
            >
              Documents {documents?.length > 0 && `(${documents?.length})`}
            </Button>
          }
          classNames={{
            container:
              "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
            content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
            titleContainer: "justify-between",
          }}
        >
          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureCountry?.message}
            label="Pays Départ"
          >
            <Input
              type="text"
              {...register("departureCountry")}
              placeholder="France"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureCity?.message}
            label="Ville Départ"
          >
            <Input
              type="text"
              {...register("departureCity")}
              placeholder="Paris"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureAirport?.message}
            label="Aéroport Départ"
          >
            <Input
              type="text"
              {...register("departureAirport")}
              placeholder="Charles de Gaulle"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureTerminal?.message}
            label="Terminal"
          >
            <Input
              type="text"
              {...register("departureTerminal")}
              placeholder="2E"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureDate?.message}
            label="Date Départ"
          >
            <Input
              type="date"
              {...register("departureDate")}
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureTime?.message}
            label="Heure de décollage"
          >
            <Controller
              name="departureTime"
              control={control}
              render={({ field }) => (
                <Select
                  options={timeOptions}
                  value={field.value || ""}
                  onChange={field.onChange}
                  className="w-full"
                />
              )}
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureGateTime?.message}
            label="Heure Convocation"
          >
            <Controller
              name="departureGateTime"
              control={control}
              render={({ field }) => (
                <Select
                  options={timeOptions}
                  value={field.value || ""}
                  onChange={field.onChange}
                  className="w-full"
                />
              )}
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.departureGatePlace?.message}
            label="Lieu Convocation"
          >
            <Input
              type="text"
              {...register("departureGatePlace")}
              placeholder="Porte B12"
              className="w-full"
            />
          </LabelBlock>
          <InfoBlock
            {...register("departureInformation")}
            className={{
              label: colorLabelBlock,
            }}
          />
        </BlockTitle>

        {/* Arrival Section */}
        <BlockTitle
          title="ARRIVÉE DU VOL"
          icon={<PlaneLanding className="w-5 h-5" />}
          color={colorBlockTitle}
          classNames={{
            container:
              "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
            content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
          }}
        >
          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalCountry?.message}
            label="Pays Arrivée"
          >
            <Input
              type="text"
              {...register("arrivalCountry")}
              placeholder="Italie"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalCity?.message}
            label="Ville Arrivée"
          >
            <Input
              type="text"
              {...register("arrivalCity")}
              placeholder="Rome"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalAirport?.message}
            label="Aéroport Arrivée"
          >
            <Input
              type="text"
              {...register("arrivalAirport")}
              placeholder="Fiumicino"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalTerminal?.message}
            label="Terminal"
          >
            <Input
              type="text"
              {...register("arrivalTerminal")}
              placeholder="3"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalDate?.message}
            label="Date Arrivée"
          >
            <Input
              type="date"
              {...register("arrivalDate")}
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalTime?.message}
            label="Heure d'Atterrissage"
          >
            <Controller
              name="arrivalTime"
              control={control}
              render={({ field }) => (
                <Select
                  options={timeOptions}
                  value={field.value || ""}
                  onChange={field.onChange}
                  className="w-full"
                />
              )}
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalGMT?.message}
            label="Heure GMT"
          >
            <Input
              type="text"
              {...register("arrivalGMT")}
              placeholder="+01:00"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.arrivalLandingTime?.message}
            label="Heure d'arrivée locale"
          >
            <Controller
              name="arrivalLandingTime"
              control={control}
              render={({ field }) => (
                <Select
                  options={timeOptions}
                  value={field.value || ""}
                  onChange={field.onChange}
                  className="w-full"
                />
              )}
            />
          </LabelBlock>

          <InfoBlock
            {...register("arrivalInformation")}
            className={{
              label: colorLabelBlock,
            }}
          />
        </BlockTitle>

        {/* Flight Details Section */}
        <BlockTitle
          title="INFORMATIONS GÉNÉRALES"
          icon={<PlaneTakeoff className="w-5 h-5" />}
          color={colorBlockTitle}
          classNames={{
            container:
              "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
            content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
          }}
        >
          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.flightNumber?.message}
            label="Numéro de vol"
          >
            <Input
              type="text"
              {...register("flightNumber")}
              placeholder="AF1234"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.airline?.message}
            label="Compagnie aérienne"
          >
            <Input
              type="text"
              {...register("airline")}
              placeholder="Air France"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.aircraftType?.message}
            label="Type d'avion"
          >
            <Input
              type="text"
              {...register("aircraftType")}
              placeholder="Airbus A320"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            className={{
              label: `${colorLabelBlock}`,
            }}
            error={errors.totalSeats?.message}
            label="Nombre total de sièges"
          >
            <Input
              type="number"
              {...register("totalSeats")}
              placeholder="180"
              className="w-full"
            />
          </LabelBlock>
        </BlockTitle>

        {/* Flight Classes Section */}
        <BlockTitle
          title="CLASSES DE VOL"
          color={colorBlockTitle}
          classNames={{
            container:
              "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
            content: "space-y-4",
          }}
        >
          <div className="space-y-4">
            {classFields.map((field, index) => {
              console.log("errors classes", errors?.flightClasses?.[index]);
              return (
                <div
                  key={field.id}
                  className="flex flex-wrap gap-4 p-4 border rounded-md relative"
                >
                  <LabelBlock
                    className={{
                      label: `${colorLabelBlock}`,
                    }}
                    error={errors?.flightClasses?.[index]?.name?.message}
                    label="Classe"
                  >
                    <Controller
                      name={`flightClasses.${index}.name`}
                      control={control}
                      render={({ field }) => (
                        <Select
                          options={flightClasses}
                          value={field.value || ""}
                          onChange={field.onChange}
                          className="w-full"
                        />
                      )}
                    />
                  </LabelBlock>

                  <LabelBlock
                    className={{
                      label: `${colorLabelBlock}`,
                    }}
                    error={
                      errors?.flightClasses?.[index]?.availableSeats?.message
                    }
                    label="Sièges disponibles"
                  >
                    <Input
                      type="number"
                      {...register(
                        `flightClasses.${index}.availableSeats` as const,
                        { valueAsNumber: true }
                      )}
                      placeholder="120"
                      className="w-full"
                    />
                  </LabelBlock>

                  <LabelBlock
                    className={{
                      label: `${colorLabelBlock}`,
                    }}
                    error={errors?.flightClasses?.[index]?.price?.message}
                    label="Prix"
                  >
                    <Input
                      type="number"
                      {...register(`flightClasses.${index}.price` as const, {
                        valueAsNumber: true,
                      })}
                      placeholder="450"
                      className="w-full"
                    />
                  </LabelBlock>

                  <LabelBlock
                    className={{
                      label: `${colorLabelBlock}`,
                    }}
                    error={
                      errors?.flightClasses?.[index]?.baggageWeight?.message
                    }
                    label="Poids bagages (kg)"
                  >
                    <Input
                      type="number"
                      {...register(
                        `flightClasses.${index}.baggageWeight` as const,
                        { valueAsNumber: true }
                      )}
                      placeholder="23"
                      className="w-full"
                    />
                  </LabelBlock>

                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => removeClass(index)}
                      className="absolute top-2 right-2 text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() =>
                appendClass({
                  name: "economy",
                  availableSeats: 0,
                  price: 0,
                  baggageWeight: 0,
                })
              }
              className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
            >
              <Plus size={18} /> Ajouter une classe de vol
            </button>
          </div>
        </BlockTitle>

        {/* Options Section */}
        <BlockTitle
          title="OPTIONS"
          icon={<UtensilsCrossed className="w-5 h-5" />}
          color={colorBlockTitle}
          classNames={{
            container:
              "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
            content: "space-y-4",
          }}
        >
          <div className="space-y-4">
            {optionFields.map((field, index) => (
              <div
                key={field.id}
                className="flex flex-wrap gap-4 p-4 border rounded-md relative"
              >
                <LabelBlock
                  className={{
                    label: `${colorLabelBlock}`,
                  }}
                  error={errors?.flightOptions?.[index]?.type?.toString()}
                  label="Type de restauration"
                >
                  <Controller
                    name={`flightOptions.${index}.type`}
                    control={control}
                    render={({ field }) => (
                      <Select
                        options={mealTypes}
                        value={field.value || ""}
                        onChange={field.onChange}
                        className="w-full"
                      />
                    )}
                  />
                </LabelBlock>

                <LabelBlock
                  className={{
                    label: `${colorLabelBlock}`,
                  }}
                  error={errors?.flightOptions?.[index]?.details?.message}
                  label="Détails"
                >
                  <Input
                    type="text"
                    {...register(`flightOptions.${index}.details` as const)}
                    placeholder="Spécifications particulières"
                    className="w-full"
                  />
                </LabelBlock>

                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    className="absolute top-2 right-2 text-red-500"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() => appendOption({ type: "regular" })}
              className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
            >
              <Plus size={18} /> Ajouter une option de restauration
            </button>
          </div>
        </BlockTitle>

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
              : "Enregistrer le vol"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FlightForm;
