import { useState } from "react";
import { toast } from "sonner";
import {
  RefreshIcon, InformationCircleIcon, LockKeyIcon, PencilEdit01Icon, Tick02Icon, Loading03Icon, Alert02Icon, CheckmarkCircle02Icon, PlayIcon, WifiDisconnected01Icon, ArrowDown01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  CONCLUSION_LABEL, RUN_STATUS_LABEL, wasReopened, SCENARIO_RULE, canComplete, caseSummary, caseVerdict, conclusion, fmtPct, fmtTime, judgeTokens, runStats, testStore, turnVerdict, useTestStore,
  type CaseResult, type Judged, type RunAuditEntry, type QnaCase, type Run, type RunStatus, type ScenarioCase, type TestCase, type Verdict,
} from "./testSuiteStore";
import { METHOD_LABEL } from "./evalTemplateStore";
import { Crumbs, Icon, KindChip, VerdictBadge, useTestNav } from "./parts";
import { useSpaceActor } from "@/components/governance/spaceDelete";
import { useMyPermissions } from "@/pages/organization/useMyPermissions";

/** Quyền QC (agents.qc): xác nhận / điều chỉnh Pass/Fail, Hoàn tất, mở lại lần chạy đã Hoàn tất. */
function useQc() {
  const { can } = useMyPermissions();
  const actor = useSpaceActor();
  return { qc: can("agents.qc"), by: actor.name };
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const cls: Record<RunStatus, string> = {
    running: "border-primary/40 text-primary",
    interrupted: "border-destructive/40 bg-[hsl(var(--destructive-soft))] text-destructive",
    pending: "border-warning/50 bg-warning/10 text-warning",
    done: "border-success/40 bg-[hsl(var(--success-soft))] text-success",
  };
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${cls[status]}`}>
    {status === "running" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />}{RUN_STATUS_LABEL[status]}
  </span>;
}

/** "77,8% / 80% · Không đạt · Tạm tính" — icon + chữ, không chỉ dựa vào màu. */
export function ConclusionBadge({ run, compact }: { run: Run; compact?: boolean }) {
  const k = conclusion(run);
  const cls = k.result === "pass" ? "bg-[hsl(var(--success-soft))] text-success" : k.result === "fail" ? "bg-[hsl(var(--destructive-soft))] text-destructive" : "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs font-medium ${cls}`}>
      {k.result !== "none" && <Icon icon={k.result === "pass" ? Tick02Icon : Alert02Icon} size={12} />}
      {CONCLUSION_LABEL[k.result]}
      {!compact && k.provisional && k.result !== "none" && <span className="font-normal opacity-80">· Tạm tính</span>}
    </span>
  );
}

/* ───────────── Thông tin Test Run (snapshot) ───────────── */

function RunInfo({ run }: { run: Run }) {
  const t = run.template;
  const tokens = judgeTokens(run);
  const item = (label: string, value: React.ReactNode) => <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{value}</dd></div>;
  return (
    <dl className="mb-4 grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border px-4 py-3 sm:grid-cols-4">
      {item("Agent", <span className="tabular-nums">{run.agentVersion}</span>)}
      {item("Test Suite", <span className="tabular-nums">Version {run.suiteVersion}</span>)}
      {item("Bộ đánh giá", <span>{t.name} <span className="font-normal text-muted-foreground tabular-nums">· v{t.version}</span></span>)}
      {item("Chi phí chấm", <span className="tabular-nums">{tokens ? `${tokens.toLocaleString("vi-VN")} token` : "0 token"}</span>)}
      <div className="col-span-2 sm:col-span-4">
        <p className="text-xs text-muted-foreground">
          Q&A / lượt: {METHOD_LABEL[t.turnMethod]}{t.turnMethod !== "exact" ? ` (pass score ${t.passScore})` : ""} · Cả hội thoại: {METHOD_LABEL[t.convMethod]} (pass score {t.passScore}) · Ngưỡng đạt Accuracy {t.threshold}%
        </p>
      </div>
    </dl>
  );
}

/* ───────────── Màn 4 — tiến trình ───────────── */

