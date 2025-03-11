"use client";

import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Floor from "./Floor";
import { useFieldArray, useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building as BuildingType, buildingSchema } from "@/types/building";
import { convertToNumber } from "@/utils/format";
import Button from "@/components/Button";
import { Trash } from "lucide-react";
import { useEffect, useState } from "react";

const formColor = "bg-secondary after:bg-secondary";

const inputs = [
  {
    label: "Type",
    type: "text",
    placeholder: "Building",
    name: "type",
  },
  {
    label: "Nom",
    type: "text",
    placeholder: "Batiment 1",
    name: "name",
  },
  {
    label: "Numéro du batiment",
    type: "number",
    placeholder: "101",
    name: "buildingNumber",
  },
  {
    label: "Nombre total de chambres",
    type: "number",
    placeholder: "10",
    name: "totalRooms",
  },
  {
    label: "Nombre d'étages",
    type: "number",
    placeholder: "5",
    name: "floorsCount",
  },
];

const emptyBuilding: BuildingType = {
  type: "",
  name: "",
  buildingNumber: undefined,
  totalRooms: undefined,
  floorsCount: 1,
  floors: [],
};

interface BuildingProps {
  initialData?: BuildingType;
  onSubmit?: (data: BuildingType) => void;
  onRemove?: () => void;
  registerMethods?: (methods: any) => void;
}

const Building = ({
  initialData,
  onSubmit,
  onRemove,
  registerMethods,
}: BuildingProps = {}) => {
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const methods = useForm<BuildingType>({
    resolver: zodResolver(buildingSchema),
    defaultValues: initialData || emptyBuilding,
    mode: "onSubmit",
  });

  const {
    control,
    register,
    watch,
    handleSubmit,
    formState: { errors },
    reset,
    getValues,
  } = methods;

  // Réinitialiser le formulaire si initialData change
  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const {
    fields: floorFields,
    append: appendFloor,
    remove: removeFloor,
  } = useFieldArray({
    control,
    name: "floors",
  });

  // Exposer les méthodes du formulaire au parent
  useEffect(() => {
    if (registerMethods) {
      registerMethods(methods);
    }
  }, [methods, registerMethods]);

  const handleFormSubmit = async (data: BuildingType) => {
    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      console.log("Validation des données du bâtiment...");

      // Valider les données avec le schéma Zod
      const parsedData = buildingSchema.parse(data);

      console.log("Données validées:", parsedData);

      if (onSubmit) {
        onSubmit(parsedData);
      }

      // Afficher un message de succès temporaire
      console.log("Bâtiment enregistré avec succès!");
    } catch (error: any) {
      console.error("Erreur de validation:", error);

      // Afficher le message d'erreur
      if (error.errors && error.errors.length > 0) {
        setSubmissionError(error.errors.map((e: any) => e.message).join(", "));
      } else {
        setSubmissionError(
          "Une erreur est survenue lors de la validation des données"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  console.log("Erreurs du formulaire:", errors);

  return (
    <FormProvider {...methods}>
      <BlockTitle
        title="Batiment"
        color="#D8D7C3"
        defaultFolded={false}
        actionButton={
          onRemove && (
            <Button type="button" variant="transparent" onClick={onRemove}>
              <Trash className="w-5 h-5 text-red-500" />
            </Button>
          )
        }
        classNames={{
          hr: "border-[#C7B198]",
          rightElement: "flex flex-wrap justify-between w-full gap-4",
          title: "w-full text-white",
        }}
        rightElement={inputs.map((input) => (
          <LabelBlock
            key={input.label}
            label={input.label}
            error={errors[input.name as keyof BuildingType]?.message as string}
            className={{
              label: `${formColor} text-sm`,
              content: "bg-lightGray2 text-sm",
            }}
          >
            <input
              type={input.type}
              className="bg-lightGray2 text-black-500 text-sm max-w-[100px] p-2 outline-none"
              placeholder={input.placeholder}
              {...register(input.name as keyof BuildingType, {
                setValueAs:
                  input.type === "number" ? convertToNumber : undefined,
              })}
            />
          </LabelBlock>
        ))}
      >
        <Button
          type="button"
          onClick={() =>
            appendFloor({
              number: floorFields.length + 1,
              side: "left",
              roomsCount: 1,
              corridorsCount: 1,
              corridors: [],
              connectingRooms: [],
            })
          }
        >
          Ajouter un étage
        </Button>
        {floorFields.map((field, index) => (
          <Floor key={field.id} floorIndex={index} removeFloor={removeFloor} />
        ))}

        {submissionError && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {submissionError}
          </div>
        )}

        <div className="mt-4 flex justify-end items-center gap-4">
          {isSubmitting && (
            <span className="text-blue-500">Traitement en cours...</span>
          )}
          <Button
            type="button"
            disabled={isSubmitting}
            variant="primary"
            onClick={methods.handleSubmit(handleFormSubmit, (errors) => {
              console.log("Erreurs de validation:", errors);
              setSubmissionError(
                "Veuillez corriger les erreurs dans le formulaire"
              );
            })}
            className="bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Enregistrer
          </Button>
        </div>
      </BlockTitle>
    </FormProvider>
  );
};

export default Building;
