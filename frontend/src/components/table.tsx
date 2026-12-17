import { Empty } from "./empty";
export function Table<T extends object>({
  rows,
  columns,
}: {
  rows: T[];
  columns: Array<keyof T>;
}) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={String(c)}>{String(c).replaceAll("_", " ")}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={String(c)}>
                  {typeof row[c] === "object"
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
