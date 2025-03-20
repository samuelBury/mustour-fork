import React from "react";

export interface ToggleProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Toggle: React.FC<ToggleProps> = ({ label, id, ...props }) => {
  const toggleId = id || `toggle-${Math.random().toString(36).slice(2, 11)}`;

  return (
    <div className="flex items-center gap-2">
      {/* Label à gauche */}
      <span className="text-2xl">{label}</span>
      {/* Toggle personnalisé */}
      <div className="relative inline-block w-10 h-6">
        <input
          type="checkbox"
          id={toggleId}
          {...props}
          className="opacity-0 w-0 h-0 peer absolute"
        />
        <label
          htmlFor={toggleId}
          className="block absolute cursor-pointer top-0 left-0 right-0 bottom-0 bg-gray-500 rounded-full transition-all duration-300
                     before:content-[''] before:absolute before:h-4 before:w-4 before:left-1 before:bottom-1 
                     before:bg-white before:rounded-full before:transition-all before:duration-300 
                     peer-checked:bg-blue-500 peer-checked:before:translate-x-4"
        />
      </div>
    </div>
  );
};

export default Toggle;
