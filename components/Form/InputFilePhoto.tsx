import React from "react";
import { Camera } from "lucide-react";

interface InputFilePhotoProps {
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const InputFilePhoto = ({ onChange }: InputFilePhotoProps) => {
  return (
    <label className="relative inline-block cursor-pointer">
      <input
        type="file"
        accept="image/*"
        onChange={onChange}
        className="hidden"
      />
      <div className="flex items-center bg-teal-700 text-white px-3 py-1 rounded-sm">
        <Camera size={18} className="mr-2" />
        <span className="text-sm">Photo</span>
        <div className="absolute top-0 right-0 h-full w-4 bg-white transform skew-x-[20deg] translate-x-2" />
      </div>
    </label>
  );
};

export default InputFilePhoto;
