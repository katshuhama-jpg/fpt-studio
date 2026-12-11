import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, type Level } from "./proactiveStore";

export function Icon({ icon, size = 16, className }: { icon: IconSvgElement; size?: number; className?: string }) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={1.5} className={cn("shrink-0", className)} />;
}

const LEVEL_CHIP: Record<Level, string> = {
  auto: "chip-success", notify: "chip-info", ask: "chip-warning", refuse: "chip-danger",
};

export function LevelChip({ level }: { level: Level }) {
  return <span className={cn("chip", LEVEL_CHIP[level])}>{LEVEL_LABEL[level]}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="bg-card text-card-foreground border rounded-lg p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1">{value}</div>
      {hint && <div className="text-sm text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

export function SampleNote({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
