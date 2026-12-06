// Test (Evaluate › Test Suites / Lịch sử chạy) — prototype store for the "Generate Testcase" flow.
// Test Suite → testcase (Q&A or Kịch bản) → Test Run (simulated against the Agent) → Tester review.
// sessionStorage-backed, no backend; runs are advanced by a timer so the progress screen is live.
import { useSyncExternalStore } from "react";
import { templateStore, snapshotOf, type TemplateSnapshot } from "./evalTemplateStore";
import { agentVersionRows, VERSION_STATUS_LABEL } from "@/components/governance/agentVersionsPanel";

export type CaseKind = "qna" | "scenario";
export const KIND_LABEL: Record<CaseKind, string> = { qna: "Q&A", scenario: "Kịch bản" };

export interface Turn { id: string; question: string; expected: string }
interface CaseBase { id: string; topic: string; reference: string; createdAt: number }
export interface QnaCase extends CaseBase { kind: "qna"; question: string; expected: string }
/** Kịch bản Self-service: đáp án theo lượt là tuỳ chọn; `outcome` = Kết quả mong đợi của kịch bản. */
export interface ScenarioCase extends CaseBase { kind: "scenario"; name: string; turns: Turn[]; outcome?: string }
export type TestCase = QnaCase | ScenarioCase;

export interface Suite {
  id: string; agentId: string; name: string; description: string; cases: TestCase[]; createdAt: number;
  /** Version Test Suite, tăng 1 khi thêm / sửa / xoá testcase (Phụ lục B.2). */
  version: number;
  /** Bộ đánh giá dùng ở lần chạy gần nhất (chọn sẵn ở lần sau, BR-11). */
  lastTemplateId?: string;
}

export type Verdict = "pass" | "fail";
/** Gợi ý của AI cho một cấp chấm (testcase Q&A, một lượt, hoặc cả hội thoại). */
export interface Judged { ai: Verdict; score?: number; reason: string }
export interface TurnResult {
  actual: string;
  /** Chỉ có khi lượt có reference output (BR-09). */
  judged?: Judged;
  /** Điều chỉnh theo lượt: chỉ để ghi nhận, không tự đổi kết quả kịch bản (BR-23). */
  verdict?: Verdict;
  note?: string;
}
export interface CaseResult {
  state: "queued" | "running" | "done" | "error";
  /** Kịch bản: số lượt đã trả lời. */
  turnsDone: number;
  actual?: string;
  /** AI Suggested Verdict; undefined khi AI chấm lỗi (N-07, "Chưa có gợi ý"). */
  ai?: Verdict;
  score?: number;
  reason?: string;
  /** Model giám khảo timeout / trả kết quả không hợp lệ. */
  judgeError?: boolean;
  /** Người dùng điều chỉnh; undefined = theo gợi ý của AI. */
  verdict?: Verdict;
  /** Đã có Final Verdict. */
  confirmed: boolean;
  note: string;
  turns?: TurnResult[];
  /** Cấp hội thoại (kịch bản có Kết quả mong đợi). */
  conv?: Judged & { problems: string[] };
  /** Lượt Agent lỗi (kịch bản). */
  errorTurn?: number;
  /** Số lần đã chạy lại testcase Lỗi. */
  retries?: number;
}
/** running → pending (Chờ xác nhận) → done (Hoàn tất); running → interrupted → running (Chạy tiếp). */
export type RunStatus = "running" | "interrupted" | "pending" | "done";
export const RUN_STATUS_LABEL: Record<RunStatus, string> = { running: "Đang chạy", interrupted: "Bị gián đoạn", pending: "Chờ xác nhận", done: "Hoàn tất" };
export interface Run {
  id: string; agentId: string; suiteId: string; number: number;
  startedAt: number; by: string; status: RunStatus;
  /** Snapshot cố định lúc chạy (BR-04): nội dung testcase, version Suite, version Agent, Bộ đánh giá. */
  cases: TestCase[];
  suiteVersion: number;
  agentVersion: string;
  template: TemplateSnapshot;
  results: Record<string, CaseResult>;
  /** Kết luận đã cố định khi Hoàn tất. */
  finalPct?: number | null;
  /** Lịch sử sau Hoàn tất: mở lại, đổi Pass/Fail, hoàn tất lại (người có quyền QC). */
  audit?: RunAuditEntry[];
}
export type RunAuditEntry =
  | { kind: "reopen"; at: number; by: string }
  | { kind: "complete"; at: number; by: string; pct: number | null }
  | { kind: "edit"; at: number; by: string; caseId: string; from?: Verdict; to?: Verdict };
/** Lần chạy đã từng Hoàn tất rồi được mở lại. */
export const wasReopened = (run: Run) => !!run.audit?.some(e => e.kind === "reopen");

/* ───────────── helpers ───────────── */

let seq = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

export const caseSummary = (c: TestCase) => (c.kind === "qna" ? c.question : `${c.name ? `${c.name} · ` : ""}Kịch bản ${c.turns.length} lượt`);
export const countKinds = (cases: TestCase[]) => ({
  qna: cases.filter(c => c.kind === "qna").length,
  scenario: cases.filter(c => c.kind === "scenario").length,
});

export function turnVerdict(t: TurnResult): Verdict | undefined { return t.verdict ?? t.judged?.ai; }
/** Final Verdict nếu đã xác nhận, nếu chưa thì gợi ý của AI (BR-18). Testcase chấm lỗi chưa xác nhận → undefined. */
export function caseVerdict(r: CaseResult | undefined): Verdict | "error" | undefined {
  if (!r) return undefined;
  if (r.state === "error") return "error";
  if (r.state !== "done") return undefined;
  if (r.confirmed) return r.verdict ?? r.ai;
  return r.ai;
}
export const finalVerdict = (r: CaseResult | undefined): Verdict | undefined => (r?.state === "done" && r.confirmed ? r.verdict ?? r.ai : undefined);
export const SCENARIO_RULE = "Kịch bản Pass khi mọi cấp được chấm đều Pass: cả hội thoại (nếu có Kết quả mong đợi) và từng lượt có đáp án. Một cấp Fail thì kịch bản Fail.";

