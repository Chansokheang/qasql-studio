import { useEffect, useState } from "react";
import { KeyRound, Link2, Table2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { ExecuteResult, TableDetail } from "@/types";
import ResultsGrid from "./ResultsGrid";
import { Badge } from "@/components/ui/badge";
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

  useEffect(() => {
    setDetail(null);
    setRows(null);
    setTab("data");
    api
      .getTableDetail(projectId, table)
      .then(setDetail)
      .catch((err) => toast.error(`Couldn't load table "${table}". ${err.message}`));
  }, [projectId, table]);

  useEffect(() => {
    if (tab === "data" && !rows) {
      api.getTableRows(projectId, table, 50).then(setRows).catch(() => undefined);
    }
  }, [tab, rows, projectId, table]);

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

      {!detail ? (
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
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}
