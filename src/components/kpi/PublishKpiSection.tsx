// Phương án C (Tyler 13/11): yêu cầu Publish có mục "KPI và mức tự chủ ban đầu", không bắt
// buộc. Chưa có KPI vẫn gửi được, Nhân sự số giữ L2 đến khi có KPI và qua 1 kỳ đánh giá.
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon, SquareLock01Icon } from "@hugeicons/core-free-icons";
import { LEVEL_LABEL, decisionClasses, fmtTarget, kpiManager, pauseStore, useKpiConfig } from "./kpiStore";
import { CURRENT_USER } from "@/components/knowledge/knowledgeBaseStore";

export function PublishKpiSection({ agentId, onClose }: { agentId: string; onClose: () => void }) {
  const cfg = useKpiConfig(agentId);
  const navigate = useNavigate();
  const goKpi = () => { onClose(); navigate(`/agents/${agentId}?tab=build&section=kpi`); };
  const classes = decisionClasses(agentId);
  const has = !!cfg && cfg.kpis.length > 0;
  const manager = kpiManager(agentId);
  const canManage = !!manager && manager.id === CURRENT_USER.id;
  const pauses = pauseStore.get(agentId);
  return (
    <div className="rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-border">
        <span className="text-sm font-semibold">KPI và mức tự chủ ban đầu</span>
        <span className="inline-flex items-center h-[22px] px-2 rounded-full text-xs font-medium bg-surface-muted text-muted-foreground">Không bắt buộc</span>
        <span className="flex-1" />
        {has && canManage && <button type="button" onClick={goKpi} className="text-[13px] font-medium text-primary hover:underline">Sửa KPI</button>}
      </div>
      {has ? (
        <>
          <div className="px-4 py-3 space-y-2">
            {cfg!.kpis.map(k => (
              <div key={k.id} className="flex items-baseline gap-2.5 text-[13px]">
                <span className="flex-1">{k.name}</span>
                <span className="font-semibold">{fmtTarget(k)}</span>
              </div>
            ))}
            <div className="text-xs text-muted-foreground">Người phụ trách: {cfg!.owner.split(" · ")[0]} · Kỳ đánh giá: Hằng tháng · Baseline: đo 14 ngày đầu</div>
          </div>
          <div className="border-t border-border px-4 py-3 space-y-2.5">
            <div className="text-[13px] font-semibold">Mức tự chủ theo loại việc</div>
            {classes.map(c => (
              <div key={c.id} className="flex flex-wrap items-center gap-2.5 px-3 py-2.5 rounded-lg bg-surface-muted/50">
                <span className="flex-[1_1_220px]">
                  <span className="block text-sm font-medium">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">{c.note}</span>
                </span>
                {pauses[c.id] ? (
                  <span className="inline-flex flex-col items-end gap-0.5">
                    <span className="inline-flex items-center h-7 px-2 rounded-md text-xs font-medium bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]">Tạm dừng do lỗi nghiêm trọng</span>
                    <span className="text-xs text-muted-foreground">Publish không mở lại loại việc này. {canManage ? "Mở lại ở Build › KPI." : `Chờ ${manager?.name ?? "Người phụ trách"} mở lại.`}</span>
                  </span>
                ) : c.level === "human" ? (
                  <span className="inline-flex items-center gap-1 h-7 px-2 rounded-full text-xs font-medium bg-[hsl(var(--destructive-soft))] text-[hsl(var(--destructive-strong))]">
                    <HugeiconsIcon icon={SquareLock01Icon} size={12} /> {LEVEL_LABEL.human}
                  </span>
                ) : (
                  <select aria-label={`Mức tự chủ cho ${c.name}`} disabled={!canManage} defaultValue={c.level} className="h-8 rounded-lg border border-border bg-background px-2 text-[13px]">
                    {(["L1", "L2", "L3"] as const).map(l => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
                  </select>
                )}
              </div>
            ))}
            <div className="flex gap-2 p-2.5 rounded-lg bg-primary-soft text-[13px] leading-relaxed text-primary-strong">
              <HugeiconsIcon icon={SparklesIcon} size={16} className="shrink-0 mt-0.5" />
              <span>AI đề xuất bắt đầu ở L2 vì Nhân sự số chưa có kết quả chạy thật. Sau 1 kỳ đạt KPI, bạn có thể xin lên L3 cho từng loại việc.</span>
            </div>
          </div>
        </>
      ) : (
        <div className="p-4 space-y-3">
          <p className="text-sm leading-relaxed text-foreground/80">Chưa có KPI. Vẫn gửi được yêu cầu. Nhân sự số sẽ giữ mức tự chủ L2 (đề xuất, người quyết) cho đến khi có KPI và qua 1 kỳ đánh giá.</p>
          {canManage ? (
            <button type="button" onClick={goKpi} className="h-8 px-2.5 rounded-md border border-border text-[13px] font-medium hover:bg-surface-muted inline-flex items-center gap-1.5">
              <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={1.5} /> Đề xuất KPI bằng AI
            </button>
          ) : (
            <p className="text-xs text-muted-foreground">{manager ? `Chỉ ${manager.name} (Người phụ trách) được đặt KPI.` : "Khai báo Người phụ trách ở Identity để đặt KPI."}</p>
          )}
        </div>
      )}
    </div>
  );
}
