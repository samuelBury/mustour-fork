import React, { useState } from "react";
import { Star } from "lucide-react";

interface RatingProps {
  handleChange: (rating: number) => void;
}

const Rating = ({ handleChange }: RatingProps) => {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  const handleClick = (value: number) => {
    setRating(value);
    handleChange(value);
  };

  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, index) => {
        const starValue = index + 1;
        const isActive = (hover ?? rating) >= starValue;

        return (
          <Star
            key={index}
            size={24}
            fill={isActive ? "#FFD700" : "none"}
            stroke={isActive ? "#FFD700" : "#CBD5E0"}
            className="cursor-pointer transition-all duration-150 hover:scale-110"
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(null)}
            onClick={() => handleClick(starValue)}
          />
        );
      })}
    </div>
  );
};

export default Rating;
