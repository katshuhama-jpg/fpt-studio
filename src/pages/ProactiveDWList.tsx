import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, AlarmClockIcon, Search01Icon, Task01Icon, Target02Icon } from "@hugeicons/core-free-icons";
import { SampleNote } from "@/components/proactive/parts";
import { PageHead, ViewToggle, ProdTable, ProdGrid, type ListView, type ProdRow } from "@/components/prodshell/ListViews";
import { missingOf, STATUS, usePdws, type Pdw, type PdwStatus } from "@/components/proactive/pdwStore";

/** Same tile as the Nhân sự số cards: one emoji per loại công việc. */
export const PDW_EMOJI: Record<string, string> = { buy: "🛒", hr: "🤝", mkt: "📣", sm: "🗂️", cs: "💬", it: "🔧", sales: "🎯" };
const TONE: Record<PdwStatus, ProdRow["status"]["tone"]> = { official: "success", trial: "warning", paused: "muted" };
const DOT: Record<PdwStatus, string> = { official: "bg-[hsl(var(--success))]", trial: "bg-[hsl(var(--warning))]", paused: "bg-muted-foreground" };
const TABS: { id: "all" | PdwStatus; label: string }[] = [
  { id: "all", label: "Tất cả" }, { id: "official", label: "Chính thức" }, { id: "trial", label: "Thử việc" }, { id: "paused", label: "Tạm dừng" },
];

