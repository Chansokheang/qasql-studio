import { BarChart3 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export default function Analysis() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <span className="text-sm font-medium">Analysis</span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <BarChart3 className="size-6" />
        </div>
        <div className="max-w-sm">
          <p className="font-medium">Analysis is coming soon</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Save queries from chat, turn results into charts, and build dashboards here.
          </p>
        </div>
      </div>
    </div>
  );
}
