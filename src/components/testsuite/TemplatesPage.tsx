import { useState } from "react";
import { toast } from "sonner";
import { Add01Icon, MoreHorizontalIcon, PencilEdit01Icon, Delete02Icon, LockIcon, InformationCircleIcon, LicenseIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSpaceActor } from "@/components/governance/spaceDelete";
import {
  METHOD_HINT, METHOD_LABEL, draftErrors, emptyDraft, templateStore, useTemplateStore,
  type ConvMethod, type EvalTemplate, type Method, type TemplateDraft,
} from "./evalTemplateStore";
import { fmtTime, testStore, useTestStore } from "./testSuiteStore";
import { EmptyBox, Icon } from "./parts";

function MethodPicker<M extends Method>({ name, value, options, onChange }: { name: string; value: M; options: M[]; onChange: (m: M) => void }) {
  return (
    <RadioGroup value={value} onValueChange={v => onChange(v as M)} className="gap-2" aria-label={name}>
      {options.map(m => (
        <label key={m} className="flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
          <RadioGroupItem value={m} className="mt-0.5" />
          <span><span className="block font-medium">{METHOD_LABEL[m]}</span><span className="block text-xs text-muted-foreground">{METHOD_HINT[m]}</span></span>
        </label>
      ))}
    </RadioGroup>
  );
}

const FieldError = ({ msg }: { msg?: string }) => (msg ? <p className="mt-1.5 text-xs text-destructive" role="alert">{msg}</p> : null);

