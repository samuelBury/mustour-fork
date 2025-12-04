import React from "react";
import { twMerge } from "tailwind-merge";

const LabelBlock = ({
  children,
  label,
  className,
  error,
  icon: Icon,
  withColon = true,
}: {
  children?: React.ReactNode;
  label: string;
  error?: string;
  className?: {
    container?: string;
    label?: string;
    content?: string;
    containerOuter?: string;
  };
  icon?: React.ComponentType<{ className?: string }> | React.ReactElement;
  withColon?: boolean;
}) => {
  return (
    <div
      className={twMerge(
        "flex max-w-fit flex-col gap-1",
        className?.containerOuter
      )}
    >
      {error && <span className="text-red-500 text-sm">{error}</span>}
      <div
        className={twMerge(
          "flex relative border border-slate-200 rounded-md overflow-hidden w-full",
          className?.container
        )}
      >
        <div
          className={twMerge(
            "bg-teal-700 font-bold gap-1 text-white py-2 px-3 pr-4 flex items-center whitespace-nowrap flex-shrink-0 relative after:content-[''] after:absolute after:right-[-10px] after:top-0 after:w-[20px] after:h-full after:bg-teal-700 after:skew-x-[25deg]",
            className?.label
          )}
        >
          {Icon &&
            (React.isValidElement(Icon) ? Icon : <Icon className="w-4 h-4" />)}
          {label} {withColon && ":"}
        </div>
        {children && (
          <div
            className={twMerge(
              "flex items-center flex-1 bg-white w-full outline-none pl-4",
              className?.content
            )}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export default LabelBlock;
