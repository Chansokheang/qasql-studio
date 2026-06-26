import { Link } from "react-router-dom";
import { Check, ChevronsUpDown, Database, Plus } from "lucide-react";
import type { Project } from "@/types";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Props {
  projects: Project[];
  value: number | null;
  onSelect: (projectId: number) => void;
  className?: string;
}

// Choose which database (project) a chat runs against — like picking a context.
export function ProjectPicker({ projects, value, onSelect, className }: Props) {
  const selected = projects.find((p) => p.id === value) ?? null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <Database className="size-4 shrink-0 text-primary" />
        <span className={cn("flex-1 truncate", !selected && "text-muted-foreground")}>
          {selected ? selected.name : "Choose a database"}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-(--anchor-width)">
        <p className="px-1.5 py-1 text-xs font-medium text-muted-foreground">Project</p>
        {projects.length === 0 && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">No databases connected yet.</p>
        )}
        {projects.map((p) => (
          <DropdownMenuItem key={p.id} onClick={() => onSelect(p.id)}>
            <Database className="size-4 text-muted-foreground" />
            <span className="flex-1 truncate">{p.name}</span>
            {value === p.id && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/databases" />}>
          <Plus className="size-4" />
          Connect a database
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
