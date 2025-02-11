import React from "react";
import { FileText } from "lucide-react";
import LabelBlock from "./LabelBlock";

interface InfoBlockProps {
  value: string;
  onChange: (value: string) => void;
}

const InfoBlock = ({ value, onChange }: InfoBlockProps) => {
  return (
    <div className="relative border border-gray-200 rounded">
      <LabelBlock label="Informations" />
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[120px] min-w-[400px] p-2 bg-gray-50 resize-none focus:outline-none"
      />
    </div>
  );
};

export default InfoBlock;
