import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Monitor, Moon, Sun } from "lucide-react";
import { api, USE_MOCK } from "@/api/client";
import type { Project } from "@/types";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export default function Settings() {
  const [searchParams] = useSearchParams();
  const section = searchParams.get("section") ?? "general";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <span className="text-sm font-medium">Settings</span>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
          {section === "general" && <GeneralSettings />}
          {section === "llm" && <LlmSettings />}
          {section === "connections" && <ConnectionSettings />}
          {section === "appearance" && <AppearanceSettings />}
          {section === "billing" && <BillingSettings />}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function GeneralSettings() {
  return (
    <>
      <SectionHeader title="General" description="Workspace basics for this local install." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Data mode</p>
              <p className="text-sm text-muted-foreground">Where the app reads its data from.</p>
            </div>
            <Badge variant={USE_MOCK ? "secondary" : "default"}>{USE_MOCK ? "Mock" : "Local"}</Badge>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-name">Workspace name</Label>
            <Input id="ws-name" defaultValue="QA-SQL Studio" />
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function LlmSettings() {
  const [provider, setProvider] = useState<"ollama" | "subscription">("ollama");
  return (
    <>
      <SectionHeader
        title="Language model"
        description="Local Ollama keeps everything on your machine. Subscription routes generation to the hosted Claude proxy. Your database connection always stays local."
      />
      <Card>
        <CardContent className="space-y-5 pt-6">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={provider === "ollama" ? "default" : "outline"}
              onClick={() => setProvider("ollama")}
            >
              Local (Ollama)
            </Button>
            <Button
              variant={provider === "subscription" ? "default" : "outline"}
              onClick={() => setProvider("subscription")}
            >
              Subscription (Claude)
            </Button>
          </div>
          {provider === "ollama" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="ollama-url">Ollama base URL</Label>
                <Input id="ollama-url" defaultValue="http://localhost:11434" className="font-mono text-sm" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ollama-model">Model</Label>
                <Input id="ollama-model" defaultValue="llama3.2" />
              </div>
            </>
          ) : (
            <p className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
              The subscription tier is not active yet. It will route generation to a credit-metered
              Claude proxy. Only the schema and your question are sent, never row data.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function ConnectionSettings() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  useEffect(() => {
    let stale = false;
    setLoading(true);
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
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [attempt]);
  return (
    <>
      <SectionHeader title="Connections" description="Databases connected to this workspace." />
      <Card>
        <CardContent className="divide-y pt-2">
          {loading ? (
            <p className="py-4 text-sm text-muted-foreground">Loading…</p>
          ) : loadError ? (
            <div className="space-y-2 py-4">
              <p className="text-sm text-destructive">Couldn't load your databases. {loadError}</p>
              <Button variant="outline" size="sm" onClick={() => setAttempt((a) => a + 1)}>
                Try again
              </Button>
            </div>
          ) : (
            projects.length === 0 && (
              <p className="py-4 text-sm text-muted-foreground">No databases connected yet.</p>
            )
          )}
          {projects.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {p.db_type} · {p.tables_count} tables
                </p>
              </div>
              <Button variant="outline" size="sm" render={<Link to={`/databases/${p.id}`} />}>
                Open
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      <Button render={<Link to="/databases" />}>Connect a database</Button>
    </>
  );
}

function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const options = [
    { key: "light", label: "Light", icon: Sun },
    { key: "dark", label: "Dark", icon: Moon },
    { key: "system", label: "System", icon: Monitor },
  ] as const;
  return (
    <>
      <SectionHeader title="Appearance" description="Theme for the app." />
      <div className="grid grid-cols-3 gap-3">
        {options.map((o) => {
          const Icon = o.icon;
          const active = theme === o.key;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => setTheme(o.key)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg border p-4 text-sm transition-colors",
                active ? "border-primary bg-primary/10 text-foreground" : "hover:bg-accent",
              )}
            >
              <Icon className="size-5" />
              {o.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

function BillingSettings() {
  return (
    <>
      <SectionHeader title="Subscription" description="Plan and credits." />
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Local</CardTitle>
            <Badge variant="secondary">Active</Badge>
          </div>
          <CardDescription>
            Everything runs on your machine with a local LLM. No credits, no data leaves your device.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button disabled>Upgrade to Subscription (coming soon)</Button>
        </CardContent>
      </Card>
    </>
  );
}
