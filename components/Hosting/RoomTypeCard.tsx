import Image from "next/image";
import {
  Edit,
  Trash2,
  Home,
  Bed,
  Tv,
  Wifi,
  Wine,
  Snowflake,
  WashingMachine,
  ShowerHead,
  Bath,
  WavesLadder,
  Building,
} from "lucide-react";
import Button from "@/components/Button";
import LabelBlock from "../Form/LabelBlock";
import { Icon } from "@iconify/react";

type RoomTypeCardProps = {
  id: string;
  name: string;
  type: string;
  photo: string | null;
  totalRooms: number; // Nombre total de chambres pour ce type (roomType.totalRooms)
  allocatedRooms?: number; // Nombre de chambres allouées (calculé dans la route)
  leftRoomsToAssign?: number; // Nombre de chambres restant à assigner (fourni par la route)
  regularBed?: { bedType: string; bedCount: number; persons: number } | null;
  extraBed?: { bedType: string; bedCount: number; persons: number } | null;
  options?: Array<{ label: string; value: string }>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
};

const RoomTypeCard = ({
  id,
  name,
  type,
  photo,
  totalRooms,
  allocatedRooms,
  leftRoomsToAssign,
  regularBed,
  extraBed,
  options = [],
  onEdit,
  onDelete,
}: RoomTypeCardProps) => {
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
              {options.length > 0 &&
                options.filter((option) => option.value).length > 0 && (
                  <div className="flex border border-gray-500 p-2 w-fit rounded-md flex-wrap gap-2 mt-3">
                    {options.map((option, index) => {
                      if (!option.value) return null;
                      return (
                        <div
                          key={index}
                          className="flex items-center text-gray-700 mr-3"
                        >
                          {getOptionIcon(option.label)}
                        </div>
                      );
                    })}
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
            <Button
              variant="primary"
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

const getOptionIcon = (value: string) => {
  const iconProps = { className: "w-8 h-8" };

  switch (value) {
    case "tv":
      return <Tv {...iconProps} />;
    case "wifi":
      return <Wifi {...iconProps} />;
    case "mini-bar":
      return <Wine {...iconProps} />;
    case "climatisation":
      return <Snowflake {...iconProps} />;
    case "parking":
      return <Icon icon="mdi:parking" width="26" height="26" />;
    case "lave-linge":
      return <WashingMachine {...iconProps} />;
    case "lave-vaisselle":
      return <Icon icon="material-symbols:dishwasher" width="26" height="26" />;
    case "baignoire":
      return <Bath {...iconProps} />;
    case "douche":
      return <ShowerHead {...iconProps} />;
    case "jacuzzi":
      return <Icon icon="mdi:hot-tub" width="26" height="26" />;
    case "piscine":
      return <WavesLadder {...iconProps} />;
    case "terrace":
      return <Icon icon="mdi:table-chair" width="26" height="26" />;
    case "balcony":
      return <Icon icon="mdi:balcony" width="26" height="26" />;
    case "balcony":
      return <Building {...iconProps} />;
    default:
      return null;
  }
};

export default RoomTypeCard;
