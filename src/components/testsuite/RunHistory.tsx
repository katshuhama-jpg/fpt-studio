import { useState } from "react";
import { Cancel01Icon, Clock01Icon, GitCompareIcon, ArrowUp01Icon, ArrowDown01Icon, Alert02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { caseSummary, caseVerdict, conclusion, fmtPct, fmtTime, runStats, testStore, useTestStore, type Run, type TestCase } from "./testSuiteStore";
import { Crumbs, EmptyBox, Icon, KindChip, ProgressRing, VerdictBadge, useTestNav } from "./parts";
import { ConclusionBadge, RunStatusBadge } from "./RunView";

/** Màn 6 — Lịch sử chạy (agent-wide, filterable by suite). */
export default function RunHistory({ agentId }: { agentId: string }) {
  useTestStore();
  const { go, get } = useTestNav();
  const suiteId = get("suite") ?? "all";
  const suites = testStore.suites(agentId);
  const onlyPending = get("status") === "pending";
  const runs = testStore.runs(agentId, suiteId === "all" ? undefined : suiteId).filter(r => !onlyPending || r.status === "pending");
  const [picked, setPicked] = useState<string[]>([]);
  const pickedSuite = picked[0] ? testStore.run(picked[0])?.suiteId : undefined;
  const pending = runs.filter(r => r.status === "pending").length;
  const toggle = (id: string, on: boolean) => setPicked(p => (on ? [...p, id].slice(-2) : p.filter(x => x !== id)));

  return (
    <div data-viewonly-allow className="mx-auto max-w-[1200px] px-8 py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Lần chạy test</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{pending ? `${pending} lần chạy đang chờ xác nhận. ` : ""}Chọn 2 lần chạy cùng Test Suite để so sánh.</p>
        </div>
        <div className="flex items-center gap-2">
          {onlyPending && <Button type="button" variant="outline" size="sm" className="h-9" onClick={() => go("runs", { suite: suiteId === "all" ? undefined : suiteId })}>Chờ xác nhận <Icon icon={Cancel01Icon} size={14} /></Button>}
          <Select value={suiteId} onValueChange={v => { setPicked([]); go("runs", { suite: v === "all" ? undefined : v, status: onlyPending ? "pending" : undefined }); }}>
            <SelectTrigger className="h-9 w-56" aria-label="Lọc theo Test Suite"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả Test Suite</SelectItem>
              {suites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button type="button" disabled={picked.length !== 2} onClick={() => go("runs", { compare: picked.join(",") })}><Icon icon={GitCompareIcon} /> So sánh{picked.length ? ` (${picked.length}/2)` : ""}</Button>
        </div>
      </div>

      {runs.length === 0 ? (
        <EmptyBox icon={Clock01Icon} title="Chưa có lần chạy nào">
          <p className="mt-1 text-sm text-muted-foreground">Chạy test từ một Test Suite để xem kết quả ở đây.</p>
        </EmptyBox>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[1080px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-10 px-3 py-2.5"><span className="sr-only">Chọn để so sánh</span></th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Lần chạy</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Thời điểm</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Người chạy</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Agent</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Bộ đánh giá</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Tỉ lệ Pass</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Kết luận</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Pass / Fail / Lỗi</th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {runs.map(r => {
                const s = runStats(r);
                const on = picked.includes(r.id);
                const blocked = !on && (picked.length >= 2 || (!!pickedSuite && pickedSuite !== r.suiteId) || r.status === "running" || r.status === "interrupted");
                const live = r.status === "running" || r.status === "interrupted";
                return (
                  <tr key={r.id} data-viewonly-allow className={`cursor-pointer hover:bg-muted/30 ${on ? "bg-primary/5" : ""}`} onClick={e => { if (!(e.target as HTMLElement).closest("button,[role=checkbox]")) go("runs", { item: r.id }); }}>
                    <td className="px-3 py-3">
                      <Checkbox checked={on} disabled={blocked} onCheckedChange={v => toggle(r.id, !!v)} aria-label={`Chọn lần chạy #${r.number} để so sánh`}
                        title={blocked && pickedSuite && pickedSuite !== r.suiteId ? "Chỉ so sánh 2 lần chạy cùng Test Suite." : undefined} />
                    </td>
                    <td className="px-3 py-3"><span className="font-medium">#{r.number}</span> <span className="text-muted-foreground">· {testStore.suite(r.suiteId)?.name}</span><span className="block text-xs text-muted-foreground tabular-nums">Test Suite v{r.suiteVersion}</span></td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground tabular-nums">{fmtTime(r.startedAt)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{r.by}</td>
                    <td className="px-3 py-3 whitespace-nowrap tabular-nums">{r.agentVersion}</td>
                    <td className="px-3 py-3">{r.template.name} <span className="text-xs text-muted-foreground tabular-nums">v{r.template.version}</span></td>
                    <td className="px-3 py-3 text-right">
                      {live ? <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{s.done}/{s.total} đã chạy</span> : (
                        <span className="inline-flex items-center justify-end gap-2"><ProgressRing pct={s.pct ?? 0} size={20} /><span className="tabular-nums">{fmtPct(conclusion(r).pct)}</span></span>
                      )}
                    </td>
                    <td className="px-3 py-3">{live ? <span className="text-xs text-muted-foreground">--</span> : <ConclusionBadge run={r} />}</td>
                    <td className="px-3 py-3 text-right text-xs tabular-nums"><span className="text-success">{s.pass}</span> / <span className="text-destructive">{s.fail}</span> / <span className="text-muted-foreground">{s.error}</span></td>
                    <td className="px-3 py-3"><RunStatusBadge status={r.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Side-by-side comparison of two runs of the same suite (older left). */
export function RunCompare({ a, b }: { a: Run; b: Run }) {
  useTestStore();
  const { go } = useTestNav();
  const [oldR, newR] = a.startedAt <= b.startedAt ? [a, b] : [b, a];
  const map = new Map<string, TestCase>();
  for (const c of [...oldR.cases, ...newR.cases]) map.set(c.id, c);
  const rows = [...map.values()].map(c => {
    const o = caseVerdict(oldR.results[c.id]), n = caseVerdict(newR.results[c.id]);
    const change = o && n && o !== n ? (n === "pass" ? "up" : o === "pass" ? "down" : "other") : null;
    return { c, o, n, change };
  });
  const up = rows.filter(r => r.change === "up").length, down = rows.filter(r => r.change === "down").length;
  const so = runStats(oldR), sn = runStats(newR);
  // BR-26: cảnh báo khi khác version Test Suite hoặc khác Bộ đánh giá / version Bộ đánh giá.
  const differs = oldR.suiteVersion !== newR.suiteVersion || oldR.template.id !== newR.template.id || oldR.template.version !== newR.template.version;
  const side = (r: Run, label: string) => {
    const st = runStats(r);
    return (
      <div className="rounded-lg border p-4">
        <p className="text-xs text-muted-foreground">{label} · #{r.number} · {fmtTime(r.startedAt)}</p>
        <p className="mt-1 flex items-center gap-2 text-2xl font-semibold tabular-nums">{fmtPct(conclusion(r).pct)} <ConclusionBadge run={r} /></p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">Agent</dt><dd className="tabular-nums">{r.agentVersion}</dd>
          <dt className="text-muted-foreground">Test Suite</dt><dd className="tabular-nums">Version {r.suiteVersion}</dd>
          <dt className="text-muted-foreground">Bộ đánh giá</dt><dd>{r.template.name} <span className="text-muted-foreground tabular-nums">v{r.template.version}</span></dd>
          <dt className="text-muted-foreground">Ngưỡng đạt</dt><dd className="tabular-nums">{r.template.threshold}%</dd>
          <dt className="text-muted-foreground">Pass / Fail / Lỗi</dt><dd className="tabular-nums">{st.pass} / {st.fail} / {st.error}</dd>
        </dl>
      </div>
    );
  };
  return (
    <div data-viewonly-allow className="mx-auto max-w-[960px] px-8 py-6">
      <Crumbs onBack={() => go("runs")} items={[{ label: "Lần chạy test", onClick: () => go("runs") }, { label: `So sánh #${oldR.number} và #${newR.number}` }]} />
      <div className="mb-4 mt-4">
        <h1 className="text-xl font-semibold">So sánh 2 lần chạy</h1>
        <p className="text-sm text-muted-foreground">{testStore.suite(newR.suiteId)?.name} · <span className="text-success">{up} cải thiện</span> · <span className="text-destructive">{down} giảm</span></p>
      </div>
      {differs && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2.5 text-sm">
          <Icon icon={Alert02Icon} className="mt-0.5 shrink-0 text-warning" />
          Hai Test Run dùng dữ liệu hoặc cách chấm khác nhau. Hãy cân nhắc khi so sánh kết quả.
        </p>
      )}
      <div className="mb-4 grid gap-3 sm:grid-cols-2">{side(oldR, "Run cũ")}{side(newR, "Run mới")}</div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-left font-medium">Testcase</th>
              <th scope="col" className="w-48 px-4 py-2.5 text-left font-medium">Run cũ · #{oldR.number}<span className="block font-normal tabular-nums">{fmtTime(oldR.startedAt)} · {fmtPct(so.pct)}</span></th>
              <th scope="col" className="w-48 px-4 py-2.5 text-left font-medium">Run mới · #{newR.number}<span className="block font-normal tabular-nums">{fmtTime(newR.startedAt)} · {fmtPct(sn.pct)}</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(({ c, o, n, change }) => (
              <tr key={c.id} className={change === "up" ? "bg-[hsl(var(--success-soft))]" : change === "down" ? "bg-[hsl(var(--destructive-soft))]" : ""}>
                <td className="max-w-0 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <KindChip kind={c.kind} />
                    <span className="truncate" title={caseSummary(c)}>{caseSummary(c)}</span>
                    {change === "up" && <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-success"><Icon icon={ArrowUp01Icon} size={12} />Cải thiện</span>}
                    {change === "down" && <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-destructive"><Icon icon={ArrowDown01Icon} size={12} />Giảm</span>}
                    {change === "other" && <span className="shrink-0 text-xs text-muted-foreground">Thay đổi</span>}
                  </div>
                </td>
                <td className="px-4 py-2.5">{o ? <VerdictBadge v={o} /> : <span className="text-xs text-muted-foreground">Không chạy</span>}</td>
                <td className="px-4 py-2.5">{n ? <VerdictBadge v={n} /> : <span className="text-xs text-muted-foreground">Không chạy</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
