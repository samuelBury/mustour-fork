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
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import { roomTypeOptions } from "./RoomDetailsService";
import { SettingsLink } from "./RoomDetailsUtils";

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

  // Récupérer les types de sections depuis l'API
  const { data: settingsData } = useSWR("/api/settings/room-type", fetcher);

  // Utiliser les types personnalisés ou les valeurs par défaut
  const sectionTypes =
    settingsData?.sectionTypes?.length > 0 ? settingsData.sectionTypes : [];

  const addSection = () => {
    append({
      sectionType: roomTypeOptions.defaultSectionTypes[0]?.value, // Utiliser le nouveau champ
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
    // Mettre à jour sectionType au lieu de type
    update(index, { ...section, sectionType: newType });
  };

  const visibleSections = fields.filter((field) => {
    const section = field as RoomSection;
    return !section.toDelete;
  });

  const getSectionNumber = (currentIndex: number, sectionType: string) => {
    let count = 1;
    for (let i = 0; i < currentIndex; i++) {
      const section = visibleSections[i] as RoomSection;
      // Utiliser sectionType au lieu de type
      if (
        section.sectionType === sectionType ||
        (!section.sectionType && section.sectionType === sectionType)
      ) {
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
          <Button onClick={addSection} className="flex items-center gap-2">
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
            // Utiliser sectionType ou fallback sur type pour compatibilité
            const currentSectionType = sectionData.sectionType;
            const sectionNumber = getSectionNumber(index, currentSectionType);

            return (
              <BlockSelect
                key={section.id}
                color="#C7B198"
                selectOptions={[
                  ...roomTypeOptions.defaultSectionTypes.map((sectionType) => ({
                    value: sectionType.value,
                    label: `${sectionType.label} ${sectionNumber}`,
                  })),
                  ...sectionTypes.map(
                    (sectionType: { label: string; value: string }) => ({
                      value: sectionType.value,
                      label: `${sectionType.label} ${sectionNumber}`,
                    })
                  ),
                ]}
                selectedValue={currentSectionType}
                onSelectChange={(newType) =>
                  handleSectionTypeChange(actualIndex, newType)
                }
                rightElement={
                  <div className="flex justify-between w-full">
                    <div className="flex gap-2">
                      <SettingsLink title="Ajouter un type de section" />
                      <Button
                        type="button"
                        variant="transparent"
                        onClick={() => handleRemoveSection(actualIndex)}
                      >
                        <DeleteIcon size="lg" />
                      </Button>
                    </div>
                    <Button onClick={addSection}>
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
