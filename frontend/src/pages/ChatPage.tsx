import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, Loader2, MessageSquarePlus, Play } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { ChatMessage, Project } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { ProjectPicker } from "@/components/ProjectPicker";
import ResultsGrid from "@/components/ResultsGrid";

const SUGGESTIONS = [
  "Which artists have the most albums?",
  "Total revenue per country",
  "Tracks longer than 5 minutes",
];

export default function ChatPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeProject = Number(searchParams.get("project")) || null;

  const [projects, setProjects] = useState<Project[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [title, setTitle] = useState("New chat");
  const [input, setInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatAttempt, setChatAttempt] = useState(0); // bumped by "Try again"
  const [generating, setGenerating] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [edited, setEdited] = useState<Record<string, string>>({});
  const bottomRef = useRef<HTMLDivElement>(null);
  // Which chat is open right now (read after an await, when `sessionId` may be out of date).
  const currentSession = useRef(sessionId);
  currentSession.current = sessionId;
  // An open chat that is still loading or failed to load can't take a question yet.
  const chatNotReady = !!sessionId && (loadingChat || chatError !== null);

  const projectName = useMemo(
    () => projects.find((p) => p.id === activeProject)?.name ?? null,
    [projects, activeProject],
  );

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => undefined);
  }, []);

  // Load the thread when a session is open; reset for a fresh chat.
  useEffect(() => {
    setMessages([]);
    setChatError(null);
    if (!sessionId) {
      setTitle("New chat");
      setLoadingChat(false);
      return;
    }
    let stale = false; // ignore an older chat's answer that arrives late
    setLoadingChat(true);
    api
      .getMessages(sessionId)
      .then((m) => {
        if (!stale) setMessages(m);
      })
      .catch((err) => {
        if (!stale) setChatError(err instanceof Error ? err.message : "Something went wrong.");
      })
      .finally(() => {
        if (!stale) setLoadingChat(false);
      });
    api
      .getSession(sessionId)
      .then((s) => {
        if (!stale) setTitle(s.title);
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [sessionId, chatAttempt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, generating]);

  function selectProject(id: number) {
    setSearchParams({ project: String(id) });
  }

  async function handleSend() {
    const question = input.trim();
    if (!question || generating || chatNotReady) return;
    if (!activeProject) {
      toast.error("Choose a database first.");
      return;
    }
    const sentFrom = sessionId; // the chat this question belongs to
    setInput("");
    setGenerating(true);
    try {
      if (!sessionId) {
        // Fresh chat: create the session, send, then open it.
        const session = await api.createSession(activeProject, question);
        await api.sendChat(session.id, question);
        window.dispatchEvent(new Event("qasql:sessions"));
        // Only open it if the person is still on the fresh chat.
        if (currentSession.current === sentFrom) {
          navigate(`/chat/${session.id}?project=${activeProject}`);
        }
        return;
      }
      const tempId = `temp-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: "user", created_at: new Date().toISOString(), text: question },
      ]);
      const [userMsg, assistantMsg] = await api.sendChat(sessionId, question);
      window.dispatchEvent(new Event("qasql:sessions"));
      // The answer belongs to the chat it was sent from; skip it if another chat is open now.
      if (currentSession.current === sentFrom) {
        setMessages((prev) => [...prev.filter((m) => m.id !== tempId), userMsg, assistantMsg]);
      }
    } catch (err) {
      toast.error(String(err));
    } finally {
      setGenerating(false);
    }
  }

  async function handleRun(msg: ChatMessage) {
    if (!sessionId || !msg.query) return;
    const sql = edited[msg.id] ?? msg.query.sql;
    setRunningId(msg.id);
    try {
      const rows = await api.runChatSql(sessionId, msg.id, sql);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, result: rows } : m)));
    } catch (err) {
      toast.error(String(err));
    } finally {
      setRunningId(null);
    }
  }

  function onComposerKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // ---- New chat: centered composer with an inline database picker ----------
  if (!sessionId) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-4" />
          <span className="text-sm font-medium">Chat</span>
          {projectName && (
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
              {projectName}
            </span>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-6 px-5 py-12 text-center">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Ask {projectName ? `the ${projectName} database` : "your database"} anything
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Pick a database, describe what you want, and QA-SQL writes the SQL for you to review and run.
              </p>
            </div>

            <div className="w-full rounded-2xl border bg-background p-2 text-left shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-ring">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onComposerKey}
                rows={2}
                placeholder={
                  projectName ? `Ask about the ${projectName} database…` : "Ask a question about your data…"
                }
                className="max-h-48 min-h-14 resize-none border-0 bg-transparent px-2 py-1.5 text-[15px] shadow-none focus-visible:ring-0"
              />
              <div className="flex items-center gap-2 px-1 pb-0.5">
                <ProjectPicker
                  className="w-auto"
                  projects={projects}
                  value={activeProject}
                  onSelect={selectProject}
                />
                <Button
                  size="icon"
                  className="ml-auto"
                  aria-label="Send"
                  onClick={handleSend}
                  disabled={!input.trim() || generating}
                >
                  {generating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowUp className="size-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInput(s)}
                  className="rounded-full border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Open conversation ---------------------------------------------------
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <MessageSquarePlus className="size-4 text-muted-foreground" />
        <span className="truncate text-sm font-medium">{title}</span>
        {projectName && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
            {projectName}
          </span>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {messages.length > 0 ? (
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-6">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                    {m.text}
                  </div>
                </div>
              ) : (
                <AssistantMessage
                  key={m.id}
                  message={m}
                  sqlValue={edited[m.id] ?? m.query?.sql ?? ""}
                  onSqlChange={(v) => setEdited((e) => ({ ...e, [m.id]: v }))}
                  onRun={() => handleRun(m)}
                  running={runningId === m.id}
                />
              ),
            )}
            {generating && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Generating SQL…
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        ) : loadingChat ? (
          <div className="flex h-full items-center justify-center gap-2 px-5 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading chat…
          </div>
        ) : chatError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-sm">
            <p className="text-destructive">Couldn't load this chat. {chatError}</p>
            <Button variant="outline" size="sm" onClick={() => setChatAttempt((a) => a + 1)}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center px-5 text-center text-sm text-muted-foreground">
            Ask a question below to get started.
          </div>
        )}
      </div>

      <div className="shrink-0 border-t px-5 py-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border bg-background p-2 focus-within:ring-2 focus-within:ring-ring">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onComposerKey}
            rows={1}
            placeholder={
              projectName ? `Ask about the ${projectName} database…` : "Ask about your database…"
            }
            className="max-h-40 min-h-9 flex-1 resize-none border-0 bg-transparent px-2 py-1.5 shadow-none focus-visible:ring-0"
          />
          <Button
            size="icon"
            aria-label="Send"
            onClick={handleSend}
            disabled={!input.trim() || generating || chatNotReady}
          >
            {generating ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface AssistantProps {
  message: ChatMessage;
  sqlValue: string;
  onSqlChange: (v: string) => void;
  onRun: () => void;
  running: boolean;
}

function AssistantMessage({ message, sqlValue, onSqlChange, onRun, running }: AssistantProps) {
  const q = message.query;
  if (!q) return null;
  const confident = q.confidence >= 0.7;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>Here is the SQL I generated</span>
        <Badge variant={confident ? "default" : "secondary"}>
          {Math.round(q.confidence * 100)}% confidence
        </Badge>
        <span className="text-xs">
          {q.successful_candidates}/{q.total_candidates} candidates
        </span>
      </div>

      <Textarea
        value={sqlValue}
        onChange={(e) => onSqlChange(e.target.value)}
        className="bg-muted/40 font-mono text-sm"
        rows={Math.min(14, sqlValue.split("\n").length + 1)}
      />

      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onRun} disabled={running}>
          {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          Run
        </Button>
        {q.reasoning && <p className="text-xs text-muted-foreground">{q.reasoning}</p>}
      </div>

      {message.result && (
        <ResultsGrid result={message.result} emptyMessage="Query returned no rows." />
      )}
    </div>
  );
}
