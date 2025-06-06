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
        "relative border border-gray-200 rounded flex flex-col h-full",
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
          "w-full bg-[#E4E4E4] min-h-[120px] min-w-[300px] lg:min-w-[400px] resize-none focus:outline-none flex-1",
          className?.textarea
        )}
      />
    </div>
  );
};

export default InfoBlock;
