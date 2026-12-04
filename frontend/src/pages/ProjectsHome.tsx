import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cpu, Database, Loader2, Plus, Server, Sparkles, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { DbType, LlmProvider, Project } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export default function ProjectsHome() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);

  const [name, setName] = useState("");
  const [dbType, setDbType] = useState<DbType>("sqlite");
  const [dbUri, setDbUri] = useState("");
  const [llmProvider, setLlmProvider] = useState<LlmProvider>("ollama");
  const [llmModel, setLlmModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("http://localhost:11434");
  const [apiKey, setApiKey] = useState("");
  const [vendor, setVendor] = useState("claude");
  const [instruction, setInstruction] = useState("");
  const [showInstruction, setShowInstruction] = useState(false);
  const [busy, setBusy] = useState(false);

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    let stale = false;
    setLoadingProjects(true);
    setLoadError(null);
    api
      .listProjects()
      .then((list) => {
        if (!stale) setProjects(list);
      })
      .catch((err) => {
        if (!stale) setLoadError(err instanceof Error ? err.message : "Something went wrong.");
      })
      .finally(() => {
        if (!stale) setLoadingProjects(false);
      });
    return () => {
      stale = true;
    };
  }, [loadAttempt]);

  function pickProvider(p: LlmProvider) {
    setLlmProvider(p);
    if (p === "ollama") setBaseUrl("http://localhost:11434");
    else if (p === "personal") setBaseUrl("");
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const usesUrl = llmProvider === "ollama" || llmProvider === "personal";
      const usesKey = llmProvider === "commercial" || llmProvider === "personal";
      const project = await api.createProject({
        name: name.trim(),
        db_type: dbType,
        db_uri: dbUri.trim(),
        llm_provider: llmProvider,
        llm_model: llmModel.trim() || undefined,
        llm_base_url: usesUrl ? baseUrl.trim() || undefined : undefined,
        llm_api_key: usesKey ? apiKey.trim() || undefined : undefined,
        llm_vendor: llmProvider === "commercial" ? vendor : undefined,
        instruction_prompt: instruction.trim() || undefined,
      });
      const setup = await api.setupProject(project.id);
      toast.success(`Connected. Found ${setup.tables_found} tables`);
      navigate(`/databases/${project.id}`);
    } catch (err) {
      toast.error(String(err));
      setBusy(false);
    }
  }

  const uriPlaceholder =
    dbType === "sqlite"
      ? "/path/to/database.sqlite"
      : "postgresql://user:password@localhost:5432/dbname";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <span className="text-sm font-medium">Databases</span>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto w-full max-w-5xl space-y-8 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Connect a database</h1>
        <p className="text-muted-foreground">
          Add a project, then browse its schema or ask questions in chat.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Create form */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Create a project</CardTitle>
            <CardDescription>Connect a database and pick how SQL is generated.</CardDescription>
          </CardHeader>
          <form onSubmit={handleCreate}>
            <CardContent className="space-y-5 pb-5">
              <div className="space-y-2">
                <Label htmlFor="name">Project name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My database"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Database type</Label>
                <Segmented
                  value={dbType}
                  onChange={setDbType}
                  options={[
                    { key: "sqlite", label: "SQLite" },
                    { key: "postgresql", label: "PostgreSQL" },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="uri">
                  {dbType === "sqlite" ? "SQLite file path" : "Connection URI"}
                </Label>
                <Input
                  id="uri"
                  value={dbUri}
                  onChange={(e) => setDbUri(e.target.value)}
                  placeholder={uriPlaceholder}
                  className="font-mono text-sm"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Language model</Label>
                <Segmented
                  value={llmProvider}
                  onChange={pickProvider}
                  options={[
                    { key: "ollama", label: "Local (Ollama)", icon: Server },
                    { key: "commercial", label: "Commercial", icon: Sparkles },
                    { key: "personal", label: "Personal LM", icon: Cpu },
                  ]}
                />
              </div>

              <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
                {llmProvider === "ollama" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="ollama-url">Ollama base URL</Label>
                    <Input
                      id="ollama-url"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="http://localhost:11434"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">Model</Label>
                    <Input
                      id="model"
                      value={llmModel}
                      onChange={(e) => setLlmModel(e.target.value)}
                      placeholder="llama3.2"
                    />
                  </div>
                </>
              )}

              {llmProvider === "commercial" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="vendor">Provider</Label>
                    <select
                      id="vendor"
                      value={vendor}
                      onChange={(e) => setVendor(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="claude">Claude (Anthropic)</option>
                      <option value="openai">OpenAI</option>
                      <option value="gemini">Gemini (Google)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="api-key">API key</Label>
                    <Input
                      id="api-key"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-…"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">Model</Label>
                    <Input
                      id="model"
                      value={llmModel}
                      onChange={(e) => setLlmModel(e.target.value)}
                      placeholder="claude-sonnet-4-5"
                    />
                  </div>
                </>
              )}

              {llmProvider === "personal" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="endpoint">Endpoint URL</Label>
                    <Input
                      id="endpoint"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://gemma.aiclab.dev"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">Model</Label>
                    <Input
                      id="model"
                      value={llmModel}
                      onChange={(e) => setLlmModel(e.target.value)}
                      placeholder="gemma-4-e4b"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="api-key">
                      vLLM API key <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="api-key"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="hf_…"
                      className="font-mono text-sm"
                    />
                  </div>
                </>
              )}

              </div>

              {!showInstruction ? (
                <button
                  type="button"
                  onClick={() => setShowInstruction(true)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground"
                >
                  <Plus className="size-4" /> Add instruction prompt
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="instruction">
                      Instruction prompt{" "}
                      <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <button
                      type="button"
                      onClick={() => setShowInstruction(false)}
                      className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Remove
                    </button>
                  </div>
                  <Textarea
                    id="instruction"
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                    rows={4}
                    placeholder="System instructions for the model — SQL dialect, naming conventions, business rules, things to always/never do…"
                    className="text-sm"
                  />
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? "Connecting…" : "Create project & connect"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Recent projects */}
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-medium text-muted-foreground">Recent projects</h2>
          {loadingProjects ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : loadError ? (
            <div className="space-y-2">
              <p className="text-sm text-destructive">
                Couldn't load your databases. {loadError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => setLoadAttempt((a) => a + 1)}>
                Try again
              </Button>
            </div>
          ) : (
            projects.length === 0 && (
              <p className="text-sm text-muted-foreground">No projects yet.</p>
            )
          )}
          <div className="space-y-3">
            {projects.map((p) => (
              <Card
                key={p.id}
                className="cursor-pointer transition-colors hover:border-primary"
                onClick={() => navigate(`/databases/${p.id}`)}
              >
                <CardHeader className="flex-row items-center gap-3 space-y-0 py-4">
                  <div className="flex size-9 items-center justify-center rounded-md bg-muted">
                    <Database className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{p.name}</CardTitle>
                    <CardDescription>
                      {p.db_type} · {p.tables_count} tables
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}

interface SegmentedOption<T extends string> {
  key: T;
  label: string;
  icon?: LucideIcon;
}

// A single segmented control — one consistent choice control across the form.
function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
}) {
  return (
    <div className="flex gap-1 rounded-lg border bg-muted/40 p-1">
      {options.map((o) => {
        const Icon = o.icon;
        const active = value === o.key;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            className={cn(
              "flex flex-1 items-center justify-center rounded-md font-medium transition-colors",
              Icon ? "flex-col gap-1 px-2 py-2.5 text-xs" : "px-3 py-2 text-sm",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-4" />}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
