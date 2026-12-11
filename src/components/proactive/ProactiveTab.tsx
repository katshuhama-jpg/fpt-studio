import { useState } from "react";
import { toast } from "sonner";
import { AlarmClockIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Icon } from "./parts";
import {
  COL_LABEL, START_LABEL, TEMPLATES, WHO_LABEL, proactiveAgentStore, scrumTasks, useProactiveAgents,
  type StartKind, type TemplateId, type WhoRule,
} from "./proactiveStore";

const START_KINDS = Object.keys(START_LABEL) as StartKind[];
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const TEMPLATE_IDS = (Object.keys(TEMPLATES) as TemplateId[]).filter(t => t !== "blank");
const WHO_ROWS = [["ask", "Ai được hỏi DW"], ["assign", "Ai được giao việc cho DW"], ["comment", "Ai được góp ý cách DW làm"]] as const;
const SAMPLE_TASKS = scrumTasks();
const COL_CHIP = { new: "chip-muted", doing: "chip-primary", waiting: "chip-warning", done: "chip-success", stopped: "chip-danger" } as const;

/** Mục Build > Proactive của một Nhân sự số: bật khả năng tự bắt đầu việc và thiết lập giới hạn.
 *  Giao mục tiêu và làm việc hằng ngày với DW diễn ra ở Workspace. */
