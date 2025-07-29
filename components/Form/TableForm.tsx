import React from "react";
import { TableRow } from "./TableRow";
import { Column } from "@/types";
import { twMerge } from "tailwind-merge";
import Button from "@/components/Button";
import { FieldErrors } from "react-hook-form";
import { get } from "lodash";

export interface TableFormProps<T> {
  columns: Column<T>[];
  data: T[];
  onAdd: () => void;
  onRemove?: (index: number) => void;
  actions?: (item: T, index: number) => React.ReactNode;
  errors?: FieldErrors<T>;
  arrayFieldName?: string;
  getRowStyle?: (item: T) => React.CSSProperties;
  classNames?: {
    tableClassName?: string;
    headerClassName?: string;
    rowClassName?: string;
    cellClassName?: string;
    addButtonClassName?: string;
  };
  addButtonText?: string;
}

export function TableForm<T>({
  columns,
  data,
  onAdd,
  onRemove,
  actions,
  errors,
  arrayFieldName = "seatPurchases",
  getRowStyle,
  classNames: {
    tableClassName,
    headerClassName,
    rowClassName,
    cellClassName,
    addButtonClassName,
  },
  addButtonText,
}: TableFormProps<T>) {
  return (
    <div>
      {/* Conteneur avec scroll horizontal - plus spécifique */}
      <div className="overflow-x-auto w-full">
        <table
          className={twMerge(
            "min-w-max table-auto whitespace-nowrap",
            tableClassName
          )}
        >
          <thead className="bg-primary-950 text-white">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={twMerge(
                    "p-2 border text-center min-w-[100px]",
                    headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
              {(actions || onRemove) && (
                <th className={twMerge("min-w-[120px]", headerClassName)}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => {
              const rowErrors = errors
                ? get(errors, `${arrayFieldName}.${idx}`)
                : null;

              const rowStyle = getRowStyle ? getRowStyle(item) : {};

              return (
                <TableRow
                  key={idx}
                  item={item}
                  index={idx}
                  columns={columns}
                  onRemove={onRemove}
                  actions={actions}
                  errors={rowErrors}
                  rowClassName={rowClassName}
                  cellClassName={cellClassName}
                  rowStyle={rowStyle}
                />
              );
            })}
          </tbody>
        </table>
      </div>
      {addButtonText && (
        <Button onClick={onAdd} className={addButtonClassName}>
          {addButtonText}
        </Button>
      )}
    </div>
  );
}
