// Checklist "đã làm gì" ở chân thanh điều hướng Build, theo bố cục Console Production.
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, CircleIcon } from "@hugeicons/core-free-icons";

export type BuildCheck = { label: string; done: boolean };

export function BuildChecklist({ items }: { items: BuildCheck[] }) {
  return (
    <ul aria-label="Tiến độ dựng Nhân sự số" className="mx-2 mb-2 rounded-lg border border-border bg-card px-3 py-2 space-y-1.5 shrink-0">
      {items.map(it => (
        <li key={it.label} className={`flex items-center gap-2 text-xs ${it.done ? "text-muted-foreground" : "text-foreground"}`}>
          <HugeiconsIcon icon={it.done ? CheckmarkCircle02Icon : CircleIcon} size={14} strokeWidth={1.5} className={it.done ? "text-primary shrink-0" : "text-muted-foreground shrink-0"} />
          <span className="truncate">{it.label}</span>
          <span className="sr-only">{it.done ? "Đã xong" : "Chưa làm"}</span>
        </li>
      ))}
    </ul>
  );
}
