import { useCallback, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  BarChart3,
  Box,
  ChevronRight,
  Database,
  DatabaseZap,
  Eye,
  Folder,
  FunctionSquare,
  Lock,
  MessageSquare,
  Plus,
  Settings2,
  Table2,
} from "lucide-react";
import { api } from "@/api/client";
import type { ChatSession, Project, TreeData } from "@/types";
import { cn } from "@/lib/utils";
import { SETTINGS_CATEGORIES } from "@/components/settings-categories";
import { PostgresIcon, SqliteIcon } from "@/components/engine-icons";
import { ModeToggle } from "@/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { USE_MOCK } from "@/api/client";

// Selected nav item — a lighter DataGrip-style highlight (accent fill + a teal
// left indicator) instead of a heavy black chip.
const ACTIVE_ITEM =
  "relative data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground " +
  "data-active:before:absolute data-active:before:inset-y-1.5 data-active:before:left-0 data-active:before:w-0.5 data-active:before:rounded-full data-active:before:bg-primary";

// Colored initial badges for databases (like the F / P team badges in the ref).
const BADGE_COLORS = [
  "bg-primary text-primary-foreground",
  "bg-blue-500 text-white",
  "bg-orange-500 text-white",
  "bg-violet-500 text-white",
  "bg-rose-500 text-white",
];

function badgeClass(id: number) {
  return BADGE_COLORS[id % BADGE_COLORS.length];
}

