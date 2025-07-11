import React from "react";
import { CheckSquare, Square, Hotel, Bed } from "lucide-react";
import SVG from "react-inlinesvg";

import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import Image from "@/components/Image/Image";
import { cn } from "@/lib/utils";

interface RoomCardData {
  roomTypeId: string;
  name: string;
  totalRooms: number;
  adults?: number;
  children?: number;
  infants?: number;
  photo?: string;
  quantity: number;
}

interface RoomCardProps {
  room: RoomCardData;
  maxQuantity: number;
  onQuantityChange?: (quantity: number) => void;
  onSelectionChange?: (roomId: string) => void;
  onPricingClick?: (roomId: string) => void;
  isSelected?: boolean;
  error?: string;
  className?: string;
  classNames?: {
    container?: string;
    imageContainer?: string;
    image?: string;
    checkbox?: string;
    contentContainer?: string;
    infoSection?: string;
    actionsSection?: string;
    quantityInput?: string;
    pricingButton?: string;
    adultsLabel?: string;
    childrenLabel?: string;
  };
}

const RoomCard: React.FC<RoomCardProps> = ({
  room,
  maxQuantity,
  onQuantityChange,
  onSelectionChange,
  onPricingClick,
  isSelected = false,
  error,
  className = "",
  classNames,
}) => {
  return (
    <div
      className={cn(
        "bg-[#ede4d0] rounded-lg",
        className,
        classNames?.container
      )}
    >
      <BlockTitle
        title={room.name}
        icon={<Bed className="w-5 h-5 text-white" />}
        color="#1B4965"
        defaultFolded={false}
        forceCanBeFolded={false}
        rightElementOutside={
          <div className="flex items-center w-full justify-end gap-4 text-sm mr-4">
            {room.adults && (
              <LabelBlock
                label="Adultes"
                icon={<SVG src="/svgs/icons/adult.svg" />}
                className={{
                  container: cn(
                    "bg-primary-1100 after:bg-primary-1100 border-blue-100",
                    classNames?.adultsLabel
                  ),
                  label: "bg-primary-1100 after:bg-primary-1100 text-lg gap-4",
                }}
              >
                <span className="text-black-500 text-lg text-center font-bold w-16 ">
                  {room.adults}
                </span>
              </LabelBlock>
            )}
            {room.children && room.children > 0 && (
              <LabelBlock
                label="Enfants"
                icon={<SVG src="/svgs/icons/child.svg" />}
                className={{
                  container: cn(
                    "bg-primary-1100 after:bg-primary-1100 border-blue-100",
                    classNames?.childrenLabel
                  ),
                  label: "bg-primary-1100 after:bg-primary-1100 text-lg gap-4",
                }}
              >
                <span className="text-black-500 text-lg text-center font-bold w-16">
                  {room.children}
                </span>
              </LabelBlock>
            )}
          </div>
        }
        classNames={{
          container: cn("pb-0", isSelected && "border-l-4 border-blue-500"),
          titleContainer: "text-white",
          rightElementOutside: "w-full",
        }}
      >
        <div className={cn("flex gap-6", classNames?.contentContainer)}>
          {/* Image et checkbox */}
          <div
            className={cn("relative flex-shrink-0", classNames?.imageContainer)}
          >
            <div className="w-48 h-32 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
              {room.photo ? (
                <Image
                  src={room.photo}
                  alt={room.name}
                  width={192}
                  height={128}
                  className={cn(
                    "w-full h-full object-cover",
                    classNames?.image
                  )}
                />
              ) : (
                <Hotel className="w-16 h-16 text-gray-400" />
              )}
            </div>

            {/* Checkbox en haut à droite si fonction de sélection fournie */}
            {onSelectionChange && (
              <Button
                variant="transparent"
                onClick={() => onSelectionChange(room.roomTypeId)}
                className={cn(
                  "absolute -top-2 -right-2 p-1 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors",
                  classNames?.checkbox
                )}
              >
                {isSelected ? (
                  <CheckSquare className="w-6 h-6 text-blue-600" />
                ) : (
                  <Square className="w-6 h-6 text-gray-400" />
                )}
              </Button>
            )}
          </div>

          {/* Contenu principal */}
          <div className="flex-1 flex items-center justify-between">
            <div
              className={cn(
                "flex flex-col text-lg font-bold gap-2",
                classNames?.infoSection
              )}
            >
              <span>Total des chambres: {room.totalRooms}</span>
              <span className="text-red-500">
                Chambres restantes: {maxQuantity}
              </span>
            </div>

            <div
              className={cn(
                "flex items-center gap-6",
                classNames?.actionsSection
              )}
            >
              {/* Champ allocation si fonction de changement fournie */}
              {onQuantityChange && (
                <LabelBlock label="Allotement" error={error}>
                  <Input
                    type="number"
                    min="0"
                    max={maxQuantity}
                    value={room.quantity}
                    onChange={(e) =>
                      onQuantityChange(parseInt(e.target.value) || 0)
                    }
                    className={cn(
                      "w-32 text-center text-lg font-semibold",
                      classNames?.quantityInput
                    )}
                    placeholder="0"
                  />
                </LabelBlock>
              )}

              {/* Icône tarification si fonction fournie */}
              {onPricingClick && (
                <div className="flex flex-col items-center gap-2">
                  <Button
                    onClick={() => onPricingClick(room.roomTypeId)}
                    variant="transparent"
                    title="Définir tarifs"
                    className={classNames?.pricingButton}
                  >
                    <Image
                      src="/images/icones/money.png"
                      alt="Tarification"
                      width={32}
                      height={32}
                      className="w-8 h-8"
                    />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </BlockTitle>
    </div>
  );
};

export default RoomCard;
