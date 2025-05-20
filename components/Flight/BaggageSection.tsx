import { Briefcase, Luggage } from "lucide-react";
import { twMerge } from "tailwind-merge";
// Sous-composant pour la section des bagages
export const BaggageSection = ({
  handLuggageCount,
  holdLuggageCount,
  classNames,
}: {
  handLuggageCount: number;
  holdLuggageCount: number;
  classNames?: {
    handLuggageIcon: string;
    holdLuggageIcon: string;
    handLuggageText: string;
    holdLuggageText: string;
  };
}) => (
  <div className="flex gap-4 items-center">
    <div className="flex flex-col items-center">
      <Briefcase
        className={twMerge(`w-6 h-6 text-white ${classNames.handLuggageIcon}`)}
      />
      <p
        className={twMerge(
          `text-white text-base ${classNames.handLuggageText}`
        )}
      >
        {handLuggageCount} kg
      </p>
    </div>
    <div className="flex flex-col items-center">
      <Luggage
        className={twMerge(`w-6 h-6 text-white ${classNames.holdLuggageIcon}`)}
      />
      <p
        className={twMerge(
          `text-white text-base ${classNames.holdLuggageText}`
        )}
      >
        {holdLuggageCount} kg
      </p>
    </div>
  </div>
);
