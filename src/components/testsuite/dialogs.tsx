import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useSpaceActor } from "@/components/governance/spaceDelete";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { agentVersions, caseSummary, testStore, type Suite } from "./testSuiteStore";
import { methodSummary, templateStore, useTemplateStore } from "./evalTemplateStore";
import { useTestNav } from "./parts";

/** Create (suite undefined) or rename a Test Suite. */
export function SuiteFormDialog({ agentId, suite, open, onOpenChange, onDone }: {
  agentId: string; suite?: Suite; open: boolean; onOpenChange: (o: boolean) => void; onDone?: (s: Suite) => void;
}) {
  const [name, setName] = useState(suite?.name ?? "");
  const [desc, setDesc] = useState(suite?.description ?? "");
  const [submitted, setSubmitted] = useState(false);
  const err = !name.trim() ? "Vui lòng nhập tên Test Suite." : testStore.nameTaken(agentId, name, suite?.id) ? "Tên Test Suite đã tồn tại." : "";
  const submit = () => {
    setSubmitted(true);
    if (err) return;
    if (suite) {
      testStore.renameSuite(suite.id, name, desc.trim());
      toast.success("Đã đổi tên Test Suite.");
      onDone?.(testStore.suite(suite.id)!);
    } else {
      const s = testStore.createSuite(agentId, name, desc);
      toast.success(`Đã tạo "${s.name}".`);
      onDone?.(s);
    }
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{suite ? "Đổi tên Test Suite" : "Tạo Test Suite"}</DialogTitle>
          <DialogDescription>{suite ? "Cập nhật tên và mô tả của bộ testcase." : "Nhóm các testcase cùng nghiệp vụ để chạy và theo dõi kết quả."}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); submit(); }}>
          <div>
            <label htmlFor="suite-name" className="text-sm font-medium">Tên <span className="text-destructive">*</span></label>
            <Input id="suite-name" autoFocus value={name} maxLength={100} onChange={e => setName(e.target.value)} placeholder="VD: CSKH – Câu hỏi thường gặp" className="mt-1.5" aria-invalid={submitted && !!err} />
            {submitted && err && <p className="mt-1.5 text-xs text-destructive" role="alert">{err}</p>}
          </div>
          <div>
            <label htmlFor="suite-desc" className="text-sm font-medium">Mô tả</label>
            <Textarea id="suite-desc" value={desc} maxLength={300} rows={3} onChange={e => setDesc(e.target.value)} placeholder="Bộ testcase này kiểm tra điều gì?" className="mt-1.5" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit">{suite ? "Lưu" : "Tạo"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Two-step delete: warning, then type the exact name. */
