import React from "react";
import { TableRow } from "./TableRow";
import { Column } from "@/types";
import { twMerge } from "tailwind-merge";
import Button from "@/components/Button";

export interface TableFormProps<T> {
  columns: Column<T>[];
  data: T[];
  onAdd: () => void;
  onRemove?: (index: number) => void;
  actions?: (item: T, index: number) => React.ReactNode;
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
      <table className={tableClassName}>
        <thead className="bg-primary-950 text-white">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={twMerge("p-2 border text-center", headerClassName)}
              >
                {col.header}
              </th>
            ))}
            {(actions || onRemove) && (
              <th className={headerClassName}>Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((item, idx) => (
            <TableRow
              key={idx}
              item={item}
              index={idx}
              columns={columns}
              onRemove={onRemove}
              actions={actions}
              rowClassName={rowClassName}
              cellClassName={cellClassName}
            />
          ))}
        </tbody>
      </table>
      <Button onClick={onAdd} className={addButtonClassName}>
        {addButtonText}
      </Button>
    </div>
  );
}
