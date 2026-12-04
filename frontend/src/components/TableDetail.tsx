import { useEffect, useState } from "react";
import { KeyRound, Link2, Table2 } from "lucide-react";
import { api } from "@/api/client";
import type { ExecuteResult, TableDetail } from "@/types";
import ResultsGrid from "./ResultsGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Props {
  projectId: number;
  table: string;
}

export default function TableDetailView({ projectId, table }: Props) {
  const [detail, setDetail] = useState<TableDetail | null>(null);
  const [rows, setRows] = useState<ExecuteResult | null>(null);
  const [tab, setTab] = useState("data");
  const [detailError, setDetailError] = useState<string | null>(null);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  const messageOf = (err: unknown) =>
    err instanceof Error ? err.message : "Something went wrong.";

  useEffect(() => {
    let stale = false; // ignore an older answer that arrives after a newer request
    setDetail(null);
    setRows(null);
    setDetailError(null);
    setRowsError(null);
    setTab("data");
    api
      .getTableDetail(projectId, table)
      .then((d) => {
        if (!stale) setDetail(d);
      })
      .catch((err) => {
        if (!stale) setDetailError(messageOf(err));
      });
    return () => {
      stale = true;
    };
  }, [projectId, table, attempt]);

  useEffect(() => {
    if (tab === "data" && !rows) {
      let stale = false;
      api
        .getTableRows(projectId, table, 50)
        .then((r) => {
          if (!stale) setRows(r);
        })
        .catch((err) => {
          if (!stale) setRowsError(messageOf(err));
        });
      return () => {
        stale = true;
      };
    }
  }, [tab, rows, projectId, table, attempt]);

  const fkFor = (col: string) => detail?.foreign_keys.find((fk) => fk.column === col);

  return (
    <section className="space-y-4 p-6">
      <div className="flex items-center gap-3">
        <Table2 className="size-5 text-primary" />
        <h2 className="text-lg font-semibold">{table}</h2>
        {detail && (
          <Badge variant="secondary">{detail.row_count.toLocaleString()} rows</Badge>
        )}
      </div>

      {detailError ? (
        <div className="space-y-3">
          <p className="text-sm text-destructive">
            Couldn't load table "{table}". {detailError}
          </p>
          <Button variant="outline" size="sm" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </Button>
        </div>
      ) : !detail ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-2/3" />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="columns">Columns</TabsTrigger>
            <TabsTrigger value="data">Data</TabsTrigger>
          </TabsList>

          <TabsContent value="columns" className="space-y-6">
            <div className="overflow-auto rounded-md border">
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Column</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Nullable</TableHead>
                    <TableHead>Key</TableHead>
                    <TableHead>References</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.columns.map((c) => {
                    const fk = fkFor(c.name);
                    return (
                      <TableRow key={c.name}>
                        <TableCell className="font-mono text-xs font-medium">{c.name}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {c.type}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {c.nullable ? "" : "NOT NULL"}
                        </TableCell>
                        <TableCell className="space-x-1">
                          {c.is_primary_key && (
                            <Badge variant="outline" className="gap-1 text-[10px]">
                              <KeyRound className="size-3" /> PK
                            </Badge>
                          )}
                          {fk && (
                            <Badge variant="outline" className="gap-1 text-[10px]">
                              <Link2 className="size-3" /> FK
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {fk ? `${fk.references_table}.${fk.references_column}` : ""}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {detail.indexes.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">Indexes</h3>
                <ul className="space-y-1.5">
                  {detail.indexes.map((idx) => (
                    <li key={idx.name} className="flex items-center gap-2 text-sm">
                      <span className="font-mono text-xs">{idx.name}</span>
                      <span className="text-muted-foreground">({idx.columns.join(", ")})</span>
                      {idx.unique && (
                        <Badge variant="secondary" className="text-[10px]">
                          unique
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TabsContent>

          <TabsContent value="data">
            {rows ? (
              <ResultsGrid result={rows} />
            ) : rowsError ? (
              <div className="space-y-3">
                <p className="text-sm text-destructive">Couldn't load the rows. {rowsError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRowsError(null);
                    setAttempt((a) => a + 1);
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}