export function DeleteSuiteDialog({ suite, onClose, onDeleted }: { suite: Suite; onClose: () => void; onDeleted?: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState("");
  const runs = testStore.runs(suite.agentId, suite.id).length;
  return (
    <AlertDialog open onOpenChange={o => { if (!o) onClose(); }}>
      <AlertDialogContent>
        {step === 1 ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Xoá Test Suite "{suite.name}"?</AlertDialogTitle>
              <AlertDialogDescription>Thao tác này sẽ xoá vĩnh viễn {suite.cases.length} testcase và toàn bộ lịch sử chạy ({runs} lần chạy). Không thể hoàn tác.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Huỷ</AlertDialogCancel>
              <Button type="button" variant="destructive" onClick={() => setStep(2)}>Tiếp tục</Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
              <AlertDialogDescription>Nhập chính xác tên Test Suite <span className="font-medium text-foreground">{suite.name}</span> để xoá.</AlertDialogDescription>
            </AlertDialogHeader>
            <Input autoFocus value={typed} onChange={e => setTyped(e.target.value)} aria-label="Nhập tên Test Suite để xác nhận" placeholder={suite.name} />
            <AlertDialogFooter>
              <AlertDialogCancel>Huỷ</AlertDialogCancel>
              <Button type="button" variant="destructive" disabled={typed !== suite.name}
                onClick={() => { testStore.deleteSuite(suite.id); toast.success(`Đã xoá "${suite.name}".`); onDeleted?.(); onClose(); }}>Xoá</Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Hộp thoại "Chạy test" (5.1 bước 1): chọn testcase, version Agent và Bộ đánh giá. */
export function RunConfirmDialog({ suite, presetIds, onClose, onStarted }: { suite: Suite; presetIds?: string[]; onClose: () => void; onStarted: (runId: string) => void }) {
  useTemplateStore();
  const actor = useSpaceActor();
  const { go } = useTestNav();
  const [scope, setScope] = useState<"all" | "some">(presetIds?.length && presetIds.length < suite.cases.length ? "some" : "all");
  const [picked, setPicked] = useState<string[]>(presetIds ?? suite.cases.map(c => c.id));
  const versions = agentVersions(suite.agentId);
  const [agentVersion, setAgentVersion] = useState(versions[0].value);
  const [templateId, setTemplateId] = useState(testStore.templateFor(suite.id));
  const [q, setQ] = useState("");
  const tpl = templateStore.get(templateId) ?? templateStore.default();
  const ids = scope === "all" ? suite.cases.map(c => c.id) : picked;
  const shown = suite.cases.filter(c => caseSummary(c).toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: string, on: boolean) => setPicked(p => (on ? [...p, id] : p.filter(x => x !== id)));
  const start = () => {
    const run = testStore.startRun(suite.id, actor.name, { caseIds: ids, agentVersion, templateId });
    if (!run) { toast.error("Chọn ít nhất 1 testcase để chạy."); return; }
    toast.success(`Đã bắt đầu lần chạy #${run.number}. Test Run chạy nền, bạn có thể rời màn hình này.`);
    onStarted(run.id);
    onClose();
  };
  return (
    <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Chạy test</DialogTitle>
          <DialogDescription>Test Suite "{suite.name}" · version {suite.version ?? 1}. Kết quả cần bạn xác nhận sau khi chạy xong.</DialogDescription>
        </DialogHeader>
        <div className="-mx-6 flex-1 space-y-5 overflow-y-auto px-6">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Testcase</legend>
            <RadioGroup value={scope} onValueChange={v => setScope(v as "all" | "some")} className="gap-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm has-[[data-state=checked]]:border-primary">
                <RadioGroupItem value="all" id="run-all" /> Toàn bộ <span className="text-muted-foreground tabular-nums">({suite.cases.length} testcase)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm has-[[data-state=checked]]:border-primary">
                <RadioGroupItem value="some" id="run-some" /> Chọn testcase <span className="text-muted-foreground tabular-nums">{scope === "some" ? `(đã chọn ${picked.length})` : ""}</span>
              </label>
            </RadioGroup>
            {scope === "some" && (
              <div className="mt-2 rounded-md border">
                <div className="flex items-center gap-2 border-b px-3 py-2">
                  <Checkbox checked={picked.length === suite.cases.length ? true : picked.length ? "indeterminate" : false}
                    onCheckedChange={v => setPicked(v ? suite.cases.map(c => c.id) : [])} aria-label="Chọn tất cả testcase" />
                  <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm testcase" aria-label="Tìm testcase" className="h-8 border-0 px-1 shadow-none focus-visible:ring-0" />
                </div>
                <ul className="max-h-48 divide-y overflow-y-auto">
                  {shown.map(c => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/40">
                        <Checkbox checked={picked.includes(c.id)} onCheckedChange={v => toggle(c.id, !!v)} />
                        <span className={`shrink-0 rounded-sm px-1.5 py-0.5 text-xs font-medium ${c.kind === "qna" ? "bg-primary/10 text-primary" : "bg-muted"}`}>{c.kind === "qna" ? "Q&A" : "Kịch bản"}</span>
                        <span className="min-w-0 truncate">{caseSummary(c)}</span>
                      </label>
                    </li>
                  ))}
                  {!shown.length && <li className="px-3 py-4 text-center text-sm text-muted-foreground">Không tìm thấy testcase.</li>}
                </ul>
              </div>
            )}
            {scope === "some" && !picked.length && <p className="mt-1.5 text-xs text-destructive" role="alert">Chọn ít nhất 1 testcase để chạy.</p>}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="run-version" className="text-sm font-medium">Version Agent</label>
              <Select value={agentVersion} onValueChange={setAgentVersion}>
                <SelectTrigger id="run-version" className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>{versions.map(v => <SelectItem key={v.value} value={v.value}>{v.value}{v.hint ? <span className="text-muted-foreground"> · {v.hint}</span> : null}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="run-template" className="text-sm font-medium">Bộ đánh giá</label>
                <button type="button" className="text-xs text-primary hover:underline" onClick={() => { onClose(); go("templates"); }}>Quản lý</button>
              </div>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger id="run-template" className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>{templateStore.list().map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
            <p><span className="font-medium text-foreground">{tpl.name}</span> · version {tpl.version} · Accuracy, ngưỡng đạt <span className="tabular-nums">{tpl.threshold}%</span></p>
            <p className="mt-0.5">{methodSummary(tpl)}</p>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Huỷ</Button>
          <Button type="button" disabled={!ids.length} onClick={start}>Chạy {ids.length} testcase</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
