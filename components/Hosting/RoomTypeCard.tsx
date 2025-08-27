import Image from "next/image";
import { Edit, Trash2, Home, Bed, Copy } from "lucide-react";
import Button from "@/components/Button";
import LabelBlock from "@/components/Form/LabelBlock";
import OptionsIcon from "./OptionsIcon";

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
  options?: Array<{ label: string; value: string }>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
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
  options = [],
  onEdit,
  onDelete,
  onDuplicate,
}: RoomTypeCardProps) => {
  const hasOptionsWithValue = options.some(option => option.value);
  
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
          <div className="grid gap-10 sm:grid-cols-1 lg:grid-cols-[1fr_2fr] items-start mb-3">
            <div className="flex gap-2">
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
            </div>
            <div className="flex border rounded-md overflow-hidden">
              <div className="bg-gray-50 p-2 flex items-center min-w-[180px]">
                <Bed className="w-4 h-4 mr-2 text-gray-600" />
                <span className="font-medium">TOTAL CHAMBRES</span>
              </div>
              <div className="p-2 flex-1 border-l">{totalRooms}</div>
              {allocatedRooms && (
                <>
                  <div className="bg-gray-50 p-2 flex items-center min-w-[180px]">
                    <span className="font-medium">CHAMBRES RESTANTES</span>
                  </div>
                  <div className="p-2 flex-1 border-l">
                    {totalRooms - allocatedRooms}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-1 lg:grid-cols-[1fr_2fr] items-start">
            {allocatedRooms && leftRoomsToAssign && (
              <div className="flex flex-col w-fit border rounded-md overflow-hidden">
                <div className="flex border-b">
                  <div className="bg-gray-50 p-2 flex items-center min-w-[180px]">
                    <span className="font-medium">Chambres Allotées</span>
                  </div>
                  <div className="p-2 flex-1 border-l">{allocatedRooms}</div>
                </div>
                <div className="flex border-b">
                  <div className="bg-gray-50 p-2 flex items-center min-w-[180px]">
                    <span className="font-medium">Chambres Restantes</span>
                  </div>
                  <div className="p-2 flex-1 border-l">{leftRoomsToAssign}</div>
                </div>
              </div>
            )}
            <div>
              <div className="flex gap-2">
                {regularBed && (
                  <LabelBlock
                    label="Lit principal"
                    className={{
                      container: "text-sm",
                      label: "bg-slate-600 after:bg-slate-600",
                      content: "min-w-[100px]",
                    }}
                  >
                    <span>{regularBed.bedType}</span>
                  </LabelBlock>
                )}
                {extraBed && (
                  <LabelBlock
                    label="Lit supplémentaire"
                    className={{
                      container: "text-sm",
                      label: "bg-slate-600 after:bg-slate-600",
                      content: "min-w-[100px]",
                    }}
                  >
                    <span>{extraBed.bedType}</span>
                  </LabelBlock>
                )}
              </div>
              {(hasOptionsWithValue || babyBed) && (
                <div className="flex border border-gray-500 p-2 w-fit rounded-md flex-wrap gap-2 mt-3">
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
