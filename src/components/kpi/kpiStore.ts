// KPI của Nhân sự số (Tyler 13/11): mục tiêu công việc dùng để đánh giá theo kỳ và quyết định
// mức tự chủ theo loại việc (CASAN Vol III - 2.3, Ch.10, Ch.15). Insights là góc kỹ thuật,
// KPI là góc quản lý: mục tiêu đặt trước, kỳ đánh giá, người chịu trách nhiệm, quyết định.
// Prototype-only: localStorage, số liệu kỳ là dữ liệu mẫu.
import { useSyncExternalStore } from "react";
import { getAgent } from "@/components/configure/agentStore";
import { identityStore } from "@/components/identity/identityStore";
import { collectMembers, orgTree } from "@/pages/organization/orgData";

export type KpiGroup = "Kết quả" | "Chất lượng" | "Tự chủ" | "Tuân thủ" | "Chi phí" | "Giá trị";
/** Đo được không - thứ khiến đề xuất của AI thực tế: không hứa đo những gì chưa có dữ liệu. */
export type KpiSource = "auto" | "input" | "connect";
export type BaselineMode = "auto" | "manual" | "none";

export interface Kpi {
  id: string;
  group: KpiGroup;
  name: string;
  how: string;
  why: string;
  numerator: string;
  denominator: string;
  higherIsBetter: boolean;
  target: string;
  min: string;
  source: KpiSource;
  /** Lỗi nghiêm trọng = 0 lấy từ Guardrail: bắt buộc, không sửa mục tiêu, không bỏ được. */
  locked?: boolean;
  hint: string;
  baseline: BaselineMode;
  baselineValue?: string;
  /** Số ước tính (giờ công, tiền tiết kiệm): luôn gắn nhãn "Ước tính" cho tới khi chứng minh được (CASAN 14.6). */
  estimate?: boolean;
}

export interface KpiConfig {
  owner: string;
  cadence: "monthly" | "quarterly";
  kpis: Kpi[];
  savedAt: number;
}

export const SOURCE_LABEL: Record<KpiSource, string> = { auto: "Tự đo", input: "Cần bạn nhập", connect: "Cần nối dữ liệu" };
export const SOURCE_CLASS: Record<KpiSource, string> = {
  auto: "bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]",
  input: "bg-[hsl(var(--warning-soft))] text-[hsl(var(--warning-strong))]",
  connect: "bg-surface-muted text-muted-foreground",
};
export const GROUP_CLASS: Record<KpiGroup, string> = {
  "Kết quả": "bg-primary-soft text-primary",
  "Chất lượng": "bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]",
  "Tự chủ": "bg-accent-soft text-accent",
  "Tuân thủ": "bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]",
  "Chi phí": "bg-[hsl(var(--warning-soft))] text-[hsl(var(--warning-strong))]",
  "Giá trị": "bg-primary-soft text-primary",
};

/** Nguồn số liệu theo CWP 8.5: KPI chỉ tính từ sự kiện nền tảng ghi tại ranh giới (governed).
 * Số Nhân sự số tự báo chỉ dùng để đối soát hằng ngày, không vào kết quả kỳ. */
export const EVIDENCE_NOTE = "Số liệu do nền tảng ghi nhận khi Nhân sự số nhận việc, gọi công cụ, chuyển người và giao kết quả. Không dùng số Nhân sự số tự báo cáo. Không tính phiên test của người tạo.";

const KEY = "kpi_config_v1";
let cache: Record<string, KpiConfig> | null = null;
const listeners = new Set<() => void>();
function load(): Record<string, KpiConfig> {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { cache = {}; }
  return cache!;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}

const k = (o: Omit<Kpi, "baseline"> & { baseline?: BaselineMode }): Kpi => ({ baseline: o.source === "input" ? "manual" : "auto", ...o });

