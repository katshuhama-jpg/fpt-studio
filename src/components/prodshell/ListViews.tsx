import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { GridViewIcon, ListViewIcon, UserMultipleIcon } from "@hugeicons/core-free-icons";

/** Danh sách kiểu Production (eos.fpt.ai/console/agents): đầu trang có ô icon, nút đổi lưới / bảng,
 * bảng một dòng mỗi Nhân sự số và thẻ lưới. Dùng chung cho Nhân sự số và Proactive DW. */

export type ListView = "list" | "grid";
type Tone = "success" | "muted" | "warning";
const TONE: Record<Tone, string> = { success: "chip-success", muted: "chip-muted", warning: "chip-warning" };

export interface ProdRow {
  id: string;
  to: string;
  emoji: string;
  bg?: string;
  name: string;
  status: { label: string; tone: Tone };
  /** Chip phạm vi cạnh tên, ví dụ "Cả Space". */
  scope?: string;
  /** Chip nhỏ cạnh tên ở thẻ lưới, ví dụ phiên bản. */
  tag?: string;
  desc: string;
  /** Giá trị các cột sau cột tên, đúng thứ tự `headers` của bảng. */
  cols: ReactNode[];
  updated: string;
  /** Dòng chân thẻ lưới, cạnh chip trạng thái. */
  foot?: string;
  menu?: ReactNode;
}

export function PageHead({ icon, title, sub, actions }: { icon: any; title: string; sub: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={icon} size={20} strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{sub}</p>
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function ViewToggle({ view, onChange }: { view: ListView; onChange: (v: ListView) => void }) {
  const item = (v: ListView, icon: any, label: string) => (
    <button type="button" aria-label={label} title={label} aria-pressed={view === v} onClick={() => onChange(v)}
      className={`h-7 w-7 rounded-md flex items-center justify-center transition-base focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
      <HugeiconsIcon icon={icon} size={16} strokeWidth={1.5} />
    </button>
  );
  return (
    <div className="h-9 rounded-lg bg-muted p-[3px] flex items-center gap-0.5 shrink-0">
      {item("grid", GridViewIcon, "Xem dạng lưới")}
      {item("list", ListViewIcon, "Xem dạng bảng")}
    </div>
  );
}

function StatusChip({ s }: { s: ProdRow["status"] }) {
  return <span className={`chip ${TONE[s.tone]} whitespace-nowrap`}>{s.label}</span>;
}
function ScopeChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-primary-soft text-primary text-[11px] font-medium whitespace-nowrap">
      <HugeiconsIcon icon={UserMultipleIcon} size={11} strokeWidth={1.5} /> {label}
    </span>
  );
}

export function ProdTable({ first, headers, rows }: { first: string; headers: string[]; rows: ProdRow[] }) {
  const nav = useNavigate();
  return (
    <div className="rounded-lg border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th className="font-medium px-4 py-2.5">{first}</th>
            {headers.map(h => <th key={h} className="font-medium px-4 py-2.5 whitespace-nowrap">{h}</th>)}
            <th className="w-10" aria-label="Thao tác" />
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} tabIndex={0} onClick={() => nav(r.to)} onKeyDown={e => { if (e.key === "Enter") nav(r.to); }}
              className="border-b border-border last:border-0 hover:bg-muted/50 cursor-pointer transition-base focus-visible:outline-none focus-visible:bg-muted/50">
              <td className="px-4 py-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0 ${r.bg ?? "bg-primary-soft"}`}>{r.emoji}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link to={r.to} onClick={e => e.stopPropagation()} className="font-medium hover:text-primary">{r.name}</Link>
                      <StatusChip s={r.status} />
                      {r.scope && <ScopeChip label={r.scope} />}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1 max-w-[520px]">{r.desc}</div>
                  </div>
                </div>
              </td>
              {r.cols.map((c, i) => <td key={i} className="px-4 py-3 text-muted-foreground whitespace-nowrap tabular-nums">{c}</td>)}
              <td className="px-2 py-3" onClick={e => e.stopPropagation()}>{r.menu}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProdGrid({ rows }: { rows: ProdRow[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {rows.map(r => (
        <Link key={r.id} to={r.to} className="rounded-lg border border-border bg-card p-4 hover:border-primary/30 transition-base flex flex-col focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0 ${r.bg ?? "bg-primary-soft"}`}>{r.emoji}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-medium text-sm truncate">{r.name}</span>
                {r.tag && <span className="chip chip-muted shrink-0">{r.tag}</span>}
                {r.scope && <ScopeChip label={r.scope} />}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Cập nhật {r.updated}</div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed mt-3 line-clamp-2 min-h-[32px]">{r.desc}</p>
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
            <StatusChip s={r.status} />
            <span className="text-xs text-muted-foreground truncate flex-1">{r.foot}</span>
            {r.menu}
          </div>
        </Link>
      ))}
    </div>
  );
}
