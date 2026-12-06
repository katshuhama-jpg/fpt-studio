// Build › KPI (Tyler 13/11, phương án A): AI đọc cấu hình Nhân sự số và đề xuất KPI, người
// duyệt từng KPI (Thêm / Sửa / Bỏ) trước khi lưu. Mỗi KPI ghi rõ đo thế nào, vì sao, và đo được
// đến đâu (Tự đo / Cần bạn nhập / Cần nối dữ liệu).
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon, Target02Icon, Loading03Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getAgent } from "@/components/configure/agentStore";
import {
  Kpi, BaselineMode, EVIDENCE_NOTE, GROUP_CLASS, SOURCE_CLASS, SOURCE_LABEL, kpiOwner, kpiStore, suggestKpis, useKpiConfig,
} from "./kpiStore";

type Status = "pending" | "added" | "skipped";
type Step = "empty" | "reading" | "review";

const OWNER: Record<string, string> = {
  "three-way-match-agent": "Tran Nam · Kế toán trưởng",
  hr: "Lê Minh · Trưởng phòng Nhân sự",
};

const fmtTarget = (k: Kpi) => k.locked ? "= 0" : `${k.higherIsBetter ? "≥" : "≤"} ${k.target}`;

export function KpiBuildTab({ agentId, readOnly, onOpenScorecard }: { agentId: string; readOnly?: boolean; onOpenScorecard?: () => void }) {
  const saved = useKpiConfig(agentId);
  const agent = getAgent(agentId);
  const owner = kpiOwner(agentId, OWNER[agentId] ?? "Chưa có - khai báo ở Identity");
  const [step, setStep] = useState<Step>("empty");
  const [draft, setDraft] = useState<{ readFrom: string[]; kpis: Kpi[] } | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [editing, setEditing] = useState<Kpi | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const startAi = () => {
    setStep("reading");
    setDraft(suggestKpis(agentId));
    timer.current = window.setTimeout(() => setStep("review"), 1600);
  };
  const editSaved = () => {
    if (!saved) return;
    const s = suggestKpis(agentId);
    const ids = new Set(saved.kpis.map(k => k.id));
    // Show saved KPIs first (with their edits), then suggestions not yet taken.
    setDraft({ readFrom: s.readFrom, kpis: [...saved.kpis, ...s.kpis.filter(k => !ids.has(k.id))] });
    setStatus(Object.fromEntries(saved.kpis.map(k => [k.id, "added" as Status])));
    setStep("review");
  };
  const cancel = () => { setStep("empty"); setDraft(null); setStatus({}); };
  const st = (k: Kpi): Status => k.locked ? "added" : status[k.id] ?? "pending";
  const chosen = draft?.kpis.filter(k => st(k) === "added") ?? [];
  const save = () => {
    kpiStore.save(agentId, { owner, cadence: "monthly", kpis: chosen });
    setStep("empty"); setDraft(null); setStatus({});
  };

  const showSaved = !!saved && step === "empty";

  return (
    <div className="relative min-h-full">
      <div className="px-8 pt-7 pb-32 max-w-5xl space-y-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[280px]">
            <h1 className="text-[22px] font-semibold">KPI</h1>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">Mục tiêu công việc của Nhân sự số. Dùng để đánh giá theo kỳ và quyết định mở rộng hay thu hẹp mức tự chủ.</p>
          </div>
          {showSaved && !readOnly && <button onClick={editSaved} className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Sửa danh sách</button>}
          {showSaved && onOpenScorecard && <button onClick={onOpenScorecard} className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong">Xem bảng KPI</button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border border-border rounded-xl divide-y md:divide-y-0 md:divide-x divide-border">
          <Meta label="Người chịu trách nhiệm kết quả" value={saved?.owner ?? owner} />
          <Meta label="Kỳ đánh giá" value="Hằng tháng · bắt đầu từ ngày triển khai" />
          <Meta label="Baseline" value="Đo tự động 14 ngày đầu sau triển khai" />
        </div>

        {step === "empty" && !saved && (
          <div className="border border-dashed border-border-strong rounded-2xl px-6 py-12 flex flex-col items-center text-center gap-3.5">
            <HugeiconsIcon icon={Target02Icon} size={40} className="text-muted-foreground" />
            <div className="text-[17px] font-semibold">Chưa có KPI</div>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">Đặt mục tiêu công việc để đánh giá Nhân sự số theo kỳ, như cách bạn đánh giá một nhân sự. Chưa có KPI thì vẫn triển khai được, nhưng chưa xin tăng mức tự chủ được.</p>
            {!readOnly && (
              <div className="flex flex-wrap justify-center gap-2 mt-1">
                <button onClick={startAi} className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong inline-flex items-center gap-1.5">
                  <HugeiconsIcon icon={SparklesIcon} size={16} /> Đề xuất KPI từ cấu hình
                </button>
                <button className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Chọn từ mẫu theo vai trò</button>
                <button className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Tự thêm KPI</button>
              </div>
            )}
            <div className="text-xs text-muted-foreground">AI đọc Instructions, Skills, Triggers và Guardrails để đề xuất. Bạn duyệt từng KPI trước khi lưu.</div>
          </div>
        )}

        {step === "reading" && draft && (
          <div role="status" aria-live="polite" className="border border-border rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[15px] font-semibold">
              <HugeiconsIcon icon={Loading03Icon} size={18} className="text-primary animate-spin motion-reduce:animate-none" /> Đang đọc cấu hình {agent.name}
            </div>
            {draft.readFrom.map((r, i) => (
              <div key={r} className="flex items-center gap-2.5 text-sm text-muted-foreground animate-in fade-in slide-in-from-bottom-1 fill-mode-both" style={{ animationDelay: `${i * 280}ms` }}>
                <HugeiconsIcon icon={Tick02Icon} size={16} className="text-[hsl(var(--success-strong))]" /> {r}
              </div>
            ))}
          </div>
        )}

        {showSaved && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[15px] font-semibold">{saved.kpis.length} KPI đang theo dõi</span>
            </div>
            {saved.kpis.map(k => <KpiCard key={k.id} k={k} />)}
          </>
        )}

        {step === "review" && draft && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-xs font-medium bg-primary-soft text-primary">
                <HugeiconsIcon icon={SparklesIcon} size={12} /> AI đề xuất
              </span>
              <span className="text-[15px] font-semibold">Đề xuất {draft.kpis.length} KPI cho Nhân sự số này</span>
              <span className="text-sm text-muted-foreground">Đọc từ: {draft.readFrom.map(r => r.split(":")[0]).join(" · ")}</span>
            </div>
            {draft.kpis.map(k => {
              const s = st(k);
              return (
                <KpiCard key={k.id} k={k} showWhy state={s}>
                  {s !== "skipped" ? (
                    <>
                      {s === "pending" && <button onClick={() => setStatus(p => ({ ...p, [k.id]: "added" }))} className="h-8 px-2.5 rounded-lg bg-primary text-primary-foreground text-[13px] font-medium hover:bg-primary-strong">Thêm</button>}
                      {s === "added" && <span className="inline-flex items-center h-8 px-2.5 rounded-full text-xs font-medium bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]">Đã thêm</span>}
                      <button onClick={() => setEditing(k)} className="h-8 px-2.5 rounded-lg border border-border text-[13px] font-medium hover:bg-surface-muted">Sửa</button>
                      {!k.locked && <button onClick={() => setStatus(p => ({ ...p, [k.id]: "skipped" }))} aria-label={`Bỏ KPI ${k.name}`} className="h-8 px-2.5 rounded-lg border border-border text-[13px] font-medium hover:bg-surface-muted">Bỏ</button>}
                    </>
                  ) : (
                    <button onClick={() => setStatus(p => ({ ...p, [k.id]: "pending" }))} className="h-8 px-2.5 rounded-lg border border-border text-[13px] font-medium hover:bg-surface-muted">Khôi phục</button>
                  )}
                </KpiCard>
              );
            })}
          </>
        )}
      </div>

      {step === "review" && (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 px-8 py-3.5 bg-background border-t border-border">
          <span className="text-sm"><b>{chosen.length}</b> KPI đã chọn</span>
          <span className="text-sm text-muted-foreground">Đổi mục tiêu hay baseline giữa kỳ sẽ áp dụng từ kỳ sau. Số liệu các kỳ đã qua không tính lại.</span>
          <span className="flex-1" />
          <button onClick={cancel} className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Hủy</button>
          <button onClick={save} disabled={chosen.length === 0} className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong disabled:opacity-50">Lưu KPI</button>
        </div>
      )}

      <Sheet open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <SheetContent className="w-[460px] sm:max-w-[460px] p-0 flex flex-col">
          {editing && (
            <KpiEditor
              k={editing}
              onCancel={() => setEditing(null)}
              onSave={next => {
                setDraft(d => d && { ...d, kpis: d.kpis.map(x => x.id === next.id ? next : x) });
                setStatus(p => ({ ...p, [next.id]: "added" }));
                setEditing(null);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}

function KpiCard({ k, showWhy, state, children }: { k: Kpi; showWhy?: boolean; state?: Status; children?: React.ReactNode }) {
  const skipped = state === "skipped";
  return (
    <div className={`rounded-xl border p-4 ${state === "added" ? "border-primary/40" : "border-border"} ${skipped ? "bg-surface-muted/50 opacity-60" : "bg-background"}`}>
      <div className="flex flex-wrap gap-4 items-start">
        <div className="flex-[1_1_420px] min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${GROUP_CLASS[k.group]}`}>{k.group}</span>
            <span className="text-[15px] font-semibold">{k.name}</span>
            {k.estimate && <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-surface-muted text-muted-foreground">Ước tính</span>}
            {k.locked && <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]">Bắt buộc</span>}
          </div>
          <div className="text-[13px] leading-relaxed text-foreground/80"><span className="text-muted-foreground">Đo thế nào: </span>{k.how}</div>
          {showWhy && <div className="text-[13px] leading-relaxed text-foreground/80"><span className="text-muted-foreground">Vì sao: </span>{k.why}</div>}
        </div>
        <div className="flex-[0_0_220px] space-y-1.5">
          <div className="flex items-baseline gap-1.5"><span className="text-xs text-muted-foreground">Mục tiêu</span><span className="text-base font-semibold">{fmtTarget(k)}</span></div>
          <div className="text-xs text-muted-foreground">Tối thiểu: {k.locked ? "Không chấp nhận" : k.min}</div>
          <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${SOURCE_CLASS[k.source]}`}>{SOURCE_LABEL[k.source]}</span>
        </div>
        {children && <div className="flex items-center justify-end gap-1.5 md:min-w-[200px]">{children}</div>}
      </div>
    </div>
  );
}

const BASELINE_OPTS: { id: BaselineMode; title: string; desc: string }[] = [
  { id: "auto", title: "Đo tự động 14 ngày đầu", desc: "Nhân sự số chạy có người duyệt, lấy kết quả 14 ngày đầu làm baseline rồi gợi ý mục tiêu." },
  { id: "manual", title: "Nhập số người đang làm", desc: "Ví dụ: Kế toán mất 1 ngày mỗi hồ sơ. Dùng khi đã có số liệu hiện tại." },
  { id: "none", title: "Chưa có baseline", desc: "Vẫn đo, nhưng chưa so sánh được trước và sau." },
];

function KpiEditor({ k, onCancel, onSave }: { k: Kpi; onCancel: () => void; onSave: (k: Kpi) => void }) {
  const [v, setV] = useState<Kpi>(k);
  const set = (patch: Partial<Kpi>) => setV(p => ({ ...p, ...patch }));
  const field = "h-[38px] w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-muted";
  return (
    <>
      <SheetHeader className="px-5 py-4 border-b border-border text-left"><SheetTitle className="text-[17px]">Sửa KPI</SheetTitle></SheetHeader>
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="kpi-name" className="text-[13px] font-medium">Tên KPI</label>
          <input id="kpi-name" className={field} value={v.name} onChange={e => set({ name: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium">Cách tính</span>
          <div className="rounded-lg border border-border overflow-hidden text-[13px] leading-relaxed">
            <div className="px-3 py-2.5"><span className="text-muted-foreground">Tử số: </span>{v.numerator}</div>
            <div className="px-3 py-2.5 border-t border-border bg-surface-muted/40"><span className="text-muted-foreground">Mẫu số: </span>{v.denominator}</div>
          </div>
          <div className="text-xs text-muted-foreground">Lượt lỗi, quá hạn và bị hủy vẫn nằm trong mẫu số.</div>
        </div>
        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium">Chiều đánh giá</span>
          <div className="inline-flex p-[3px] rounded-lg bg-surface-muted" role="radiogroup" aria-label="Chiều đánh giá">
            {[true, false].map(up => (
              <button key={String(up)} role="radio" aria-checked={v.higherIsBetter === up} disabled={k.locked} onClick={() => set({ higherIsBetter: up })}
                className={`px-3 py-1.5 rounded-md text-[13px] ${v.higherIsBetter === up ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"}`}>
                {up ? "Cao hơn là tốt" : "Thấp hơn là tốt"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="kpi-min" className="text-[13px] font-medium">Ngưỡng tối thiểu</label>
            <input id="kpi-min" className={field} value={v.min} disabled={k.locked} onChange={e => set({ min: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="kpi-target" className="text-[13px] font-medium">Mục tiêu</label>
            <input id="kpi-target" className={field} value={v.target} disabled={k.locked} onChange={e => set({ target: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-2.5 p-3 rounded-lg bg-primary-soft text-[13px] leading-relaxed text-primary-strong">
          <HugeiconsIcon icon={SparklesIcon} size={16} className="shrink-0 mt-0.5" /> {v.hint}
        </div>
        {!k.locked && (
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium mb-2">Baseline để so sánh</legend>
            {BASELINE_OPTS.map(o => (
              <label key={o.id} className={`flex gap-2.5 items-start p-3 rounded-lg border cursor-pointer ${v.baseline === o.id ? "border-primary" : "border-border"}`}>
                <input type="radio" name="kpi-baseline" checked={v.baseline === o.id} onChange={() => set({ baseline: o.id })} className="mt-1 accent-primary" />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium">{o.title}</span>
                  <span className="block text-xs text-muted-foreground leading-snug">{o.desc}</span>
                  {o.id === "manual" && v.baseline === "manual" && (
                    <input aria-label="Số người đang làm" placeholder="Ví dụ: 1 ngày mỗi hồ sơ" className={`${field} mt-2`} value={v.baselineValue ?? ""} onChange={e => set({ baselineValue: e.target.value })} />
                  )}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium">Nguồn dữ liệu</span>
          <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${SOURCE_CLASS[v.source]}`}>{SOURCE_LABEL[v.source]}</span>
          <p className="text-xs text-muted-foreground leading-snug">{EVIDENCE_NOTE}</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border">
        <button onClick={onCancel} className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Hủy</button>
        <button onClick={() => onSave(v)} disabled={!v.name.trim()} className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong disabled:opacity-50">Lưu</button>
      </div>
    </>
  );
}