/** Card anatomy copied from the Nhân sự số list (tile, name, status line, description, stat row, last line). */
function PdwCard({ d }: { d: Pdw }) {
  const waiting = d.tasks.filter(t => t.col === "waiting").length;
  const measured = d.kpis.filter(k => k.on && k.ok !== null);
  const miss = missingOf(d);
  return (
    <Link to={`/proactive-dw/${d.id}`} className="group rounded-xl border border-border bg-surface hover:border-primary/30 hover:shadow-elev transition-base">
      <div className="p-5">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 bg-primary-soft">{PDW_EMOJI[d.type] ?? "🤖"}</div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate mb-0.5">{d.name}</h3>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT[d.status]}`} />
              <span className="truncate">{STATUS[d.status].label} - {d.title}</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-2 min-h-[32px]">{d.objective}</p>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border">
          <div className="flex items-center gap-1.5">
            <HugeiconsIcon icon={Task01Icon} size={12} className="text-muted-foreground" />
            <span className="text-xs"><b className="font-display">{waiting}</b><span className="text-muted-foreground ml-1">việc chờ người</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <HugeiconsIcon icon={Target02Icon} size={12} className="text-muted-foreground" />
            <span className="text-xs">
              {measured.length ? <><b className="font-display">{measured.filter(k => k.ok).length}/{measured.length}</b><span className="text-muted-foreground ml-1">KR đạt</span></> : <span className="text-muted-foreground">KR chưa có số liệu</span>}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground">
          <span className="truncate">Quản lý: {d.manager.split(" (")[0]}</span>
          <span>·</span>
          <span className="truncate">{miss.length ? miss[0] : `Tạo ${d.created}`}</span>
        </div>
      </div>
    </Link>
  );
}

export default function ProactiveDWList() {
  const nav = useNavigate();
  const dws = usePdws();
  const [tab, setTab] = useState<"all" | PdwStatus>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<ListView>("list");
  const waiting = dws.reduce((n, d) => n + d.tasks.filter(t => t.col === "waiting").length, 0);
  const krs = dws.flatMap(d => d.kpis.filter(k => k.on && k.ok !== null));
  const pending = dws.reduce((n, d) => n + d.accounts.filter(a => a.state === "pending").length, 0);
  const count = (id: "all" | PdwStatus) => (id === "all" ? dws.length : dws.filter(d => d.status === id).length);
  const q = search.trim().toLowerCase();
  const shown = dws.filter(d => (tab === "all" || d.status === tab) && (!q || d.name.toLowerCase().includes(q) || d.title.toLowerCase().includes(q)));
  const rows: ProdRow[] = shown.map(d => {
    const m = d.kpis.filter(k => k.on && k.ok !== null);
    const mgr = d.manager.split(" (")[0];
    return {
      id: d.id, to: `/proactive-dw/${d.id}`, emoji: PDW_EMOJI[d.type] ?? "🤖", name: d.name, desc: d.objective,
      status: { label: STATUS[d.status].label, tone: TONE[d.status] }, tag: d.title,
      cols: [mgr, d.tasks.filter(t => t.col === "waiting").length, m.length ? `${m.filter(k => k.ok).length}/${m.length}` : "Chưa có", d.created],
      updated: d.created, foot: `Quản lý: ${mgr}`,
    };
  });
  const create = (
    <button type="button" onClick={() => nav("/proactive-dw/new")} className="btn-primary shrink-0">
      <HugeiconsIcon icon={Add01Icon} size={14} /> Tạo Proactive DW
    </button>
  );

  return (
    <div className="px-6 py-6 animate-fade-up">
      <PageHead icon={AlarmClockIcon} title="Proactive DW"
        sub="DW làm việc như một nhân sự: Có tài khoản riêng, người quản lý, Mục tiêu và KR. Luôn được tạo từ một JD."
        actions={dws.length > 0 ? create : undefined} />

      {dws.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 flex flex-col items-center text-center gap-2">
          <HugeiconsIcon icon={AlarmClockIcon} size={24} strokeWidth={1.5} className="text-muted-foreground" />
          <div className="font-medium">Chưa có Proactive DW nào</div>
          <div className="text-sm text-muted-foreground mb-2">Tải JD lên hoặc chọn loại công việc để tạo DW đầu tiên.</div>
          {create}
        </div>
      ) : (<>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="text-sm text-muted-foreground">Proactive DW chính thức</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{count("official")} <span className="text-base font-medium text-muted-foreground">/ {dws.length}</span></div>
            <div className="mt-1.5 text-xs text-muted-foreground">{count("trial")} DW đang thử việc</div>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="text-sm text-muted-foreground">Việc chờ người trả lời</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{waiting}</div>
            <div className="mt-1.5 text-xs text-muted-foreground">Trả lời DW ở Workspace</div>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="text-sm text-muted-foreground">KR đạt kỳ này</div>
            {krs.length ? <div className="mt-2 text-2xl font-semibold tabular-nums">{krs.filter(k => k.ok).length} <span className="text-base font-medium text-muted-foreground">/ {krs.length}</span></div>
              : <div className="mt-2 text-2xl font-semibold text-muted-foreground">Chưa có</div>}
            <div className="mt-1.5 text-xs text-muted-foreground">Tổng các Proactive DW trong Space</div>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="text-sm text-muted-foreground">Tài khoản chờ IT cấp</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{pending}</div>
            <div className="mt-1.5 text-xs text-muted-foreground">DW cần đủ tài khoản để làm việc chính thức</div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1 flex-wrap">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`px-3 h-8 rounded-full text-sm font-medium transition-base flex items-center gap-2 ${tab === t.id ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                {t.label}
                <span className={`h-5 min-w-5 px-1.5 rounded-full text-xs font-medium tabular-nums flex items-center justify-center ${tab === t.id ? "bg-primary/15 text-primary-strong" : "bg-muted text-muted-foreground"}`}>{count(t.id)}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input placeholder="Tìm Proactive DW theo tên hoặc mô tả" value={search} onChange={e => setSearch(e.target.value)} aria-label="Tìm Proactive DW"
                className="h-9 w-72 pl-9 pr-3 rounded-lg bg-background border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />
            </div>
            <ViewToggle view={view} onChange={setView} />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 flex flex-col items-center text-center gap-3">
            <div className="text-sm text-muted-foreground">Không có Proactive DW nào khớp với bộ lọc</div>
            <button type="button" onClick={() => { setTab("all"); setSearch(""); }} className="h-8 px-3 rounded-lg border border-border bg-surface hover:bg-surface-muted text-sm font-medium">Xem tất cả Proactive DW</button>
          </div>
        ) : (
          view === "list"
            ? <ProdTable first="Proactive DW" headers={["Người quản lý", "Việc chờ người", "KR đạt", "Ngày tạo"]} rows={rows} />
            : <ProdGrid rows={rows} />
        )}
        <div className="mt-6"><SampleNote>Dữ liệu mẫu để minh họa. Tên người, tài khoản và số liệu đều là giả định.</SampleNote></div>
      </>)}
    </div>
  );
}
