import Image from "@/components/Image/Image";

interface EditIconProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}

export const EditIcon = ({
  size = "md",
  className = "",
  alt = "Modifier",
}: EditIconProps) => {
  // Proportion naturelle du SVG edit: 340/256 ≈ 1.33
  const sizeConfig = {
    sm: { width: 15, height: 11 },
    md: { width: 18, height: 14 },
    lg: { width: 27, height: 20 },
  };

  const config = sizeConfig[size];

  return (
    <Image
      src="/svgs/icons/edit.svg"
      alt={alt}
      width={config.width}
      height={config.height}
      className={className}
    />
  );
};

export default EditIcon;
