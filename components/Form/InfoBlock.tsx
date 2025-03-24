import React from "react";
import LabelBlock from "@/components/Form/LabelBlock";
import { UseFormRegisterReturn } from "react-hook-form";
import { twMerge } from "tailwind-merge";

interface InfoBlockProps extends UseFormRegisterReturn {
  className?: {
    container?: string;
    textarea?: string;
    label?: string;
  };
}

const InfoBlock: React.FC<InfoBlockProps> = ({ className, ...register }) => {
  return (
    <div
      className={twMerge(
        "relative border border-gray-200 rounded",
        className?.container
      )}
    >
      <LabelBlock
        label="Informations"
        className={{ label: className?.label }}
      />
      <textarea
        {...register}
        className={twMerge(
          "w-full min-h-[120px] min-w-[300px] lg:min-w-[400px] p-2 bg-gray-50 resize-none focus:outline-none",
          className?.textarea
        )}
      />
    </div>
  );
};

export default InfoBlock;
