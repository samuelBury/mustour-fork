import React from "react";
import { Star } from "lucide-react";
import { UseFormSetValue } from "react-hook-form";
import { ClientFormData } from "../ClientSheet";

interface RatingProps {
  value: number;
  setValue: UseFormSetValue<ClientFormData>;
}

const Rating = ({ value, setValue }: RatingProps) => {
  const [hover, setHover] = React.useState<number | null>(null);
  const handleClick = (starValue: number) => {
    console.log("starValue", starValue);
    setValue("rating", starValue, { shouldValidate: true, shouldDirty: true });
  };
  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, index) => {
        const starValue = index + 1;
        const isActive = (hover ?? value) >= starValue;

        return (
          <Star
            key={index}
            size={24}
            onClick={() => handleClick(starValue)}
            fill={isActive ? "#FFD700" : "none"}
            stroke={isActive ? "#FFD700" : "#CBD5E0"}
            className="cursor-pointer transition-all duration-150 hover:scale-110"
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(null)}
          />
        );
      })}
    </div>
  );
};

export default Rating;