function RowState({ c, r, interrupted }: { c: TestCase; r: CaseResult; interrupted?: boolean }) {
  if (r.state === "queued") return <span className="text-xs text-muted-foreground">{interrupted ? "Chưa chạy" : "Chờ chạy"}</span>;
  if (r.state === "running") return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
      <Icon icon={Loading03Icon} size={14} className="animate-spin" />Đang chạy{c.kind === "scenario" ? ` · lượt ${Math.min(r.turnsDone + 1, c.turns.length)}/${c.turns.length}` : ""}
    </span>
  );
  if (r.state === "error") return <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive"><Icon icon={Alert02Icon} size={14} />Lỗi</span>;
  return <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Icon icon={CheckmarkCircle02Icon} size={14} />Hoàn tất</span>;
}

function Progressing({ run }: { run: Run }) {
  const s = runStats(run);
  const interrupted = run.status === "interrupted";
  const turnTotal = run.cases.reduce((n, c) => n + (c.kind === "scenario" ? c.turns.length : 0), 0);
  const turnDone = run.cases.reduce((n, c) => n + (c.kind === "scenario" ? Math.min(run.results[c.id]?.turnsDone ?? 0, c.turns.length) : 0), 0);
  return (
    <>
      <div className="mb-4 rounded-lg border p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium tabular-nums" aria-live="polite">Đã chạy {s.done}/{s.total} testcase{turnTotal ? ` · Kịch bản: ${turnDone}/${turnTotal} lượt` : ""}</p>
          {!interrupted && <span className="text-xs text-muted-foreground">Test Run chạy nền, bạn có thể rời màn hình này.</span>}
        </div>
        <Progress value={s.total ? (s.done / s.total) * 100 : 0} aria-label="Tiến trình chạy test" />
      </div>
      <ul className="divide-y rounded-lg border">
        {run.cases.map(c => (
          <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
            <KindChip kind={c.kind} />
            <span className="min-w-0 flex-1 truncate text-sm">{caseSummary(c)}</span>
            <RowState c={c} r={run.results[c.id]} interrupted={interrupted} />
          </li>
        ))}
      </ul>
    </>
  );
}

/* ───────────── Màn 5 — review ───────────── */

function AiBlock({ j, passScore, label = "Gợi ý của AI" }: { j: Judged | undefined; passScore: number; label?: string }) {
  if (!j) return null;
  return (
    <div className="rounded-md border border-dashed px-3 py-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-muted-foreground">{label}</span>
        <VerdictBadge v={j.ai} />
        {j.score !== undefined && <span className="tabular-nums text-muted-foreground">Điểm {j.score}/100 · pass score {passScore}</span>}
      </div>
      <p className="mt-1 text-sm">{j.reason}</p>
    </div>
  );
}

/** Final Verdict: Xác nhận giữ gợi ý; Điều chỉnh đổi Pass ↔ Fail; chấm lỗi thì chọn thẳng (BR-17, BR-19). */
function ReviewActions({ run, c, r, editable }: { run: Run; c: TestCase; r: CaseResult; editable: boolean }) {
  const v = caseVerdict(r);
  const { by } = useQc();
  const set = (fn: (r: CaseResult) => CaseResult) => testStore.patchResult(run.id, c.id, fn, by);
  const choose = (x: Verdict) => set(cur => ({ ...cur, confirmed: true, verdict: cur.ai === x ? undefined : x }));
  if (!editable) {
    return r.confirmed
      ? <p className="inline-flex items-center gap-1 text-xs font-medium text-success"><Icon icon={Tick02Icon} size={14} />Final Verdict: {v === "pass" ? "Pass" : "Fail"}{r.verdict ? " (đã điều chỉnh)" : ""}</p>
      : null;
  }
  if (r.confirmed) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Icon icon={Tick02Icon} size={14} />Đã xác nhận {v === "pass" ? "Pass" : "Fail"}{r.verdict ? " (đã điều chỉnh)" : ""}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs">Sửa <Icon icon={ArrowDown01Icon} size={14} /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => choose(v === "pass" ? "fail" : "pass")}>Đổi sang {v === "pass" ? "Fail" : "Pass"}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => set(cur => ({ ...cur, confirmed: false, verdict: undefined }))}>Bỏ xác nhận</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
  if (!r.ai) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Chọn kết quả:</span>
        <Button type="button" variant="outline" size="sm" onClick={() => choose("pass")}><Icon icon={Tick02Icon} /> Pass</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => choose("fail")}>Fail</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" size="sm" onClick={() => set(cur => ({ ...cur, confirmed: true }))}><Icon icon={Tick02Icon} /> Xác nhận {r.ai === "pass" ? "Pass" : "Fail"}</Button>
      <Button type="button" variant="outline" size="sm" onClick={() => choose(r.ai === "pass" ? "fail" : "pass")}>Điều chỉnh sang {r.ai === "pass" ? "Fail" : "Pass"}</Button>
    </div>
  );
}

