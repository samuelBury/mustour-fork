import React from "react";
import LabelBlock from "@/components/Form/LabelBlock";
import { UseFormRegisterReturn } from "react-hook-form";

const InfoBlock = (register: UseFormRegisterReturn) => {
  return (
    <div className="relative border border-gray-200 rounded">
      <LabelBlock label="Informations" />
      <textarea
        {...register}
        className="w-full min-h-[120px] min-w-[400px] p-2 bg-gray-50 resize-none focus:outline-none"
      />
    </div>
  );
};

export default InfoBlock;
