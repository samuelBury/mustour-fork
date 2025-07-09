"use client";

import { FC } from "react";
import NextImage from "next/image";

interface ImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  sizes?: string;
  objectFit?: "contain" | "cover" | "fill" | "none" | "scale-down";
  objectPosition?: string;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
  loading?: "eager" | "lazy";
  onLoad?: () => void;
  onError?: () => void;
}

const Image: FC<ImageProps> = ({
  src,
  alt,
  width,
  height,
  className = "",
  fill = false,
  priority = false,
  quality = 75,
  sizes,
  objectFit = "cover",
  objectPosition = "center",
  placeholder = "empty",
  blurDataURL,
  loading = "lazy",
  onLoad,
  onError,
  ...props
}) => {
  const imageProps = {
    src,
    alt,
    className,
    priority,
    quality,
    placeholder,
    loading,
    onLoad,
    onError,
    style: {
      objectFit,
      objectPosition,
    },
    ...props,
  };

  if (fill) {
    return (
      <NextImage {...imageProps} fill sizes={sizes} blurDataURL={blurDataURL} />
    );
  }

  if (!width || !height) {
    throw new Error("Width and height are required when fill is false");
  }

  return (
    <NextImage
      {...imageProps}
      width={width}
      height={height}
      sizes={sizes}
      blurDataURL={blurDataURL}
    />
  );
};

export default Image;