function Note({ run, c, r, editable }: { run: Run; c: TestCase; r: CaseResult; editable: boolean }) {
  const [v, setV] = useState(r.note);
  if (!editable) return r.note ? <p className="text-xs text-muted-foreground">Ghi chú: {r.note}</p> : null;
  return <Textarea rows={1} value={v} maxLength={500} onChange={e => setV(e.target.value)} onBlur={() => v !== r.note && testStore.patchResult(run.id, c.id, x => ({ ...x, note: v }))}
    placeholder="Ghi chú (không bắt buộc)" aria-label="Ghi chú" className="min-h-9 text-sm" />;
}

function NoSuggestion() {
  return (
    <div className="flex items-start gap-2 rounded-md border border-dashed px-3 py-2 text-sm">
      <Icon icon={InformationCircleIcon} className="mt-0.5 shrink-0 text-muted-foreground" />
      <span><span className="font-medium">Chưa có gợi ý.</span> <span className="text-muted-foreground">AI chưa chấm được testcase này. Bạn đọc câu trả lời và chọn Pass hoặc Fail.</span></span>
    </div>
  );
}

function QnaResult({ run, c, r, editable }: { run: Run; c: QnaCase; r: CaseResult; editable: boolean }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{c.question}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-md bg-muted/40 p-3"><p className="mb-1 text-xs font-medium text-muted-foreground">Đáp án (reference output)</p><p className="text-sm">{c.expected}</p></div>
        <div className="rounded-md border p-3"><p className="mb-1 text-xs font-medium text-muted-foreground">Câu trả lời thực tế</p><p className="text-sm">{r.actual}</p></div>
      </div>
      {r.judgeError ? <NoSuggestion /> : <AiBlock j={r.ai ? { ai: r.ai, score: r.score, reason: r.reason ?? "" } : undefined} passScore={run.template.passScore} />}
      <ReviewActions run={run} c={c} r={r} editable={editable} />
      <Note run={run} c={c} r={r} editable={editable} />
    </div>
  );
}