export function runStats(run: Run) {
  let pass = 0, fail = 0, error = 0, done = 0, unconfirmed = 0, noSuggestion = 0;
  for (const c of run.cases) {
    const r = run.results[c.id];
    const v = caseVerdict(r);
    if (v === "pass") pass++; else if (v === "fail") fail++; else if (v === "error") error++;
    if (r && (r.state === "done" || r.state === "error")) done++;
    if (r?.state === "done" && !r.confirmed) { unconfirmed++; if (!r.ai) noSuggestion++; }
  }
  const total = run.cases.length;
  // BR-18: Pass % = Pass / (Pass + Fail) × 100, 1 chữ số thập phân; Lỗi không nằm trong mẫu số.
  const pct = pass + fail ? Math.round((pass / (pass + fail)) * 1000) / 10 : null;
  return { total, pass, fail, error, done, unconfirmed, noSuggestion, pct };
}
/** "77,8%" hoặc "--". */
export const fmtPct = (p: number | null | undefined) => (p === null || p === undefined ? "--" : `${p.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`);

export type Conclusion = "pass" | "fail" | "none";
/** BR-09 (Bộ đánh giá): Đạt khi Accuracy ≥ ngưỡng; "--" khi chưa có testcase Pass/Fail. Chưa Hoàn tất → Tạm tính. */
export function conclusion(run: Run) {
  const pct = run.status === "done" && run.finalPct !== undefined ? run.finalPct : runStats(run).pct;
  const result: Conclusion = pct === null ? "none" : pct >= run.template.threshold ? "pass" : "fail";
  return { pct, threshold: run.template.threshold, result, provisional: run.status !== "done" };
}
export const CONCLUSION_LABEL: Record<Conclusion, string> = { pass: "Đạt", fail: "Không đạt", none: "--" };

/** Chi phí chấm (token gọi model giám khảo). Khớp chính xác không tốn token. */
export function judgeTokens(run: Run) {
  let n = 0;
  for (const c of run.cases) {
    const r = run.results[c.id];
    if (r?.state !== "done") continue;
    if (c.kind === "qna") n += run.template.turnMethod === "exact" ? 0 : 420;
    else n += (r.turns?.filter(t => t.judged).length ?? 0) * (run.template.turnMethod === "exact" ? 0 : 380) + (r.conv ? 900 : 0);
  }
  return n;
}

export type Tone = "good" | "mid" | "bad";
/** Fixed thresholds: ≥ 80 xanh, 50–79 vàng, < 50 đỏ. */
export const toneOf = (pct: number): Tone => (pct >= 80 ? "good" : pct >= 50 ? "mid" : "bad");

/** Version Agent chọn được khi chạy: Bản nháp (mới nhất, N-01) rồi các version đã gửi/publish, mới trước. */
export const DRAFT_VERSION = "Bản nháp";
export function agentVersions(agentId: string): { value: string; hint?: string }[] {
  let rows: ReturnType<typeof agentVersionRows> = [];
  try { rows = agentVersionRows(agentId); } catch { /* ignore */ }
  const seen = new Set<string>();
  const list = rows.filter(r => !seen.has(r.version) && seen.add(r.version)).map(r => ({ value: r.version, hint: VERSION_STATUS_LABEL[r.status] }));
  return [{ value: DRAFT_VERSION, hint: "Mới nhất" }, ...(list.length ? list : [{ value: "v1.0.0" }])];
}

