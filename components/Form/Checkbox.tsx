import React from "react";
import { twMerge } from "tailwind-merge";

interface CheckboxProps {
  label: string;
  className?: {
    container?: string;
    label?: string;
    input?: string;
  };
}

const Checkbox: React.FC<CheckboxProps> = ({ label, className, ...props }) => {
  return (
    <label
      className={twMerge(
        "flex items-center gap-2 cursor-pointer select-none",
        className?.container
      )}
    >
      <input
        type="checkbox"
        {...props}
        className={twMerge(
          "w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring focus:ring-blue-400",
          className?.input
        )}
      />
      <span className={twMerge("text-gray-700", className?.label)}>
        {label}
      </span>
    </label>
  );
};

export default Checkbox;
