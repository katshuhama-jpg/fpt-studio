import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft01Icon, ArrowRight01Icon, Shield01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/proactive/parts";
import {
  CHANNELS, OWNERS, START_LABEL, TEMPLATES, WHO_LABEL, proactiveStore,
  type ChannelId, type NewDWInput, type StartKind, type TemplateId, type WhoRule,
} from "@/components/proactive/proactiveStore";

const STEPS = ["Giao vị trí", "Sổ tay", "Kênh và quyền dữ liệu", "Quyền với DW", "Nhịp và chạy thử"];
const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const START_KINDS = Object.keys(START_LABEL) as StartKind[];
const DATA_SCOPES = ["Knowledge của phòng", "Connector đã cấp cho DW", "Bảng công việc của nhóm"];

function fromTemplate(t: TemplateId): Pick<NewDWInput, "template" | "name" | "team" | "goal"> {
  return { template: t, name: TEMPLATES[t].name, team: TEMPLATES[t].team, goal: TEMPLATES[t].goal };
}

export default function ProactiveDWCreate() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [form, setForm] = useState<NewDWInput>({
    ...fromTemplate("buy"), owner: OWNERS[0],
    channels: { workspace: true, teams: true, outlook: false, fptchat: false },
    ask: "scope", assign: "pick", comment: "owner",
    starts: { time: true, event: true, self: true, scan: true }, trialLen: "2 tuần",
  });
  const set = (p: Partial<NewDWInput>) => setForm(f => ({ ...f, ...p }));
  const nameMissing = tried && !form.name.trim();
  const goalMissing = tried && !form.goal.trim();

  const next = () => {
    if (step === 0 && (!form.name.trim() || !form.goal.trim())) { setTried(true); return; }
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    const id = proactiveStore.create(form);
    toast.success(`Đã tạo ${form.name.trim()}`, { description: `DW bắt đầu chạy thử có giám sát trong ${form.trialLen}.` });
    nav(`/proactive-dw/${id}?tab=onboard`);
  };

  return (
    <div className="p-6 md:p-8 max-w-[960px] mx-auto flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={() => nav("/proactive-dw")}>
          <Icon icon={ArrowLeft01Icon} /> Proactive DW
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Tạo DW Always-on</h1>
        <p className="text-sm text-muted-foreground mt-1">Giao mục tiêu, không giao từng bước. Năm bước dưới đây đưa một DW vào làm việc.</p>
      </div>

      <ol className="flex flex-wrap gap-2" aria-label="Các bước tạo DW">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "h-9 px-3 rounded-md text-sm font-medium flex items-center gap-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                i === step ? "bg-primary-soft text-primary" : i < step ? "bg-muted text-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {i < step && <Icon icon={Tick02Icon} className="text-success" />}
              {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-6">
        {step === 0 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Giao vị trí</h2>
              <p className="text-sm text-muted-foreground mt-1">Chọn một mẫu vị trí rồi chỉnh lại. Mục tiêu là điều DW chịu trách nhiệm, viết bằng lời thường.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {TEMPLATE_IDS.map(t => (
                <button
                  key={t} type="button" aria-pressed={form.template === t} onClick={() => set(fromTemplate(t))}
                  className={cn(
                    "rounded-md border p-3 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    form.template === t ? "border-primary bg-primary-soft text-primary" : "bg-background hover:bg-surface-muted",
                  )}
                >
                  {TEMPLATES[t].label}
                </button>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="dw-name">Tên DW</Label>
                <Input id="dw-name" className="h-9" value={form.name} aria-invalid={nameMissing} onChange={e => set({ name: e.target.value })} />
                {nameMissing && <p className="text-sm text-destructive">Hãy đặt tên cho DW.</p>}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="dw-team">Thuộc đơn vị</Label>
                <Input id="dw-team" className="h-9" value={form.team} onChange={e => set({ team: e.target.value })} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="dw-goal">Mục tiêu được giao</Label>
              <Textarea id="dw-goal" rows={2} value={form.goal} aria-invalid={goalMissing} onChange={e => set({ goal: e.target.value })} />
              {goalMissing && <p className="text-sm text-destructive">DW cần một mục tiêu để tự lên kế hoạch.</p>}
            </div>
            <div className="flex flex-col gap-2 md:max-w-sm">
              <Label>Người phụ trách</Label>
              <Select value={form.owner} onValueChange={v => set({ owner: v })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">Mỗi DW có đúng một người phụ trách. Người này duyệt, chỉnh hướng và dừng DW được.</p>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Sổ tay</h2>
              <p className="text-sm text-muted-foreground mt-1">Việc nào thì làm theo luồng nào. Đây là các luồng có sẵn của mẫu {TEMPLATES[form.template].label}, chỉnh chi tiết sau khi tạo.</p>
            </div>
            <div className="flex flex-col">
              {TEMPLATES[form.template].flows.map(([name, when, text]) => (
                <div key={name} className="py-3 border-b last:border-b-0 grid md:grid-cols-[220px_1fr] gap-2">
                  <div>
                    <div className="text-sm font-medium">{name}</div>
                    <span className="chip chip-muted mt-1">{when}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Kênh và quyền dữ liệu</h2>
              <p className="text-sm text-muted-foreground mt-1">DW có tài khoản riêng. Chọn nơi DW được nhắn và nhận tin.</p>
            </div>
            <div className="flex flex-col">
              {CHANNELS.map(c => (
                <div key={c.id} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor={`ch-${c.id}`}>{c.name}</Label>
                    <p className="text-sm text-muted-foreground">{c.desc}</p>
                  </div>
                  <Switch
                    id={`ch-${c.id}`} checked={form.channels[c.id]} disabled={c.id === "workspace"}
                    onCheckedChange={v => set({ channels: { ...form.channels, [c.id]: v } as Record<ChannelId, boolean> })}
                  />
                </div>
              ))}
            </div>
            <div>
              <div className="text-sm font-medium">Dữ liệu DW được dùng khi tự làm việc</div>
              <div className="flex flex-wrap gap-2 mt-2">{DATA_SCOPES.map(d => <span key={d} className="chip chip-muted">{d}</span>)}</div>
              <p className="text-sm text-muted-foreground mt-2">Việc DW tự bắt đầu dùng đúng quyền đã cấp cho DW, giống khi làm việc trong chat.</p>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Quyền với DW</h2>
              <p className="text-sm text-muted-foreground mt-1">Ai được làm gì với DW này. Phần này tách khỏi Guardrails: Guardrails quy định DW không được làm gì, còn đây quy định ai được nhờ DW.</p>
            </div>
            {([["ask", "Hỏi DW"], ["assign", "Giao việc"], ["comment", "Góp ý"]] as const).map(([key, label]) => (
              <div key={key} className="grid md:grid-cols-[160px_1fr] gap-2 items-center">
                <Label>{label}</Label>
                <Select value={form[key]} onValueChange={v => set({ [key]: v as WhoRule })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{WHO_RULES.map(w => <SelectItem key={w} value={w}>{WHO_LABEL[w]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <p className="text-sm text-muted-foreground">Người không có quyền nhắn DW thì DW từ chối, nói rõ ai làm được việc đó và lưu vết lần từ chối.</p>
          </>
        )}

        {step === 4 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Nhịp và chạy thử</h2>
              <p className="text-sm text-muted-foreground mt-1">Chọn những cách DW được tự bắt đầu việc.</p>
            </div>
            <div className="flex flex-col">
              {START_KINDS.map(k => (
                <div key={k} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor={`st-${k}`}>{START_LABEL[k].name}</Label>
                    <p className="text-sm text-muted-foreground">{START_LABEL[k].desc}</p>
                  </div>
                  <Switch id={`st-${k}`} checked={form.starts[k]} onCheckedChange={v => set({ starts: { ...form.starts, [k]: v } })} />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 md:max-w-sm">
              <Label>Chạy thử có giám sát</Label>
              <Select value={form.trialLen} onValueChange={v => set({ trialLen: v })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{["1 tuần", "2 tuần"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">Trong thời gian chạy thử, mọi việc ở mức hỏi trước.</p>
            </div>
            <div className="bg-muted rounded-md p-4 text-sm flex flex-col gap-1">
              <div className="font-medium">Xem lại</div>
              <div><span className="text-muted-foreground">DW:</span> {form.name} - {form.team}</div>
              <div><span className="text-muted-foreground">Mục tiêu:</span> {form.goal}</div>
              <div><span className="text-muted-foreground">Người phụ trách:</span> {form.owner}</div>
              <div><span className="text-muted-foreground">Kênh:</span> {CHANNELS.filter(c => form.channels[c.id]).map(c => c.name).join(", ")}</div>
            </div>
            <div className="flex gap-2 text-sm text-muted-foreground">
              <Icon icon={Shield01Icon} className="mt-0.5" />
              <p>Governance: Guardrails, phân quyền dữ liệu và lưu vết áp dụng cho việc DW tự bắt đầu giống như khi làm việc trong chat.</p>
            </div>
          </>
        )}
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => (step === 0 ? nav("/proactive-dw") : setStep(step - 1))}>
          {step === 0 ? "Hủy" : "Quay lại"}
        </Button>
        <Button onClick={next}>
          {step === STEPS.length - 1 ? "Tạo và chạy thử" : "Tiếp tục"} {step < STEPS.length - 1 && <Icon icon={ArrowRight01Icon} />}
        </Button>
      </div>
    </div>
  );
}
