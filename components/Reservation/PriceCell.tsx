"use client";

interface PriceCellProps {
  price: number;
  isSelected: boolean;
  onClick: () => void;
  quantityAvailable?: number;
}

export const PriceCell = ({
  price,
  isSelected,
  onClick,
  quantityAvailable,
}: PriceCellProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1 rounded transition-all cursor-pointer ${
        isSelected
          ? "bg-blue-500 text-white font-bold ring-2 ring-blue-300"
          : "hover:bg-blue-100"
      }`}
    >
      <div>{price}€</div>
      {quantityAvailable !== undefined && (
        <div className="text-xs opacity-70">Dispo: {quantityAvailable}</div>
      )}
    </button>
  );
};
