import Image from "next/image";
import { Edit, Trash2, Home, Bed, Copy } from "lucide-react";
import Button from "@/components/Button";
import LabelBlock from "@/components/Form/LabelBlock";
import OptionsIcon from "./OptionsIcon";
import { RoomSection } from "@/types/hosting";
import { roomTypeOptions } from "./RoomDetails/RoomDetailsService";

type RoomTypeCardProps = {
  id: string;
  name: string;
  type: string;
  photo: string | null;
  totalRooms: number;
  allocatedRooms?: number;
  leftRoomsToAssign?: number;
  babyBed?: boolean;
  regularBed?: {
    bedType: string;
    bedCount: number;
    adultCount: number;
    childCount: number;
  } | null;
  extraBed?: {
    bedType: string;
    bedCount: number;
    adultCount: number;
    childCount: number;
  } | null;
  sections?: RoomSection[];
  options?: Array<{ label: string; value: string }>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
};

const formatSections = (sections: RoomSection[]) => {
  const defaultSectionTypes = roomTypeOptions.defaultSectionTypes;
  const sectionGroups: {
    [key: string]: { label: string; view: string | null; beds: string[] };
  } = {};

  sections?.forEach((section) => {
    if (!section.sectionType) return;

    const sectionLabel =
      defaultSectionTypes.find((type) => type.value === section.sectionType)
        ?.label || section.sectionType;

    if (!sectionGroups[sectionLabel]) {
      sectionGroups[sectionLabel] = {
        label: sectionLabel,
        view: section.view,
        beds: [],
      };
    }

    const allBeds = [
      ...(section.regularBeds || []),
      ...(section.extraBeds || []),
    ];

    const bedCounts: { [key: string]: number } = {};
    allBeds.forEach((bed) => {
      if (bed.bedType) {
        const key = bed.bedType;
        bedCounts[key] = (bedCounts[key] || 0) + (bed.bedCount || 1);
      }
    });

    Object.entries(bedCounts).forEach(([bedType, count]) => {
      sectionGroups[sectionLabel].beds.push(
        count > 1 ? `${bedType} x ${count}` : bedType
      );
    });
  });

  return Object.values(sectionGroups);
};

const RoomTypeCard = ({
  id,
  name,
  type,
  photo,
  totalRooms,
  allocatedRooms,
  leftRoomsToAssign,
  babyBed,
  regularBed,
  extraBed,
  sections = [],
  options = [],
  onEdit,
  onDelete,
  onDuplicate,
}: RoomTypeCardProps) => {
  const hasOptionsWithValue = options.some((option) => option.value);
  const formattedSections = formatSections(sections);

  return (
    <div className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
      <div className="flex">
        <div className="relative w-[200px] h-[150px] flex-shrink-0">
          {photo ? (
            <Image
              src={photo}
              alt={name || "Type de chambre"}
              fill
              sizes="200px"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gray-200">
              <Home className="w-8 h-8 text-gray-400" />
            </div>
          )}
        </div>

        <div className="flex-1 p-4 flex flex-col">
          <div className="flex gap-6 mb-3">
            <h3 className="text-2xl font-bold">{name || "Sans nom"}</h3>
            <LabelBlock
              label="Type"
              className={{
                container: "text-sm",
                label: "bg-slate-600 after:bg-slate-600",
                content: "min-w-[100px]",
              }}
            >
              <span className="px-2">
                {type?.toUpperCase() || "Non spécifié"}
              </span>
            </LabelBlock>
            <div className="flex border rounded-md overflow-hidden h-fit">
              <div className="bg-gray-50 p-2 flex items-center">
                <Bed className="w-4 h-4 mr-2 text-gray-600" />
                <span className="font-medium text-sm">TOTAL CHAMBRES</span>
              </div>
              <div className="p-2 flex-1 border-l font-semibold">
                {totalRooms}
              </div>
            </div>
            {formattedSections.length > 0 && (
              <div className="bg-gray-50">
                <div className="space-y-1">
                  {formattedSections.map((section, index) => (
                    <div key={index} className="flex gap-4 text-gray-700">
                      <span className="font-medium text-gray-900">
                        {section.label}:
                      </span>{" "}
                      <span className="text-gray-600">
                        {section.beds.join(", ")}
                      </span>
                      {section.view && (
                        <span className="text-gray-600">
                          <span className="font-medium">Vue:</span>{" "}
                          {section.view}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_auto] items-start">
            <div>
              {allocatedRooms && leftRoomsToAssign && (
                <div className="flex flex-col w-fit border rounded-md overflow-hidden mb-3">
                  <div className="flex border-b">
                    <div className="bg-gray-50 p-2 flex items-center min-w-[150px]">
                      <span className="font-medium text-sm">
                        Chambres Allotées
                      </span>
                    </div>
                    <div className="p-2 flex-1 border-l">{allocatedRooms}</div>
                  </div>
                  <div className="flex">
                    <div className="bg-gray-50 p-2 flex items-center min-w-[150px]">
                      <span className="font-medium text-sm">
                        Chambres Restantes
                      </span>
                    </div>
                    <div className="p-2 flex-1 border-l">
                      {leftRoomsToAssign}
                    </div>
                  </div>
                </div>
              )}
              {(hasOptionsWithValue || babyBed) && (
                <div className="flex border border-gray-500 p-2 w-fit rounded-md flex-wrap gap-2">
                  {options.map((option, index) => {
                    if (!option.value) return null;
                    return (
                      <div
                        key={index}
                        className="flex items-center text-gray-700 mr-3"
                      >
                        <OptionsIcon value={option.label} />
                      </div>
                    );
                  })}
                  {babyBed && <OptionsIcon value="babyBed" />}
                </div>
              )}
            </div>
            {allocatedRooms && (
              <div className="flex border rounded-md overflow-hidden">
                <div className="bg-gray-50 p-2 flex items-center min-w-[140px]">
                  <span className="font-medium text-sm">
                    CHAMBRES RESTANTES
                  </span>
                </div>
                <div className="p-2 flex-1 border-l font-semibold">
                  {totalRooms - allocatedRooms}
                </div>
              </div>
            )}
          </div>
        </div>

        {onEdit && onDelete && (
          <div className="flex flex-col justify-between p-4 border-l">
            <Button
              variant="outline"
              size="sm"
              className="mb-2"
              onClick={() => onEdit(id)}
            >
              <Edit className="w-4 h-4 mr-1" />
              Modifier
            </Button>
            {onDuplicate && (
              <Button
                variant="outline"
                size="sm"
                className="mb-2"
                onClick={() => onDuplicate(id)}
              >
                <Copy className="w-4 h-4 mr-1" />
                Dupliquer
              </Button>
            )}
            <Button
              size="sm"
              className="bg-red-500 hover:bg-red-600 text-white"
              onClick={() => onDelete(id)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Supprimer
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomTypeCard;
