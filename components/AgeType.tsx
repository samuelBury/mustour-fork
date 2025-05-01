import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";

interface AgeTypeDisplayProps {
  iconClass?: string;
  label: string;
  index?: number;
  outsideParentRoom?: boolean;
}

export const AgeTypeDisplay: React.FC<AgeTypeDisplayProps> = ({
  iconClass,
  label,
  index,
  outsideParentRoom,
}) => {
  const icon = iconMapping[iconClass || ""] || iconMapping["fa-solid fa-child"];

  return (
    <div className="flex flex-col text-sm">
      <div className="flex items-center">
        {iconClass && (
          <FontAwesomeIcon icon={icon} className="mr-2 text-gray-700" />
        )}
        <span className="font-medium">{label}</span>
        {index !== undefined && index > 0 && (
          <span className="ml-1 text-gray-500">({index + 1})</span>
        )}
      </div>
      {outsideParentRoom && (
        <span className="text-sm text-orange-600 mt-1">
          En dehors de la chambre des parents
        </span>
      )}
    </div>
  );
};
