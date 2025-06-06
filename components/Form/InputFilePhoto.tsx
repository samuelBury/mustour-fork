import React from "react";
import { Camera } from "lucide-react";
import { twMerge } from "tailwind-merge";
interface InputFilePhotoProps {
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  classNames?: {
    label?: string;
    input?: string;
    camera?: string;
    span?: string;
    div?: string;
  };
  label?: string;
  maxSize?: number; // Taille max en bytes
  onSizeError?: (fileSize: number, maxSize: number) => void;
}

const InputFilePhoto = ({
  onChange,
  classNames,
  label = "Photo",
  maxSize,
  onSizeError,
}: InputFilePhotoProps) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file && maxSize && file.size > maxSize) {
      event.target.value = "";
      onSizeError?.(file.size, maxSize);
      return;
    }

    onChange(event);
  };

  return (
    <label
      className={twMerge(
        "relative inline-block cursor-pointer",
        classNames?.label
      )}
    >
      <input
        type="file"
        accept="image/*"
        onChange={handleChange}
        className={twMerge("hidden", classNames?.input)}
      />
      <div className="flex items-center bg-teal-700 font-bold px-3 py-1 rounded-sm">
        <Camera size={18} className={twMerge("mr-2", classNames?.camera)} />
        <span className={twMerge("text-sm text-white", classNames?.span)}>
          {label}
        </span>
        <div
          className={twMerge(
            "absolute top-0 right-0 h-full w-5 bg-white transform skew-x-[20deg] translate-x-2",
            classNames?.div
          )}
        />
      </div>
    </label>
  );
};

export default InputFilePhoto;
