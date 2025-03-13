import * as RadioGroup from "@radix-ui/react-radio-group";
import { Star } from "lucide-react";
import { UseFormRegister } from "react-hook-form";
import { ClientFormData } from "@/types/client";
import { twMerge } from "tailwind-merge";

interface RatingProps {
  name: keyof ClientFormData | `linkedClients.${number}.rating`;
  value: number;
  register?: UseFormRegister<ClientFormData>;
  className?: {
    root?: string;
    item?: string;
  };
}

const Rating = ({ name, value, register, className }: RatingProps) => {
  return (
    <RadioGroup.Root
      defaultValue={String(value)}
      onValueChange={(newValue) => {
        const event = {
          target: {
            name,
            value: Number(newValue),
          },
        };
        register?.(name).onChange(event);
      }}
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

export default Rating;
