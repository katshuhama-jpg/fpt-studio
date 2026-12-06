// Insights › KPI (Tyler 13/11): bảng KPI theo kỳ - góc quản lý, tách khỏi các tab Insights kỹ
// thuật. Nhận xét giữa kỳ do AI viết luôn kèm link tới hồ sơ thật; hết kỳ AI soạn sẵn bản
// đánh giá (6 quyết định theo CASAN C.2), chủ Nhân sự số chốt. Mức tự chủ chỉ được đề xuất,
// không tự tăng. Prototype: số liệu kỳ là dữ liệu mẫu.
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon, ThumbsUpIcon, ThumbsDownIcon } from "@hugeicons/core-free-icons";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EVIDENCE_NOTE, GROUP_CLASS, Kpi, LEVEL_LABEL, decisionClasses, fmtMin, fmtTarget, pauseStore, useKpiConfig } from "./kpiStore";

/** Người can thiệp (CWP 4.6) và chuyển người theo lý do (CWP 11.1), kỳ Tháng 11 đến 13/11.
 * Chuyển người vì vượt hạn mức là đúng quy định nên không tính là lỗi của Nhân sự số. */
const INTERVENTIONS = [
  { id: "correction", label: "Người sửa kết quả", n: 41, note: "Kế toán sửa số liệu trong brief rồi mới duyệt" },
  { id: "override", label: "Người thay quyết định", n: 12, note: "Kế toán đổi đề xuất xử lý sai lệch" },
  { id: "rejection", label: "Người trả lại", n: 21, note: "Hồ sơ không được chấp nhận, Nhân sự số làm lại" },
];
/** Hồ sơ mẫu cho nút "Xem 14 hồ sơ" và "Xem nguyên nhân" - mở danh sách đã lọc ngay trong KPI. */
const SLOW_CASES = Array.from({ length: 14 }, (_, i) => ({
  id: `HS-2612-${String(31 + i * 7).padStart(4, "0")}`, vendor: "NCC Minh Phát", hours: (6.2 + (i % 5) * 0.9).toFixed(1).replace(".", ","),
  reason: i % 3 === 0 ? "Hóa đơn ảnh chụp, thiếu số lượng" : "Hóa đơn ảnh chụp, chờ Kế toán nhập số liệu",
}));
const INTERVENTION_CAUSES = [
  { id: "c1", label: "Lệch đơn giá dưới 1%", n: 31, note: "Kế toán chấp nhận và sửa brief. Có thể thêm quy tắc dung sai vào Instructions." },
  { id: "c2", label: "Giao thiếu chưa có biên bản", n: 18, note: "Nhân sự số đề xuất trả hóa đơn, Kế toán chọn nhận một phần." },
  { id: "c3", label: "Hóa đơn ảnh chụp đọc sai số", n: 14, note: "Cùng nhóm hồ sơ chậm của NCC Minh Phát." },
  { id: "c4", label: "Khác", n: 11, note: "Mỗi lý do dưới 3 hồ sơ." },
];
type Drill = "slow" | "causes" | null;

const ESCALATIONS = [
  { id: "authority_limit", label: "Vượt hạn mức được giao", n: 38, expected: true, note: "Hóa đơn từ 50 triệu hoặc lệch PO quá 2%" },
  { id: "input_missing", label: "Thiếu hoặc sai đầu vào", n: 14, note: "Hóa đơn dạng ảnh chụp, thiếu phiếu nhập kho" },
  { id: "uncertainty", label: "Chưa đủ chắc chắn", n: 9, note: "Không khớp được dòng hàng" },
  { id: "out_of_scope", label: "Ngoài phạm vi", n: 3, note: "Hóa đơn dịch vụ, không có PO" },
  { id: "dependency_failure", label: "Hệ thống liên quan lỗi", n: 2, note: "ERP không phản hồi" },
];

