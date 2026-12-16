// Mục "Mô hình" trong Build: chọn mô hình ngôn ngữ cho Nhân sự số, theo bố cục Console Production.
// Dữ liệu mẫu, lưu lựa chọn trong sessionStorage.
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CpuIcon, Tick02Icon, AiBrain01Icon, EyeIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

type Model = { id: string; name: string; vendor: string; desc: string; reasoning: boolean; vision: boolean; ctx: string; out: string };
export const MODELS: Model[] = [
  { id: "deepseek-v4-flash", name: "DeepSeek V4 Flash", vendor: "FPT Smart Cloud", desc: "Bản V4 Flash chính thức, mạnh về gọi công cụ và làm việc nhiều bước.", reasoning: true, vision: false, ctx: "1M token", out: "384K token" },
  { id: "deepseek-v41-flash", name: "DeepSeek V4.1 Flash", vendor: "FPT Smart Cloud", desc: "Bản cập nhật của V4 Flash, đọc được hình ảnh.", reasoning: true, vision: true, ctx: "1M token", out: "384K token" },
  { id: "gemma-4-26b", name: "Gemma 4 26B A4B IT", vendor: "FPT Smart Cloud", desc: "Mô hình đa phương thức nhỏ, phản hồi nhanh.", reasoning: true, vision: true, ctx: "128K token", out: "8K token" },
  { id: "qwen-4-35b", name: "Qwen 4 35B A3B", vendor: "FPT Smart Cloud", desc: "Mô hình đa phương thức cho chat và công việc nhiều bước.", reasoning: true, vision: true, ctx: "256K token", out: "32K token" },
];
const KEY = "agent-model:v1";
const load = (): Record<string, string> => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; } };
export const modelOf = (agentId: string) => MODELS.find(m => m.id === load()[agentId]) ?? MODELS[0];

function Caps({ m }: { m: Model }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {m.reasoning && <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-xs text-muted-foreground"><HugeiconsIcon icon={AiBrain01Icon} size={12} strokeWidth={1.5} /> Suy luận</span>}
      {m.vision && <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-xs text-muted-foreground"><HugeiconsIcon icon={EyeIcon} size={12} strokeWidth={1.5} /> Thị giác</span>}
    </div>
  );
}

export function ModelSection({ agentId, readOnly }: { agentId: string; readOnly?: boolean }) {
  const [cur, setCur] = useState(() => modelOf(agentId).id);
  const active = MODELS.find(m => m.id === cur) ?? MODELS[0];
  const use = (m: Model) => {
    const all = load(); all[agentId] = m.id; sessionStorage.setItem(KEY, JSON.stringify(all)); setCur(m.id);
    toast.success(`Đã chuyển sang ${m.name}`);
  };
  return (
    <div className="mx-auto w-full max-w-5xl px-8 py-6 space-y-6">
      <header className="flex items-start gap-3">
        <span className="h-9 w-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0"><HugeiconsIcon icon={CpuIcon} size={18} strokeWidth={1.5} /></span>
        <div>
          <h1 className="text-lg font-semibold">Mô hình</h1>
          <p className="text-sm text-muted-foreground max-w-xl">Chọn mô hình ngôn ngữ mà Nhân sự số này chạy. Bấm "Dùng" trên một mô hình để đặt làm mô hình đang kết nối.</p>
        </div>
      </header>

      <section aria-labelledby="model-cur" className="space-y-2">
        <h2 id="model-cur" className="text-xs font-medium text-muted-foreground">Đang kết nối</h2>
        <div className="rounded-lg border border-primary/30 bg-primary-soft/40 p-5 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base font-semibold">{active.name}</span>
            <span className="chip-success">Đang kết nối</span>
          </div>
          <p className="text-xs text-muted-foreground">{active.vendor}</p>
          <p className="text-sm">{active.desc}</p>
          <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
            <Caps m={active} />
            <span className="rounded-sm border border-border px-1.5 py-0.5">Cửa sổ ngữ cảnh <b className="text-foreground tabular-nums">{active.ctx}</b></span>
            <span className="rounded-sm border border-border px-1.5 py-0.5">Đầu ra tối đa <b className="text-foreground tabular-nums">{active.out}</b></span>
          </div>
        </div>
      </section>

      <section aria-labelledby="model-all" className="space-y-2">
        <h2 id="model-all" className="text-xs font-medium text-muted-foreground">Mô hình của Workspace <span className="tabular-nums">{MODELS.length}</span></h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {MODELS.map(m => {
            const on = m.id === active.id;
            return (
              <article key={m.id} className={`rounded-lg border bg-card p-4 flex flex-col gap-3 ${on ? "border-primary/40" : "border-border"}`}>
                <div>
                  <h3 className="text-sm font-semibold">{m.name}</h3>
                  <p className="text-xs text-muted-foreground">{m.vendor}</p>
                </div>
                <p className="text-sm text-muted-foreground flex-1">{m.desc}</p>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                  <Caps m={m} />
                  {on
                    ? <span className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-1 text-xs font-medium text-primary"><HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={1.5} /> Đang dùng</span>
                    : <button type="button" disabled={readOnly} onClick={() => use(m)} className="btn-primary h-8 px-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed">Dùng</button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