export function ProactiveTab({ agentId, agentName, readOnly, onOpenTriggers, onOpenChannels }: {
  agentId: string; agentName: string; readOnly?: boolean; onOpenTriggers: () => void; onOpenChannels: () => void;
}) {
  useProactiveAgents();
  const cfg = proactiveAgentStore.get(agentId, agentName);
  const [tab, setTab] = useState("setup");
  const set = (p: Parameters<typeof proactiveAgentStore.set>[2]) => proactiveAgentStore.set(agentId, agentName, p);
  const toggle = (on: boolean) => {
    set({ on, trial: on ? true : cfg.trial });
    toast.success(on ? "Đã bật Proactive" : "Đã tắt Proactive", {
      description: on ? `DW chạy thử có giám sát trong ${cfg.trialLen}: Việc gì cũng hỏi trước khi làm.` : "DW chỉ làm việc khi có người nhắn hoặc theo Triggers đã đặt.",
    });
  };
  const tpl = TEMPLATES[cfg.template];

  return (
    <div className="p-6 md:p-8 max-w-[960px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Proactive</h2>
            {cfg.on && <span className={cn("chip", cfg.trial ? "chip-info" : "chip-success")}>{cfg.trial ? "Đang chạy thử" : "Đang bật"}</span>}
          </div>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Cho DW tự bắt đầu việc theo mục tiêu được giao, tự lên kế hoạch và theo việc đến cùng. Ở đây chỉ thiết lập; giao mục tiêu và làm việc với DW diễn ra ở Workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="proactive-on">Bật Proactive</Label>
          <Switch id="proactive-on" checked={cfg.on} disabled={readOnly} onCheckedChange={toggle} />
        </div>
      </div>

      {!cfg.on ? (
        <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
          <Icon icon={AlarmClockIcon} size={24} className="text-muted-foreground" />
          <div className="font-medium">DW này đang chỉ làm khi có người nhắn</div>
          <div className="text-sm text-muted-foreground max-w-md">
            Bật Proactive để DW tự bắt đầu việc khi đến giờ, khi có chuyện xảy ra, khi tự hẹn quay lại hoặc khi tự đi rà. Guardrails và phân quyền dữ liệu vẫn áp dụng như cũ.
          </div>
          <Button className="mt-2" disabled={readOnly} onClick={() => toggle(true)}>Bật Proactive</Button>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-9 w-fit rounded-lg bg-muted p-[3px]">
            <TabsTrigger value="setup" className="rounded-md h-full">Thiết lập</TabsTrigger>
            <TabsTrigger value="handbook" className="rounded-md h-full">Sổ tay</TabsTrigger>
            <TabsTrigger value="board" className="rounded-md h-full">Bảng việc</TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <section className="bg-card text-card-foreground border rounded-lg p-6">
              <h3 className="text-sm font-medium">DW được tự bắt đầu việc khi nào</h3>
              <div className="flex flex-col mt-2">
                {START_KINDS.map(k => (
                  <div key={k} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
                    <div>
                      <Label htmlFor={`ps-${k}`}>{START_LABEL[k].name}</Label>
                      <p className="text-sm text-muted-foreground">{START_LABEL[k].desc}</p>
                    </div>
                    <Switch id={`ps-${k}`} checked={cfg.starts[k]} disabled={readOnly} onCheckedChange={v => set({ starts: { ...cfg.starts, [k]: v } })} />
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Lịch và sự kiện cụ thể đặt ở <button type="button" className="text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-sm" onClick={onOpenTriggers}>Triggers</button>.
                Kênh DW dùng để nhắn đặt ở <button type="button" className="text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-sm" onClick={onOpenChannels}>Kênh</button>.
              </p>
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-medium">Ai được nhờ DW</h3>
                <p className="text-sm text-muted-foreground mt-1">Guardrails quy định DW không được làm gì. Phần này quy định ai được hỏi, giao việc và góp ý cho DW.</p>
              </div>
              {WHO_ROWS.map(([key, label]) => (
                <div key={key} className="grid md:grid-cols-[220px_1fr] gap-2 items-center">
                  <Label>{label}</Label>
                  <Select value={cfg[key]} disabled={readOnly} onValueChange={v => set({ [key]: v as WhoRule })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{WHO_RULES.map(w => <SelectItem key={w} value={w}>{WHO_LABEL[w]}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ))}
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-medium">Chạy thử có giám sát</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {cfg.trial ? `Đang chạy thử ${cfg.trialLen}: Việc gì DW cũng hỏi người phụ trách trước khi làm.` : "Đã chạy chính thức. DW làm theo mức tự làm ghi trong Sổ tay."}
                </p>
              </div>
              <Button variant="outline" disabled={readOnly} onClick={() => { set({ trial: !cfg.trial }); toast.success(cfg.trial ? "DW đã chạy chính thức" : "DW quay lại chạy thử"); }}>
                {cfg.trial ? "Kết thúc chạy thử" : "Quay lại chạy thử"}
              </Button>
            </section>
          </TabsContent>

          <TabsContent value="handbook" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <p className="text-sm text-muted-foreground max-w-xl">Sổ tay là cách làm của DW: Việc nào thì bắt đầu khi nào và làm những bước gì.</p>
              <div className="flex flex-col gap-2 w-64">
                <Label>Sổ tay mẫu</Label>
                <Select value={cfg.template} disabled={readOnly} onValueChange={v => set({ template: v as TemplateId })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_IDS.map(t => <SelectItem key={t} value={t}>{TEMPLATES[t].label}</SelectItem>)}
                    <SelectItem value="blank">Sổ tay trống</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <section className="bg-card text-card-foreground border rounded-lg px-6">
              {tpl.flows.map(([name, when, text]) => (
                <div key={name} className="py-4 border-b last:border-b-0 grid md:grid-cols-[240px_1fr] gap-2">
                  <div>
                    <div className="text-sm font-medium">{name}</div>
                    <div className="text-sm text-muted-foreground">Bắt đầu: {when}</div>
                  </div>
                  <p className="text-sm">{text}</p>
                </div>
              ))}
            </section>
          </TabsContent>

          <TabsContent value="board" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground max-w-xl">Xem DW đang làm gì để giám sát. Giao việc, trả lời câu hỏi và duyệt diễn ra ở Workspace.</p>
              <Button variant="outline" asChild>
                <a href="/prototypes/proactive-dw-workspace.html" target="_blank" rel="noreferrer">Xem demo Workspace</a>
              </Button>
            </div>
            <section className="bg-card text-card-foreground border rounded-lg">
              <Table className="text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground font-medium">Việc</TableHead>
                    <TableHead className="text-muted-foreground font-medium">Bắt đầu vì</TableHead>
                    <TableHead className="text-muted-foreground font-medium">Trạng thái</TableHead>
                    <TableHead className="text-muted-foreground font-medium text-right">Tiến độ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SAMPLE_TASKS.map(t => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <div className="font-medium">{t.title}</div>
                        <div className="text-sm text-muted-foreground">{t.meta}</div>
                      </TableCell>
                      <TableCell>{t.selfStarted ? t.how : `${t.how} (${t.from})`}</TableCell>
                      <TableCell><span className={cn("chip", COL_CHIP[t.col])}>{COL_LABEL[t.col]}</span></TableCell>
                      <TableCell className="text-right tabular-nums">
                        {t.steps.length ? `${t.steps.filter(s => s.state === "done").length}/${t.steps.length} bước` : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            <p className="text-sm text-muted-foreground">Dữ liệu minh họa, lấy theo ví dụ một DW hỗ trợ nhóm Scrum.</p>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
