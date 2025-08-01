import * as RadioGroup from "@radix-ui/react-radio-group";
import { Star } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface RatingSimpleProps {
  value: number;
  onChange: (value: number) => void;
  className?: {
    root?: string;
    item?: string;
  };
}

const RatingSimple = ({ value, onChange, className }: RatingSimpleProps) => {
  return (
    <RadioGroup.Root
      value={String(value)}
      onValueChange={(newValue) => onChange(Number(newValue))}
      className={twMerge("flex gap-1", className?.root)}
      aria-label="Rating"
    >
      {[1, 2, 3, 4, 5].map((rating) => (
        <RadioGroup.Item
          key={rating}
          value={String(rating)}
          className={twMerge(
            "cursor-pointer p-0 bg-transparent border-0 w-6 h-6",
            className?.item
          )}
          id={`rating-${rating}`}
        >
          <Star
            size={24}
            fill={value >= rating ? "#FFD700" : "none"}
            stroke={value >= rating ? "#FFD700" : "#CBD5E0"}
          />
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
};

export default RatingSimple;