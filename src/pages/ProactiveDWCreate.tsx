import { useMemo, useState } from "react";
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
  CHANNELS, EXISTING_DWS, OWNERS, START_LABEL, TEMPLATES, WHO_LABEL, proactiveStore, suggestTemplates,
  type ChannelId, type ExistingDW, type NewDWInput, type StartKind, type TemplateId, type WhoRule,
} from "@/components/proactive/proactiveStore";

// Mỗi bước trả lời một câu hỏi. Tên bước ngắn, câu hỏi đầy đủ nằm ở đầu thẻ.
const STEPS = [
  { tab: "Mục tiêu", q: "Bạn muốn DW lo việc gì?", hint: "Chỉ cần nói kết quả bạn muốn. DW sẽ tự lên kế hoạch và tự bắt đầu việc." },
  { tab: "Cách làm", q: "DW làm việc này theo cách nào?", hint: "Sổ tay là cách làm của DW: Việc nào thì bắt đầu khi nào và làm những bước gì." },
  { tab: "Kênh", q: "DW liên lạc qua đâu?", hint: "DW có tài khoản riêng. Chọn nơi DW được nhắn và nhận tin." },
  { tab: "Quyền", q: "Ai được nhờ DW?", hint: "Guardrails quy định DW không được làm gì. Phần này quy định ai được hỏi, giao việc và góp ý cho DW." },
  { tab: "Chạy thử", q: "DW được tự bắt đầu việc khi nào?", hint: "Chọn những cách DW được tự bắt đầu, rồi cho DW chạy thử có giám sát." },
];
const TEMPLATE_IDS = (Object.keys(TEMPLATES) as TemplateId[]).filter(t => t !== "blank");
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const START_KINDS = Object.keys(START_LABEL) as StartKind[];
const DATA_SCOPES = ["Knowledge của phòng", "Connector đã cấp cho DW", "Bảng công việc của nhóm"];
const GOAL_EXAMPLES = [
  "Mọi đơn đặt hàng được nhà cung cấp xác nhận đúng hạn",
  "Không yêu cầu nào của khách hàng chờ quá 4 giờ",
  "Không hồ sơ ứng viên nào chờ quá 2 ngày",
];
const choice = (on: boolean) => cn(
  "rounded-md border p-3 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
  on ? "border-primary bg-primary-soft" : "bg-background hover:bg-surface-muted",
);

