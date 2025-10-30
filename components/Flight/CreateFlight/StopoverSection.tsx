import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { MapPin, Plus, Trash2 } from "lucide-react";
import InfoBlock from "@/components/Form/InfoBlock";
import { StopoverSectionProps } from "@/components/Flight/types";
import {
  colorBlockTitle,
  colorLabelBlock,
  timeOptions,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";
import Toggle from "@/components/Form/Toggle";
import { FlightStopoverFormData } from "@/types/flight";

const StopoverSection: React.FC<StopoverSectionProps> = ({
  register,
  control,
  errors,
  fields,
  append,
  remove,
  validateStopoverDates,
}) => {
  return (
    <BlockTitle
      title="ESCALES"
      icon={<MapPin className="w-5 h-5" />}
      color={colorBlockTitle}
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "space-y-4",
      }}
    >
      <div className="space-y-6">
        {fields.map((field, index) => {
          const validationResult = validateStopoverDates(index);
          const isValidDates = validationResult.isValid;

          return (
            <div
              key={field.id}
              className={`border rounded-md p-4 space-y-4 ${
                !isValidDates ? "border-red-500 bg-red-50" : ""
              }`}
            >
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-lg">Escale #{index + 1}</h3>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {!isValidDates && (
                <div className="bg-red-100 text-red-700 p-3 rounded-md mb-4">
                  {validationResult.errorMessage ||
                    "Les dates et heures de cette escale ne sont pas cohérentes."}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Infos arrivée à l'escale (cette partie est placée en premier) */}
                <div className="col-span-full">
                  <h4 className="font-medium text-primary-800 mb-2">
                    Informations d'atterrissage
                  </h4>
                </div>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Pays Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalCountry?.message}
                >
                  <Input
                    type="text"
                    {...register(`stopovers.${index}.arrivalCountry` as const)}
                    placeholder="France"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Ville Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalCity?.message}
                >
                  <Input
                    type="text"
                    {...register(`stopovers.${index}.arrivalCity` as const)}
                    placeholder="Paris"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Aéroport Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalLocation?.message}
                >
                  <Input
                    type="text"
                    {...register(`stopovers.${index}.arrivalLocation` as const)}
                    placeholder="Charles de Gaulle"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Code IATA Arrivée"
                  error={
                    errors?.stopovers?.[index]?.arrivalLocationIATA?.message
                  }
                >
                  <Input
                    type="text"
                    {...register(
                      `stopovers.${index}.arrivalLocationIATA` as const
                    )}
                    placeholder="CDG"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Terminal Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalTerminal?.message}
                >
                  <Input
                    type="text"
                    {...register(`stopovers.${index}.arrivalTerminal` as const)}
                    placeholder="2E"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Date Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalDate?.message}
                >
                  <Input
                    type="date"
                    {...register(`stopovers.${index}.arrivalDate` as const)}
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Heure Arrivée"
                  error={errors?.stopovers?.[index]?.arrivalTime?.message}
                >
                  <Controller
                    name={`stopovers.${index}.arrivalTime` as const}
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
                <div className="col-span-full">
                  <InfoBlock
                    {...register(
                      `stopovers.${index}.arrivalInformation` as const
                    )}
                    className={{
                      label: colorLabelBlock,
                    }}
                  />
                </div>

                {/* Infos départ de l'escale */}
                <div className="col-span-full mt-4">
                  <h4 className="font-medium text-primary-800 mb-2">
                    Informations de décollage
                  </h4>
                </div>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Pays Départ"
                  error={errors?.stopovers?.[index]?.departureCountry?.message}
                >
                  <Input
                    type="text"
                    {...register(
                      `stopovers.${index}.departureCountry` as const
                    )}
                    placeholder="Italie"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Ville Départ"
                  error={errors?.stopovers?.[index]?.departureCity?.message}
                >
                  <Input
                    type="text"
                    {...register(`stopovers.${index}.departureCity` as const)}
                    placeholder="Rome"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Aéroport Départ"
                  error={errors?.stopovers?.[index]?.departureLocation?.message}
                >
                  <Input
                    type="text"
                    {...register(
                      `stopovers.${index}.departureLocation` as const
                    )}
                    placeholder="Fiumicino"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Code IATA Départ"
                  error={
                    errors?.stopovers?.[index]?.departureLocationIATA?.message
                  }
                >
                  <Input
                    type="text"
                    {...register(
                      `stopovers.${index}.departureLocationIATA` as const
                    )}
                    placeholder="FCO"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Terminal Départ"
                  error={errors?.stopovers?.[index]?.departureTerminal?.message}
                >
                  <Input
                    type="text"
                    {...register(
                      `stopovers.${index}.departureTerminal` as const
                    )}
                    placeholder="3"
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Date Départ"
                  error={errors?.stopovers?.[index]?.departureDate?.message}
                >
                  <Input
                    type="date"
                    {...register(`stopovers.${index}.departureDate` as const)}
                    className="w-full"
                  />
                </LabelBlock>

                <LabelBlock
                  className={{ label: colorLabelBlock }}
                  label="Heure Départ"
                  error={errors?.stopovers?.[index]?.departureTime?.message}
                >
                  <Controller
                    name={`stopovers.${index}.departureTime` as const}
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
                <div className="col-span-full mt-4">
                  <InfoBlock
                    {...register(
                      `stopovers.${index}.departureInformation` as const
                    )}
                    className={{
                      label: colorLabelBlock,
                      container: "mb-4",
                    }}
                  />
                </div>

                {/* Options supplémentaires */}
                <div className="col-span-full mt-4">
                  <h4 className="font-medium text-primary-800 mb-2">
                    Options supplémentaires
                  </h4>
                </div>

                <div className="col-span-2">
                  <Controller
                    name={`stopovers.${index}.hasBaggageTransfer` as const}
                    control={control}
                    defaultValue={true}
                    render={({ field }) => (
                      <Toggle
                        label="Transfert des bagages"
                        id={`baggage-transfer-${index}`}
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                      />
                    )}
                  />
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() =>
            append({
              departureCountry: "",
              departureCity: "",
              departureLocation: "",
              departureDate: "",
              departureTime: "",
              arrivalCountry: "",
              arrivalCity: "",
              arrivalLocation: "",
              arrivalDate: "",
              arrivalTime: "",
              hasBaggageTransfer: true,
            } as FlightStopoverFormData)
          }
          className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
        >
          <Plus size={18} /> Ajouter une escale
        </button>
      </div>
    </BlockTitle>
  );
};

export default StopoverSection;
