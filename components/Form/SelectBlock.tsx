import { twMerge } from "tailwind-merge";
import React from "react";
import Select from "./Select";

type SelectBlockProps = {
  className?: {
    container?: string;
    label?: string;
    content?: string;
    select?: string;
  };
  error?: string;
  options: {
    value: string;
    label: string;
  }[];
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  icon?: React.ComponentType<{ className?: string }> | React.ReactElement;
  children?: React.ReactNode;
  color?: string;
};

const SelectBlock = ({
  className,
  error,
  options,
  value,
  onChange,
  icon: Icon,
  children,
  color,
}: SelectBlockProps) => {
  return (
    <>
      <div className="flex max-w-fit flex-col gap-1">
        {error && <span className="text-red-500 text-sm">{error}</span>}
        <div
          className={twMerge(
            "flex relative border border-slate-200 rounded-md overflow-hidden ",
            className?.container
          )}
        >
          <div
            style={{ backgroundColor: color }}
            className={twMerge(
              "bg-teal-700 gap-1 text-white py-2 px-3 pr-8 font-medium flex items-center whitespace-nowrap flex-shrink-0 relative after:content-[''] after:absolute after:right-[-15px] after:top-0 after:w-[30px] after:h-full after:bg-teal-700 after:skew-x-[25deg]",
              className?.label
            )}
          >
            {Icon &&
              (React.isValidElement(Icon) ? (
                Icon
              ) : (
                <Icon className="w-4 h-4" />
              ))}
            <Select
              value={value}
              onChange={onChange}
              className={twMerge(`${className?.select || ""}`)}
              options={options}
            />
          </div>
          {children && (
            <div
              className={twMerge(
                "flex items-center flex-1 bg-white w-full  pl-4",
                className?.content
              )}
            >
              {children}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default SelectBlock;