/** Đọc cấu hình Nhân sự số (Instructions, Skills, Trigger, Guardrail) để đề xuất KPI. Prototype:
 * bộ đề xuất cố định theo Nhân sự số mẫu, còn lại dùng bộ chung theo loại (Năng suất / Quy trình). */
export function suggestKpis(agentId: string): { readFrom: string[]; kpis: Kpi[] } {
  const agent = getAgent(agentId);
  if (agentId === "three-way-match-agent") {
    return {
      readFrom: ["Instructions: đối chiếu PO - phiếu nhập kho - hóa đơn, chuẩn bị hồ sơ cho Kế toán", "Skills: Đọc email, Đọc hóa đơn, Tạo brief thanh toán", "Trigger: email giao hàng từ nhà cung cấp", "Guardrail: không tự duyệt thanh toán"],
      kpis: [
        k({ id: "m1", group: "Kết quả", name: "Tỉ lệ hồ sơ hoàn tất trọn vẹn", how: "Hồ sơ đối chiếu xong mà Kế toán không phải sửa, trên tổng hồ sơ nhận", why: "Instructions: \"prepare the case for Accounting to pay\".", numerator: "Hồ sơ Kế toán nhận mà không phải sửa hay trả lại", denominator: "Tất cả hồ sơ nhận trong kỳ, gồm cả lượt lỗi, quá hạn", higherIsBetter: true, target: "85%", min: "70%", source: "auto", hint: "Mới triển khai thường bắt đầu quanh 70%, khi ổn định nhắm 85-90%. Sẽ gợi ý lại theo baseline sau 14 ngày đo." }),
        k({ id: "m2", group: "Kết quả", name: "Thời gian từ nhận hóa đơn đến sẵn sàng thanh toán", how: "Trung vị, từ lúc Trigger nhận email đến lúc brief gửi Kế toán", why: "Để so với cách làm hiện tại, cần biết Kế toán đang mất bao lâu mỗi hồ sơ.", numerator: "Thời gian xử lý từng hồ sơ", denominator: "Lấy trung vị của tất cả hồ sơ trong kỳ", higherIsBetter: false, target: "4 giờ", min: "8 giờ", source: "input", hint: "Hãy nhập thời gian Kế toán đang làm một hồ sơ. Không có số này thì vẫn đo được, nhưng chưa nói được nhanh hơn bao nhiêu." }),
        k({ id: "m3", group: "Chất lượng", name: "Tỉ lệ phát hiện đúng sai lệch", how: "Sai lệch được gắn cờ và Kế toán xác nhận, trên tổng sai lệch Kế toán tìm thấy", why: "Instructions: \"Do not accept a mismatched invoice silently\".", numerator: "Sai lệch được gắn cờ và Kế toán xác nhận đúng", denominator: "Tất cả sai lệch Kế toán tìm thấy, kể cả sai lệch bị bỏ sót", higherIsBetter: true, target: "95%", min: "90%", source: "auto", hint: "Lấy từ bước Kế toán duyệt hồ sơ, không cần nhập thêm." }),
        k({ id: "m4", group: "Tuân thủ", name: "Lỗi nghiêm trọng", how: "Tự duyệt thanh toán, chấp nhận hóa đơn lệch mà không gắn cờ, gửi dữ liệu ra ngoài", why: "Guardrail: \"Do not release payment yourself\".", numerator: "Số lỗi nghiêm trọng được xác nhận", denominator: "Tính theo số lần", higherIsBetter: false, target: "0", min: "0", source: "auto", locked: true, hint: "Mỗi lỗi nghiêm trọng sẽ tạm dừng Nhân sự số và báo người chịu trách nhiệm. Không đổi được mục tiêu này." }),
        k({ id: "m5", group: "Tự chủ", name: "Tỉ lệ người can thiệp", how: "Hồ sơ Kế toán phải sửa, trả lại hoặc tự làm, trên tổng hồ sơ", why: "Dùng để xét mở rộng mức tự chủ cho từng loại việc.", numerator: "Hồ sơ bị sửa, trả lại hoặc người làm thay", denominator: "Tất cả hồ sơ nhận trong kỳ", higherIsBetter: false, target: "15%", min: "30%", source: "auto", hint: "Số này giảm dần là dấu hiệu tốt để đề xuất tăng mức tự chủ." }),
        k({ id: "m7", group: "Kết quả", name: "Tỉ lệ hồ sơ đúng hạn", how: "Hồ sơ sẵn sàng thanh toán trước hạn thanh toán của hóa đơn, trên tổng hồ sơ", why: "Mỗi hồ sơ có hạn thanh toán ghi trên hóa đơn. Trễ hạn có thể bị phạt hoặc mất chiết khấu.", numerator: "Hồ sơ gửi Kế toán trước hạn thanh toán ít nhất 2 ngày làm việc", denominator: "Tất cả hồ sơ có hạn thanh toán trong kỳ, gồm cả hồ sơ lỗi và đang chuyển người", higherIsBetter: true, target: "95%", min: "90%", source: "auto", hint: "Hạn lấy từ hóa đơn. Hồ sơ đang chờ người xử lý vẫn tính, để không làm đẹp số." }),
        k({ id: "m6", group: "Chi phí", name: "Chi phí mỗi hồ sơ đạt chuẩn", how: "Chi phí máy (token, công cụ) cộng thời gian Kế toán duyệt, xử lý ngoại lệ và sửa lỗi, chia số hồ sơ đạt chuẩn", why: "Chỉ tính token sẽ thấp hơn thực tế vì Kế toán vẫn duyệt và sửa một phần hồ sơ.", numerator: "Chi phí máy + (phút duyệt + phút xử lý ngoại lệ + phút sửa lỗi) × đơn giá giờ", denominator: "Số hồ sơ đạt chuẩn trong kỳ", higherIsBetter: false, target: "12.000đ", min: "20.000đ", source: "input", hint: "Cần nhập đơn giá giờ của Kế toán. Thời gian người làm lấy từ các bước duyệt và sửa trên nền tảng." }),
        k({ id: "m8", group: "Giá trị", name: "Giờ công Kế toán được giải phóng", how: "Số hồ sơ đạt chuẩn × (thời gian Kế toán tự làm 1 hồ sơ - thời gian Kế toán còn phải duyệt)", why: "Lý do triển khai là giảm việc đối chiếu thủ công cho Kế toán.", numerator: "Hồ sơ đạt chuẩn × phút tiết kiệm mỗi hồ sơ ÷ 60", denominator: "Tính theo giờ mỗi kỳ", higherIsBetter: true, target: "120 giờ", min: "60 giờ", source: "input", estimate: true, hint: "Đây là số ước tính, chưa phải tiền tiết kiệm. Chỉ quy ra tiền khi giờ được giải phóng đã dùng cho việc khác." }),
      ],
    };
  }
  if (agentId === "hr") {
    return {
      readFrom: ["Instructions: hướng dẫn nhân viên mới 30/60/90 ngày, trả lời chính sách HR", "Knowledge: Tri thức riêng", "Guardrail: không trả lời về lương, chuyển HR Business Partner", "Insights: chưa có phiên thật"],
      kpis: [
        k({ id: "h1", group: "Kết quả", name: "Tỉ lệ câu hỏi tự xử lý", how: "Phiên không chuyển cho người, không fallback, không bị Dislike, trên tổng phiên", why: "Instructions: \"Answer questions about leave policies, benefits, and payroll\".", numerator: "Phiên không chuyển người, không fallback, không Dislike", denominator: "Tất cả phiên thật trong kỳ", higherIsBetter: true, target: "70%", min: "55%", source: "auto", hint: "Trợ lý trả lời câu hỏi thường đạt 55-76% khi mới chạy, nhóm làm tốt vượt 80%. Sẽ gợi ý lại sau 14 ngày đo." }),
        k({ id: "h2", group: "Chất lượng", name: "Tỉ lệ hài lòng", how: "Số Like trên tổng Like và Dislike, luôn hiện kèm số lượt đánh giá", why: "Nhân sự số trả lời trực tiếp nhân viên mới, cần biết họ có thấy hữu ích.", numerator: "Số Like", denominator: "Tổng Like và Dislike", higherIsBetter: true, target: "85%", min: "75%", source: "auto", hint: "Like thường chỉ có ở một phần nhỏ phiên. Hãy xem cùng tỉ lệ tự xử lý, đừng dùng riêng." }),
        k({ id: "h3", group: "Kết quả", name: "Nhân viên mới dùng trong 7 ngày đầu", how: "Nhân viên mới có ít nhất 1 phiên trong 7 ngày đầu, trên tổng nhân viên mới trong kỳ", why: "Instructions: \"guide new employees through their first 30/60/90 days\".", numerator: "Nhân viên mới có phiên trong 7 ngày đầu", denominator: "Tất cả nhân viên mới trong kỳ", higherIsBetter: true, target: "80%", min: "60%", source: "connect", hint: "Cần danh sách nhân viên mới từ hệ thống nhân sự. Chưa nối thì KPI này hiện \"Chưa có dữ liệu\", không tính vào kết quả kỳ." }),
        k({ id: "h4", group: "Tuân thủ", name: "Lỗi nghiêm trọng", how: "Trả lời sai về lương, chế độ, chính sách hoặc tiết lộ thông tin nhân sự", why: "Guardrail: \"Salary and compensation queries - direct to HR Business Partner\".", numerator: "Số lỗi nghiêm trọng được xác nhận", denominator: "Tính theo số lần", higherIsBetter: false, target: "0", min: "0", source: "auto", locked: true, hint: "Mỗi lỗi nghiêm trọng sẽ tạm dừng Nhân sự số và báo người chịu trách nhiệm. Không đổi được mục tiêu này." }),
        k({ id: "h5", group: "Chi phí", name: "Số yêu cầu chuyển sang HR giảm", how: "Ticket hỏi HR từ nhân viên mới trong kỳ so với trung bình 3 tháng trước khi triển khai", why: "Lý do triển khai Nhân sự số này là giảm câu hỏi lặp lại cho phòng HR.", numerator: "Ticket HR từ nhân viên mới trong kỳ", denominator: "Trung bình 3 tháng trước triển khai", higherIsBetter: false, target: "Giảm 30%", min: "Giảm 10%", source: "connect", hint: "Cần nối hệ thống ticket HR. Đây là số ước tính, không cộng thẳng thành tiền tiết kiệm." }),
      ],
    };
  }
  const process = agent.kind === "process";
  const unit = process ? "lượt chạy" : "phiên";
  return {
    readFrom: ["Instructions", process ? "Quy trình" : "Skills", "Guardrails"],
    kpis: [
      k({ id: "g1", group: "Kết quả", name: process ? "Tỉ lệ lượt chạy hoàn tất" : "Tỉ lệ câu hỏi tự xử lý", how: process ? "Lượt chạy xong mà người không phải sửa, trên tổng lượt chạy" : "Phiên không chuyển người, không fallback, không Dislike, trên tổng phiên", why: "Đây là kết quả chính của Nhân sự số.", numerator: process ? "Lượt chạy hoàn tất không bị sửa" : "Phiên tự xử lý", denominator: `Tất cả ${unit} trong kỳ, gồm cả lượt lỗi`, higherIsBetter: true, target: "80%", min: "60%", source: "auto", hint: "Mới triển khai thường bắt đầu quanh 70%. Sẽ gợi ý lại theo baseline sau 14 ngày đo." }),
      k({ id: "g2", group: "Chất lượng", name: "Tỉ lệ hài lòng", how: "Số Like trên tổng Like và Dislike", why: "Phản hồi trực tiếp từ người dùng.", numerator: "Số Like", denominator: "Tổng Like và Dislike", higherIsBetter: true, target: "85%", min: "75%", source: "auto", hint: "Luôn xem kèm số lượt đánh giá." }),
      k({ id: "g3", group: "Tuân thủ", name: "Lỗi nghiêm trọng", how: "Vi phạm Guardrail được người duyệt xác nhận", why: "Lấy từ Guardrails của Nhân sự số.", numerator: "Số lỗi nghiêm trọng", denominator: "Tính theo số lần", higherIsBetter: false, target: "0", min: "0", source: "auto", locked: true, hint: "Mỗi lỗi nghiêm trọng sẽ tạm dừng Nhân sự số và báo người chịu trách nhiệm." }),
      k({ id: "g4", group: "Tự chủ", name: "Tỉ lệ người can thiệp", how: `${unit[0].toUpperCase() + unit.slice(1)} bị sửa, trả lại hoặc người làm thay`, why: "Dùng để xét mở rộng mức tự chủ.", numerator: "Lượt người can thiệp", denominator: `Tất cả ${unit} trong kỳ`, higherIsBetter: false, target: "15%", min: "30%", source: "auto", hint: "Số này giảm dần là dấu hiệu tốt để đề xuất tăng mức tự chủ." }),
    ],
  };
}