type Status = "ok" | "near" | "below" | "fail" | "measuring" | "estimate";
const STATUS: Record<Status, [string, string]> = {
  ok: ["Đạt", "bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]"],
  near: ["Đạt · sát mục tiêu", "bg-[hsl(var(--warning-soft))] text-[hsl(var(--warning-strong))]"],
  below: ["Dưới mục tiêu", "bg-[hsl(var(--warning-soft))] text-[hsl(var(--warning-strong))]"],
  fail: ["Chưa đạt tối thiểu", "bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]"],
  measuring: ["Đang đo", "bg-surface-muted text-muted-foreground"],
  estimate: ["Ước tính · không xét đạt", "bg-surface-muted text-muted-foreground"],
};

/** Số liệu mẫu kỳ Tháng 11 (đến 13/11) cho Agent Đối chiếu 3 chiều. lo/hi = thang của thanh. */
interface Live { v?: number; vt: string; prev: string; lo?: number; hi?: number; t?: number; m?: number; st: Status; sub?: string; action?: string }
const LIVE: Record<string, Live> = {
  m1: { v: 87, vt: "87%", prev: "Kỳ trước 86%", lo: 50, hi: 100, t: 85, m: 70, st: "ok" },
  m2: { v: 3.8, vt: "3,8 giờ", prev: "Kỳ trước 2,6 giờ · người làm 1 ngày", lo: 0, hi: 10, t: 4, m: 8, st: "near", action: "Xem 14 hồ sơ chậm" },
  m3: { v: 96, vt: "96%", prev: "Kỳ trước 95%", lo: 80, hi: 100, t: 95, m: 90, st: "ok" },
  m4: { vt: "0", prev: "Kỳ trước 0", st: "ok" },
  m5: { v: 18, vt: "18%", prev: "Kỳ trước 14%", lo: 0, hi: 40, t: 15, m: 30, st: "below", action: "Xem nguyên nhân" },
  m7: { v: 97, vt: "97%", prev: "Kỳ trước 96%", lo: 80, hi: 100, t: 95, m: 90, st: "ok", sub: "400/412 hồ sơ sẵn sàng trước hạn ≥ 2 ngày làm việc" },
  m8: { v: 58, vt: "58 giờ", prev: "Kỳ trước 131 giờ (cả tháng)", lo: 0, hi: 160, t: 120, m: 60, st: "estimate", sub: "Ước tính · 395 hồ sơ × 9 phút tiết kiệm · kỳ mới qua 6/31 ngày" },
  m6: { v: 13400, vt: "13.400đ", prev: "Kỳ trước 15.100đ", lo: 0, hi: 25000, t: 12000, m: 20000, st: "below", sub: "Token 2.900đ + 7 phút Kế toán duyệt" },
};
const REVIEW = [
  { id: "m1", name: "Hoàn tất trọn vẹn", val: "86%", st: "ok" as Status },
  { id: "m2", name: "Thời gian đến khi sẵn sàng thanh toán", val: "2,6 giờ", st: "ok" as Status },
  { id: "m3", name: "Phát hiện đúng sai lệch", val: "95%", st: "ok" as Status },
  { id: "m4", name: "Lỗi nghiêm trọng", val: "0", st: "ok" as Status },
  { id: "m5", name: "Người can thiệp", val: "14%", st: "ok" as Status },
  { id: "m7", name: "Hồ sơ đúng hạn", val: "96%", st: "ok" as Status },
  { id: "m6", name: "Chi phí mỗi hồ sơ đạt chuẩn", val: "15.100đ", st: "below" as Status },
  { id: "m8", name: "Giờ công Kế toán được giải phóng", val: "131 giờ", st: "estimate" as Status },
];
const DECISIONS = [
  { id: "keep", title: "Tiếp tục như hiện tại", desc: "Giữ phạm vi và mức tự chủ." },
  { id: "up", title: "Tăng mức tự chủ", desc: "\"Đối chiếu và chuyển hồ sơ hợp lệ\" lên L3 trong giới hạn đã nêu.", ai: true },
  { id: "down", title: "Giảm mức tự chủ", desc: "Về L1 hoặc L2 cho loại việc chưa ổn định." },
  { id: "train", title: "Huấn luyện lại", desc: "Sửa Instructions, Knowledge hoặc test case rồi chạy lại." },
  { id: "scope", title: "Đổi phạm vi công việc", desc: "Thêm hoặc bớt loại hồ sơ Nhân sự số nhận." },
  { id: "retire", title: "Ngừng sử dụng", desc: "Gỡ Nhân sự số khỏi mọi kênh." },
];

