import { useRef } from "react";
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
  shouldInitializeEmpty?: boolean;
  onVisibleChange?: (hasVisibleSections: boolean) => void;
}

export const RoomSectionManager = ({
  register,
  errors,
  control,
  shouldInitializeEmpty,
  onVisibleChange,
}: RoomSectionManagerProps) => {
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "sections",
  });
  
  const hasInitialized = useRef(false);

  const addSection = () => {
    append({
      type: "BEDROOM",
      view: "",
      regularBeds: [{ bedType: "", bedCount: 0, adultCount: 0, childCount: 0 }],
      extraBeds: [{ bedType: "", bedCount: 0, adultCount: 0, childCount: 0 }],
    });
    if (onVisibleChange) onVisibleChange(true);
  };

  const handleRemoveSection = (index: number) => {
    const section = fields[index] as RoomSection;
    const currentVisibleCount = visibleSections.length;
    if (section.dbId) {
      update(index, { ...section, toDelete: true });
    } else {
      remove(index);
    }
    if (currentVisibleCount <= 1 && onVisibleChange) onVisibleChange(false);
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

  // Initialize with empty bedroom if needed  
  if (shouldInitializeEmpty && fields.length === 0 && !hasInitialized.current) {
    hasInitialized.current = true;
    // We need to use setTimeout to avoid the render update error
    setTimeout(() => {
      addSection();
    }, 0);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        {visibleSections.length === 0 && (
          <Button
            type="button"
            onClick={addSection}
            className="flex items-center gap-2"
          >
            <NewFolderIcon />
            Ajouter une section
          </Button>
        )}
      </div>

      {visibleSections.length > 0 && (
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
      )}
    </div>
  );
};
