import { SearchTypeRowProps } from "@/types";
import React from "react";
import { twMerge } from "tailwind-merge";
import { get } from "react-hook-form";

export function TableRow<T>({
  item,
  index,
  columns,
  onRemove,
  errors,
  actions,
  rowClassName,
  cellClassName,
  rowStyle = {},
}: SearchTypeRowProps<T> & { rowStyle?: React.CSSProperties }) {
  return (
    <tr className={rowClassName} style={rowStyle}>
      {columns.map((col) => {
        const fieldError = errors ? get(errors, col.key) : null;
        return (
          <td
            key={col.key}
            className={twMerge("py-2 px-3 border text-center", cellClassName)}
          >
            <div className="flex flex-col items-center">
              {col.cell(item, index)}
              {fieldError && (
                <span className="text-red-500 text-xs mt-1">
                  {fieldError.message}
                </span>
              )}
            </div>
          </td>
        );
      })}
      {(actions || onRemove) && (
        <td className={cellClassName}>
          {actions && actions(item, index)}
          {onRemove && (
            <button onClick={() => onRemove(index)}>Supprimer</button>
          )}
        </td>
      )}
    </tr>
  );
}