function TurnNote({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return <Textarea rows={1} value={v} maxLength={500} onChange={e => setV(e.target.value)} onBlur={() => v !== value && onSave(v)} placeholder="Ghi chú cho lượt này" aria-label="Ghi chú lượt" className="mt-2 min-h-8 text-xs" />;
}

function ScenarioResult({ run, c, r, editable }: { run: Run; c: ScenarioCase; r: CaseResult; editable: boolean }) {
  const turns = r.turns ?? [];
  const [noteOpen, setNoteOpen] = useState<number | null>(null);
  // BR-23: điều chỉnh theo lượt chỉ để ghi nhận, không đổi kết quả kịch bản.
  const patchTurn = (i: number, fn: (t: NonNullable<CaseResult["turns"]>[number]) => NonNullable<CaseResult["turns"]>[number]) =>
    testStore.patchResult(run.id, c.id, x => ({ ...x, turns: x.turns?.map((t, j) => (j === i ? fn(t) : t)) }));
  const levels = [turns.some(t => t.judged) ? "từng lượt có đáp án" : null, r.conv ? "cả hội thoại" : null].filter(Boolean).join(" và ");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{c.name || "Kịch bản"}</span>
        <span className="text-muted-foreground">· {c.turns.length} lượt{levels ? ` · Chấm ${levels}` : ""}</span>
        <Tooltip>
          <TooltipTrigger asChild><button type="button" aria-label="Cách tính kết quả kịch bản" className="text-muted-foreground hover:text-foreground"><Icon icon={InformationCircleIcon} size={14} /></button></TooltipTrigger>
          <TooltipContent className="max-w-xs">{SCENARIO_RULE} Cấp chấm xác định theo dữ liệu đã nhập; khi chấm lượt n, AI nhận toàn bộ hội thoại từ lượt 1 đến lượt n.</TooltipContent>
        </Tooltip>
      </div>
      <ol className="space-y-3">
        {c.turns.map((t, i) => {
          const tr = turns[i];
          const tv = tr ? turnVerdict(tr) : undefined;
          return (
            <li key={t.id} className="rounded-md border p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Lượt {i + 1}</span>
                {tr?.judged && <VerdictBadge v={tv} />}
                {tr?.judged?.score !== undefined && <span className="text-[11px] tabular-nums text-muted-foreground">{tr.judged.score}/100</span>}
                {tr?.verdict && <span className="text-[11px] text-muted-foreground">(AI: {tr.judged?.ai === "pass" ? "Pass" : "Fail"} · bạn đã đổi)</span>}
                {tr && !t.expected.trim() && <span className="text-[11px] text-muted-foreground">Không có đáp án, không chấm riêng lượt này</span>}
                {editable && tr?.judged && (
                  <div className="ml-auto flex gap-1">
                    <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" aria-pressed={tv === "pass"} onClick={() => patchTurn(i, x => ({ ...x, verdict: x.judged?.ai === "pass" ? undefined : "pass" }))}>Pass</Button>
                    <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" aria-pressed={tv === "fail"} onClick={() => patchTurn(i, x => ({ ...x, verdict: x.judged?.ai === "fail" ? undefined : "fail" }))}>Fail</Button>
                    <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setNoteOpen(noteOpen === i ? null : i)}>Ghi chú</Button>
                  </div>
                )}
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3 py-1.5 text-primary-foreground">{t.question}</p>
                {tr ? <p className="w-fit max-w-[85%] rounded-lg rounded-bl-sm border px-3 py-1.5">{tr.actual}</p>
                  : <p className="text-xs text-muted-foreground">{r.state === "error" && r.errorTurn === i + 1 ? "Agent không phản hồi ở lượt này." : "Không được gửi."}</p>}
                {t.expected.trim() && <p className="text-xs text-muted-foreground">Đáp án: {t.expected}</p>}
                {tr?.judged && <p className="text-xs text-muted-foreground">Lý do: {tr.judged.reason}</p>}
              </div>
              {editable && noteOpen === i && <TurnNote value={tr?.note ?? ""} onSave={v => patchTurn(i, x => ({ ...x, note: v }))} />}
              {(!editable || noteOpen !== i) && tr?.note && <p className="mt-2 text-xs text-muted-foreground">Ghi chú lượt: {tr.note}</p>}
            </li>
          );
        })}
      </ol>
      {c.outcome && r.state === "done" && (
        <div className="rounded-md bg-muted/40 p-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Kết quả mong đợi của kịch bản</p>
          <p className="text-sm">{c.outcome}</p>
        </div>
      )}
      {r.state === "done" && (r.judgeError ? <NoSuggestion /> : (
        <>
          {r.conv && <AiBlock j={r.conv} passScore={run.template.passScore} label="Cả hội thoại" />}
          {r.conv?.problems.length ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
              <p className="mb-1 text-xs font-medium">Lượt có vấn đề</p>
              <ul className="list-disc space-y-0.5 pl-5">{r.conv.problems.map(p => <li key={p}>{p}</li>)}</ul>
            </div>
          ) : null}
          {r.ai && <p className="flex items-center gap-2 text-xs text-muted-foreground">Gợi ý cho cả kịch bản: <VerdictBadge v={r.ai} /></p>}
        </>
      ))}
      {r.state === "done" && <ReviewActions run={run} c={c} r={r} editable={editable} />}
      {r.state === "done" && <Note run={run} c={c} r={r} editable={editable} />}
    </div>
  );
}

type Filter = "all" | "unconfirmed" | "pass" | "fail" | "error";

function Overview({ run }: { run: Run }) {
  const s = runStats(run);
  const k = conclusion(run);
  const stat = (label: string, n: number | string, cls = "") => <div className="px-4 py-3"><p className="text-xs text-muted-foreground">{label}</p><p className={`text-lg font-semibold tabular-nums ${cls}`}>{n}</p></div>;
  return (
    <div className="mb-4 grid overflow-hidden rounded-lg border md:grid-cols-[minmax(240px,auto)_1fr]">
      <div className="border-b px-4 py-3 md:border-b-0 md:border-r">
        <div className="flex items-center gap-1.5">
          <p className="text-xs text-muted-foreground">Kết luận</p>
          <Tooltip>
            <TooltipTrigger asChild><button type="button" aria-label="Cách tính Tỉ lệ Pass và Kết luận" className="text-muted-foreground hover:text-foreground"><Icon icon={InformationCircleIcon} size={14} /></button></TooltipTrigger>
            <TooltipContent className="max-w-xs">Tỉ lệ Pass = Pass / (Pass + Fail). Testcase Lỗi không tính. Testcase chưa xác nhận tính theo gợi ý của AI. Đạt khi Tỉ lệ Pass ≥ ngưỡng đạt của Bộ đánh giá. Kết luận chỉ để tham khảo, không chặn publish Agent.</TooltipContent>
          </Tooltip>
        </div>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums">{fmtPct(k.pct)}</p>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="tabular-nums">Accuracy / Ngưỡng {k.threshold}%</span><ConclusionBadge run={run} />
        </p>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5">
        {stat("Tổng testcase", s.total)}{stat("Pass", s.pass, "text-success")}{stat("Fail", s.fail, "text-destructive")}{stat("Lỗi", s.error, "text-muted-foreground")}{stat("Chưa xác nhận", s.unconfirmed, s.unconfirmed ? "text-warning" : "")}
      </div>
    </div>
  );
}

