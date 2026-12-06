// Build › KPI - trang KPI duy nhất của Nhân sự số (PO 07/12: KPI nằm trong menu Build, sau
// Identity và Instructions; không lặp lại ở Insights). Chưa có KPI: AI đề xuất từ cấu hình, chọn
// mẫu theo vai trò, hoặc tự thêm. Đã có KPI: hiện bảng KPI theo kỳ; Người phụ trách sửa danh sách.
// Quyền (PO 07/12): chỉ Người phụ trách khai báo ở Identity được sửa KPI và chốt đánh giá kỳ.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon, Target02Icon, Loading03Icon, Tick02Icon, Add01Icon, UserIcon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getAgent } from "@/components/configure/agentStore";
import { CURRENT_USER } from "@/components/knowledge/knowledgeBaseStore";
import {
  Kpi, BaselineMode, EVIDENCE_NOTE, GROUP_CLASS, KPI_GROUPS, KPI_NAME_MAX, KPI_TEMPLATES, KPI_UNITS, KpiErrors, KpiUnit, MAX_KPI,
  SOURCE_CLASS, SOURCE_LABEL, blankKpi, fmtMin, fmtTarget, kpiManager, kpiStore, suggestKpis, useKpiConfig, validateKpi,
} from "./kpiStore";
import { KpiScorecard } from "./KpiScorecardTab";

type Status = "pending" | "added" | "skipped";
type Step = "empty" | "reading" | "review";

