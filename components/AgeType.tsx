import Image from "next/image";

interface AgeTypeDisplayProps {
  iconPath?: string; // Changé de iconClass à iconPath
  label: string;
  index?: number;
  outsideParentRoom?: boolean;
}

export const AgeTypeDisplay: React.FC<AgeTypeDisplayProps> = ({
  iconPath,
  label,
  index,
  outsideParentRoom,
}) => {
  // iconPath contient maintenant le chemin du SVG
  const displayIconPath = iconPath || "/svgs/icons/child.svg";

  return (
    <div className="flex flex-col text-sm">
      <div className="flex items-center">
        {iconPath && (
          <Image
            src={displayIconPath}
            alt="Icône du type d'âge"
            width={16}
            height={16}
            className="mr-2 text-gray-700"
          />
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