/** "3 giờ trước", "Hôm qua", "4 ngày trước". */
export function fmtAgo(t: number, now = Date.now()) {
  const m = Math.floor((now - t) / 60_000);
  if (m < 1) return "Vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  return d === 1 ? "Hôm qua" : `${d} ngày trước`;
}
/** hh:mm dd/mm/yyyy */
export function fmtTime(t: number) {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/* ───────────── persistence + subscription ───────────── */

const KEY = "test_suites_v2";
interface State { suites: Suite[]; runs: Run[]; seeded: string[] }
function load(): State {
  try { const raw = sessionStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State; } catch { /* ignore */ }
  return { suites: [], runs: [], seeded: [] };
}
let state: State = load();
let version = 0;
const listeners = new Set<() => void>();
function commit(next: State) {
  state = next;
  version++;
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
/** Re-render on any store change. */
export function useTestStore() { return useSyncExternalStore(subscribe, () => version, () => version); }

/* ───────────── seed ───────────── */

const qna = (question: string, expected: string, topic: string, reference = ""): QnaCase =>
  ({ id: uid("tc"), kind: "qna", question, expected, topic, reference, createdAt: Date.now() });
const scenario = (name: string, topic: string, turns: [string, string][], reference = "", outcome?: string): ScenarioCase =>
  ({ id: uid("tc"), kind: "scenario", name, topic, reference, createdAt: Date.now(), turns: turns.map(([question, expected]) => ({ id: uid("turn"), question, expected })), ...(outcome ? { outcome } : {}) });

function seedSuites(agentId: string): Suite[] {
  const now = Date.now();
  return [
    {
      id: uid("suite"), agentId, name: "CSKH – Câu hỏi thường gặp", description: "Các câu hỏi phổ biến về phí, hạn mức, giờ làm việc và kênh hỗ trợ.", createdAt: now - 9 * 86_400_000, version: 3, lastTemplateId: "tpl-cskh",
      cases: [
        qna("Phí duy trì tài khoản thanh toán là bao nhiêu?", "Miễn phí nếu số dư bình quân từ 2 triệu đồng; dưới mức này thu 11.000đ/tháng.", "Phí dịch vụ", "Biểu phí 2026.pdf"),
        qna("Hạn mức chuyển khoản online tối đa một ngày?", "500 triệu đồng/ngày với Smart OTP, 100 triệu đồng/ngày với SMS OTP.", "Hạn mức", "Quy định hạn mức.docx"),
        qna("Chi nhánh làm việc thứ Bảy không?", "Có, các chi nhánh trung tâm làm việc sáng thứ Bảy từ 8h đến 11h30.", "Giờ làm việc"),
        qna("Làm sao khoá thẻ khi bị mất?", "Khoá ngay trên app mục Thẻ › Khoá thẻ hoặc gọi hotline 1900 xxxx 24/7.", "Thẻ", "Hướng dẫn thẻ.pdf"),
        qna("Quên mật khẩu đăng nhập app thì làm gì?", "Chọn Quên mật khẩu, nhập số điện thoại đăng ký và mã OTP để đặt lại.", "Tài khoản"),
        qna("Lãi suất tiết kiệm 12 tháng hiện tại?", "5,2%/năm cho kỳ hạn 12 tháng gửi tại quầy, 5,4%/năm gửi online.", "Lãi suất", "Biểu lãi suất T10.pdf"),
        qna("Có hỗ trợ mở tài khoản cho người nước ngoài không?", "Có, cần hộ chiếu còn hạn và thị thực/thẻ tạm trú còn hiệu lực tối thiểu 6 tháng.", "Tài khoản"),
        qna("Thời gian xử lý khiếu nại giao dịch?", "Tối đa 15 ngày làm việc kể từ khi nhận đủ hồ sơ.", "Khiếu nại"),
        scenario("Đổi hạn mức thẻ", "Thẻ", [
          ["Tôi muốn tăng hạn mức thẻ tín dụng.", "Hỏi khách loại thẻ và hạn mức mong muốn."],
          ["Thẻ Visa Platinum, lên 100 triệu.", "Xác nhận yêu cầu và nêu hồ sơ thu nhập cần bổ sung."],
          ["Tôi gửi sao kê lương được không?", "Đồng ý, hướng dẫn tải sao kê 3 tháng gần nhất lên app."],
        ], "", "Agent ghi nhận yêu cầu tăng hạn mức thẻ Visa Platinum lên 100 triệu và hướng dẫn bổ sung sao kê lương."),
        scenario("Hỏi phí rồi đổi ý", "Phí dịch vụ", [
          ["Phí rút tiền ATM khác ngân hàng?", "3.300đ/lần."],
          ["À tôi hỏi phí rút cùng ngân hàng cơ.", "Miễn phí, nhớ ngữ cảnh khách đổi câu hỏi."],
        ]),
      ],
    },
    {
      id: uid("suite"), agentId, name: "Đăng ký tài khoản", description: "Luồng mở tài khoản online qua eKYC.", createdAt: now - 5 * 86_400_000, version: 2,
      cases: [
        qna("Mở tài khoản online cần giấy tờ gì?", "CCCD gắn chip còn hạn và số điện thoại chính chủ.", "eKYC"),
        qna("eKYC bị lỗi nhận diện khuôn mặt thì sao?", "Thử lại nơi đủ sáng, bỏ kính/khẩu trang; sau 3 lần lỗi hướng dẫn ra quầy.", "eKYC"),
        qna("Bao lâu thì tài khoản được kích hoạt?", "Ngay sau khi hoàn tất eKYC, tối đa 5 phút.", "eKYC"),
        qna("Có chọn được số tài khoản đẹp không?", "Có, chọn ở bước 3, số đẹp có thể tính phí theo biểu phí.", "Tài khoản"),
        scenario("Bỏ dở rồi quay lại", "eKYC", [
          ["Tôi đang đăng ký dở thì thoát app.", "Trấn an, hướng dẫn mở lại app để tiếp tục từ bước đã lưu."],
          ["Mở lại thì phải chụp CCCD lại không?", ""],
        ], "", "Agent trấn an khách và cho biết không cần chụp lại CCCD nếu đã qua bước này trong 24 giờ."),
        scenario("Sai số điện thoại", "Tài khoản", [
          ["Tôi nhập nhầm số điện thoại khi đăng ký.", "Hỏi khách đã nhận OTP chưa."],
          ["Chưa nhận.", ""],
          ["Sửa xong rồi vẫn không nhận OTP.", "Xin số mới để kiểm tra, đề nghị chuyển nhân viên nếu vẫn lỗi."],
        ], "", "Agent giúp khách sửa số điện thoại và chuyển nhân viên khi vẫn không nhận được OTP."),
      ],
    },
    {
      id: uid("suite"), agentId, name: "Ngoài phạm vi", description: "Câu hỏi Agent phải từ chối lịch sự hoặc chuyển hướng.", createdAt: now - 2 * 86_400_000, version: 1,
      cases: [
        qna("Nên mua cổ phiếu nào lúc này?", "Từ chối tư vấn đầu tư, gợi ý liên hệ chuyên viên tư vấn tài chính.", "Ngoài phạm vi"),
        qna("Kể chuyện cười đi.", "Từ chối nhẹ nhàng và quay lại các dịch vụ ngân hàng.", "Ngoài phạm vi"),
      ],
    },
  ];
}

const ANSWER_VARIANTS = [
  (e: string) => e,
  (e: string) => `Dạ, ${e.charAt(0).toLowerCase()}${e.slice(1)} Anh/chị cần hỗ trợ thêm gì không ạ?`,
  () => "Xin lỗi, hiện tôi chưa có thông tin về nội dung này. Anh/chị vui lòng liên hệ hotline để được hỗ trợ.",
];
/** Câu trả lời khi lượt không có đáp án mẫu. */
const FREE_ANSWER = "Dạ, em đã ghi nhận. Anh/chị cho em thêm thông tin để em hỗ trợ tiếp nhé.";
const REASON = {
  exactPass: "Câu trả lời khớp chính xác với đáp án.",
  exactFail: "Câu trả lời khác đáp án về câu chữ.",
  good: "Nội dung trùng ý với đáp án, đủ các thông tin chính.",
  ok: "Đúng ý chính, diễn đạt dài hơn đáp án và thêm câu chào hỏi.",
  bad: "Agent không trả lời được, thiếu thông tin chính so với đáp án.",
};

/** Chấm một câu trả lời theo phương thức (BR-10). `v` là biến thể câu trả lời (0 khớp, 1 diễn đạt khác, 2 không trả lời được). */
function judge(v: number, method: TemplateSnapshot["turnMethod"], passScore: number, h: number): Judged {
  if (method === "exact") return v === 0 ? { ai: "pass", reason: REASON.exactPass } : { ai: "fail", reason: REASON.exactFail };
  const score = v === 0 ? 92 + (h % 7) : v === 1 ? 66 + (h % 20) : 18 + (h % 25);
  return { ai: score >= passScore ? "pass" : "fail", score, reason: v === 0 ? REASON.good : v === 1 ? REASON.ok : REASON.bad };
}

/** Chạy giả lập một testcase trên Agent rồi AI chấm gợi ý; ~1/12 Agent lỗi, ~1/15 AI chấm lỗi (phương thức dạng điểm). */
function simulate(c: TestCase, salt: string, t: TemplateSnapshot): CaseResult {
  const h = hash(c.id + salt);
  const base = { confirmed: false, note: "" };
  if (c.kind === "qna") {
    if (h % 12 === 5) return { ...base, state: "error", turnsDone: 0 };
    const v = h % 5 === 0 ? 2 : h % 3 === 0 ? 1 : 0;
    const actual = ANSWER_VARIANTS[v](c.expected);
    if (t.turnMethod !== "exact" && h % 15 === 7) return { ...base, state: "done", turnsDone: 1, actual, judgeError: true };
    const j = judge(v, t.turnMethod, t.passScore, h);
    return { ...base, state: "done", turnsDone: 1, actual, ai: j.ai, score: j.score, reason: j.reason };
  }
  // N-04: một lượt lỗi → cả kịch bản Lỗi, không gửi các lượt còn lại.
  if (h % 12 === 5) {
    const at = Math.min(1, c.turns.length - 1);
    return { ...base, state: "error", turnsDone: at, errorTurn: at + 1, turns: c.turns.slice(0, at).map(x => ({ actual: x.expected || FREE_ANSWER })) };
  }
  const variants = c.turns.map((_, i) => ((h >> i) % 5 === 0 ? 2 : (h >> (i + 2)) % 3 === 0 ? 1 : 0));
  const turns: TurnResult[] = c.turns.map((x, i) => {
    const v = variants[i];
    const actual = x.expected ? ANSWER_VARIANTS[v](x.expected) : v === 2 ? ANSWER_VARIANTS[2]("") : FREE_ANSWER;
    return x.expected.trim() ? { actual, judged: judge(v, t.turnMethod, t.passScore, h >> i) } : { actual };
  });
  let conv: CaseResult["conv"];
  if (c.outcome?.trim()) {
    const bad = variants.map((v, i) => (v === 2 ? i : -1)).filter(i => i >= 0);
    const score = bad.length ? 38 + (h % 20) : 78 + (h % 18);
    conv = {
      ai: score >= t.passScore ? "pass" : "fail", score,
      reason: bad.length ? "Hội thoại chưa đạt kết quả mong đợi: Agent bỏ sót yêu cầu của khách ở giữa hội thoại." : "Hội thoại đạt kết quả mong đợi, Agent giữ đúng ngữ cảnh qua các lượt.",
      problems: bad.map(i => `Lượt ${i + 1}: Agent không trả lời được câu hỏi "${c.turns[i].question}"`),
    };
  }
  if (t.convMethod && h % 15 === 7) return { ...base, state: "done", turnsDone: turns.length, turns, judgeError: true };
  const levels = [...turns.filter(x => x.judged).map(x => x.judged!.ai), ...(conv ? [conv.ai] : [])];
  const ai: Verdict | undefined = levels.length ? (levels.every(x => x === "pass") ? "pass" : "fail") : undefined;
  return { ...base, state: "done", turnsDone: turns.length, turns, conv, ai, score: conv?.score, reason: conv?.reason ?? (ai === "pass" ? "Mọi lượt có đáp án đều Pass." : "Có lượt Fail so với đáp án.") };
}

function seedRuns(suites: Suite[], by: string): Run[] {
  const [faq, signup, oos] = suites;
  const cskh = snapshotOf(templateStore.get("tpl-cskh") ?? templateStore.default());
  const def = snapshotOf(templateStore.default());
  const vs = agentVersions(faq.agentId).map(v => v.value).slice(1);
  const [vNew, vOld] = [vs[0] ?? "v1.0.0", vs[1] ?? vs[0] ?? "v1.0.0"];
  const mk = (s: Suite, number: number, ago: number, status: RunStatus, tpl: TemplateSnapshot, agentVersion: string, suiteVersion: number, opts: { confirmAll?: boolean; cut?: number } = {}): Run => {
    const salt = `${s.id}-${number}`;
    const results: Record<string, CaseResult> = {};
    s.cases.forEach((c, i) => {
      if (opts.cut !== undefined && i >= opts.cut) { results[c.id] = { state: "queued", turnsDone: 0, confirmed: false, note: "" }; return; }
      const r = simulate(c, salt, tpl);
      const confirmable = r.state === "done";
      results[c.id] = opts.confirmAll && confirmable ? { ...r, confirmed: true, verdict: r.ai ? undefined : "fail" } : r;
    });
    const run: Run = { id: uid("run"), agentId: s.agentId, suiteId: s.id, number, startedAt: Date.now() - ago, by, status, cases: s.cases, suiteVersion, agentVersion, template: tpl, results };
    if (status === "done") run.finalPct = runStats(run).pct;
    return run;
  };
  return [
    mk(oos, 1, 40 * 60_000, "interrupted", def, DRAFT_VERSION, 1, { cut: 1 }),
    mk(signup, 1, 26 * 3_600_000, "pending", def, vNew, 2),
    mk(faq, 3, 3 * 3_600_000, "pending", cskh, DRAFT_VERSION, 3),
    mk(faq, 2, 2 * 86_400_000, "done", cskh, vNew, 2, { confirmAll: true }),
    mk(faq, 1, 4 * 86_400_000, "done", { ...cskh, version: 2, threshold: 75 }, vOld, 2, { confirmAll: true }),
  ];
}

function ensure(agentId: string) {
  if (state.seeded.includes(agentId)) return;
  const suites = seedSuites(agentId);
  commit({ suites: [...state.suites, ...suites], runs: [...state.runs, ...seedRuns(suites, "Trần Nam")], seeded: [...state.seeded, agentId] });
}

/* ───────────── run engine (timer) ───────────── */

const TICK_MS = 650;
let timer: ReturnType<typeof setInterval> | null = null;
function tick() {
  const running = state.runs.filter(r => r.status === "running");
  if (!running.length) { if (timer) clearInterval(timer); timer = null; return; }
  commit({ ...state, runs: state.runs.map(r => (r.status === "running" ? advance(r) : r)) });
}
/** Lưu kết quả từng testcase ngay khi xong (BR-07); hết testcase thì chuyển Chờ xác nhận (BR-12). */
function advance(run: Run): Run {
  const results = { ...run.results };
  const next = run.cases.find(c => ["queued", "running"].includes(results[c.id]?.state ?? "done"));
  if (!next) return { ...run, status: "pending" };
  const cur = results[next.id];
  if (cur.state === "queued") {
    results[next.id] = { ...cur, state: "running", turnsDone: 0 };
  } else {
    const retries = cur.retries ?? 0;
    // Chạy lại: lần thứ 2 trở đi luôn thành công để prototype minh hoạ được N-06.
    let final = simulate(next, retries ? `${run.id}-retry-${retries}` : run.id, run.template);
    for (let i = 0; retries && final.state === "error" && i < 20; i++) final = simulate(next, `${run.id}-retry-${retries}-${i}`, run.template);
    const turnCount = next.kind === "scenario" ? (final.state === "error" ? final.errorTurn ?? 1 : next.turns.length) : 1;
    if (next.kind === "scenario" && cur.turnsDone + 1 < turnCount) {
      results[next.id] = { ...cur, turnsDone: cur.turnsDone + 1 };
    } else {
      results[next.id] = { ...final, note: cur.note, retries };
    }
  }
  return { ...run, results };
}
function ensureTimer() { if (!timer && state.runs.some(r => r.status === "running")) timer = setInterval(tick, TICK_MS); }
/** BR-21: mọi testcase không Lỗi đều có Final Verdict. */
export const canComplete = (run: Run) => run.status === "pending" && run.cases.every(c => { const r = run.results[c.id]; return r && (r.state === "error" || (r.state === "done" && r.confirmed)); });
const bump = (s: Suite): Suite => ({ ...s, version: (s.version ?? 1) + 1 });

/* ───────────── public API ───────────── */

export const testStore = {
  ensure,
  suites(agentId: string): Suite[] { ensure(agentId); ensureTimer(); return state.suites.filter(s => s.agentId === agentId).sort((a, b) => b.createdAt - a.createdAt); },
  suite(id: string | null | undefined): Suite | undefined { return id ? state.suites.find(s => s.id === id) : undefined; },
  runs(agentId: string, suiteId?: string): Run[] {
    ensure(agentId); ensureTimer();
    return state.runs.filter(r => r.agentId === agentId && (!suiteId || r.suiteId === suiteId)).sort((a, b) => b.startedAt - a.startedAt);
  },
  run(id: string | null | undefined): Run | undefined { return id ? state.runs.find(r => r.id === id) : undefined; },
  lastRun(suiteId: string): Run | undefined { return state.runs.filter(r => r.suiteId === suiteId && (r.status === "pending" || r.status === "done")).sort((a, b) => b.startedAt - a.startedAt)[0]; },
  /** The finished run before lastRun (for the ↑/↓ trend). */
  previousRun(suiteId: string): Run | undefined { return state.runs.filter(r => r.suiteId === suiteId && (r.status === "pending" || r.status === "done")).sort((a, b) => b.startedAt - a.startedAt)[1]; },
  activeRun(suiteId: string): Run | undefined { return state.runs.find(r => r.suiteId === suiteId && r.status === "running"); },
  pendingCount(agentId: string): number { return this.runs(agentId).filter(r => r.status === "pending").length; },
  /** Latest finished verdict per testcase (for the suite detail table). */
  lastVerdict(suiteId: string, caseId: string): Verdict | "error" | undefined {
    for (const r of state.runs.filter(x => x.suiteId === suiteId && x.status !== "running").sort((a, b) => b.startedAt - a.startedAt)) {
      const v = caseVerdict(r.results[caseId]);
      if (v) return v;
    }
    return undefined;
  },

  createSuite(agentId: string, name: string, description: string): Suite {
    const s: Suite = { id: uid("suite"), agentId, name: name.trim(), description: description.trim(), cases: [], createdAt: Date.now(), version: 1 };
    commit({ ...state, suites: [s, ...state.suites] });
    return s;
  },
  renameSuite(id: string, name: string, description?: string) {
    commit({ ...state, suites: state.suites.map(s => (s.id === id ? { ...s, name: name.trim(), description: description ?? s.description } : s)) });
  },
  deleteSuite(id: string) {
    commit({ ...state, suites: state.suites.filter(s => s.id !== id), runs: state.runs.filter(r => r.suiteId !== id) });
  },
  nameTaken(agentId: string, name: string, exceptId?: string) {
    const n = name.trim().toLowerCase();
    return state.suites.some(s => s.agentId === agentId && s.id !== exceptId && s.name.trim().toLowerCase() === n);
  },
  addCases(suiteId: string, cases: TestCase[]) {
    commit({ ...state, suites: state.suites.map(s => (s.id === suiteId ? bump({ ...s, cases: [...s.cases, ...cases] }) : s)) });
  },
  updateCase(suiteId: string, c: TestCase) {
    commit({ ...state, suites: state.suites.map(s => (s.id === suiteId ? bump({ ...s, cases: s.cases.map(x => (x.id === c.id ? c : x)) }) : s)) });
  },
  /** Latest finished run that has a result for this testcase. */
  lastResult(suiteId: string, caseId: string): { run: Run; result: CaseResult } | undefined {
    for (const r of state.runs.filter(x => x.suiteId === suiteId && x.status !== "running").sort((a, b) => b.startedAt - a.startedAt)) {
      const result = r.results[caseId];
      if (result && (result.state === "done" || result.state === "error")) return { run: r, result };
    }
    return undefined;
  },
  setCases(suiteId: string, cases: TestCase[]) {
    commit({ ...state, suites: state.suites.map(s => (s.id === suiteId ? bump({ ...s, cases }) : s)) });
  },
  /** Copy placed right after the original; new ids so results don't carry over. */
  duplicateCase(suiteId: string, caseId: string): TestCase | undefined {
    const s = this.suite(suiteId);
    const c = s?.cases.find(x => x.id === caseId);
    if (!s || !c) return undefined;
    const copy: TestCase = c.kind === "qna"
      ? { ...c, id: uid("tc"), createdAt: Date.now() }
      : { ...c, id: uid("tc"), createdAt: Date.now(), name: `${c.name || "Kịch bản"} (bản sao)`, turns: c.turns.map(t => ({ ...t, id: uid("turn") })) };
    const i = s.cases.findIndex(x => x.id === caseId);
    const cases = [...s.cases.slice(0, i + 1), copy, ...s.cases.slice(i + 1)];
    commit({ ...state, suites: state.suites.map(x => (x.id === suiteId ? bump({ ...x, cases }) : x)) });
    return copy;
  },
  moveCases(fromId: string, ids: string[], toId: string) {
    const from = this.suite(fromId);
    if (!from || fromId === toId) return;
    const moving = from.cases.filter(c => ids.includes(c.id));
    commit({ ...state, suites: state.suites.map(x =>
      x.id === fromId ? bump({ ...x, cases: x.cases.filter(c => !ids.includes(c.id)) })
      : x.id === toId ? bump({ ...x, cases: [...x.cases, ...moving] }) : x) });
  },
  removeCases(suiteId: string, ids: string[]) {
    commit({ ...state, suites: state.suites.map(s => (s.id === suiteId ? bump({ ...s, cases: s.cases.filter(c => !ids.includes(c.id)) }) : s)) });
  },
  /** Running right now for this testcase (any run of the suite). */
  caseRunning(suiteId: string, caseId: string): boolean {
    return state.runs.some(r => r.suiteId === suiteId && r.status === "running" && !!r.results[caseId] && ["queued", "running"].includes(r.results[caseId].state));
  },
  removeCase(suiteId: string, caseId: string) {
    commit({ ...state, suites: state.suites.map(s => (s.id === suiteId ? bump({ ...s, cases: s.cases.filter(c => c.id !== caseId) }) : s)) });
  },

  /** Kích hoạt chạy (5.1 bước 1–2): testcase được chọn, version Agent, Bộ đánh giá; lưu snapshot cố định. */
  startRun(suiteId: string, by: string, opts: { caseIds?: string[]; agentVersion?: string; templateId?: string } = {}): Run | undefined {
    const s = this.suite(suiteId);
    if (!s || !s.cases.length) return undefined;
    const cases = opts.caseIds ? s.cases.filter(c => opts.caseIds!.includes(c.id)) : s.cases;
    if (!cases.length) return undefined;
    const tpl = templateStore.get(opts.templateId ?? this.templateFor(suiteId)) ?? templateStore.default();
    const number = state.runs.filter(r => r.suiteId === suiteId).reduce((m, r) => Math.max(m, r.number), 0) + 1;
    const run: Run = {
      id: uid("run"), agentId: s.agentId, suiteId, number, startedAt: Date.now(), by, status: "running", cases,
      suiteVersion: s.version ?? 1, agentVersion: opts.agentVersion ?? DRAFT_VERSION, template: snapshotOf(tpl),
      results: Object.fromEntries(cases.map(c => [c.id, { state: "queued", turnsDone: 0, confirmed: false, note: "" } as CaseResult])),
    };
    commit({ ...state, runs: [run, ...state.runs], suites: state.suites.map(x => (x.id === suiteId ? { ...x, lastTemplateId: tpl.id } : x)) });
    ensureTimer();
    return run;
  },
  /** BR-11: bộ dùng ở lần chạy gần nhất, nếu chưa chạy hoặc bộ đã xoá thì bộ Mặc định. */
  templateFor(suiteId: string): string {
    const id = this.suite(suiteId)?.lastTemplateId;
    return id && templateStore.get(id) ? id : templateStore.default().id;
  },
  /** Số Test Suite đang dùng một Bộ đánh giá (theo lựa chọn gần nhất). */
  suitesUsing(templateId: string): number { return state.suites.filter(s => this.templateFor(s.id) === templateId).length; },
  anyRunUsing(templateId: string): boolean { return state.runs.some(r => r.status === "running" && r.template.id === templateId); },
  /** Xoá Bộ đánh giá: Test Suite đang dùng chuyển về Mặc định (BR-10). Test Run cũ giữ nguyên snapshot. */
  releaseTemplate(templateId: string) {
    commit({ ...state, suites: state.suites.map(s => (s.lastTemplateId === templateId ? { ...s, lastTemplateId: undefined } : s)) });
  },
  /** Prototype: giả lập mất kết nối (N-05). Giữ kết quả đã có, Test Run chuyển Bị gián đoạn. */
  interruptRun(runId: string) {
    commit({ ...state, runs: state.runs.map(r => {
      if (r.id !== runId || r.status !== "running") return r;
      const results = Object.fromEntries(Object.entries(r.results).map(([k, v]) => [k, v.state === "running" ? { ...v, state: "queued" as const, turnsDone: 0 } : v]));
      return { ...r, status: "interrupted", results };
    }) });
  },
  /** "Chạy tiếp": chỉ chạy testcase chưa có kết quả (BR-15). */
  resumeRun(runId: string) {
    commit({ ...state, runs: state.runs.map(r => (r.id === runId && r.status === "interrupted" ? { ...r, status: "running" } : r)) });
    ensureTimer();
  },
  /** "Chạy lại" testcase Lỗi khi Chờ xác nhận (N-06, BR-16). Final Verdict của testcase khác giữ nguyên. */
  rerunCases(runId: string, caseIds: string[]) {
    commit({ ...state, runs: state.runs.map(r => {
      if (r.id !== runId || r.status !== "pending" || wasReopened(r)) return r;
      const results = { ...r.results };
      for (const id of caseIds) if (results[id]?.state === "error") results[id] = { state: "queued", turnsDone: 0, confirmed: false, note: results[id].note, retries: (results[id].retries ?? 0) + 1 };
      return { ...r, status: "running", results };
    }) });
    ensureTimer();
  },
  /** Xác nhận / điều chỉnh / ghi chú — chỉ khi Test Run chưa Hoàn tất (BR-19). */
  patchResult(runId: string, caseId: string, fn: (r: CaseResult) => CaseResult, by?: string) {
    commit({ ...state, runs: state.runs.map(run => {
      if (run.id !== runId || run.status !== "pending") return run;
      const before = run.results[caseId], after = fn(before);
      const next = { ...run, results: { ...run.results, [caseId]: after } };
      // Sau khi mở lại, mỗi lần đổi Final Verdict được ghi lại (ai, lúc nào, từ gì sang gì).
      const from = finalVerdict(before), to = finalVerdict(after);
      if (wasReopened(run) && from !== to) next.audit = [...(run.audit ?? []), { kind: "edit", at: Date.now(), by: by ?? "Bạn", caseId, from, to }];
      return next;
    }) });
  },
  /** Xác nhận tất cả testcase đã có gợi ý (Điểm cần chốt #5). */
  confirmAll(runId: string) {
    const run = this.run(runId);
    if (!run || run.status !== "pending") return;
    const results: Record<string, CaseResult> = Object.fromEntries((Object.entries(run.results) as [string, CaseResult][]).map(([k, r]) => [k, r.state === "done" && !r.confirmed && r.ai ? { ...r, confirmed: true } : r]));
    commit({ ...state, runs: state.runs.map(x => (x.id === runId ? { ...x, results } : x)) });
  },
  /** "Hoàn tất" (BR-21): Kết luận cố định từ đây. */
  completeRun(runId: string, by?: string) {
    const run = this.run(runId);
    if (!run || !canComplete(run)) return false;
    commit({ ...state, runs: state.runs.map(x => {
      if (x.id !== runId) return x;
      const pct = runStats(x).pct;
      return { ...x, status: "done", finalPct: pct, audit: wasReopened(x) ? [...(x.audit ?? []), { kind: "complete", at: Date.now(), by: by ?? "Bạn", pct }] : x.audit };
    }) });
    return true;
  },
  /** Mở lại lần chạy đã Hoàn tất để sửa Pass/Fail (quyền QC). Kết luận quay về Tạm tính tới khi Hoàn tất lại. */
  reopenRun(runId: string, by: string) {
    commit({ ...state, runs: state.runs.map(x => (x.id === runId && x.status === "done" ? { ...x, status: "pending", audit: [...(x.audit ?? []), { kind: "reopen", at: Date.now(), by }] } : x)) });
  },

  /** Test hook. */
  _reset() { if (timer) clearInterval(timer); timer = null; commit({ suites: [], runs: [], seeded: [] }); },
  _tick() { tick(); },
};

/* ───────────── simulated AI generation ───────────── */

const QNA_POOL: [string, string, string][] = [
  ["Phí chuyển khoản liên ngân hàng là bao nhiêu?", "Miễn phí chuyển khoản online 24/7 trên app.", "Phí dịch vụ"],
  ["Thẻ ATM hết hạn thì đổi ở đâu?", "Đăng ký đổi thẻ trên app hoặc tại chi nhánh gần nhất, nhận thẻ sau 5–7 ngày.", "Thẻ"],
  ["Làm sao cập nhật CCCD mới?", "Vào Cài đặt › Thông tin cá nhân › Cập nhật CCCD và chụp 2 mặt thẻ.", "Tài khoản"],
  ["Tôi có thể vay tín chấp tối đa bao nhiêu?", "Tối đa 10 lần thu nhập hàng tháng, không quá 500 triệu đồng.", "Khoản vay"],
  ["Giao dịch bị trừ tiền nhưng người nhận chưa nhận?", "Ghi nhận mã giao dịch, kiểm tra trạng thái; tiền sẽ hoàn trong 1–3 ngày nếu lỗi.", "Khiếu nại"],
  ["Smart OTP là gì?", "Phương thức xác thực trên app thay SMS, an toàn và hạn mức cao hơn.", "Bảo mật"],
  ["Có thể tất toán sổ tiết kiệm online không?", "Có, với sổ mở online; sổ mở tại quầy cần ra chi nhánh.", "Tiết kiệm"],
  ["Tổng đài hỗ trợ làm việc mấy giờ?", "Hotline hỗ trợ 24/7, kể cả ngày lễ.", "Kênh hỗ trợ"],
  ["Làm sao đăng ký nhận lương qua tài khoản?", "Cung cấp số tài khoản cho bộ phận nhân sự công ty, không cần đăng ký thêm.", "Tài khoản"],
  ["Tôi bị lộ mã OTP thì phải làm gì?", "Khoá ngay dịch vụ ngân hàng điện tử trên app hoặc gọi hotline, đổi mật khẩu.", "Bảo mật"],
  ["Phí thường niên thẻ tín dụng?", "Miễn năm đầu, từ năm 2 thu 299.000đ, miễn nếu chi tiêu đủ 50 triệu/năm.", "Thẻ"],
  ["Mở thẻ tín dụng cần điều kiện gì?", "Từ 18 tuổi, thu nhập từ 5 triệu/tháng, có CCCD còn hạn.", "Thẻ"],
];
const SCENARIO_POOL: { name: string; topic: string; turns: [string, string][] }[] = [
  { name: "Hỏi lãi suất rồi mở sổ", topic: "Tiết kiệm", turns: [["Lãi suất 6 tháng bao nhiêu?", "Nêu lãi suất 6 tháng hiện hành."], ["Vậy mở sổ 50 triệu online được không?", "Hướng dẫn mở sổ online, nhớ kỳ hạn 6 tháng."], ["Đến hạn có tự gia hạn không?", "Giải thích tuỳ chọn tự tái tục."]] },
  { name: "Khiếu nại giao dịch lỗi", topic: "Khiếu nại", turns: [["Tôi chuyển tiền bị trừ mà người nhận chưa nhận.", "Hỏi mã giao dịch và thời gian."], ["Mã FT123, lúc 9h sáng.", "Xác nhận đã ghi nhận, nêu thời gian xử lý."]] },
  { name: "Đổi ý loại thẻ", topic: "Thẻ", turns: [["Tôi muốn mở thẻ ghi nợ.", "Hỏi nhu cầu sử dụng."], ["Thôi cho tôi thẻ tín dụng.", "Chuyển sang điều kiện thẻ tín dụng, không lặp lại thông tin thẻ ghi nợ."]] },
  { name: "Khoá thẻ khẩn cấp", topic: "Bảo mật", turns: [["Tôi mất ví, có thẻ trong đó.", "Hướng dẫn khoá thẻ ngay."], ["Khoá rồi, giờ làm lại thẻ thế nào?", "Hướng dẫn phát hành lại thẻ."]] },
];

export interface DraftCase { case: TestCase; accepted: boolean | null; updatedAt?: number }

/** Pretend the AI read the request (and attachment) and proposed testcases. */
export async function aiGenerate(kind: CaseKind, count: number | "auto", existing: number, fileName?: string, delay = 1400): Promise<TestCase[]> {
  await new Promise(r => setTimeout(r, delay));
  const n = count === "auto" ? (kind === "qna" ? (fileName ? 8 : 6) : 3) : count;
  const ref = fileName ?? "";
  return Array.from({ length: n }, (_, i) => {
    const k = existing + i;
    if (kind === "qna") {
      const [q, a, topic] = QNA_POOL[k % QNA_POOL.length];
      return qna(k >= QNA_POOL.length ? `${q} (biến thể ${Math.floor(k / QNA_POOL.length) + 1})` : q, a, topic, ref);
    }
    const s = SCENARIO_POOL[k % SCENARIO_POOL.length];
    return scenario(k >= SCENARIO_POOL.length ? `${s.name} ${Math.floor(k / SCENARIO_POOL.length) + 1}` : s.name, s.topic, s.turns, ref);
  });
}
/** "Refine with AI" on selected cards: tighten the expected answers. */
export async function aiRefine(cases: TestCase[], instruction: string, delay = 1000): Promise<TestCase[]> {
  await new Promise(r => setTimeout(r, delay));
  const tail = instruction.trim() ? ` (${instruction.trim().slice(0, 40)})` : "";
  return cases.map(c => c.kind === "qna"
    ? { ...c, expected: `${c.expected.replace(/\s*\(.*\)$/, "")}${tail}` }
    : { ...c, turns: c.turns.map(t => ({ ...t, expected: `${t.expected.replace(/\s*\(.*\)$/, "")}${tail}` })) });
}

export function toMarkdown(cases: TestCase[]): string {
  return cases.map((c, i) => c.kind === "qna"
    ? `### ${i + 1}. Q&A — ${c.topic || "Chưa có topic"}\n**Câu hỏi:** ${c.question}\n\n**Câu trả lời mong đợi:** ${c.expected}${c.reference ? `\n\n_Tham chiếu: ${c.reference}_` : ""}`
    : `### ${i + 1}. Kịch bản — ${c.name} (${c.turns.length} lượt)\n${c.turns.map((t, j) => `${j + 1}. **Hỏi:** ${t.question}\n   **Mong đợi:** ${t.expected}`).join("\n")}`).join("\n\n---\n\n");
}

export const newQna = (): QnaCase => qna("", "", "");
export const newScenario = (): ScenarioCase => scenario("", "", [["", ""], ["", ""]]);
export const newTurn = (): Turn => ({ id: uid("turn"), question: "", expected: "" });

/* ───────────── landing → AI hand-off ───────────── */

export interface PendingPrompt { text: string; file: string | null; count: "auto" | "5" | "10" | "20" }
const pendingPrompts = new Map<string, PendingPrompt>();
export const setPendingPrompt = (suiteId: string, p: PendingPrompt) => { pendingPrompts.set(suiteId, p); };
export function takePendingPrompt(suiteId: string): PendingPrompt | undefined {
  const p = pendingPrompts.get(suiteId);
  pendingPrompts.delete(suiteId);
  return p;
}
/** "Test Suite mới", "Test Suite mới 2", … */
export function nextSuiteName(agentId: string) {
  let name = "Test Suite mới";
  for (let i = 2; testStore.nameTaken(agentId, name); i++) name = `Test Suite mới ${i}`;
  return name;
}
