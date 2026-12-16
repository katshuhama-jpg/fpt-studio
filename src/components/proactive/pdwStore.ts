// Store for "Proactive DW" as its own kind of Digital Worker, always created from a JD.
// Everything here is illustrative sample data: names, accounts, KPI numbers and tasks are invented.
import { useSyncExternalStore } from "react";
import { scrumTasks, suggestTemplates, TEMPLATES, type ProactiveTask, type TemplateId } from "./proactiveStore";

export type JobType = Exclude<TemplateId, "blank">;
export const JOB_TYPES: JobType[] = ["buy", "hr", "mkt", "sm", "cs", "it", "sales"];

export type PdwStatus = "trial" | "official" | "paused";
export const STATUS: Record<PdwStatus, { label: string; chip: string }> = {
  trial: { label: "Thử việc", chip: "chip-warning" },
  official: { label: "Chính thức", chip: "chip-success" },
  paused: { label: "Tạm dừng", chip: "chip-muted" },
};

export type ChatChannel = "teams" | "outlook" | "fptchat";
export const CHAT_LABEL: Record<ChatChannel, string> = { teams: "Teams", outlook: "Outlook", fptchat: "FPT Chat" };
export type ChatAccount = { channel: ChatChannel; address: string; on: boolean };

export type AccountState = "granted" | "pending";
export type WorkAccount = { system: string; account: string; scope: string; state: AccountState };

export type Kpi = { id: string; name: string; target: string; actual: string | null; ok: boolean | null; on: boolean };

export type Pdw = {
  id: string; name: string; title: string; team: string; manager: string; type: JobType; jd: string;
  status: PdwStatus; prev?: PdwStatus; created: string; objective: string;
  chat: ChatAccount[]; accounts: WorkAccount[]; kpis: Kpi[]; coruns: string[]; tasks: ProactiveTask[];
};

/* ---------- JD mẫu và hồ sơ sinh từ JD ---------- */
export const SAMPLE_JD: Record<JobType, string> = {
  buy: "Theo dõi đơn đặt hàng với nhà cung cấp. Nhắc nhà cung cấp xác nhận đơn đúng hạn, đối chiếu thư trả lời với đơn hàng, báo sớm khi hàng có nguy cơ giao trễ. Báo cáo cho Trưởng phòng Mua hàng.",
  hr: "Tiếp nhận hồ sơ ứng viên, đối chiếu với yêu cầu tuyển dụng, nhắc người phỏng vấn phản hồi trong 2 ngày, xếp lịch phỏng vấn và gửi báo cáo tuyển dụng hằng tuần.",
  mkt: "Giữ lịch nội dung cho fanpage, soạn nháp bài đăng theo kế hoạch marketing, theo dõi bình luận và báo ngay khi có phản hồi bất thường.",
  sm: "Hỗ trợ nhóm Scrum: Tóm tắt daily, chuẩn bị sprint review, rà việc chưa cập nhật trên bảng công việc và nhắc người đang giữ việc.",
  cs: "Theo dõi yêu cầu của khách hàng trên các kênh hỗ trợ, trả lời câu hỏi thường gặp, chuyển khiếu nại cho đúng người và nhắc khi yêu cầu sắp quá hạn.",
  it: "Tiếp nhận yêu cầu hỗ trợ IT, phân loại sự cố, hướng dẫn các lỗi thường gặp và nhắc kỹ thuật viên khi ticket sắp quá hạn xử lý.",
  sales: "Theo dõi cơ hội bán hàng trên CRM, nhắc nhân viên kinh doanh liên hệ lại khách hàng, soạn nháp báo giá và báo cáo doanh số hằng tuần.",
};

const TITLE: Record<JobType, string> = {
  buy: "Chuyên viên theo dõi đơn hàng", hr: "Chuyên viên tuyển dụng", mkt: "Chuyên viên nội dung", sm: "Scrum Master",
  cs: "Chuyên viên chăm sóc khách hàng", it: "Chuyên viên hỗ trợ IT", sales: "Trợ lý kinh doanh",
};
const SLUG: Record<JobType, string> = { buy: "muahang", hr: "tuyendung", mkt: "content", sm: "scrum", cs: "cskh", it: "hotro.it", sales: "kinhdoanh" };

