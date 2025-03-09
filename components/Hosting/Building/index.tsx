"use client";

import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Floor from "./Floor";
import { useFieldArray, useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building as BuildingType, buildingSchema } from "@/types/building";
import { convertToNumber } from "@/utils/format";
import Button from "@/components/Button";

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

const defaultValues: BuildingType = {
  type: "",
  name: "",
  buildingNumber: undefined,
  totalRooms: undefined,
  floorsCount: 2,
  floors: [],
};

interface BuildingProps {
  onSubmit?: (data: BuildingType) => void;
}

const Building = ({ onSubmit }: BuildingProps = {}) => {
  const methods = useForm<BuildingType>({
    resolver: zodResolver(buildingSchema),
    defaultValues,
  });

  const {
    control,
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = methods;

  const {
    fields: floorFields,
    append: appendFloor,
    remove: removeFloor,
  } = useFieldArray({
    control,
    name: "floors",
  });

  const handleFormSubmit = (data: BuildingType) => {
    console.log("Form data:", data);
    if (onSubmit) {
      onSubmit(data);
    }
  };

  console.log("values building", watch());

  return (
    <FormProvider {...methods}>
      <BlockTitle
        title="Bâtiments"
        color="#D8D7C3"
        defaultFolded={false}
        classNames={{
          hr: "border-[#C7B198]",
          rightElement: "flex flex-wrap justify-between w-full gap-4",
          title: "w-full text-white",
        }}
        rightElement={inputs.map((input) => (
          <LabelBlock
            key={input.label}
            label={input.label}
            error={errors[input.name as keyof BuildingType]?.message}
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
              number: undefined,
              side: "left",
              roomsCount: undefined,
              corridorsCount: undefined,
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

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={methods.handleSubmit(handleFormSubmit, (errors) => {
              console.log("errors", errors);
            })}
            className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600"
          >
            Enregistrer
          </button>
        </div>
      </BlockTitle>
    </FormProvider>
  );
};

export default Building;
