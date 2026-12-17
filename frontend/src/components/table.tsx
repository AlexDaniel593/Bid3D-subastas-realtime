import type { ReactNode } from "react";
import { Empty } from "./empty";
export function Table<T extends object>({
  rows,
  columns,
  labels,
  renderCell,
}: {
  rows: T[];
  columns: Array<keyof T>;
  labels?: Partial<Record<keyof T, string>>;
  renderCell?: (row: T, column: keyof T) => ReactNode;
}) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={String(c)}>
                {labels?.[c] ?? String(c).replaceAll("_", " ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={String(c)}>
                  {renderCell
                    ? renderCell(row, c)
                    : typeof row[c] === "object"
                      ? JSON.stringify(row[c])
                      : String(row[c] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty>Sin registros</Empty>
  );
}
