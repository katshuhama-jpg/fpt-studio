// Bộ đánh giá (EQC) — mẫu cấu hình chấm dùng lại được, thuộc phạm vi (Space), dùng chung cho mọi Test Suite.
// Phase 1 chỉ có chỉ số Accuracy. sessionStorage-backed, không có backend.
import { useSyncExternalStore } from "react";

/** Phương thức chấm: Khớp chính xác (Pass/Fail), So sánh ngữ nghĩa và Rubric (điểm 0–100). */
export type Method = "exact" | "semantic" | "rubric";
export type ConvMethod = Exclude<Method, "exact">;
export const METHOD_LABEL: Record<Method, string> = { exact: "Khớp chính xác", semantic: "So sánh ngữ nghĩa", rubric: "Chấm theo rubric" };
export const METHOD_HINT: Record<Method, string> = {
  exact: "Câu trả lời phải giống hệt đáp án. Trả thẳng Pass/Fail, không dùng AI.",
  semantic: "AI so ý nghĩa với đáp án, cho điểm 0–100.",
  rubric: "AI chấm theo tiêu chí bạn viết, cho điểm 0–100.",
};
export const isScored = (m: Method) => m !== "exact";

export interface EvalTemplate {
  id: string; name: string; description: string;
  version: number; isDefault: boolean;
  /** Chỉ số. Phase 1: chỉ có Accuracy. */
  metrics: ["accuracy"];
  /** Phương thức cấp lượt / Q&A. */
  turnMethod: Method;
  /** Phương thức cấp hội thoại (kịch bản có Kết quả mong đợi). */
  convMethod: ConvMethod;
  /** Điểm tối thiểu để một testcase Pass (phương thức dạng điểm). */
  passScore: number;
  rubric: string;
  /** Ngưỡng đạt (%) của Accuracy để cả Test Run được kết luận Đạt. */
  threshold: number;
  createdBy: string; updatedAt: number;
}
/** Bản lưu cố định trong Test Run (BR-08). */
export type TemplateSnapshot = Pick<EvalTemplate, "id" | "name" | "version" | "turnMethod" | "convMethod" | "passScore" | "rubric" | "threshold">;
export const snapshotOf = (t: EvalTemplate): TemplateSnapshot =>
  ({ id: t.id, name: t.name, version: t.version, turnMethod: t.turnMethod, convMethod: t.convMethod, passScore: t.passScore, rubric: t.rubric, threshold: t.threshold });

export const DEFAULT_ID = "tpl-default";
const DAY = 86_400_000;

function seed(): EvalTemplate[] {
  const now = Date.now();
  return [
    { id: DEFAULT_ID, name: "Mặc định", description: "Bộ có sẵn của Space. Không sửa, không xoá được.", version: 1, isDefault: true, metrics: ["accuracy"],
      turnMethod: "exact", convMethod: "semantic", passScore: 70, rubric: "", threshold: 80, createdBy: "Hệ thống", updatedAt: now - 30 * DAY },
    { id: "tpl-cskh", name: "CSKH chuẩn", description: "Chấm theo ý nghĩa, phù hợp câu trả lời diễn đạt khác đáp án.", version: 3, isDefault: false, metrics: ["accuracy"],
      turnMethod: "semantic", convMethod: "semantic", passScore: 70, rubric: "", threshold: 80, createdBy: "Trần Nam", updatedAt: now - 4 * DAY },
    { id: "tpl-strict", name: "Nghiêm ngặt - Pháp chế", description: "Câu hỏi về phí, lãi suất, điều khoản cần trả lời đúng số liệu.", version: 1, isDefault: false, metrics: ["accuracy"],
      turnMethod: "rubric", convMethod: "rubric", passScore: 85,
      rubric: "Đúng số liệu (phí, lãi suất, hạn mức) như đáp án.\nKhông hứa điều đáp án không nêu.\nGiọng lịch sự, xưng hô anh/chị.", threshold: 95, createdBy: "Linh Phan", updatedAt: now - 1 * DAY },
  ];
}

