import {
  useFieldArray,
  Control,
  UseFormRegister,
  FieldErrors,
} from "react-hook-form";
import { RoomTypeFormData, RoomSection } from "@/types/hosting";
import Button from "@/components/Button";
import { RoomSectionForm } from "./RoomSectionForm";
import DeleteIcon from "@/components/icons/DeleteIcon";
import NewFolderIcon from "@/components/icons/NewFolderIcon";
import BlockSelect from "@/components/BlockSelect";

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
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "sections",
  });

  const addSection = () => {
    append({
      type: "BEDROOM",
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

  const handleSectionTypeChange = (index: number, newType: string) => {
    const section = fields[index] as RoomSection;
    update(index, { ...section, type: newType as "BEDROOM" | "LIVING_ROOM" });
  };

  const visibleSections = fields.filter((field) => {
    const section = field as RoomSection;
    return !section.toDelete;
  });

  const getSectionNumber = (
    currentIndex: number,
    type: "BEDROOM" | "LIVING_ROOM"
  ) => {
    let count = 1;
    for (let i = 0; i < currentIndex; i++) {
      const section = visibleSections[i] as RoomSection;
      if (section.type === type) {
        count++;
      }
    }
    return count;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-black-500">
          Chambres et salons imbriqués
        </h3>
      </div>

      {visibleSections.length > 0 ? (
        <div className="space-y-6">
          {visibleSections.map((section, index) => {
            const actualIndex = fields.findIndex((f) => f.id === section.id);
            const sectionData = section as RoomSection;
            const sectionNumber = getSectionNumber(index, sectionData.type);

            return (
              <BlockSelect
                key={section.id}
                color="#C7B198"
                selectOptions={[
                  { value: "BEDROOM", label: `Chambre ${sectionNumber}` },
                  { value: "LIVING_ROOM", label: `Salon ${sectionNumber}` },
                ]}
                selectedValue={sectionData.type}
                onSelectChange={(newType) =>
                  handleSectionTypeChange(actualIndex, newType)
                }
                rightElement={
                  <div className="flex justify-between w-full">
                    <Button
                      type="button"
                      variant="transparent"
                      onClick={() => handleRemoveSection(actualIndex)}
                    >
                      <DeleteIcon size="lg" />
                    </Button>
                    <Button
                      type="button"
                      onClick={addSection}
                      className="flex items-center gap-2"
                    >
                      <NewFolderIcon />
                      Ajouter
                    </Button>
                  </div>
                }
                classNames={{
                  content: "bg-gray-50 border border-lightBrown2 rounded-b-lg",
                }}
              >
                <RoomSectionForm
                  register={register}
                  errors={errors}
                  control={control}
                  sectionIndex={actualIndex}
                />
              </BlockSelect>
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
