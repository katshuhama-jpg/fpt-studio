import { evaluationStore } from "./evaluationStore";
import TestTab from "@/components/testsuite/TestTab";
import { MetricsSection } from "./MetricsSection";
import { PublishGateSection } from "./PublishGateSection";
import { useEvalNav, type EvalSection } from "./shared";

export { EVAL_SUBTABS } from "./shared";
export type { EvalSection } from "./shared";
export { evaluationStore } from "./evaluationStore";

/** Agent details → tab Evaluate. Section comes from ?section=, detail item from ?item=.
 * The older TestSetsSection/RunsSection stay in the repo but are no longer shown. */
export default function EvaluationTab({ agentId, section, readOnly }: {
  agentId: string; agentName: string; section: EvalSection; onRefineWithAI: () => void; readOnly?: boolean;
}) {
  // Seed synchronously so deep links (?item=run-…) resolve on first render.
  evaluationStore.ensure(agentId);
  // Test Suites / Lịch sử chạy: the Generate Testcase flow (Màn 1–6).
  if (section === "templates" || section === "metrics") return <ScoringSection agentId={agentId} section={section} readOnly={readOnly} />;
  if (section === "runs" || section === "test-sets") return <TestTab agentId={agentId} section={section} readOnly={readOnly} />;
  if (section === "publish") return <PublishGateSection agentId={agentId} />;
  return <TestTab agentId={agentId} section="test-sets" readOnly={readOnly} />;
}

/** Bước 2 - Bộ đánh giá: gộp Bộ đánh giá (cách chấm + ngưỡng) và Chỉ số đánh giá vào một mục, chuyển qua lại bằng tab. */
function ScoringSection({ agentId, section, readOnly }: { agentId: string; section: "templates" | "metrics"; readOnly?: boolean }) {
  const { go } = useEvalNav();
  const tabs: { id: "templates" | "metrics"; label: string }[] = [
    { id: "templates", label: "Bộ đánh giá" },
    { id: "metrics", label: "Chỉ số đánh giá" },
  ];
  return (
    <div>
      <div className={section === "templates" ? "mx-auto max-w-[1100px] px-8 pt-6" : "px-8 pt-6"}>
        <div role="tablist" aria-label="Cấu hình chấm điểm" className="inline-flex h-9 w-fit items-center rounded-lg bg-muted p-[3px]">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={section === t.id}
              onClick={() => go(t.id)}
              className={`h-full rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                section === t.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {section === "templates"
        ? <TestTab agentId={agentId} section="templates" readOnly={readOnly} />
        : <MetricsSection agentId={agentId} />}
    </div>
  );
}
