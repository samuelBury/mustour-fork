"use client";

import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Floor from "./Floor";
import {
  useFieldArray,
  useForm,
  FormProvider,
  useWatch,
  useFormContext,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building as BuildingType, buildingSchema } from "@/types/building";
import { convertToNumber } from "@/utils/format";
import Button from "@/components/Button";
import { Trash } from "lucide-react";
import { useEffect } from "react";
import RoomTypeSelector from "./RoomTypeSelector";
import { useRoomNumberDuplicateChecker } from "./useRoomNumberDuplicateChecker";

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
  onRemove?: () => void;
  registerMethods?: (methods: any) => void;
  index: number;
  getAllBuildingsData: () => BuildingType[];
}

const Building = ({
  initialData,
  onRemove,
  registerMethods,
  index,
  getAllBuildingsData,
}: BuildingProps) => {
  const methods = useForm<BuildingType>({
    resolver: zodResolver(buildingSchema),
    defaultValues: initialData || emptyBuilding,
    mode: "onSubmit",
  });

  const {
    control,
    register,
    formState: { errors },
    reset,
    watch,
  } = methods;

  const buildingId = watch("dbId");
  const hostingId = watch("hostingId");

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

  useEffect(() => {
    if (registerMethods) {
      registerMethods(methods);
    }
  }, [methods, registerMethods]);

  console.log("building", watch());

  return (
    <div id={`building-${index}`} className="border rounded-lg overflow-hidden">
      <FormProvider {...methods}>
        <BuildingFormWatcher />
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
              error={
                errors[input.name as keyof BuildingType]?.message as string
              }
              className={{
                label: `${formColor} text-sm`,
                content: "bg-lightBrown2 text-sm",
              }}
            >
              <input
                type={input.type}
                className="bg-lightBrown2 text-black-500 text-sm max-w-[100px] p-2 outline-none"
                placeholder={input.placeholder}
                {...register(input.name as keyof BuildingType, {
                  setValueAs:
                    input.type === "number" ? convertToNumber : undefined,
                })}
              />
            </LabelBlock>
          ))}
        >
          {buildingId && hostingId && (
            <RoomTypeSelector buildingId={buildingId} hostingId={hostingId} />
          )}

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
            <Floor
              key={field.id}
              hostingId={hostingId}
              buildingId={buildingId}
              floorIndex={index}
              removeFloor={removeFloor}
              getAllBuildingsData={getAllBuildingsData}
            />
          ))}
        </BlockTitle>
      </FormProvider>
    </div>
  );
};

export default Building;

// Composant pour surveiller les changements sans interférer avec le rendu principal
const BuildingFormWatcher = () => {
  const { control } = useFormContext<BuildingType>();
  const { checkDuplicateRoomNumbers } = useRoomNumberDuplicateChecker();

  // Surveiller tous les changements dans les étages
  const allFloors = useWatch({
    control,
    name: "floors",
  });

  // Vérifier les doublons lorsque les données changent
  useEffect(() => {
    // Utiliser un debounce plus long pour réduire la fréquence des vérifications
    const timeoutId = setTimeout(() => {
      checkDuplicateRoomNumbers();
    }, 500); // Debounce de 500ms

    return () => clearTimeout(timeoutId);
  }, [allFloors, checkDuplicateRoomNumbers]);

  // Ce composant ne rend rien
  return null;
};
