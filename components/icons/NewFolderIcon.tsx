import Image from "@/components/Image/Image";

interface NewFolderIconProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}

export const NewFolderIcon = ({
  size = "md",
  className = "",
  alt = "Créer",
}: NewFolderIconProps) => {
  // Proportion naturelle du SVG new-folder: 41.675/26.108 ≈ 1.6
  const sizeConfig = {
    sm: { width: 16, height: 10 },
    md: { width: 20, height: 12 },
    lg: { width: 32, height: 20 },
  };

  const config = sizeConfig[size];

  return (
    <Image
      src="/svgs/icons/new-folder.svg"
      alt={alt}
      width={config.width}
      height={config.height}
      className={className}
    />
  );
};

export default NewFolderIcon;