const ACCOUNTS: Record<JobType, [string, string][]> = {
  buy: [["ERP", "Xem đơn đặt hàng, cập nhật trạng thái đơn"], ["Hộp thư nhà cung cấp", "Đọc và gửi thư với nhà cung cấp"]],
  hr: [["Hệ thống tuyển dụng", "Xem hồ sơ ứng viên, cập nhật vòng tuyển"], ["Lịch công ty", "Xem lịch trống, tạo lịch phỏng vấn"]],
  mkt: [["Fanpage", "Xem bình luận, lên lịch bài đã duyệt"], ["Kho nội dung", "Đọc và lưu bản nháp"]],
  sm: [["Jira", "Xem và cập nhật việc của nhóm"], ["Confluence", "Đọc tài liệu, đăng báo cáo sprint"]],
  cs: [["Hệ thống ticket", "Xem và trả lời yêu cầu khách hàng"], ["CRM", "Xem thông tin khách hàng"]],
  it: [["Hệ thống ticket IT", "Xem, phân loại và cập nhật ticket"], ["Kho hướng dẫn", "Đọc tài liệu hướng dẫn"]],
  sales: [["CRM", "Xem cơ hội, cập nhật ghi chú"], ["Bảng giá", "Đọc bảng giá để soạn nháp báo giá"]],
};

const KPIS: Record<JobType, [string, string][]> = {
  buy: [["Đơn được nhà cung cấp xác nhận đúng hạn", "≥ 95%"], ["Hàng trễ được báo trước ít nhất 2 ngày", "≥ 90%"], ["Việc DW tự xử lý, không cần người sửa", "≥ 80%"]],
  hr: [["Hồ sơ được phản hồi trong 2 ngày", "≥ 95%"], ["Lịch phỏng vấn xếp xong trong 1 ngày", "≥ 90%"], ["Việc DW tự xử lý, không cần người sửa", "≥ 80%"]],
  mkt: [["Bài đăng đúng lịch nội dung", "≥ 95%"], ["Phản hồi bất thường được báo trong 30 phút", "≥ 90%"], ["Bản nháp được duyệt ngay lần đầu", "≥ 70%"]],
  sm: [["Tóm tắt daily gửi trước 09:30", "≥ 95%"], ["Việc quá 2 ngày chưa cập nhật", "≤ 3 việc"], ["Câu hỏi của DW được trả lời trong ngày", "≥ 85%"]],
  cs: [["Yêu cầu được trả lời lần đầu trong 15 phút", "≥ 90%"], ["Yêu cầu quá hạn xử lý", "≤ 2%"], ["Câu trả lời không cần người sửa", "≥ 85%"]],
  it: [["Ticket được phân loại trong 10 phút", "≥ 95%"], ["Ticket quá hạn xử lý", "≤ 5%"], ["Sự cố thường gặp DW tự hướng dẫn xong", "≥ 60%"]],
  sales: [["Cơ hội được liên hệ lại đúng hẹn", "≥ 90%"], ["Báo cáo doanh số gửi đúng giờ", "≥ 95%"], ["Nháp báo giá được duyệt ngay lần đầu", "≥ 70%"]],
};

const CORUN_HINT: Partial<Record<JobType, string[]>> = { buy: ["qt-procure", "qt-invoice"] };

/** Đoán loại công việc từ JD. Trả về null khi JD không khớp loại nào. */
export function detectType(jd: string): { type: JobType; hits: string[] } | null {
  const best = suggestTemplates(jd, 1)[0];
  return best && best.hits.length ? { type: best.id as JobType, hits: best.hits } : null;
}

export type Draft = Omit<Pdw, "id" | "status" | "created" | "tasks">;
export function draftFromJd(jd: string, type: JobType): Draft {
  const t = TEMPLATES[type];
  return {
    name: t.name, title: TITLE[type], team: t.team, manager: "", type, jd, objective: t.goal,
    chat: (["teams", "outlook", "fptchat"] as ChatChannel[]).map(channel => ({
      channel, address: channel === "fptchat" ? `dw.${SLUG[type]}` : `dw.${SLUG[type]}@congty.vn`, on: channel !== "fptchat",
    })),
    accounts: ACCOUNTS[type].map(([system, scope]) => ({ system, scope, account: `svc-dw-${SLUG[type]}`, state: "pending" as AccountState })),
    kpis: KPIS[type].map(([name, target], i) => ({ id: `k${i}`, name, target, actual: null, ok: null, on: true })),
    coruns: CORUN_HINT[type] ?? [],
  };
}

