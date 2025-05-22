import Image from "next/image";
import { twMerge } from "tailwind-merge";

const ImageIcon = ({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) => {
  return (
    <Image
      src={src}
      alt={alt}
      width={24}
      height={24}
      className={twMerge(`w-6 h-6`, className)}
    />
  );
};

export default ImageIcon;