export function AppSidebar() {
  const { pathname } = useLocation();
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const settingsSection = searchParams.get("section") ?? "general";

  const [projects, setProjects] = useState<Project[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  const loadSessions = useCallback(() => {
    api.listSessions().then(setSessions).catch(() => undefined);
  }, []);

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => undefined);
  }, [pathname]);

  useEffect(() => {
    loadSessions();
    window.addEventListener("qasql:sessions", loadSessions);
    return () => window.removeEventListener("qasql:sessions", loadSessions);
  }, [loadSessions]);

  const inSettings = pathname.startsWith("/settings");

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="QA-SQL Studio" render={<Link to="/chat" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Database className="size-4" />
              </div>
              <div className="flex flex-col gap-0.5 leading-none">
                <span className="font-semibold">QA-SQL Studio</span>
                <span className="text-xs text-sidebar-foreground/60">
                  {USE_MOCK ? "Mock workspace" : "Local"}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* New chat + Analysis (top) */}
        <SidebarGroup className="pb-0">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton className="font-medium" tooltip="New chat" render={<Link to="/chat" />}>
                  <Plus className="text-primary" />
                  <span>New chat</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={ACTIVE_ITEM}
                  isActive={pathname.startsWith("/analysis")}
                  tooltip="Analysis"
                  render={<Link to="/analysis" />}
                >
                  <BarChart3 />
                  <span>Analysis</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Recents — past chats, flat (Claude-style), hidden when collapsed */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Recents</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sessions.length === 0 && (
                <span className="px-2 py-1 text-xs italic text-sidebar-foreground/50">
                  No chats yet
                </span>
              )}
              {sessions.slice(0, 10).map((s) => (
                <SidebarMenuItem key={s.id}>
                  <SidebarMenuButton
                    isActive={s.id === sessionId}
                    tooltip={s.title}
                    render={<Link to={`/chat/${s.id}?project=${s.project_id}`} />}
                  >
                    <MessageSquare />
                    <span>{s.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Databases</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={ACTIVE_ITEM}
                  isActive={pathname === "/databases"}
                  tooltip="All databases"
                  render={<Link to="/databases" />}
                >
                  <DatabaseZap />
                  <span>All databases</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {projects.map((p) => (
                <DatabaseNode key={p.id} project={p} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {/* Settings — pinned at the bottom, expandable to categories */}
          <ExpandableItem
            label="Settings"
            icon={<Settings2 />}
            to="/settings"
            active={inSettings}
            defaultOpen={inSettings}
          >
            {SETTINGS_CATEGORIES.map((c) => (
              <SidebarMenuSubItem key={c.key}>
                <SidebarMenuSubButton
                  isActive={inSettings && settingsSection === c.key}
                  render={<Link to={`/settings?section=${c.key}`} />}
                >
                  <span>{c.label}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </ExpandableItem>
        </SidebarMenu>
        <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:justify-center">
          <ModeToggle />
          {USE_MOCK && (
            <Badge variant="secondary" className="text-[10px] group-data-[collapsible=icon]:hidden">
              MOCK
            </Badge>
          )}
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

interface ExpandableProps {
  label: string;
  icon: React.ReactNode;
  to: string;
  active: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

// A top-level item that both navigates (the row) and expands (the chevron).
function ExpandableItem({ label, icon, to, active, defaultOpen, children }: ExpandableProps) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={ACTIVE_ITEM}
        isActive={active}
        tooltip={label}
        render={<Link to={to} />}
      >
        {icon}
        <span>{label}</span>
      </SidebarMenuButton>
      <SidebarMenuAction
        aria-label={`Toggle ${label}`}
        onClick={() => setOpen((o) => !o)}
      >
        <ChevronRight className={cn("transition-transform", open && "rotate-90")} />
      </SidebarMenuAction>
      {open && <SidebarMenuSub>{children}</SidebarMenuSub>}
    </SidebarMenuItem>
  );
}

// A connection in the DATABASES section, expanding to a DataGrip-style tree:
// database → schema → tables / views / functions → objects.
function DatabaseNode({ project }: { project: Project }) {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();
  const selectedTable = searchParams.get("table");
  const browsing = Number(projectId) === project.id;

  const [open, setOpen] = useState(browsing);
  const [tree, setTree] = useState<TreeData | null>(null);
  const [treeError, setTreeError] = useState(false);
  const [treeAttempt, setTreeAttempt] = useState(0); // bumped by "Try again"
  const schemaName = project.db_type === "postgresql" ? "public" : "main";

  // Open this connection automatically when its workbench is in view.
  useEffect(() => {
    if (browsing) setOpen(true);
  }, [browsing]);

  // Lazy-load the schema the first time the node is open.
  useEffect(() => {
    if (!open || tree) return;
    let stale = false;
    setTreeError(false);
    api
      .getTree(project.id)
      .then((t) => {
        if (!stale) setTree(t);
      })
      .catch(() => {
        if (!stale) setTreeError(true);
      });
    return () => {
      stale = true;
    };
  }, [open, tree, project.id, treeAttempt]);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={ACTIVE_ITEM}
        isActive={browsing}
        tooltip={project.name}
        onClick={() => setOpen((o) => !o)}
      >
        {project.db_type === "postgresql" || project.db_type === "sqlite" ? (
          <span className="flex size-5 items-center justify-center rounded-md bg-white ring-1 ring-black/5">
            {project.db_type === "postgresql" ? (
              <PostgresIcon className="size-3.5" />
            ) : (
              <SqliteIcon className="size-3.5" />
            )}
          </span>
        ) : (
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-md text-[11px] font-semibold",
              badgeClass(project.id),
            )}
          >
            {project.name.charAt(0).toUpperCase()}
          </span>
        )}
        <span>{project.name}</span>
        {project.db_type === "postgresql" && (
          <Lock className="size-3.5 text-sidebar-foreground/40" />
        )}
        <ChevronRight className={cn("ml-auto transition-transform", open && "rotate-90")} />
      </SidebarMenuButton>

      {open && (
        <div className="mt-0.5 group-data-[collapsible=icon]:hidden">
          {tree ? (
            <SchemaTree
              tree={tree}
              schemaName={schemaName}
              selectedTable={browsing ? selectedTable : null}
              onSelectTable={(t) => navigate(`/databases/${project.id}?table=${encodeURIComponent(t)}`)}
            />
          ) : treeError ? (
            <TreeRow
              depth={1}
              icon={<span className="size-4" />}
              label="Couldn't load tables. Try again"
              onClick={() => setTreeAttempt((a) => a + 1)}
            />
          ) : (
            <TreeRow depth={1} icon={<span className="size-4" />} label="Loading…" muted />
          )}
        </div>
      )}
    </SidebarMenuItem>
  );
}

function SchemaTree({
  tree,
  schemaName,
  selectedTable,
  onSelectTable,
}: {
  tree: TreeData;
  schemaName: string;
  selectedTable: string | null;
  onSelectTable: (table: string) => void;
}) {
  const [schemaOpen, setSchemaOpen] = useState(true);
  const [tablesOpen, setTablesOpen] = useState(true);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [fnOpen, setFnOpen] = useState(false);

  return (
    <>
      <TreeRow
        depth={1}
        icon={<Box className="size-4 text-muted-foreground" />}
        label={schemaName}
        hasChildren
        open={schemaOpen}
        onToggle={() => setSchemaOpen((o) => !o)}
      />
      {schemaOpen && (
        <>
          <TreeRow
            depth={2}
            icon={<Folder className="size-4 text-muted-foreground" />}
            label="tables"
            count={tree.tables.length}
            hasChildren
            open={tablesOpen}
            onToggle={() => setTablesOpen((o) => !o)}
          />
          {tablesOpen &&
            tree.tables.map((t) => (
              <TreeRow
                key={t}
                depth={3}
                icon={<Table2 className="size-4 text-muted-foreground" />}
                label={t}
                active={selectedTable === t}
                onClick={() => onSelectTable(t)}
              />
            ))}

          <TreeRow
            depth={2}
            icon={<Eye className="size-4 text-muted-foreground" />}
            label="views"
            count={tree.views.length}
            hasChildren
            open={viewsOpen}
            onToggle={() => setViewsOpen((o) => !o)}
          />
          {viewsOpen &&
            (tree.views.length === 0 ? (
              <TreeRow depth={3} icon={<span className="size-4" />} label="none" muted />
            ) : (
              tree.views.map((v) => (
                <TreeRow
                  key={v}
                  depth={3}
                  icon={<Eye className="size-4 text-muted-foreground" />}
                  label={v}
                  muted
                />
              ))
            ))}

          <TreeRow
            depth={2}
            icon={<FunctionSquare className="size-4 text-muted-foreground" />}
            label="functions"
            count={tree.functions.length}
            hasChildren
            open={fnOpen}
            onToggle={() => setFnOpen((o) => !o)}
          />
          {fnOpen &&
            (tree.functions.length === 0 ? (
              <TreeRow depth={3} icon={<span className="size-4" />} label="none" muted />
            ) : (
              tree.functions.map((f) => (
                <TreeRow
                  key={f}
                  depth={3}
                  icon={<FunctionSquare className="size-4 text-muted-foreground" />}
                  label={f}
                  muted
                />
              ))
            ))}
        </>
      )}
    </>
  );
}

interface TreeRowProps {
  depth: number;
  icon: React.ReactNode;
  label: string;
  count?: number;
  hasChildren?: boolean;
  open?: boolean;
  active?: boolean;
  muted?: boolean;
  onToggle?: () => void;
  onClick?: () => void;
}

function TreeRow({
  depth,
  icon,
  label,
  count,
  hasChildren,
  open,
  active,
  muted,
  onToggle,
  onClick,
}: TreeRowProps) {
  return (
    <button
      type="button"
      onClick={onClick ?? onToggle}
      disabled={!onClick && !onToggle}
      style={{ paddingLeft: 8 + depth * 14 }}
      className={cn(
        "flex h-7 w-full items-center gap-1.5 rounded-md pr-2 text-sm transition-colors",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
        muted && "text-sidebar-foreground/50",
      )}
    >
      {hasChildren ? (
        <ChevronRight className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} />
      ) : (
        <span className="w-3.5 shrink-0" />
      )}
      {icon}
      <span className="truncate font-mono text-xs">{label}</span>
      {count != null && <span className="ml-auto text-[10px] text-muted-foreground">{count}</span>}
    </button>
  );
}
