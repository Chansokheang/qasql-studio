import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Play, Sparkles, SquareTerminal } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Turn {
  id: string;
  role: "user" | "assistant";
  text?: string;
  sql?: string;
  confidence?: number;
}

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

interface Props {
  projectId: number;
  // Execute the console SQL; results are rendered in the main pane by the parent.
  onRun: (sql: string) => Promise<void>;
}

// DataGrip-style bottom dock: temp NL→SQL chat (left) + query console (right).
export default function WorkbenchDock({ projectId, onRun }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sql, setSql] = useState("");
  const [generating, setGenerating] = useState(false);
  const [running, setRunning] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, generating]);

  async function generate() {
    const q = chatInput.trim();
    if (!q || generating) return;
    setChatInput("");
    setTurns((t) => [...t, { id: uid(), role: "user", text: q }]);
    setGenerating(true);
    try {
      const r = await api.query(projectId, q);
      setTurns((t) => [
        ...t,
        { id: uid(), role: "assistant", sql: r.sql, text: r.reasoning, confidence: r.confidence },
      ]);
      setSql(r.sql);
    } catch (err) {
      toast.error(String(err));
    } finally {
      setGenerating(false);
    }
  }

  async function run() {
    if (!sql.trim() || running) return;
    setRunning(true);
    try {
      await onRun(sql.trim());
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex h-full bg-background">
      {/* Left — temp NL chat */}
      <div className="flex w-[38%] min-w-[240px] flex-col border-r">
        <div className="flex h-9 shrink-0 items-center gap-2 border-b px-3 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" />
          Ask
          <Badge variant="secondary" className="ml-auto text-[10px]">
            temp
          </Badge>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-sm">
          {turns.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Ask a question in plain language. The generated SQL drops into the console on the right.
            </p>
          )}
          {turns.map((t) =>
            t.role === "user" ? (
              <div key={t.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-xl bg-primary px-3 py-1.5 text-xs text-primary-foreground">
                  {t.text}
                </div>
              </div>
            ) : (
              <div key={t.id} className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Generated SQL</span>
                  {t.confidence != null && (
                    <Badge variant="secondary" className="text-[10px]">
                      {Math.round(t.confidence * 100)}%
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => setSql(t.sql ?? "")}
                    className="ml-auto text-[11px] text-primary hover:underline"
                  >
                    Use
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-md border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed">
                  {t.sql}
                </pre>
              </div>
            ),
          )}
          {generating && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Generating…
            </div>
          )}
          <div ref={chatEnd} />
        </div>

        <div className="shrink-0 border-t p-2">
          <div className="flex items-end gap-1.5 rounded-lg border bg-background p-1.5 focus-within:ring-2 focus-within:ring-ring">
            <Textarea
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  generate();
                }
              }}
              rows={1}
              placeholder="Ask about this data…"
              className="max-h-28 min-h-8 flex-1 resize-none border-0 bg-transparent px-1.5 py-1 text-sm shadow-none focus-visible:ring-0"
            />
            <Button
              size="icon-sm"
              aria-label="Generate SQL"
              onClick={generate}
              disabled={!chatInput.trim() || generating}
            >
              {generating ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Right — query console */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-9 shrink-0 items-center gap-2 border-b px-3 text-xs font-medium text-muted-foreground">
          <SquareTerminal className="size-3.5" />
          Query console
          <Button size="sm" className="ml-auto" onClick={run} disabled={!sql.trim() || running}>
            {running ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
            Run
          </Button>
        </div>

        <div className="min-h-0 flex-1">
          <Textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                run();
              }
            }}
            spellCheck={false}
            placeholder="SELECT * FROM …    (⌘/Ctrl + Enter to run)"
            className={cn(
              "h-full w-full resize-none rounded-none border-0 bg-background font-mono text-xs leading-relaxed",
              "shadow-none focus-visible:ring-0",
            )}
          />
        </div>
      </div>
    </div>
  );
}
