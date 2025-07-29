import Image from "@/components/Image/Image";

interface DeleteIconProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}

export const DeleteIcon = ({
  size = "md",
  className = "",
  alt = "Supprimer",
}: DeleteIconProps) => {
  // Proportion naturelle du SVG delete: 45/28 ≈ 1.6
  const sizeConfig = {
    sm: { width: 18, height: 11 },
    md: { width: 22, height: 14 },
    lg: { width: 32, height: 20 },
  };

  const config = sizeConfig[size];

  return (
    <Image
      src="/svgs/icons/delete.svg"
      alt={alt}
      width={config.width}
      height={config.height}
      className={className}
    />
  );
};

export default DeleteIcon;