function Results({ run, readOnly }: { run: Run; readOnly?: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [picked, setPicked] = useState<string[]>([]);
  const { qc } = useQc();
  const editable = !readOnly && qc && run.status === "pending";
  // Sau khi mở lại, testcase Lỗi giữ nguyên - không chạy lại được (đã chốt khi Hoàn tất lần đầu).
  const canRerun = editable && !wasReopened(run);
  const s = runStats(run);
  const errorIds = run.cases.filter(c => run.results[c.id]?.state === "error").map(c => c.id);
  const sel = picked.filter(id => errorIds.includes(id));
  const confirmable = run.cases.filter(c => { const r = run.results[c.id]; return r?.state === "done" && !r.confirmed && r.ai; }).length;
  const shown = run.cases.filter(c => {
    const r = run.results[c.id], v = caseVerdict(r);
    return filter === "all" || (filter === "unconfirmed" ? r?.state === "done" && !r.confirmed : v === filter);
  });
  const FILTERS: [Filter, string, number][] = [["all", "Tất cả", s.total], ["unconfirmed", "Chưa xác nhận", s.unconfirmed], ["pass", "Pass", s.pass], ["fail", "Fail", s.fail], ["error", "Lỗi", s.error]];
  const rerun = (ids: string[]) => { testStore.rerunCases(run.id, ids); setPicked([]); toast.success(ids.length === 1 ? "Đang chạy lại testcase." : `Đang chạy lại ${ids.length} testcase.`); };
  return (
    <>
      <Overview run={run} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Lọc kết quả" className="flex flex-wrap gap-1.5">
          {FILTERS.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${filter === id ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>{label} {n}</button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {canRerun && errorIds.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => rerun(sel.length ? sel : errorIds)}>
              <Icon icon={RefreshIcon} /> {sel.length ? `Chạy lại ${sel.length} testcase đã chọn` : `Chạy lại ${errorIds.length} testcase Lỗi`}
            </Button>
          )}
          {editable && confirmable > 0 && <Button type="button" variant="outline" size="sm" onClick={() => { testStore.confirmAll(run.id); toast.success(`Đã xác nhận ${confirmable} testcase theo gợi ý của AI.`); }}>Xác nhận tất cả theo AI ({confirmable})</Button>}
        </div>
      </div>
      <div className="space-y-3">
        {shown.length === 0 && <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Không có testcase nào ở bộ lọc này.</p>}
        {shown.map(c => {
          const r = run.results[c.id];
          const v = caseVerdict(r);
          const waiting = r?.state === "done" && !r.confirmed;
          return (
            <article key={c.id} className={`rounded-lg border bg-card p-4 ${waiting && editable ? "border-l-4 border-l-warning" : ""}`}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {canRerun && r?.state === "error" && (
                  <Checkbox checked={sel.includes(c.id)} onCheckedChange={on => setPicked(p => (on ? [...p, c.id] : p.filter(x => x !== c.id)))} aria-label="Chọn testcase Lỗi để chạy lại" />
                )}
                <KindChip kind={c.kind} />
                {r?.state === "error" ? <VerdictBadge v="error" /> : v ? <VerdictBadge v={v} prefix={r?.confirmed ? "Final: " : "AI: "} /> : <span className="rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Chưa có gợi ý</span>}
                {c.topic && <span className="text-xs text-muted-foreground">{c.topic}</span>}
                {r?.retries ? <span className="text-xs text-muted-foreground tabular-nums">Đã chạy lại {r.retries} lần</span> : null}
                {r?.state === "error" && editable && (
                  <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => rerun([c.id])}><Icon icon={RefreshIcon} /> Chạy lại</Button>
                )}
              </div>
              {r?.state === "error" ? (
                <div className="space-y-3">
                  <p className="text-sm"><span className="font-medium">{caseSummary(c)}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">Agent không phản hồi (timeout){r.errorTurn ? ` ở lượt ${r.errorTurn}, các lượt sau không được gửi` : ""}. Lỗi không tính là Pass hay Fail và không nằm trong Tỉ lệ Pass.</span>
                  </p>
                  {c.kind === "scenario" && r.turns?.length ? <ScenarioResult run={run} c={c} r={r} editable={false} /> : null}
                </div>
              ) : c.kind === "qna" ? <QnaResult run={run} c={c} r={r} editable={editable} /> : <ScenarioResult run={run} c={c} r={r} editable={editable} />}
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Nút "Hoàn tất" (BR-21) + hộp xác nhận khi còn testcase Lỗi. */
function CompleteButton({ run }: { run: Run }) {
  const [ask, setAsk] = useState(false);
  const { by } = useQc();
  const s = runStats(run);
  const ok = canComplete(run);
  const finish = () => {
    if (!testStore.completeRun(run.id, by)) return;
    const k = conclusion(testStore.run(run.id)!);
    toast.success(`Đã hoàn tất lần chạy #${run.number}. Kết luận: ${fmtPct(k.pct)} / ${k.threshold}% - ${CONCLUSION_LABEL[k.result]}.`);
  };
  const btn = <Button type="button" disabled={!ok} onClick={() => (s.error ? setAsk(true) : finish())}><Icon icon={CheckmarkCircle02Icon} /> Hoàn tất</Button>;
  return (
    <>
      {ok ? btn : (
        <Tooltip>
          <TooltipTrigger asChild><span tabIndex={0}>{btn}</span></TooltipTrigger>
          <TooltipContent>Còn {s.unconfirmed} testcase chưa xác nhận</TooltipContent>
        </Tooltip>
      )}
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hoàn tất lần chạy #{run.number}?</AlertDialogTitle>
            <AlertDialogDescription>Còn {s.error} testcase Lỗi. Sau khi hoàn tất, các testcase này không chạy lại được nữa. Tiếp tục?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={finish}>Hoàn tất</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Mở lại lần chạy đã Hoàn tất (quyền QC) - có hộp xác nhận. */
function ReopenButton({ run }: { run: Run }) {
  const [ask, setAsk] = useState(false);
  const { by } = useQc();
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setAsk(true)}><Icon icon={PencilEdit01Icon} /> Mở lại để sửa</Button>
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mở lại lần chạy #{run.number}?</AlertDialogTitle>
            <AlertDialogDescription>Bạn sửa được Pass/Fail của từng testcase. Kết luận chuyển về Tạm tính cho tới khi bấm Hoàn tất lại. Mọi thay đổi đều được ghi vào lịch sử chỉnh sửa.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={() => { testStore.reopenRun(run.id, by); toast.success(`Đã mở lại lần chạy #${run.number}.`); }}>Mở lại</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const VERDICT_TEXT = (v?: Verdict) => (v === "pass" ? "Pass" : v === "fail" ? "Fail" : "Chưa xác nhận");
function auditText(run: Run, e: RunAuditEntry) {
  if (e.kind === "reopen") return "mở lại lần chạy";
  if (e.kind === "complete") return `hoàn tất lại, Kết luận ${fmtPct(e.pct)}`;
  const c = run.cases.find(x => x.id === e.caseId);
  return `đổi "${c ? caseSummary(c) : "testcase"}" từ ${VERDICT_TEXT(e.from)} sang ${VERDICT_TEXT(e.to)}`;
}

/** Lịch sử chỉnh sửa sau Hoàn tất (câu 9 - mở lại có ghi lịch sử). */
function AuditLog({ run }: { run: Run }) {
  if (!run.audit?.length) return null;
  return (
    <section aria-label="Lịch sử chỉnh sửa" className="mb-4 rounded-lg border bg-card px-4 py-3">
      <h2 className="mb-2 text-sm font-medium">Lịch sử chỉnh sửa</h2>
      <ol className="space-y-1.5 text-sm">
        {[...run.audit].reverse().map((e, i) => (
          <li key={i} className="flex flex-wrap gap-x-2">
            <span className="tabular-nums text-muted-foreground">{fmtTime(e.at)}</span>
            <span><span className="font-medium">{e.by}</span> {auditText(run, e)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Màn 4 + 5 — một Test Run: tiến trình khi đang chạy, rồi kết quả và xác nhận. */
export default function RunView({ run, readOnly }: { run: Run; readOnly?: boolean }) {
  useTestStore();
  const { go } = useTestNav();
  const live = testStore.run(run.id) ?? run;
  const suite = testStore.suite(live.suiteId);
  const suiteName = suite?.name ?? "Test Suite đã xoá";
  const s = runStats(live);
  const { qc } = useQc();
  return (
    <div data-viewonly-allow className="mx-auto max-w-[960px] px-8 py-6">
      <Crumbs onBack={() => go("runs", { suite: live.suiteId })} items={[
        { label: "Test Suites", onClick: () => go("test-sets") },
        { label: suiteName, onClick: suite ? () => go("test-sets", { item: suite.id }) : undefined },
        { label: `Kết quả ${fmtTime(live.startedAt)}` },
      ]} />
      <div className="mb-4 mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Lần chạy #{live.number}</h1>
        <RunStatusBadge status={live.status} />
        <span className="text-sm text-muted-foreground">{live.by} · {fmtTime(live.startedAt)}</span>
        <div className="ml-auto flex items-center gap-2">
          {live.status === "running" && !readOnly && (
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" title="Chỉ có trong prototype, để xem trạng thái Bị gián đoạn" onClick={() => testStore.interruptRun(live.id)}>
              <Icon icon={WifiDisconnected01Icon} /> Giả lập mất kết nối
            </Button>
          )}
          {live.status === "interrupted" && !readOnly && <Button type="button" onClick={() => { testStore.resumeRun(live.id); toast.success(`Đang chạy tiếp ${s.total - s.done} testcase còn lại.`); }}><Icon icon={PlayIcon} /> Chạy tiếp</Button>}
          {live.status === "pending" && !readOnly && qc && <CompleteButton run={live} />}
          {live.status === "done" && !readOnly && qc && <ReopenButton run={live} />}
        </div>
      </div>
      <RunInfo run={live} />
      {live.status === "interrupted" && (
        <p className="mb-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-[hsl(var(--destructive-soft))] px-3 py-2.5 text-sm">
          <Icon icon={WifiDisconnected01Icon} className="mt-0.5 shrink-0 text-destructive" />
          <span>Lần chạy bị gián đoạn do mất kết nối. Đã giữ {s.done} kết quả. Bấm <span className="font-medium">Chạy tiếp</span> để chạy {s.total - s.done} testcase còn lại.</span>
        </p>
      )}
      {live.status === "done" && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-md bg-muted px-3 py-2.5 text-sm text-muted-foreground">
          <Icon icon={InformationCircleIcon} className="shrink-0" />
          {qc && !readOnly ? "Lần chạy đã hoàn tất, Kết luận đã cố định. Cần sửa Pass/Fail thì bấm Mở lại để sửa." : "Lần chạy đã hoàn tất, Kết luận đã cố định."}
          {suite && !readOnly && <Button type="button" variant="link" className="h-auto p-0" onClick={() => go("test-sets", { item: suite.id })}>Mở Test Suite</Button>}
        </p>
      )}
      {live.status === "pending" && !qc && (
        <p className="mb-4 flex items-start gap-2 rounded-md bg-muted px-3 py-2.5 text-sm text-muted-foreground">
          <Icon icon={LockKeyIcon} className="mt-0.5 shrink-0" />
          Bạn đang xem kết quả. Người có quyền QC kết quả test sẽ xác nhận Pass/Fail và bấm Hoàn tất.
        </p>
      )}
      {live.status === "pending" && qc && wasReopened(live) && (
        <p className="mb-4 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2.5 text-sm">
          <Icon icon={PencilEdit01Icon} className="mt-0.5 shrink-0 text-warning" />
          Lần chạy đang được mở lại để sửa. Thay đổi Pass/Fail được ghi vào lịch sử chỉnh sửa. Bấm Hoàn tất để chốt lại Kết luận.
        </p>
      )}
      <AuditLog run={live} />
      {live.status === "running" || live.status === "interrupted" ? <Progressing run={live} /> : <Results run={live} readOnly={readOnly} />}
    </div>
  );
}