/* ---------- Store ---------- */
const KEY = "pdw:v2";
function seed(): Pdw[] {
  const sm = draftFromJd(SAMPLE_JD.sm, "sm");
  const buy = draftFromJd(SAMPLE_JD.buy, "buy");
  const smActual: [string, boolean][] = [["97%", true], ["5 việc", false], ["88%", true]];
  return [
    {
      ...sm, id: "scrum-master", name: "Scrum Master DW", team: "Team Phoenix", objective: "Nhóm Phoenix luôn biết việc nào đang vướng và không buổi sprint review nào thiếu chuẩn bị.", manager: "Lan (Delivery Manager)",
      status: "official", created: "02/11/2026", tasks: scrumTasks(),
      accounts: sm.accounts.map(a => ({ ...a, state: "granted" })),
      kpis: sm.kpis.map((k, i) => ({ ...k, actual: smActual[i][0], ok: smActual[i][1] })),
    },
    {
      ...buy, id: "mua-hang", manager: "Dũng (Trưởng phòng Mua hàng)", status: "trial", created: "09/12/2026", tasks: [],
      accounts: buy.accounts.map((a, i) => ({ ...a, state: i === 0 ? "granted" : "pending" })),
    },
  ];
}
function load(): Pdw[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Pdw[];
  } catch { /* ignore */ }
  return seed();
}
let state = load();
const listeners = new Set<() => void>();
function commit(next: Pdw[]) {
  state = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}
const patch = (id: string, fn: (d: Pdw) => Pdw) => commit(state.map(d => (d.id === id ? fn(d) : d)));

export const pdwStore = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  list: () => state,
  create(d: Draft): string {
    const id = `pdw-${Date.now().toString(36)}`;
    commit([...state, { ...d, id, status: "trial", created: "Hôm nay", tasks: [] }]);
    return id;
  },
  togglePause(id: string) {
    patch(id, d => (d.status === "paused" ? { ...d, status: d.prev ?? "trial", prev: undefined } : { ...d, status: "paused", prev: d.status }));
  },
  makeOfficial(id: string) { patch(id, d => ({ ...d, status: "official" })); },
  setChat(id: string, ch: ChatChannel, on: boolean) { patch(id, d => ({ ...d, chat: d.chat.map(c => (c.channel === ch ? { ...c, on } : c)) })); },
  grant(id: string, system: string) { patch(id, d => ({ ...d, accounts: d.accounts.map(a => (a.system === system ? { ...a, state: "granted" } : a)) })); },
  setKpiTarget(id: string, kid: string, target: string) { patch(id, d => ({ ...d, kpis: d.kpis.map(k => (k.id === kid ? { ...k, target } : k)) })); },
  addKpi(id: string, name: string, target: string) {
    patch(id, d => ({ ...d, kpis: [...d.kpis, { id: `k${Date.now().toString(36)}`, name, target, actual: null, ok: null, on: true }] }));
  },
  removeKpi(id: string, kid: string) { patch(id, d => ({ ...d, kpis: d.kpis.filter(k => k.id !== kid) })); },
  setObjective(id: string, objective: string) { patch(id, d => ({ ...d, objective })); },
  setCoruns(id: string, coruns: string[]) { patch(id, d => ({ ...d, coruns })); },
};
export function usePdws() {
  return useSyncExternalStore(pdwStore.subscribe, pdwStore.list, pdwStore.list);
}

/** Những thứ còn thiếu để DW đi làm được. Dùng ở bước xem hồ sơ và ở trang chi tiết. */
export function missingOf(d: Pick<Pdw, "manager" | "chat" | "accounts" | "kpis">): string[] {
  const out: string[] = [];
  if (!d.manager) out.push("Chưa chọn người quản lý");
  if (!d.chat.some(c => c.on)) out.push("Chưa bật tài khoản chat nào");
  const pending = d.accounts.filter(a => a.state === "pending").length;
  if (pending) out.push(`${pending} tài khoản làm việc đang chờ IT cấp`);
  if (!d.kpis.some(k => k.on)) out.push("Chưa có KR");
  return out;
}