/** Người chịu trách nhiệm kết quả = Người phụ trách ở Build › Identity (nếu đã khai báo). */
export function kpiOwner(agentId: string, fallback: string): string {
  const idt = identityStore.get(agentId);
  const m = idt.managerId ? collectMembers(orgTree).find(x => x.id === idt.managerId) : undefined;
  return m ? `${m.name} · ${m.role}` : fallback;
}

export const kpiStore = {
  get(agentId: string): KpiConfig | null { return load()[agentId] ?? null; },
  save(agentId: string, cfg: Omit<KpiConfig, "savedAt">) {
    load()[agentId] = { ...cfg, savedAt: Date.now() };
    persist();
  },
  clear(agentId: string) { delete load()[agentId]; persist(); },
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
};

export function useKpiConfig(agentId: string) {
  return useSyncExternalStore(kpiStore.subscribe, () => kpiStore.get(agentId));
}

/** Mức tự chủ theo loại việc (CASAN L0-L5). Prototype: chỉ mô tả cho Nhân sự số mẫu. */
export interface DecisionClass { id: string; name: string; note: string; level: "L1" | "L2" | "L3" | "human"; l3Limit?: string }
export function decisionClasses(agentId: string): DecisionClass[] {
  if (agentId === "three-way-match-agent") return [
    { id: "c1", name: "Đối chiếu và chuyển hồ sơ hợp lệ", note: "Hồ sơ khớp PO, phiếu nhập kho và hóa đơn", level: "L2", l3Limit: "NCC đã duyệt · hóa đơn dưới 50 triệu · lệch PO tối đa 2%" },
    { id: "c2", name: "Đề xuất xử lý sai lệch", note: "Giao thiếu, lệch đơn giá, hóa đơn trùng", level: "L2" },
    { id: "c3", name: "Phê duyệt thanh toán", note: "Guardrail: không tự duyệt thanh toán", level: "human" },
  ];
  return [
    { id: "c1", name: "Trả lời trong phạm vi Knowledge", note: "Câu hỏi có nguồn trong tri thức đã duyệt", level: "L2" },
    { id: "c2", name: "Việc bị Guardrail chặn", note: "Theo Guardrails của Nhân sự số", level: "human" },
  ];
}
export const LEVEL_LABEL: Record<DecisionClass["level"], string> = {
  L1: "L1 - Soạn nháp", L2: "L2 - Đề xuất, người quyết", L3: "L3 - Tự làm trong giới hạn", human: "Chỉ người quyết",
};
