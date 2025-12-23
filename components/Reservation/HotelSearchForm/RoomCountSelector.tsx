"use client";

import Button from "@/components/Button";
import { Minus, Plus } from "lucide-react";

interface RoomCountSelectorProps {
  count: number;
  onChange: (count: number) => void;
  min?: number;
  max?: number;
}

const RoomCountSelector = ({
  count,
  onChange,
  min = 1,
  max = 10,
}: RoomCountSelectorProps) => {
  const handleDecrement = () => {
    if (count > min) {
      onChange(count - 1);
    }
  };

  const handleIncrement = () => {
    if (count < max) {
      onChange(count + 1);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-gray-700">
        {count} chambre{count > 1 ? "s" : ""}
      </span>
      <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
        <Button
          type="button"
          variant="transparent"
          onClick={handleDecrement}
          disabled={count <= min}
          className="p-2 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Diminuer le nombre de chambres"
        >
          <Minus className="w-4 h-4" />
        </Button>
        <span className="px-3 py-2 text-sm font-medium min-w-[2rem] text-center">
          {count}
        </span>
        <Button
          type="button"
          variant="transparent"
          onClick={handleIncrement}
          disabled={count >= max}
          className="p-2 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Augmenter le nombre de chambres"
          data-testid="increment-room-count"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default RoomCountSelector;
