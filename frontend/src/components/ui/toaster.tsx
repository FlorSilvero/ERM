import { X } from "lucide-react";
import { useToastStore } from "@/store/toast.store";
import { cn } from "@/lib/utils";

export function Toaster() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "animate-in slide-in-from-bottom-2 fade-in flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-lg",
            t.variant === "success" && "border-success/30 bg-success/10",
            t.variant === "destructive" && "border-destructive/30 bg-destructive/10",
          )}
        >
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">{t.title}</p>
            {t.description && <p className="text-sm text-muted-foreground">{t.description}</p>}
          </div>
          <button onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
