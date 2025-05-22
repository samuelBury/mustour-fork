import { twMerge } from "tailwind-merge";
import ImageIcon from "@/components/ImageIcon";

export const BaggageSection = ({
  handLuggageCount,
  holdLuggageCount,
  classNames,
}: {
  handLuggageCount: number;
  holdLuggageCount: number;
  classNames?: {
    handLuggageIcon?: string;
    holdLuggageIcon?: string;
    handLuggageText?: string;
    holdLuggageText?: string;
  };
}) => (
  <div className="flex gap-4 items-center">
    <div className="flex flex-col items-center">
      <ImageIcon
        src="/svgs/icons/handLuggae.svg"
        alt="Bagage à main"
        className={classNames?.handLuggageIcon}
      />
      <p
        className={twMerge(`text-white text-base`, classNames?.handLuggageText)}
      >
        {handLuggageCount} kg
      </p>
    </div>
    <div className="flex flex-col items-center">
      <ImageIcon
        src="/svgs/icons/holdLuggage.svg"
        alt="Bagage en soute"
        className={classNames?.holdLuggageIcon}
      />
      <p
        className={twMerge(
          `text-white text-base `,
          classNames?.holdLuggageText
        )}
      >
        {holdLuggageCount} kg
      </p>
    </div>
  </div>
);
