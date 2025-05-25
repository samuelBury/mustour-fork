import { SearchTypeRowProps } from "@/types";
import React from "react";
import { twMerge } from "tailwind-merge";

export function TableRow<T>({
  item,
  index,
  columns,
  onRemove,
  actions,
  rowClassName,
  cellClassName,
}: SearchTypeRowProps<T>) {
  return (
    <tr className={rowClassName}>
      {columns.map((col) => (
        <td
          key={col.key}
          className={twMerge("py-2 px-3 border text-center", cellClassName)}
        >
          {col.cell(item, index)}
        </td>
      ))}
      {(actions || onRemove) && (
        <td className={cellClassName}>
          {/* affichage des actions custom */}
          {actions && actions(item, index)}
          {/* bouton de suppression standard */}
          {onRemove && (
            <button onClick={() => onRemove(index)}>Supprimer</button>
          )}
        </td>
      )}
    </tr>
  );
}
