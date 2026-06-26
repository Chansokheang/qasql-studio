import type { ExecuteResult } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  result: ExecuteResult;
  emptyMessage?: string;
}

export default function ResultsGrid({ result, emptyMessage = "No rows." }: Props) {
  if (result.columns.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-muted">
          <tr>
            <th className="w-12 border-r border-b px-3 py-2 text-right text-xs font-medium text-muted-foreground">
              #
            </th>
            {result.columns.map((c) => (
              <th
                key={c}
                className="border-r border-b px-3 py-2 text-left font-medium whitespace-nowrap last:border-r-0"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.length === 0 && (
            <tr>
              <td
                colSpan={result.columns.length + 1}
                className="px-3 py-4 text-center text-muted-foreground"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
          {result.rows.map((row, i) => (
            <tr key={i} className="hover:bg-muted/40">
              <td className="w-12 border-r border-b px-3 py-1.5 text-right text-xs text-muted-foreground tabular-nums">
                {i + 1}
              </td>
              {result.columns.map((_, j) => {
                const v = (row as unknown[])[j];
                const isNull = v === null || v === undefined;
                return (
                  <td
                    key={j}
                    className={cn(
                      "border-r border-b px-3 py-1.5 whitespace-nowrap last:border-r-0",
                      isNull ? "italic text-muted-foreground" : "font-mono text-xs",
                    )}
                  >
                    {isNull ? "NULL" : String(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
