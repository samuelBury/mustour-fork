import { useState } from "react";
import {
  useFieldArray,
  Control,
  UseFormRegister,
  FieldErrors,
} from "react-hook-form";
import { RoomTypeFormData, RoomSection } from "@/types/hosting";
import Button from "@/components/Button";
import Select from "@/components/Form/Select";
import { RoomSectionForm } from "./RoomSectionForm";
import DeleteIcon from "@/components/icons/DeleteIcon";
import NewFolderIcon from "@/components/icons/NewFolderIcon";

interface RoomSectionManagerProps {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  control: Control<RoomTypeFormData>;
}

export const RoomSectionManager = ({
  register,
  errors,
  control,
}: RoomSectionManagerProps) => {
  const [selectedType, setSelectedType] = useState<"BEDROOM" | "LIVING_ROOM">(
    "BEDROOM"
  );
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "sections",
  });

  const addSection = () => {
    append({
      type: selectedType,
      view: "",
      regularBeds: [{ bedType: "", bedCount: 0, adultCount: 0, childCount: 0 }],
      extraBeds: [{ bedType: "", bedCount: 0, adultCount: 0, childCount: 0 }],
    });
  };

  const handleRemoveSection = (index: number) => {
    const section = fields[index] as RoomSection;
    if (section.dbId) {
      update(index, { ...section, toDelete: true });
    } else {
      remove(index);
    }
  };

  const visibleSections = fields.filter((field) => {
    const section = field as RoomSection;
    return !section.toDelete;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-black-500">
          Chambres et salons imbriqués
        </h3>
        <div className="flex gap-2 items-center">
          <Select
            value={selectedType}
            onChange={(e) =>
              setSelectedType(e.target.value as "BEDROOM" | "LIVING_ROOM")
            }
            options={[
              { value: "BEDROOM", label: "Chambre" },
              { value: "LIVING_ROOM", label: "Salon" },
            ]}
            className="w-40"
          />
          <Button
            type="button"
            onClick={addSection}
            className="flex items-center gap-2"
          >
            <NewFolderIcon />
            Ajouter
          </Button>
        </div>
      </div>

      {visibleSections.length > 0 ? (
        <div className="space-y-6">
          {visibleSections.map((section, index) => {
            const actualIndex = fields.findIndex((f) => f.id === section.id);
            const sectionData = section as RoomSection;

            return (
              <div
                key={section.id}
                className="border rounded-lg p-6 bg-gray-50"
              >
                <div className="flex justify-between items-start mb-4">
                  <h4 className="text-md font-semibold">
                    {sectionData.type === "BEDROOM" ? "Chambre" : "Salon"}{" "}
                    {index + 1}
                  </h4>
                  <Button
                    type="button"
                    variant="transparent"
                    onClick={() => handleRemoveSection(actualIndex)}
                  >
                    <DeleteIcon size="lg" />
                  </Button>
                </div>

                <RoomSectionForm
                  register={register}
                  errors={errors}
                  control={control}
                  sectionIndex={actualIndex}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center text-gray-500 py-8">
          <p>Aucune chambre ou salon imbriqué.</p>
          <p className="text-sm mt-2">
            Utilisez les boutons ci-dessus pour ajouter des chambres ou salons
            dans cette chambre.
          </p>
        </div>
      )}
    </div>
  );
};