const btnPrimary = "h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong disabled:opacity-50 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const btnOutline = "h-9 px-3.5 rounded-md border border-border text-sm font-medium hover:bg-surface-muted disabled:opacity-50 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const btnSm = "h-8 px-2.5 rounded-md border border-border text-[13px] font-medium hover:bg-surface-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function KpiBuildTab({ agentId, readOnly, onOpenIdentity, onRefine, onOpenRecords }: { agentId: string; readOnly?: boolean; onOpenIdentity?: () => void; onRefine?: () => void; onOpenRecords?: () => void }) {
  const saved = useKpiConfig(agentId);
  const agent = getAgent(agentId);
  const manager = kpiManager(agentId);
  const canManage = !readOnly && !!manager && manager.id === CURRENT_USER.id;
  const ownerLabel = manager ? `${manager.name} · ${manager.role}` : "Chưa có";
  const [step, setStep] = useState<Step>("empty");
  const [draft, setDraft] = useState<{ readFrom: string[]; kpis: Kpi[] } | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [editing, setEditing] = useState<{ k: Kpi; isNew: boolean } | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [confirmStop, setConfirmStop] = useState<Kpi | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { setStep("empty"); setDraft(null); setStatus({}); }, [agentId]);

  const savedIds = useMemo(() => new Set(saved?.kpis.map(k => k.id) ?? []), [saved]);

  const startAi = () => {
    setStep("reading");
    setDraft(suggestKpis(agentId));
    setStatus({});
    timer.current = window.setTimeout(() => setStep("review"), 1600);
  };
  const startTemplate = (tid: string) => {
    const tpl = KPI_TEMPLATES.find(x => x.id === tid)!;
    setDraft({ readFrom: [`Mẫu: ${tpl.name}`], kpis: tpl.kpis.map(k => ({ ...k })) });
    setStatus(Object.fromEntries(tpl.kpis.map(k => [k.id, "added" as Status])));
    setTemplateOpen(false);
    setStep("review");
  };
  const startManual = () => {
    setDraft({ readFrom: [], kpis: [] });
    setStatus({});
    setStep("review");
    setEditing({ k: blankKpi(), isNew: true });
  };
  const editSaved = () => {
    if (!saved) return;
    const s = suggestKpis(agentId);
    setDraft({ readFrom: s.readFrom, kpis: [...saved.kpis, ...s.kpis.filter(k => !savedIds.has(k.id))] });
    setStatus(Object.fromEntries(saved.kpis.map(k => [k.id, "added" as Status])));
    setStep("review");
  };
  const cancel = () => { setStep("empty"); setDraft(null); setStatus({}); };
  const st = (k: Kpi): Status => k.locked ? "added" : status[k.id] ?? "pending";
  const chosen = draft?.kpis.filter(k => st(k) === "added") ?? [];
  const full = chosen.length >= MAX_KPI;
  const skip = (k: Kpi) => savedIds.has(k.id) ? setConfirmStop(k) : setStatus(p => ({ ...p, [k.id]: "skipped" }));
  const save = () => {
    if (!manager) return;
    kpiStore.save(agentId, { owner: ownerLabel, cadence: "monthly", kpis: chosen });
    toast.success(saved ? `Đã lưu ${chosen.length} KPI. Thay đổi áp dụng từ kỳ sau.` : `Đã lưu ${chosen.length} KPI.`);
    cancel();
  };

  const showSaved = !!saved && saved.kpis.length > 0 && step === "empty";

  return (
    <div className="relative min-h-full">
      <div className="px-8 pt-7 pb-32 max-w-6xl space-y-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[280px]">
            <h1 className="text-2xl font-semibold tracking-tight">KPI</h1>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">Mục tiêu công việc của Nhân sự số, như KPI của một nhân sự. Dùng để đánh giá theo kỳ và quyết định mở rộng hay thu hẹp mức tự chủ.</p>
          </div>
          {showSaved && canManage && <button onClick={editSaved} className={btnOutline}>Sửa danh sách KPI</button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border border-border rounded-lg divide-y md:divide-y-0 md:divide-x divide-border">
          <Meta label="Người phụ trách (chịu trách nhiệm kết quả)" value={ownerLabel} muted={!manager} />
          <Meta label="Kỳ đánh giá" value="Hằng tháng · bắt đầu từ ngày triển khai" />
          <Meta label="Baseline" value="Đo tự động 14 ngày đầu sau triển khai" />
        </div>

        {!manager && (
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-lg border border-border bg-surface-muted/50">
            <HugeiconsIcon icon={UserIcon} size={20} strokeWidth={1.5} className="text-muted-foreground shrink-0" />
            <span className="flex-[1_1_360px] text-sm">Nhân sự số chưa có Người phụ trách. Chỉ Người phụ trách được đặt KPI và chốt đánh giá kỳ, giống quản lý trực tiếp của một nhân sự.</span>
            {onOpenIdentity && <button onClick={onOpenIdentity} className={btnOutline}>Khai báo ở Identity</button>}
          </div>
        )}
        {manager && !canManage && !readOnly && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-border bg-surface-muted/50 text-sm">
            <HugeiconsIcon icon={InformationCircleIcon} size={16} strokeWidth={1.5} className="mt-0.5 text-muted-foreground shrink-0" />
            <span>Bạn đang xem. Chỉ <b>{manager.name}</b> (Người phụ trách) được sửa KPI và chốt đánh giá kỳ của Nhân sự số này.</span>
          </div>
        )}

        {step === "empty" && !showSaved && (
          <div className="border border-dashed border-border-strong rounded-lg px-6 py-12 flex flex-col items-center text-center gap-3.5">
            <HugeiconsIcon icon={Target02Icon} size={24} strokeWidth={1.5} className="text-muted-foreground" />
            <div className="font-medium">Chưa có KPI</div>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">Đặt 3 đến {MAX_KPI} KPI để đánh giá Nhân sự số theo kỳ. Chưa có KPI vẫn triển khai được, nhưng Nhân sự số giữ mức L2 (đề xuất, người quyết) và chưa xin tăng mức tự chủ được.</p>
            {canManage && (
              <>
                <div className="flex flex-wrap justify-center gap-2 mt-1">
                  <button onClick={startAi} className={btnPrimary}><HugeiconsIcon icon={SparklesIcon} size={16} strokeWidth={1.5} /> Đề xuất KPI từ cấu hình</button>
                  <button onClick={() => setTemplateOpen(true)} className={btnOutline}>Chọn từ mẫu theo vai trò</button>
                  <button onClick={startManual} className={btnOutline}><HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} /> Tự thêm KPI</button>
                </div>
                <div className="text-xs text-muted-foreground">{(agent as { kind?: string }).kind === "process" ? "AI đọc các bước của Quy trình và Guardrails để đề xuất." : "AI đọc Identity, Instructions, Skills, Triggers và Guardrails để đề xuất."} Bạn duyệt từng KPI trước khi lưu.</div>
              </>
            )}
          </div>
        )}

        {step === "reading" && draft && (
          <div role="status" aria-live="polite" className="border border-border rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[15px] font-semibold">
              <HugeiconsIcon icon={Loading03Icon} size={18} strokeWidth={1.5} className="text-primary animate-spin motion-reduce:animate-none" /> Đang đọc cấu hình {agent.name}
            </div>
            {draft.readFrom.map((r, i) => (
              <div key={r} className="flex items-center gap-2.5 text-sm text-muted-foreground animate-in fade-in slide-in-from-bottom-1 fill-mode-both" style={{ animationDelay: `${i * 280}ms` }}>
                <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={1.5} className="text-[hsl(var(--success-strong))]" /> {r}
              </div>
            ))}
          </div>
        )}

        {showSaved && <KpiScorecard agentId={agentId} canManage={canManage} managerName={manager?.name ?? ""} onRefine={onRefine} onOpenRecords={onOpenRecords} />}

        {step === "review" && draft && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              {draft.readFrom.length > 0 && !draft.readFrom[0].startsWith("Mẫu") && (
                <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-md text-xs font-medium bg-primary-soft text-primary">
                  <HugeiconsIcon icon={SparklesIcon} size={12} strokeWidth={1.5} /> AI đề xuất
                </span>
              )}
              <span className="text-lg font-semibold">{saved ? "Sửa danh sách KPI" : draft.kpis.length ? `${draft.kpis.length} KPI để bạn duyệt` : "Tự thêm KPI"}</span>
              {draft.readFrom.length > 0 && <span className="text-sm text-muted-foreground">{draft.readFrom[0].startsWith("Mẫu") ? draft.readFrom[0] : `Đọc từ: ${draft.readFrom.map(r => r.split(":")[0]).join(" · ")}`}</span>}
              <span className="flex-1" />
              <button onClick={() => setEditing({ k: blankKpi(), isNew: true })} disabled={full} className={btnOutline}><HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} /> Thêm KPI</button>
            </div>
            {full && <div className="text-sm text-muted-foreground">Đã đủ {MAX_KPI} KPI. Bỏ bớt một KPI nếu muốn thêm KPI khác.</div>}
            {draft.kpis.length === 0 && (
              <div className="border border-dashed border-border-strong rounded-lg px-6 py-8 text-center text-sm text-muted-foreground">Chưa có KPI nào. Bấm Thêm KPI để bắt đầu.</div>
            )}
            {draft.kpis.map(k => {
              const s = st(k);
              return (
                <KpiCard key={k.id} k={k} showWhy state={s}>
                  {s !== "skipped" ? (
                    <>
                      {s === "pending" && <button onClick={() => setStatus(p => ({ ...p, [k.id]: "added" }))} disabled={full} className="h-8 px-2.5 rounded-md bg-primary text-primary-foreground text-[13px] font-medium hover:bg-primary-strong disabled:opacity-50">Thêm</button>}
                      {s === "added" && <span className="inline-flex items-center h-8 px-2.5 rounded-md text-xs font-medium bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]">Đã thêm</span>}
                      <button onClick={() => setEditing({ k, isNew: false })} className={btnSm}>Sửa</button>
                      {!k.locked && <button onClick={() => skip(k)} aria-label={`Bỏ KPI ${k.name}`} className={btnSm}>Bỏ</button>}
                    </>
                  ) : (
                    <button onClick={() => setStatus(p => ({ ...p, [k.id]: "pending" }))} disabled={full} className={btnSm}>Khôi phục</button>
                  )}
                </KpiCard>
              );
            })}
          </>
        )}
      </div>

      {step === "review" && (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 px-8 py-3.5 bg-background border-t border-border">
          <span className="text-sm tabular-nums"><b>{chosen.length}</b>/{MAX_KPI} KPI đã chọn</span>
          <span className="text-sm text-muted-foreground">Đổi mục tiêu hay baseline giữa kỳ sẽ áp dụng từ kỳ sau. Số liệu các kỳ đã qua không tính lại.</span>
          <span className="flex-1" />
          <button onClick={cancel} className={btnOutline}>Hủy</button>
          <button onClick={save} disabled={chosen.length === 0} className={btnPrimary}>Lưu KPI</button>
        </div>
      )}

      <Sheet open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <SheetContent className="w-[480px] sm:max-w-[480px] p-0 flex flex-col">
          {editing && (
            <KpiEditor
              k={editing.k}
              isNew={editing.isNew}
              others={draft?.kpis.filter(x => st(x) !== "skipped") ?? []}
              onCancel={() => setEditing(null)}
              onSave={next => {
                setDraft(d => d && (editing.isNew ? { ...d, kpis: [...d.kpis, next] } : { ...d, kpis: d.kpis.map(x => x.id === next.id ? next : x) }));
                setStatus(p => ({ ...p, [next.id]: "added" }));
                setEditing(null);
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Chọn mẫu KPI theo vai trò</DialogTitle>
            <DialogDescription>Mỗi mẫu là bộ KPI thường dùng cho vai trò đó. Bạn vẫn sửa, bỏ hoặc thêm KPI trước khi lưu.</DialogDescription>
          </DialogHeader>
          <TemplatePicker onPick={startTemplate} onCancel={() => setTemplateOpen(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmStop} onOpenChange={o => !o && setConfirmStop(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ngừng đo KPI "{confirmStop?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>KPI này ngừng đo từ kỳ sau. Số liệu các kỳ trước vẫn giữ trong lịch sử đánh giá.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ lại</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (confirmStop) setStatus(p => ({ ...p, [confirmStop.id]: "skipped" })); setConfirmStop(null); }}>Ngừng đo</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TemplatePicker({ onPick, onCancel }: { onPick: (id: string) => void; onCancel: () => void }) {
  const [sel, setSel] = useState(KPI_TEMPLATES[0].id);
  return (
    <>
      <div role="radiogroup" aria-label="Mẫu KPI" className="space-y-2">
        {KPI_TEMPLATES.map(t => (
          <label key={t.id} className={`flex gap-3 items-start p-3 rounded-lg border cursor-pointer ${sel === t.id ? "border-primary" : "border-border"}`}>
            <input type="radio" name="kpi-template" checked={sel === t.id} onChange={() => setSel(t.id)} className="mt-1 accent-primary" />
            <span className="flex-1 min-w-0">
              <span className="flex items-baseline gap-2"><span className="text-sm font-medium">{t.name}</span><span className="text-xs text-muted-foreground tabular-nums">{t.kpis.length} KPI</span></span>
              <span className="block text-xs text-muted-foreground">{t.desc}</span>
              <span className="block mt-1 text-xs text-foreground/80">{t.kpis.map(k => k.name).join(" · ")}</span>
            </span>
          </label>
        ))}
      </div>
      <DialogFooter>
        <button onClick={onCancel} className={btnOutline}>Hủy</button>
        <button onClick={() => onPick(sel)} className={btnPrimary}>Dùng mẫu này</button>
      </DialogFooter>
    </>
  );
}

function Meta({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="px-4 py-3.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 text-sm font-medium ${muted ? "text-muted-foreground" : ""}`}>{value}</div>
    </div>
  );
}

function KpiCard({ k, showWhy, state, children }: { k: Kpi; showWhy?: boolean; state?: Status; children?: React.ReactNode }) {
  const skipped = state === "skipped";
  return (
    <div className={`rounded-lg border p-4 ${state === "added" ? "border-primary/40" : "border-border"} ${skipped ? "bg-surface-muted/50 opacity-60" : "bg-card"}`}>
      <div className="flex flex-wrap gap-4 items-start">
        <div className="flex-[1_1_420px] min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium ${GROUP_CLASS[k.group]}`}>{k.group}</span>
            <span className="text-[15px] font-semibold">{k.name}</span>
            {k.estimate && <span className="inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium bg-surface-muted text-muted-foreground">Ước tính</span>}
            {k.locked && <span className="inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]">Bắt buộc</span>}
            {k.custom && <span className="inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium bg-surface-muted text-muted-foreground">Tự thêm</span>}
          </div>
          <div className="text-[13px] leading-relaxed text-foreground/80"><span className="text-muted-foreground">Đo thế nào: </span>{k.how || `${k.numerator} ÷ ${k.denominator}`}</div>
          {showWhy && <div className="text-[13px] leading-relaxed text-foreground/80"><span className="text-muted-foreground">Vì sao: </span>{k.why}</div>}
        </div>
        <div className="flex-[0_0_220px] space-y-1.5">
          <div className="flex items-baseline gap-1.5"><span className="text-xs text-muted-foreground">Mục tiêu</span><span className="text-base font-semibold tabular-nums">{fmtTarget(k)}</span></div>
          <div className="text-xs text-muted-foreground">Tối thiểu: {fmtMin(k)}</div>
          <span className={`inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium ${SOURCE_CLASS[k.source]}`}>{SOURCE_LABEL[k.source]}</span>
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

function KpiEditor({ k, isNew, others, onCancel, onSave }: { k: Kpi; isNew: boolean; others: Kpi[]; onCancel: () => void; onSave: (k: Kpi) => void }) {
  const [v, setV] = useState<Kpi>(k);
  const [touched, setTouched] = useState(false);
  const set = (patch: Partial<Kpi>) => setV(p => ({ ...p, ...patch }));
  const errors: KpiErrors = validateKpi(v, others);
  const show = (f: keyof KpiErrors) => (touched ? errors[f] : undefined);
  const field = "h-9 w-full rounded-md border border-border bg-transparent px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive disabled:bg-surface-muted";
  const submit = () => { setTouched(true); if (Object.keys(errors).length === 0) onSave({ ...v, name: v.name.trim() }); };
  const editable = !!v.custom;
  return (
    <>
      <SheetHeader className="px-5 py-4 border-b border-border text-left"><SheetTitle className="text-lg">{isNew ? "Thêm KPI" : "Sửa KPI"}</SheetTitle></SheetHeader>
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <Field id="kpi-name" label="Tên KPI" required error={show("name")} counter={`${v.name.length}/${KPI_NAME_MAX}`}>
          <input id="kpi-name" maxLength={KPI_NAME_MAX} aria-invalid={!!show("name")} className={field} value={v.name} placeholder="Ví dụ: Tỉ lệ hồ sơ đúng hạn" onChange={e => set({ name: e.target.value })} />
        </Field>
        {editable && (
          <Field id="kpi-group" label="Nhóm" required>
            <select id="kpi-group" className={field} value={v.group} onChange={e => set({ group: e.target.value as Kpi["group"] })}>
              {KPI_GROUPS.filter(g => g !== "Tuân thủ").map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
        )}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium">Cách tính{editable && <span className="text-destructive"> *</span>}</span>
          {editable ? (
            <div className="space-y-2">
              <input aria-label="Tử số" aria-invalid={!!show("numerator")} className={field} placeholder="Tử số, ví dụ: Hồ sơ gửi Kế toán trước hạn" value={v.numerator} onChange={e => set({ numerator: e.target.value })} />
              {show("numerator") && <p className="text-xs text-destructive">{show("numerator")}</p>}
              <input aria-label="Mẫu số" aria-invalid={!!show("denominator")} className={field} placeholder="Mẫu số, ví dụ: Tất cả hồ sơ trong kỳ" value={v.denominator} onChange={e => set({ denominator: e.target.value })} />
              {show("denominator") && <p className="text-xs text-destructive">{show("denominator")}</p>}
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden text-[13px] leading-relaxed">
              <div className="px-3 py-2.5"><span className="text-muted-foreground">Tử số: </span>{v.numerator}</div>
              <div className="px-3 py-2.5 border-t border-border bg-surface-muted/40"><span className="text-muted-foreground">Mẫu số: </span>{v.denominator}</div>
            </div>
          )}
          <div className="text-xs text-muted-foreground">Lượt lỗi, quá hạn và bị hủy vẫn nằm trong mẫu số.</div>
        </div>
        <div className="space-y-1.5">
          <span className="block text-sm font-medium">Chiều đánh giá</span>
          <div className="inline-flex h-9 p-[3px] rounded-lg bg-muted" role="radiogroup" aria-label="Chiều đánh giá">
            {[true, false].map(up => (
              <button key={String(up)} role="radio" aria-checked={v.higherIsBetter === up} disabled={k.locked} onClick={() => set({ higherIsBetter: up })}
                className={`px-3 rounded-md text-[13px] ${v.higherIsBetter === up ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"}`}>
                {up ? "Cao hơn là tốt" : "Thấp hơn là tốt"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_1fr_100px] gap-3 items-start">
          <Field id="kpi-min" label="Ngưỡng tối thiểu" required error={show("min")}>
            <input id="kpi-min" inputMode="decimal" aria-invalid={!!show("min")} className={field} value={v.min} disabled={k.locked} onChange={e => set({ min: e.target.value })} />
          </Field>
          <Field id="kpi-target" label="Mục tiêu" required error={show("target")}>
            <input id="kpi-target" inputMode="decimal" aria-invalid={!!show("target")} className={field} value={v.target} disabled={k.locked} onChange={e => set({ target: e.target.value })} />
          </Field>
          <Field id="kpi-unit" label="Đơn vị">
            <select id="kpi-unit" className={field} value={v.unit} disabled={!editable} onChange={e => set({ unit: e.target.value as KpiUnit })}>
              {KPI_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </Field>
        </div>
        <div className="flex gap-2.5 p-3 rounded-lg bg-primary-soft text-[13px] leading-relaxed text-primary-strong">
          <HugeiconsIcon icon={SparklesIcon} size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" /> {v.hint}
        </div>
        {!k.locked && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium mb-2">Baseline để so sánh</legend>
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
          <span className="block text-sm font-medium">Nguồn dữ liệu</span>
          <span className={`inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium ${SOURCE_CLASS[v.source]}`}>{SOURCE_LABEL[v.source]}</span>
          <p className="text-xs text-muted-foreground leading-snug">{EVIDENCE_NOTE}</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border">
        <button onClick={onCancel} className={btnOutline}>Hủy</button>
        <button onClick={submit} className={btnPrimary}>{isNew ? "Thêm KPI" : "Lưu"}</button>
      </div>
    </>
  );
}

function Field({ id, label, required, error, counter, children }: { id: string; label: string; required?: boolean; error?: string; counter?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">{label}{required && <span className="text-destructive"> *</span>}</label>
        {counter && <span className="text-xs text-muted-foreground tabular-nums">{counter}</span>}
      </div>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