/** Tạo / sửa Bộ đánh giá (4.1 bước 2–5). Phase 1: chỉ số Accuracy chọn sẵn, không bỏ được. */
function TemplateSheet({ tpl, onClose }: { tpl?: EvalTemplate; onClose: () => void }) {
  const actor = useSpaceActor();
  const [d, setD] = useState<TemplateDraft>(tpl ? { name: tpl.name, description: tpl.description, turnMethod: tpl.turnMethod, convMethod: tpl.convMethod, passScore: tpl.passScore, rubric: tpl.rubric, threshold: tpl.threshold } : emptyDraft());
  const [submitted, setSubmitted] = useState(false);
  const errs = draftErrors(d, tpl?.id);
  const e = submitted ? errs : {};
  const set = <K extends keyof TemplateDraft>(k: K, v: TemplateDraft[K]) => setD(x => ({ ...x, [k]: v }));
  const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
  const usesRubric = d.turnMethod === "rubric" || d.convMethod === "rubric";
  const running = tpl ? testStore.anyRunUsing(tpl.id) : false;
  const save = () => {
    setSubmitted(true);
    if (Object.keys(errs).length) return;
    if (tpl) { templateStore.update(tpl.id, d); toast.success(`Đã lưu "${d.name.trim()}" (version ${tpl.version + 1}). Lần chạy sau sẽ dùng cấu hình mới.`); }
    else { templateStore.create(d, actor.name); toast.success(`Đã tạo bộ đánh giá "${d.name.trim()}".`); }
    onClose();
  };
  return (
    <Sheet open onOpenChange={o => { if (!o) onClose(); }}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[560px]">
        <SheetHeader className="space-y-1.5 border-b px-6 pb-4 pt-5 text-left">
          <SheetTitle>{tpl ? "Sửa bộ đánh giá" : "Tạo bộ đánh giá"}</SheetTitle>
          <SheetDescription>{tpl ? `Đang ở version ${tpl.version}. Lưu thay đổi sẽ tạo version ${tpl.version + 1}; các lần chạy trước giữ nguyên cấu hình cũ.` : "Cấu hình cách chấm và ngưỡng đạt, dùng lại cho mọi Test Suite trong Space."}</SheetDescription>
        </SheetHeader>
        <form id="tpl-form" className="flex-1 space-y-5 overflow-y-auto px-6 py-5" onSubmit={ev => { ev.preventDefault(); save(); }}>
          {running && (
            <p className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2.5 text-sm">
              <Icon icon={InformationCircleIcon} className="mt-0.5 shrink-0 text-warning" />
              Có lần chạy đang dùng bộ này. Lần chạy đó vẫn chấm theo cấu hình cũ.
            </p>
          )}
          <div>
            <label htmlFor="tpl-name" className="text-sm font-medium">Tên <span className="text-destructive">*</span></label>
            <Input id="tpl-name" autoFocus value={d.name} maxLength={100} onChange={ev => set("name", ev.target.value)} placeholder="VD: CSKH chuẩn" className="mt-1.5" aria-invalid={!!e.name} />
            <div className="flex justify-between"><FieldError msg={e.name} /><span className="ml-auto mt-1 text-xs text-muted-foreground tabular-nums">{d.name.length}/100</span></div>
          </div>
          <div>
            <label htmlFor="tpl-desc" className="text-sm font-medium">Mô tả</label>
            <Textarea id="tpl-desc" value={d.description} maxLength={500} rows={2} onChange={ev => set("description", ev.target.value)} placeholder="Bộ này dùng cho loại Agent nào, chấm chặt hay nới?" className="mt-1.5" />
            <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">{d.description.length}/500</p>
          </div>

          <section className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Chỉ số: Accuracy</p>
                <p className="text-xs text-muted-foreground">Tỷ lệ testcase Pass của lần chạy. Các chỉ số khác sẽ có ở phase sau.</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"><Icon icon={LockIcon} size={12} />Bắt buộc</span>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Cách chấm Q&A và từng lượt <span className="text-destructive">*</span></p>
              <MethodPicker name="Cách chấm Q&A và từng lượt" value={d.turnMethod} options={["exact", "semantic", "rubric"] as Method[]} onChange={m => set("turnMethod", m)} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Cách chấm cả hội thoại <span className="text-destructive">*</span></p>
              <p className="mb-2 text-xs text-muted-foreground">Áp dụng cho kịch bản có Kết quả mong đợi. Không dùng được Khớp chính xác.</p>
              <MethodPicker name="Cách chấm cả hội thoại" value={d.convMethod} options={["semantic", "rubric"] as ConvMethod[]} onChange={m => set("convMethod", m)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tpl-pass" className="text-sm font-medium">Pass score <span className="text-destructive">*</span></label>
                <Input id="tpl-pass" type="number" inputMode="numeric" min={0} max={100} step={1} value={Number.isNaN(d.passScore) ? "" : d.passScore} onChange={ev => set("passScore", num(ev.target.value))} className="mt-1.5" aria-invalid={!!e.passScore} aria-describedby="tpl-pass-hint" />
                <p id="tpl-pass-hint" className="mt-1 text-xs text-muted-foreground">Điểm tối thiểu (0–100) để một testcase Pass. Ví dụ 70: 70 điểm là Pass, 69 là Fail.</p>
                <FieldError msg={e.passScore} />
              </div>
              <div>
                <label htmlFor="tpl-th" className="text-sm font-medium">Ngưỡng đạt (%) <span className="text-destructive">*</span></label>
                <Input id="tpl-th" type="number" inputMode="numeric" min={0} max={100} step={1} value={Number.isNaN(d.threshold) ? "" : d.threshold} onChange={ev => set("threshold", num(ev.target.value))} className="mt-1.5" aria-invalid={!!e.threshold} aria-describedby="tpl-th-hint" />
                <p id="tpl-th-hint" className="mt-1 text-xs text-muted-foreground">Pass % tối thiểu để cả lần chạy được kết luận Đạt.</p>
                <FieldError msg={e.threshold} />
              </div>
            </div>
            {usesRubric && (
              <div>
                <label htmlFor="tpl-rubric" className="text-sm font-medium">Tiêu chí rubric <span className="text-destructive">*</span></label>
                <Textarea id="tpl-rubric" rows={4} maxLength={2000} value={d.rubric} onChange={ev => set("rubric", ev.target.value)} placeholder={"Mỗi dòng một tiêu chí, ví dụ:\nĐúng số liệu như đáp án.\nKhông hứa điều đáp án không nêu."} className="mt-1.5" aria-invalid={!!e.rubric} />
                <FieldError msg={e.rubric} />
              </div>
            )}
          </section>
        </form>
        <div className="flex items-center justify-end gap-2 border-t px-6 py-3">
          <Button type="button" variant="outline" onClick={onClose}>Huỷ</Button>
          <Button type="submit" form="tpl-form">{tpl ? "Lưu" : "Tạo bộ đánh giá"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Evaluate › Bộ đánh giá — danh sách (4.1 bước 1), Mặc định luôn ở đầu. */
export default function TemplatesPage({ readOnly }: { readOnly?: boolean }) {
  useTemplateStore(); useTestStore();
  const [editing, setEditing] = useState<EvalTemplate | "new" | null>(null);
  const [deleting, setDeleting] = useState<EvalTemplate | null>(null);
  const list = templateStore.list();
  const usedBy = deleting ? testStore.suitesUsing(deleting.id) : 0;
  return (
    <div data-viewonly-allow className="mx-auto max-w-[1100px] px-8 pb-8 pt-5">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Bộ đánh giá</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Cách chấm và ngưỡng đạt dùng khi chạy test. Dùng chung cho mọi Agent trong Space; chọn bộ khi bấm Chạy test.</p>
        </div>
        {!readOnly && <Button type="button" onClick={() => setEditing("new")}><Icon icon={Add01Icon} /> Tạo bộ đánh giá</Button>}
      </div>

      {list.length === 0 ? (
        <EmptyBox icon={LicenseIcon} title="Chưa có bộ đánh giá nào" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left font-medium">Tên</th>
                <th scope="col" className="px-4 py-2.5 text-left font-medium">Chỉ số</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Ngưỡng đạt</th>
                <th scope="col" className="px-4 py-2.5 text-left font-medium">Người tạo</th>
                <th scope="col" className="px-4 py-2.5 text-left font-medium">Cập nhật lúc</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Test Suite đang dùng</th>
                <th scope="col" className="w-12 px-2 py-2.5"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map(t => (
                <tr key={t.id} className={`align-top ${!readOnly && !t.isDefault ? "cursor-pointer hover:bg-muted/30" : ""}`} onClick={e => { if (!readOnly && !t.isDefault && !(e.target as HTMLElement).closest("button")) setEditing(t); }}>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 font-medium">{t.name}{t.isDefault && <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground"><Icon icon={LockIcon} size={12} />Có sẵn</span>}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{t.description || "Chưa có mô tả"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span>Accuracy</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">Q&A / lượt: {METHOD_LABEL[t.turnMethod]}{t.turnMethod !== "exact" ? ` ≥ ${t.passScore}` : ""}</span>
                    <span className="block text-xs text-muted-foreground">Hội thoại: {METHOD_LABEL[t.convMethod]} ≥ {t.passScore}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{t.threshold}%</td>
                  <td className="px-4 py-3 whitespace-nowrap">{t.createdBy}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">{fmtTime(t.updatedAt)}<span className="block text-xs">Version {t.version}</span></td>
                  <td className="px-4 py-3 text-right tabular-nums">{testStore.suitesUsing(t.id)}</td>
                  <td className="px-2 py-3">
                    {!readOnly && !t.isDefault && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Thao tác với ${t.name}`}><Icon icon={MoreHorizontalIcon} /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing(t)}><Icon icon={PencilEdit01Icon} /> Sửa</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(t)}><Icon icon={Delete02Icon} /> Xoá</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <TemplateSheet tpl={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      <AlertDialog open={!!deleting} onOpenChange={o => { if (!o) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá bộ đánh giá "{deleting?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {usedBy
                ? `Bộ đánh giá đang được ${usedBy} Test Suite dùng. Các Test Suite này sẽ chuyển về bộ Mặc định. Tiếp tục?`
                : "Bộ đánh giá chưa được Test Suite nào dùng."}
              {" "}Các lần chạy trước vẫn giữ tên và cấu hình của bộ này.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => {
              if (!deleting) return;
              testStore.releaseTemplate(deleting.id);
              templateStore.remove(deleting.id);
              toast.success(`Đã xoá "${deleting.name}".`);
              setDeleting(null);
            }}>Xoá bộ đánh giá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
