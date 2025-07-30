import React from "react";
import { twMerge } from "tailwind-merge";

interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  className?: {
    container?: string;
    label?: string;
    input?: string;
  };
  icon?: React.ReactNode;
}

const Checkbox: React.FC<CheckboxProps> = ({
  label,
  className,
  icon,
  ...props
}) => {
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
      {icon && icon}
    </label>
  );
};

export default Checkbox;
