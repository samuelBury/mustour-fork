import React from "react";
import { twMerge } from "tailwind-merge";
import DeleteIcon from "./icons/DeleteIcon";
import NewFolderIcon from "./icons/NewFolderIcon";
import Button from "./Button";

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

          <Button
            onClick={() => onRemove(index)}
            className="p-2 text-red-500 hover:text-red-600"
            variant="transparent"
          >
            <DeleteIcon size="lg" />
          </Button>
        </div>
      ))}

      <Button variant="transparent" onClick={onAdd}>
        <NewFolderIcon size="lg" />
      </Button>
    </div>
  );
}

export default RowsManager;