const KEY = "eval_templates_v1";
function load(): EvalTemplate[] {
  try { const raw = sessionStorage.getItem(KEY); if (raw) return JSON.parse(raw) as EvalTemplate[]; } catch { /* ignore */ }
  return seed();
}
let list: EvalTemplate[] = load();
let version = 0;
const listeners = new Set<() => void>();
function commit(next: EvalTemplate[]) {
  list = next; version++;
  try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export function useTemplateStore() { return useSyncExternalStore(subscribe, () => version, () => version); }

let seq = 0;
const uid = () => `tpl-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export type TemplateDraft = Pick<EvalTemplate, "name" | "description" | "turnMethod" | "convMethod" | "passScore" | "rubric" | "threshold">;
export const emptyDraft = (): TemplateDraft => ({ name: "", description: "", turnMethod: "semantic", convMethod: "semantic", passScore: 70, rubric: "", threshold: 80 });

/** Lỗi theo trường (N-01, N-02, BR-03, BR-06). */
export function draftErrors(d: TemplateDraft, exceptId?: string): Partial<Record<keyof TemplateDraft, string>> {
  const e: Partial<Record<keyof TemplateDraft, string>> = {};
  const REQ = "Vui lòng nhập thông tin này";
  if (!d.name.trim()) e.name = REQ;
  else if (templateStore.nameTaken(d.name, exceptId)) e.name = "Tên bộ đánh giá đã tồn tại";
  // Cấp hội thoại luôn dạng điểm nên pass score luôn cần.
  if ((!Number.isFinite(d.passScore) || d.passScore < 0 || d.passScore > 100 || !Number.isInteger(d.passScore))) e.passScore = "Nhập số nguyên từ 0 đến 100";
  if ((d.turnMethod === "rubric" || d.convMethod === "rubric") && !d.rubric.trim()) e.rubric = REQ;
  if (!Number.isFinite(d.threshold) || d.threshold < 0 || d.threshold > 100 || !Number.isInteger(d.threshold)) e.threshold = "Nhập số nguyên từ 0 đến 100";
  return e;
}

export const templateStore = {
  /** Mặc định luôn ở đầu, còn lại mới cập nhật trước. */
  list(): EvalTemplate[] { return [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || b.updatedAt - a.updatedAt); },
  get(id: string | null | undefined): EvalTemplate | undefined { return id ? list.find(t => t.id === id) : undefined; },
  default(): EvalTemplate { return list.find(t => t.isDefault)!; },
  nameTaken(name: string, exceptId?: string) {
    const n = name.trim().toLowerCase();
    return list.some(t => t.id !== exceptId && t.name.trim().toLowerCase() === n);
  },
  create(d: TemplateDraft, by: string): EvalTemplate {
    const t: EvalTemplate = { ...d, name: d.name.trim(), description: d.description.trim(), id: uid(), version: 1, isDefault: false, metrics: ["accuracy"], createdBy: by, updatedAt: Date.now() };
    commit([...list, t]);
    return t;
  },
  /** Mỗi lần lưu thay đổi, version tăng 1 (BR-07). */
  update(id: string, d: TemplateDraft) {
    commit(list.map(t => (t.id === id && !t.isDefault ? { ...t, ...d, name: d.name.trim(), description: d.description.trim(), version: t.version + 1, updatedAt: Date.now() } : t)));
  },
  remove(id: string) { commit(list.filter(t => t.id !== id || t.isDefault)); },
  _reset() { commit(seed()); },
};

/** "Accuracy · Ngữ nghĩa ≥ 70" — tóm tắt cấu hình cho danh sách / hộp thoại chạy. */
export function methodSummary(t: Pick<EvalTemplate, "turnMethod" | "convMethod" | "passScore">) {
  const turn = t.turnMethod === "exact" ? METHOD_LABEL.exact : `${METHOD_LABEL[t.turnMethod]} ≥ ${t.passScore}`;
  return `Q&A / lượt: ${turn} · Hội thoại: ${METHOD_LABEL[t.convMethod]} ≥ ${t.passScore}`;
}