export default function ProactiveDWCreate() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [mode, setMode] = useState<"existing" | "new" | null>(null);
  const [picked, setPicked] = useState<TemplateId | null>(null); // Sổ tay mẫu người dùng tự chọn; null = theo gợi ý
  const [form, setForm] = useState<NewDWInput>({
    template: "blank", name: "", team: "", goal: "", owner: OWNERS[0],
    channels: { workspace: true, teams: true, outlook: false, fptchat: false },
    ask: "scope", assign: "pick", comment: "owner",
    starts: { time: true, event: true, self: true, scan: true }, trialLen: "2 tuần",
  });
  const set = (p: Partial<NewDWInput>) => setForm(f => ({ ...f, ...p }));

  const best = useMemo(() => suggestTemplates(form.goal, 1)[0], [form.goal]);
  const suggested: TemplateId | null = best?.hits.length ? best.id : null;
  const existing = EXISTING_DWS.find(e => e.id === form.existing);
  const template: TemplateId = picked ?? suggested ?? existing?.suggest ?? "blank";
  const tpl = TEMPLATES[template];
  // DW đang có hợp với mục tiêu được đưa lên đầu.
  const existingSorted = useMemo(
    () => [...EXISTING_DWS].sort((a, b) => Number(b.suggest === suggested) - Number(a.suggest === suggested)),
    [suggested],
  );

  const goalMissing = tried && !form.goal.trim();
  const modeMissing = tried && !mode;
  const existingMissing = tried && mode === "existing" && !form.existing;
  const nameMissing = tried && mode === "new" && !form.name.trim();

  const pickExisting = (e: ExistingDW) => set({ existing: e.id, name: e.name, team: e.team, owner: e.owner });
  const chooseMode = (m: "existing" | "new") => {
    if (m === mode) return;
    setMode(m);
    set(m === "new"
      ? { existing: undefined, name: suggested ? TEMPLATES[suggested].name : "", team: suggested ? TEMPLATES[suggested].team : "" }
      : { name: "", team: "" });
  };

  const next = () => {
    if (step === 0) {
      const ok = form.goal.trim() && mode && (mode === "existing" ? form.existing : form.name.trim());
      if (!ok) { setTried(true); return; }
    }
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    const id = proactiveStore.create({ ...form, template });
    toast.success(mode === "existing" ? `${form.name} đã thành Proactive DW` : `Đã tạo ${form.name.trim()}`, {
      description: `DW bắt đầu chạy thử có giám sát trong ${form.trialLen}.`,
    });
    nav(`/proactive-dw/${id}?tab=onboard`);
  };

  return (
    <div className="p-6 md:p-8 max-w-[880px] mx-auto flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={() => nav("/proactive-dw")}>
          <Icon icon={ArrowLeft01Icon} /> Proactive DW
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Thêm Proactive DW</h1>
        <p className="text-sm text-muted-foreground mt-1">Proactive DW là Digital Worker tự bắt đầu việc theo mục tiêu được giao. Bạn trả lời năm câu hỏi, mỗi bước một câu.</p>
      </div>

      <ol className="flex flex-wrap items-center gap-2" aria-label="Các bước">
        {STEPS.map((s, i) => (
          <li key={s.tab}>
            <button
              type="button" onClick={() => i < step && setStep(i)} disabled={i > step} aria-current={i === step ? "step" : undefined}
              className={cn(
                "h-9 px-3 rounded-md text-sm font-medium flex items-center gap-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                i === step ? "bg-primary-soft text-primary" : i < step ? "bg-muted text-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {i < step && <Icon icon={Tick02Icon} className="text-success" />}
              {s.tab}
            </button>
          </li>
        ))}
        <li className="text-sm text-muted-foreground tabular-nums ml-auto">Bước {step + 1}/{STEPS.length}</li>
      </ol>

      <div className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-6">
        <div>
          <h2 className="text-lg font-semibold">{STEPS[step].q}</h2>
          <p className="text-sm text-muted-foreground mt-1">{STEPS[step].hint}</p>
        </div>

        {step === 0 && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="dw-goal" className="sr-only">Mục tiêu</Label>
              <Textarea
                id="dw-goal" rows={2} autoFocus value={form.goal} aria-invalid={goalMissing}
                placeholder="Ví dụ: Không yêu cầu nào của khách hàng chờ quá 4 giờ"
                onChange={e => set({ goal: e.target.value })}
              />
              {goalMissing && <p className="text-sm text-destructive">Hãy viết một câu về việc bạn muốn DW lo.</p>}
              {!form.goal.trim() && (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-sm text-muted-foreground">Chưa biết viết gì? Bấm một câu mẫu:</span>
                  {GOAL_EXAMPLES.map(g => (
                    <Button key={g} variant="link" size="sm" className="h-auto p-0" onClick={() => set({ goal: g })}>{g}</Button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium">Giao việc này cho DW nào?</div>
              <div className="grid md:grid-cols-2 gap-2" role="radiogroup" aria-label="Giao việc này cho DW nào">
                <button type="button" role="radio" aria-checked={mode === "existing"} onClick={() => chooseMode("existing")} className={choice(mode === "existing")}>
                  <div className={cn("text-sm font-medium", mode === "existing" && "text-primary")}>Một DW đang có</div>
                  <div className="text-sm text-muted-foreground mt-1">DW giữ nguyên hướng dẫn, Knowledge và Connector, chỉ thêm khả năng tự bắt đầu việc.</div>
                </button>
                <button type="button" role="radio" aria-checked={mode === "new"} onClick={() => chooseMode("new")} className={choice(mode === "new")}>
                  <div className={cn("text-sm font-medium", mode === "new" && "text-primary")}>Một DW mới</div>
                  <div className="text-sm text-muted-foreground mt-1">Tạo DW riêng cho việc này.</div>
                </button>
              </div>
              {modeMissing && <p className="text-sm text-destructive">Hãy chọn một trong hai.</p>}
            </div>

            {mode === "existing" && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-col" role="radiogroup" aria-label="DW đang có">
                  {existingSorted.map(e => {
                    const on = form.existing === e.id;
                    return (
                      <button
                        key={e.id} type="button" role="radio" aria-checked={on} onClick={() => pickExisting(e)}
                        className={cn(
                          "py-3 px-3 border-b last:border-b-0 flex flex-wrap items-center justify-between gap-2 text-left rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                          on ? "bg-primary-soft" : "hover:bg-surface-muted",
                        )}
                      >
                        <span>
                          <span className={cn("block text-sm font-medium", on && "text-primary")}>{e.name}</span>
                          <span className="block text-sm text-muted-foreground">{e.team} - Người phụ trách: {e.owner}</span>
                        </span>
                        {e.suggest === suggested && <span className="chip chip-success">Hợp với mục tiêu</span>}
                      </button>
                    );
                  })}
                </div>
                {existingMissing && <p className="text-sm text-destructive">Hãy chọn một DW.</p>}
              </div>
            )}

            {mode === "new" && (
              <>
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
                <div className="flex flex-col gap-2 md:max-w-sm">
                  <Label>Người phụ trách</Label>
                  <Select value={form.owner} onValueChange={v => set({ owner: v })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">Người này duyệt, chỉnh hướng và dừng DW được.</p>
                </div>
              </>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <div className="bg-muted rounded-md p-4 text-sm flex flex-col gap-1">
              <div className="font-medium">
                {template === "blank" ? "Chưa có Sổ tay mẫu nào khớp với mục tiêu này" : `Sổ tay mẫu: ${tpl.label}`}
              </div>
              <div className="text-muted-foreground">
                {picked ? "Bạn đã tự chọn mẫu này."
                  : suggested ? `Được gợi ý vì mục tiêu của bạn nhắc đến: ${best.hits.join(", ")}.`
                  : existing ? `Được gợi ý theo ${existing.name}.`
                  : "DW bắt đầu với một luồng cơ bản. Bạn viết thêm luồng sau khi tạo, hoặc chọn một mẫu gần giống bên dưới."}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium">Với Sổ tay này, DW sẽ làm các việc sau</div>
              <div className="flex flex-col mt-2">
                {tpl.flows.map(([name, when, text]) => (
                  <div key={name} className="py-3 border-b last:border-b-0 grid md:grid-cols-[220px_1fr] gap-2">
                    <div>
                      <div className="text-sm font-medium">{name}</div>
                      <div className="text-sm text-muted-foreground">Bắt đầu: {when}</div>
                    </div>
                    <p className="text-sm">{text}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground mt-2">Bạn sửa từng luồng và mức tự làm của từng bước sau khi tạo.</p>
            </div>

            <div className="flex flex-col gap-2 md:max-w-sm">
              <Label>Không đúng việc của bạn? Đổi Sổ tay mẫu</Label>
              <Select value={template} onValueChange={v => setPicked(v as TemplateId)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TEMPLATE_IDS.map(t => <SelectItem key={t} value={t}>{TEMPLATES[t].label}{t === suggested ? " (gợi ý)" : ""}</SelectItem>)}
                  <SelectItem value="blank">Sổ tay trống, tự viết từ đầu</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex flex-col">
              {CHANNELS.map(c => (
                <div key={c.id} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor={`ch-${c.id}`}>{c.name}</Label>
                    <p className="text-sm text-muted-foreground">{c.desc}{c.id === "workspace" ? " Luôn bật." : ""}</p>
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
              <p className="text-sm text-muted-foreground mt-2">Khi tự bắt đầu việc, DW chỉ dùng đúng dữ liệu đã được cấp, giống khi làm việc trong chat.</p>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            {([["ask", "Ai được hỏi DW"], ["assign", "Ai được giao việc cho DW"], ["comment", "Ai được góp ý cách DW làm"]] as const).map(([key, label]) => (
              <div key={key} className="grid md:grid-cols-[220px_1fr] gap-2 items-center">
                <Label>{label}</Label>
                <Select value={form[key]} onValueChange={v => set({ [key]: v as WhoRule })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{WHO_RULES.map(w => <SelectItem key={w} value={w}>{WHO_LABEL[w]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <p className="text-sm text-muted-foreground">Người không có quyền mà nhắn DW thì DW từ chối, nói rõ ai làm được việc đó và lưu vết lần từ chối.</p>
          </>
        )}

        {step === 4 && (
          <>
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
              <Label>Chạy thử có giám sát trong</Label>
              <Select value={form.trialLen} onValueChange={v => set({ trialLen: v })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{["1 tuần", "2 tuần"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">Trong thời gian chạy thử, việc gì DW cũng hỏi người phụ trách trước khi làm.</p>
            </div>
            <div className="bg-muted rounded-md p-4 text-sm flex flex-col gap-1">
              <div className="font-medium">Xem lại trước khi tạo</div>
              <div><span className="text-muted-foreground">Mục tiêu:</span> {form.goal}</div>
              <div><span className="text-muted-foreground">DW:</span> {form.name}{form.team ? ` - ${form.team}` : ""}{mode === "existing" ? " (DW đang có)" : " (DW mới)"}</div>
              <div><span className="text-muted-foreground">Người phụ trách:</span> {form.owner}</div>
              <div><span className="text-muted-foreground">Sổ tay mẫu:</span> {template === "blank" ? "Sổ tay trống" : tpl.label}</div>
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
