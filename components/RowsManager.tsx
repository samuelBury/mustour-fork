import React from "react";
import { Plus, Trash } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface RowsManagerProps<T> {
  values: T[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  renderRow: (value: T, index: number) => React.ReactNode;
  classNames?: {
    container?: string;
    button?: string;
  };
}

function RowsManager<T>({
  values,
  onAdd,
  onRemove,
  renderRow,
  classNames,
}: RowsManagerProps<T>) {
  return (
    <div className={twMerge("space-y-2", classNames?.container)}>
      {values.map((value, index) => (
        <div key={index} className="flex items-center gap-2">
          {renderRow(value, index)}

          <button
            type="button"
            onClick={() => onRemove(index)}
            className="p-2 text-red-500 hover:text-red-600"
          >
            <Trash size={18} />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={onAdd}
        className={twMerge(
          "flex items-center h-fit gap-1 p-2 bg-green-500 text-white rounded-md hover:bg-green-600",
          classNames?.button
        )}
      >
        <Plus size={18} />
        <span>Ajouter</span>
      </button>
    </div>
  );
}

export default RowsManager;
