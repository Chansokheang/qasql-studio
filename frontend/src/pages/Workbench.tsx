import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { MessageSquare, PanelBottom, SquareTerminal, Table2, TableProperties, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { ExecuteResult, Project } from "@/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import TableDetailView from "@/components/TableDetail";
import ResultsGrid from "@/components/ResultsGrid";
import WorkbenchDock from "@/components/WorkbenchDock";

type Tab =
  | { id: string; kind: "table"; title: string; table: string }
  | {
      id: string;
      kind: "result";
      title: string;
      sql: string;
      result: ExecuteResult | null;
      error: boolean;
    };

const RESULT_TAB_ID = "result";

export default function Workbench() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const [searchParams, setSearchParams] = useSearchParams();
  const table = searchParams.get("table");
  const [project, setProject] = useState<Project | null>(null);

  const [dockOpen, setDockOpen] = useState(false);
  const [dockHeight, setDockHeight] = useState(320);

  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = tabs.find((t) => t.id === activeId) ?? null;

  useEffect(() => {
    // A different database: drop the previous database's name and open tabs.
    setProject(null);
    setTabs([]);
    setActiveId(null);
    if (!Number.isFinite(id)) return;
    let stale = false; // ignore the previous database's name if it arrives late
    api
      .getProject(id)
      .then((p) => {
        if (!stale) setProject(p);
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [id]);

  // Open (or focus) a table tab whenever a table is selected in the sidebar.
  const openTable = useCallback((name: string) => {
    const tabId = `t:${name}`;
    setTabs((prev) =>
      prev.some((t) => t.id === tabId)
        ? prev
        : [...prev, { id: tabId, kind: "table", title: name, table: name }],
    );
    setActiveId(tabId);
  }, []);

  useEffect(() => {
    if (table) openTable(table);
  }, [table, openTable, id]);

  // Run from the console → open/update the result tab and focus it.
  const runQuery = useCallback(
    async (sql: string) => {
      const tab: Tab = { id: RESULT_TAB_ID, kind: "result", title: "Result", sql, result: null, error: false };
      setTabs((prev) =>
        prev.some((t) => t.id === RESULT_TAB_ID)
          ? prev.map((t) => (t.id === RESULT_TAB_ID ? tab : t))
          : [...prev, tab],
      );
      setActiveId(RESULT_TAB_ID);
      try {
        const rows = await api.execute(id, sql);
        setTabs((prev) =>
          prev.map((t) => (t.id === RESULT_TAB_ID && t.kind === "result" ? { ...t, result: rows } : t)),
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "The query failed.");
        setTabs((prev) =>
          prev.map((t) => (t.id === RESULT_TAB_ID && t.kind === "result" ? { ...t, error: true } : t)),
        );
      }
    },
    [id],
  );

  function activate(t: Tab) {
    setActiveId(t.id);
    if (t.kind === "table" && searchParams.get("table") !== t.table) {
      setSearchParams({ table: t.table });
    }
  }

  function closeTab(e: React.MouseEvent, tabId: string) {
    e.stopPropagation();
    const idx = tabs.findIndex((t) => t.id === tabId);
    const next = tabs.filter((t) => t.id !== tabId);
    setTabs(next);
    if (activeId === tabId) {
      const fallback = next[idx] ?? next[idx - 1] ?? null;
      setActiveId(fallback?.id ?? null);
      if (fallback?.kind === "table") setSearchParams({ table: fallback.table });
    }
  }

  // Drag the divider to resize the dock.
  function startResize(e: React.MouseEvent) {
    e.preventDefault();
    const startY = e.clientY;
    const startH = dockHeight;
    const onMove = (ev: MouseEvent) => {
      const nextH = startH + (startY - ev.clientY);
      setDockHeight(Math.min(Math.max(nextH, 160), window.innerHeight * 0.8));
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.userSelect = "";
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.body.style.userSelect = "none";
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 text-sm">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <span className="font-medium">{project?.name ?? "Database"}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle query console"
            title="Query console"
            className={cn(dockOpen && "bg-accent text-accent-foreground")}
            onClick={() => setDockOpen((o) => !o)}
          >
            <PanelBottom className="size-4" />
          </Button>
          <Button variant="outline" size="sm" render={<Link to={`/chat?project=${id}`} />}>
            <MessageSquare className="size-4" /> Ask in chat
          </Button>
        </div>
      </header>

      {tabs.length > 0 && (
        <div className="flex shrink-0 items-stretch overflow-x-auto border-b bg-muted/20 text-xs">
          {tabs.map((t) => {
            const isActive = t.id === activeId;
            const Icon = t.kind === "table" ? Table2 : SquareTerminal;
            return (
              <div
                key={t.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => activate(t)}
                className={cn(
                  "group relative flex max-w-[220px] cursor-pointer items-center gap-1.5 border-r px-3 py-2 whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-background text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:bg-background/60",
                )}
              >
                <Icon className={cn("size-3.5 shrink-0", t.kind === "result" && "text-primary")} />
                <span className="truncate">{t.title}</span>
                <button
                  type="button"
                  aria-label={`Close ${t.title}`}
                  onClick={(e) => closeTab(e, t.id)}
                  className={cn(
                    "ml-0.5 flex size-4 shrink-0 items-center justify-center rounded transition-opacity hover:bg-muted-foreground/20",
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                  )}
                >
                  <X className="size-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        {active?.kind === "table" ? (
          <TableDetailView projectId={id} table={active.table} />
        ) : active?.kind === "result" ? (
          <ResultView sql={active.sql} result={active.result} error={active.error} />
        ) : (
          <EmptyState />
        )}
      </div>

      {dockOpen && (
        <>
          <div
            role="separator"
            aria-orientation="horizontal"
            onMouseDown={startResize}
            className="group h-1.5 shrink-0 cursor-row-resize border-t bg-border transition-colors hover:bg-primary/40"
          >
            <div className="mx-auto h-0.5 w-8 translate-y-0.5 rounded-full bg-muted-foreground/30 group-hover:bg-primary/60" />
          </div>
          <div className="shrink-0 overflow-hidden" style={{ height: dockHeight }}>
            <WorkbenchDock key={id} projectId={id} onRun={runQuery} />
          </div>
        </>
      )}
    </div>
  );
}

function ResultView({
  sql,
  result,
  error,
}: {
  sql: string;
  result: ExecuteResult | null;
  error: boolean;
}) {
  return (
    <section className="space-y-4 p-6">
      <div className="flex items-center gap-3">
        <SquareTerminal className="size-5 text-primary" />
        <h2 className="text-lg font-semibold">Query result</h2>
        {result && <Badge variant="secondary">{result.rows.length} rows</Badge>}
      </div>
      <pre className="overflow-x-auto rounded-md border bg-muted/40 p-2 font-mono text-xs leading-relaxed">
        {sql}
      </pre>
      {error ? (
        <p className="text-sm text-destructive">Query failed.</p>
      ) : result ? (
        <ResultsGrid result={result} emptyMessage="Query returned no rows." />
      ) : (
        <p className="text-sm text-muted-foreground">Running…</p>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
      <TableProperties className="size-10 opacity-40" />
      <div>
        <p className="font-medium">No tab open</p>
        <p className="text-sm">Pick a table in the sidebar or run a query to open a tab.</p>
      </div>
    </div>
  );
}