const REVIEW_KEY = "kpi_review_v1";
const readReview = (id: string): string | null => { try { return JSON.parse(localStorage.getItem(REVIEW_KEY) || "{}")[id] ?? null; } catch { return null; } };
const writeReview = (id: string, dec: string) => { try { const all = JSON.parse(localStorage.getItem(REVIEW_KEY) || "{}"); all[id] = dec; localStorage.setItem(REVIEW_KEY, JSON.stringify(all)); } catch { /* ignore */ } };

export function KpiScorecard({ agentId, canManage, managerName, onRefine, onOpenRecords }: { agentId: string; canManage: boolean; managerName: string; onRefine?: () => void; onOpenRecords?: () => void }) {
  const cfg = useKpiConfig(agentId);
  const [panel, setPanel] = useState(false);
  const [dec, setDec] = useState("up");
  const [reviewed, setReviewed] = useState<string | null>(() => readReview(agentId));
  const [pauses, setPauses] = useState(() => pauseStore.get(agentId));
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [drill, setDrill] = useState<Drill>(null);
  if (!cfg || cfg.kpis.length === 0) return null;

  // Chỉ Nhân sự số mẫu có số liệu thật của kỳ; còn lại đang trong 14 ngày đo baseline.
  const measuring = agentId !== "three-way-match-agent";
  const rows = cfg.kpis.map(k => ({ k, live: measuring ? undefined : LIVE[k.id] }));
  const counted = rows.filter(r => r.live && r.live.st !== "measuring" && r.live.st !== "estimate");
  const okCount = counted.filter(r => r.live!.st === "ok" || r.live!.st === "near").length;
  const promoted = reviewed === "up";
  const classes = decisionClasses(agentId).map(c => c.id === "c1" && promoted ? { ...c, level: "L3" as const } : c);
  const pendingReview = !measuring && !reviewed;
  const pausedClasses = classes.filter(c => pauses[c.id]);
  const savedIds = new Set(cfg.kpis.map(k => k.id));
  const reviewRows = REVIEW.filter(r => savedIds.has(r.id));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">{measuring ? "Đang đo baseline" : "Kỳ Tháng 12/2026"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{measuring ? "Ngày 9/14" : "1/12 - 31/12 · Đã qua 6/31 ngày · Phiên bản đang chạy v1.3"}</p>
        <p className="mt-1 text-xs text-muted-foreground max-w-3xl">{EVIDENCE_NOTE}</p>
      </div>

      {pausedClasses.length > 0 && (
        <div role="alert" className="flex flex-wrap items-start gap-3 p-4 rounded-lg border border-destructive/30 bg-[hsl(var(--destructive-soft))]">
          <span className="flex-[1_1_360px] text-sm text-[hsl(var(--destructive-strong))]">
            <b>Đã tạm dừng "{pausedClasses[0].name}" do lỗi nghiêm trọng lúc {pauses[pausedClasses[0].id].at}.</b> {pauses[pausedClasses[0].id].reason} Nhân sự số chuyển mọi việc loại này cho người xử lý cho tới khi {canManage ? "bạn" : managerName} mở lại.
          </span>
        </div>
      )}

      {measuring && (
        <div className="flex flex-wrap items-center gap-4 p-4 rounded-lg bg-primary-soft">
          <div className="flex-[1_1_360px]">
            <div className="text-sm font-semibold text-primary-strong">Đang đo baseline · ngày 9/14</div>
            <div className="mt-1 text-[13px] leading-relaxed text-primary-strong">Người vẫn duyệt mọi kết quả. Sau 14 ngày, AI gợi ý mục tiêu theo số đo thật để bạn chốt. Kết quả chưa tính đạt hay không đạt.</div>
          </div>
          <div className="flex-[0_0_220px] h-2 rounded-full bg-primary/15" role="progressbar" aria-valuenow={9} aria-valuemin={0} aria-valuemax={14} aria-label="Tiến độ đo baseline">
            <div className="h-2 rounded-full bg-primary" style={{ width: "64%" }} />
          </div>
        </div>
      )}

      {pendingReview && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-lg bg-[hsl(var(--warning-soft))]">
          <span className="flex-[1_1_360px] text-sm text-[hsl(var(--warning-strong))]"><b>Kỳ Tháng 11/2026 đã kết thúc.</b> {canManage ? "Bản đánh giá AI soạn sẵn đang chờ bạn chốt." : `Bản đánh giá AI soạn sẵn đang chờ ${managerName} chốt.`}</span>
          <button onClick={() => setPanel(true)} className="h-8 px-2.5 rounded-lg border border-border bg-background text-[13px] font-medium hover:bg-surface-muted">Mở bản đánh giá</button>
        </div>
      )}

      {!measuring && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="Kết quả hiện tại" value={`${okCount}/${counted.length} đạt`} sub={`${counted.length - okCount} KPI dưới mục tiêu · 0 lỗi nghiêm trọng`} />
            <Stat label="Dự báo cuối kỳ" value={`${Math.min(counted.length, okCount + 1)}/${counted.length} đạt`} sub="Theo xu hướng 6 ngày, có thể sai lệch" />
            <Stat label="Hồ sơ đã nhận" value="412" sub="Gồm 9 hồ sơ lỗi và 3 quá hạn" />
            <Stat label="Mức tự chủ" value={promoted ? "L3" : "L2"} sub={promoted ? "1 loại việc đang ở L3 trong giới hạn" : "1 loại việc sắp đủ điều kiện lên L3"} />
          </div>

          <div className="rounded-lg border border-primary/20 bg-primary-soft/30 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <HugeiconsIcon icon={SparklesIcon} size={16} className="text-primary" />
              <span className="text-sm font-semibold">Nhận xét giữa kỳ</span>
              <span className="text-xs text-muted-foreground">AI tạo từ số liệu kỳ này · 16:00 06/12</span>
            </div>
            <Note text="Thời gian xử lý tăng từ 2,6 lên 3,8 giờ kể từ 3/12. 14 hồ sơ của NCC Minh Phát gửi hóa đơn dạng ảnh chụp, Nhân sự số phải chờ Kế toán bổ sung số liệu." cta="Xem 14 hồ sơ" onClick={() => setDrill("slow")} />
            <Note text="Tỉ lệ người can thiệp 18%, cao hơn mục tiêu 15%. 31/74 lượt sửa là lệch đơn giá dưới 1%. Nếu thêm quy tắc dung sai vào Instructions, tỉ lệ này có thể về khoảng 14%." cta="Sửa bằng Refine với AI" onClick={onRefine} />
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Nhận xét này có hữu ích?</span>
              <button aria-label="Hữu ích" className="h-8 w-8 grid place-items-center rounded-lg border border-border hover:bg-surface-muted"><HugeiconsIcon icon={ThumbsUpIcon} size={14} /></button>
              <button aria-label="Không hữu ích" className="h-8 w-8 grid place-items-center rounded-lg border border-border hover:bg-surface-muted"><HugeiconsIcon icon={ThumbsDownIcon} size={14} /></button>
            </div>
          </div>
        </>
      )}

      <div className="rounded-lg border border-border overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[2.2fr_1fr_2fr_1.1fr] gap-4 px-4 py-2.5 bg-surface-muted/50 border-b border-border text-xs text-muted-foreground">
            <span>KPI</span><span>{measuring ? "Baseline tạm" : "Hiện tại"}</span><span>So với mục tiêu</span><span>Trạng thái</span>
          </div>
          {rows.map(({ k, live }) => <Row key={k.id} k={k} live={live} onAction={() => setDrill(k.id === "m2" ? "slow" : "causes")} />)}
        </div>
      </div>

      {!measuring && <InterventionPanel />}

      <div className="rounded-lg border border-border">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3.5 border-b border-border">
          <span className="flex-1 text-[15px] font-semibold">Mức tự chủ theo loại việc</span>
          <span className="text-xs text-muted-foreground">Hệ thống chỉ đề xuất. Tăng mức cần bạn duyệt. Lỗi nghiêm trọng tạm dừng ngay.</span>
        </div>
        {classes.map(c => (
          <div key={c.id} className="flex flex-wrap items-center gap-4 px-4 py-3.5 border-b border-border last:border-b-0">
            <span className="flex-[1_1_260px]">
              <span className="block text-sm font-medium">{c.name}</span>
              <span className="block text-xs text-muted-foreground">{c.l3Limit ? `Giới hạn L3: ${c.l3Limit}` : c.note}</span>
            </span>
            {pauses[c.id] ? (
              <span className="inline-flex items-center h-[22px] px-2 rounded-md text-xs font-medium bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]">Tạm dừng</span>
            ) : <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${c.level === "human" ? "bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]" : "bg-accent-soft text-accent"}`}>{LEVEL_LABEL[c.level]}</span>}
            <span className="flex-[1_1_300px] space-y-1">
              {(pauses[c.id] ? [{ text: `Tạm dừng lúc ${pauses[c.id].at} do lỗi nghiêm trọng`, tone: "none" as const }] : conditionsFor(c.id, c.level, measuring)).map(d => (
                <span key={d.text} className="flex items-center gap-1.5 text-[13px] text-foreground/80">
                  <span aria-hidden className={`w-2 h-2 rounded-full shrink-0 ${d.tone === "ok" ? "bg-success" : d.tone === "wait" ? "bg-warning" : "bg-border-strong"}`} />{d.text}
                </span>
              ))}
            </span>
            {pauses[c.id] && (canManage
              ? <button onClick={() => setResumeId(c.id)} className="h-8 px-2.5 rounded-md border border-border text-[13px] font-medium hover:bg-surface-muted">Mở lại</button>
              : <span className="text-xs text-muted-foreground">Chờ {managerName} mở lại</span>)}
            {c.id === "c1" && c.level === "L2" && pendingReview && (
              <button onClick={() => setPanel(true)} className="h-8 px-2.5 rounded-lg border border-border text-[13px] font-medium hover:bg-surface-muted">Xem đề xuất L3</button>
            )}
          </div>
        ))}
      </div>

      <Sheet open={panel} onOpenChange={setPanel}>
        <SheetContent className="w-[520px] sm:max-w-[520px] p-0 flex flex-col">
          <SheetHeader className="px-5 py-4 border-b border-border text-left">
            <SheetTitle className="text-lg">Đánh giá kỳ Tháng 11/2026</SheetTitle>
            <div className="text-xs text-muted-foreground">1/11 - 30/11 · 1.126 hồ sơ · Người đánh giá: {cfg.owner.split(" · ")[0]}</div>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="space-y-2">
              <div className="text-[13px] font-semibold">Kết quả: {reviewRows.filter(r => r.st === "ok").length}/{reviewRows.filter(r => r.st !== "estimate").length} KPI đạt</div>
              {reviewRows.map(r => (
                <div key={r.name} className="flex items-baseline gap-2 text-[13px]">
                  <span className="flex-1 text-foreground/80">{r.name}</span>
                  <span className="font-semibold">{r.val}</span>
                  <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${STATUS[r.st][1]}`}>{STATUS[r.st][0]}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2.5 p-3 rounded-lg bg-primary-soft text-[13px] leading-relaxed text-primary-strong">
              <HugeiconsIcon icon={SparklesIcon} size={16} className="shrink-0 mt-0.5" />
              <span><b>AI đề xuất: tăng "Đối chiếu và chuyển hồ sơ hợp lệ" lên L3.</b> Cả 3 điều kiện đã đạt: hoàn tất trọn vẹn 86%, không lỗi nghiêm trọng, đủ 1 kỳ. L3 chỉ áp dụng cho hồ sơ của nhà cung cấp đã duyệt, hóa đơn dưới 50 triệu và lệch PO tối đa 2%. Hồ sơ ngoài giới hạn vẫn chuyển Kế toán duyệt. Phê duyệt thanh toán vẫn do người quyết.</span>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-[13px] font-semibold mb-2">Quyết định của bạn</legend>
              {DECISIONS.map(d => (
                <label key={d.id} className={`flex gap-2.5 items-start px-3 py-2.5 rounded-lg border cursor-pointer ${dec === d.id ? "border-primary" : "border-border"}`}>
                  <input type="radio" name="kpi-dec" disabled={!canManage} checked={dec === d.id} onChange={() => setDec(d.id)} className="mt-1 accent-primary" />
                  <span className="flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium">{d.title}
                      {d.ai && <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-primary-soft text-primary">AI đề xuất</span>}
                    </span>
                    <span className="block text-xs text-muted-foreground leading-snug">{d.desc}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="space-y-1.5">
              <label htmlFor="kpi-review-note" className="text-[13px] font-semibold">Ghi chú</label>
              <textarea id="kpi-review-note" rows={3} disabled={!canManage} defaultValue="Kế toán kiểm tra mẫu 10% hồ sơ L3 trong tháng 11." className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y" />
            </div>
          </div>
          <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border">
            <button onClick={() => setPanel(false)} className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-muted">Để sau</button>
            {canManage
              ? <button onClick={() => { writeReview(agentId, dec); setReviewed(dec); setPanel(false); toast.success(dec === "up" ? "Đã lưu đánh giá. Loại việc được tăng lên L3 từ ngày mai." : "Đã lưu đánh giá kỳ Tháng 11/2026."); }} className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong">Lưu đánh giá</button>
              : <span className="self-center text-sm text-muted-foreground">Chỉ {managerName} được chốt đánh giá</span>}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={!!drill} onOpenChange={o => !o && setDrill(null)}>
        <SheetContent className="w-[560px] sm:max-w-[560px] p-0 flex flex-col">
          <SheetHeader className="px-5 py-4 border-b border-border text-left">
            <SheetTitle className="text-lg">{drill === "slow" ? "14 hồ sơ chậm" : "Nguyên nhân người can thiệp"}</SheetTitle>
            <div className="text-xs text-muted-foreground">{drill === "slow" ? "Kỳ Tháng 12/2026 · thời gian xử lý trên 4 giờ · NCC Minh Phát" : "Kỳ Tháng 12/2026 · 74 hồ sơ có người sửa, thay quyết định hoặc trả lại"}</div>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">
            {drill === "slow" ? (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="px-5 py-2.5 font-medium">Hồ sơ</th><th className="px-2 py-2.5 font-medium">Lý do</th><th className="px-5 py-2.5 font-medium text-right">Thời gian</th></tr></thead>
                <tbody>
                  {SLOW_CASES.map(c => (
                    <tr key={c.id} className="border-b border-border">
                      <td className="px-5 py-2.5 font-medium tabular-nums whitespace-nowrap">{c.id}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{c.reason}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums whitespace-nowrap">{c.hours} giờ</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="divide-y divide-border">
                {INTERVENTION_CAUSES.map(c => (
                  <div key={c.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="flex-1"><span className="block text-sm font-medium">{c.label}</span><span className="block text-xs text-muted-foreground">{c.note}</span></span>
                    <span className="text-sm font-semibold tabular-nums">{c.n}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border">
            {onOpenRecords && <button onClick={() => { setDrill(null); onOpenRecords(); }} className="h-9 px-3.5 rounded-md border border-border text-sm font-medium hover:bg-surface-muted">Mở trang Hồ sơ</button>}
            {drill === "causes" && onRefine && <button onClick={() => { setDrill(null); onRefine(); }} className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-strong">Sửa bằng Refine với AI</button>}
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!resumeId} onOpenChange={o => !o && setResumeId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mở lại "{classes.find(c => c.id === resumeId)?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ nhận lại loại việc này ở mức L2: đề xuất, người quyết. Hãy chắc rằng nguyên nhân lỗi đã được sửa trong Instructions hoặc Knowledge.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Để sau</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (resumeId) { pauseStore.resume(agentId, resumeId); setPauses(pauseStore.get(agentId)); toast.success("Đã mở lại loại việc ở mức L2."); } setResumeId(null); }}>Mở lại</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function conditionsFor(id: string, level: string, measuring: boolean): { text: string; tone: "ok" | "wait" | "none" }[] {
  if (level === "human") return [{ text: "Không mở cho Nhân sự số", tone: "none" }];
  if (measuring) return [{ text: "Chờ hết đo baseline", tone: "none" }];
  if (id !== "c1") return [{ text: "Giữ L2: sai lệch cần người quyết", tone: "none" }];
  if (level === "L3") return [{ text: "Đã lên L3 từ 7/12 theo đánh giá kỳ Tháng 11", tone: "ok" }, { text: "Kế toán kiểm tra mẫu 10%", tone: "none" }];
  return [{ text: "Hoàn tất trọn vẹn ≥ 85% trong 1 kỳ: 86%", tone: "ok" }, { text: "Không có lỗi nghiêm trọng", tone: "ok" }, { text: "Chờ bạn duyệt trong bản đánh giá kỳ", tone: "wait" }];
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1.5 text-[26px] font-semibold leading-tight">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Note({ text, cta, onClick }: { text: string; cta: string; onClick?: () => void }) {
  return (
    <div className="flex flex-wrap gap-3 items-start pt-2.5 border-t border-primary/10">
      <span className="flex-[1_1_480px] text-sm leading-relaxed">{text}</span>
      <button onClick={onClick} className="h-8 px-2.5 rounded-lg border border-border bg-background text-[13px] font-medium hover:bg-surface-muted">{cta}</button>
    </div>
  );
}

function Row({ k, live, onAction }: { k: Kpi; live?: Live; onAction?: () => void }) {
  const st: Status = live ? live.st : "measuring";
  const target = fmtTarget(k);
  const hasBar = live && live.lo !== undefined && live.v !== undefined;
  const p = (x: number) => live && live.lo !== undefined ? Math.max(0, Math.min(100, (x - live.lo) / (live.hi! - live.lo) * 100)) : 0;
  const zone = (a: number, b: number, cls: string) => <span className={`absolute inset-y-0 ${cls}`} style={{ left: `${Math.min(p(a), p(b))}%`, width: `${Math.abs(p(b) - p(a))}%` }} />;
  return (
    <div className="grid grid-cols-[2.2fr_1fr_2fr_1.1fr] gap-4 items-center px-4 py-4 border-b border-border/60 last:border-b-0">
      <span className="min-w-0 space-y-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${GROUP_CLASS[k.group]}`}>{k.group}</span>
          <span className="text-sm font-semibold">{k.name}</span>
          {k.estimate && <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-surface-muted text-muted-foreground">Ước tính</span>}
        </span>
        <span className="block text-xs text-muted-foreground">{live?.sub ?? k.how}</span>
      </span>
      <span>
        <span className="block text-xl font-semibold">{live ? live.vt : "- -"}</span>
        <span className="block text-xs text-muted-foreground">{live ? live.prev : "Đang gom số liệu"}</span>
      </span>
      <span className="space-y-1.5">
        {hasBar && (
          <span className="relative block h-3.5 rounded overflow-hidden bg-surface-muted" role="img" aria-label={`${k.name}: ${live!.vt}, mục tiêu ${target}`}>
            {k.higherIsBetter ? <>{zone(live!.lo!, live!.m!, "bg-destructive/15")}{zone(live!.m!, live!.t!, "bg-warning/20")}{zone(live!.t!, live!.hi!, "bg-success/20")}</>
              : <>{zone(live!.lo!, live!.t!, "bg-success/20")}{zone(live!.t!, live!.m!, "bg-warning/20")}{zone(live!.m!, live!.hi!, "bg-destructive/15")}</>}
            <span className="absolute left-0 top-1 h-1.5 rounded-sm bg-primary" style={{ width: `${p(live!.v!)}%` }} />
            <span className="absolute inset-y-0 w-[3px] bg-foreground" style={{ left: `calc(${p(live!.t!)}% - 1px)` }} />
          </span>
        )}
        <span className="block text-xs text-muted-foreground">{live ? `Mục tiêu ${target} · tối thiểu ${fmtMin(k).toLowerCase()}` : k.locked ? "Luôn bằng 0, không cần baseline" : k.source === "connect" ? "Cần nối dữ liệu để đo" : "Gợi ý mục tiêu sau 5 ngày nữa"}</span>
      </span>
      <span className="flex flex-col items-start gap-1">
        <span className={`inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium ${STATUS[st][1]}`}>{STATUS[st][0]}</span>
        {live?.action && onAction && <button onClick={onAction} className="text-[13px] font-medium text-primary hover:underline">{live.action}</button>}
      </span>
    </div>
  );
}

function InterventionPanel() {
  const totalI = INTERVENTIONS.reduce((a, x) => a + x.n, 0);
  const totalE = ESCALATIONS.reduce((a, x) => a + x.n, 0);
  const maxE = Math.max(...ESCALATIONS.map(x => x.n));
  return (
    <div className="rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3.5 border-b border-border">
        <span className="flex-1 text-[15px] font-semibold">Người can thiệp và chuyển người</span>
        <span className="text-xs text-muted-foreground">412 hồ sơ trong kỳ · nền tảng ghi nhận</span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">
        <div className="p-4 space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold">Người can thiệp vào kết quả</span>
            <span className="text-sm tabular-nums text-muted-foreground">{totalI} hồ sơ · {Math.round(totalI / 412 * 100)}%</span>
          </div>
          {INTERVENTIONS.map(x => (
            <div key={x.id} className="flex items-start gap-3 text-[13px]">
              <span className="flex-1">
                <span className="block font-medium">{x.label}</span>
                <span className="block text-xs text-muted-foreground">{x.note}</span>
              </span>
              <span className="font-semibold tabular-nums">{x.n}</span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Cả 3 loại đều tính vào KPI "Tỉ lệ người can thiệp".</p>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold">Chuyển người theo lý do</span>
            <span className="text-sm tabular-nums text-muted-foreground">{totalE} hồ sơ</span>
          </div>
          {ESCALATIONS.map(x => (
            <div key={x.id} className="space-y-1 text-[13px]">
              <div className="flex items-center gap-2">
                <span className="flex-1 font-medium">{x.label}</span>
                {x.expected && <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))]">Đúng quy định</span>}
                <span className="w-8 text-right font-semibold tabular-nums">{x.n}</span>
              </div>
              <div className="h-1.5 rounded-full bg-surface-muted" aria-hidden>
                <div className={`h-1.5 rounded-full ${x.expected ? "bg-success" : "bg-primary"}`} style={{ width: `${x.n / maxE * 100}%` }} />
              </div>
              <div className="text-xs text-muted-foreground">{x.note}</div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Chuyển người vì vượt hạn mức là Nhân sự số làm đúng giới hạn được giao, không tính là lỗi.</p>
        </div>
      </div>
    </div>
  );
}
