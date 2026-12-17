import { useState } from "react";
import { toast } from "sonner";
import { AlarmClockIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Icon } from "./parts";
import {
  CAP_GROUPS, CAP_LEVEL_LABEL, COL_LABEL, WHO_LABEL, proactiveAgentStore, scrumTasks, useCorunLinks, useProactiveAgents,
  type CapId, type CapLevel, type WhoRule,
} from "./proactiveStore";

const LEVELS = Object.keys(CAP_LEVEL_LABEL) as CapLevel[];
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const WHO_ROWS = [["ask", "Ai được hỏi DW"], ["assign", "Ai được giao việc cho DW"], ["comment", "Ai được góp ý cách DW làm"]] as const;
const SAMPLE_TASKS = scrumTasks();
const COL_CHIP = { new: "chip-muted", doing: "chip-primary", waiting: "chip-warning", done: "chip-success", stopped: "chip-danger" } as const;
const CAP_COUNT = CAP_GROUPS.reduce((n, g) => n + g.caps.length, 0);
const linkCls = "text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-sm";

/** Mục Build > Proactive của một Nhân sự số. Proactive là một năng lực của DW: Bật một công tắc,
 *  rồi chỉnh mức cho từng năng lực. Trigger và lịch chỉ là cách DW được gọi dậy, không phải Proactive.
 *  Giao mục tiêu và làm việc hằng ngày với DW diễn ra ở Workspace. */
export function ProactiveTab({ agentId, agentName, readOnly, onOpenTriggers, onOpenChannels, onOpenCorun }: {
  agentId: string; agentName: string; readOnly?: boolean; onOpenTriggers: () => void; onOpenChannels: () => void; onOpenCorun: () => void;
}) {
  useProactiveAgents();
  const cfg = proactiveAgentStore.get(agentId, agentName);
  const [tab, setTab] = useState("caps");
  const set = (p: Parameters<typeof proactiveAgentStore.set>[2]) => proactiveAgentStore.set(agentId, agentName, p);
  const toggle = (on: boolean) => {
    set({ on });
    toast.success(on ? "Đã bật Proactive" : "Đã tắt Proactive", {
      description: on ? "Mọi năng lực bắt đầu ở mức Đề xuất: DW nêu việc nên làm, con người quyết." : "DW chỉ làm khi có người nhắn hoặc khi Trigger gọi.",
    });
  };
  const setLevel = (id: CapId, v: CapLevel) => set({ levels: { ...cfg.levels, [id]: v } });
  const setAll = (v: CapLevel) => {
    set({ levels: Object.fromEntries(Object.keys(cfg.levels).map(k => [k, v])) as Record<CapId, CapLevel> });
    toast.success(`Đã đặt cả ${CAP_COUNT} năng lực về mức ${CAP_LEVEL_LABEL[v].name}`);
  };
  const links = useCorunLinks(agentId);
  const onCount = Object.values(cfg.levels).filter(l => l !== "off").length;

  return (
    <div className="p-6 md:p-8 max-w-[960px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Proactive</h2>
            {cfg.on && <span className="chip chip-success">Đang bật · {onCount}/{CAP_COUNT} năng lực</span>}
          </div>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Proactive là một năng lực của DW: Sau khi được gọi dậy, DW tự quan sát, tự lên plan, tự tìm đến đúng người và theo việc đến cùng. Ở đây chỉ thiết lập; giao mục tiêu và làm việc với DW diễn ra ở Workspace.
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
          <div className="font-medium">DW này làm đúng việc được giao rồi dừng</div>
          <div className="text-sm text-muted-foreground max-w-md">
            Bật Proactive để DW tự lên plan, tự sang việc khác khi một bước bị vướng, tự liên lạc với Lead và đổi kênh khi quá hạn chờ. Guardrails và phân quyền dữ liệu vẫn áp dụng như cũ.
          </div>
          <Button className="mt-2" disabled={readOnly} onClick={() => toggle(true)}>Bật Proactive</Button>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-9 w-fit rounded-lg bg-muted p-[3px]">
            <TabsTrigger value="caps" className="rounded-md h-full">Năng lực</TabsTrigger>
            <TabsTrigger value="limits" className="rounded-md h-full">Giới hạn</TabsTrigger>
            <TabsTrigger value="board" className="rounded-md h-full">Bảng việc</TabsTrigger>
          </TabsList>

          <TabsContent value="caps" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-medium">Bốn mức của mỗi năng lực</h3>
                  <p className="text-sm text-muted-foreground mt-1">Mỗi năng lực chỉnh mức riêng. Nên bắt đầu ở Đề xuất rồi nâng dần.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" asChild>
                  <a href="/prototypes/proactive-capabilities.html" target="_blank" rel="noreferrer">Xem demo từng năng lực</a>
                </Button>
                <Select value="" disabled={readOnly} onValueChange={v => setAll(v as CapLevel)}>
                  <SelectTrigger className="h-9 w-52" aria-label="Đặt cùng một mức cho tất cả năng lực"><SelectValue placeholder="Đặt tất cả về mức..." /></SelectTrigger>
                  <SelectContent>{LEVELS.map(l => <SelectItem key={l} value={l}>{CAP_LEVEL_LABEL[l].name}</SelectItem>)}</SelectContent>
                </Select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {LEVELS.map(l => (
                  <div key={l} className="rounded-md bg-muted p-3">
                    <div className="text-sm font-medium">{CAP_LEVEL_LABEL[l].name}</div>
                    <div className="text-sm text-muted-foreground">{CAP_LEVEL_LABEL[l].desc}</div>
                  </div>
                ))}
              </div>
            </section>

            {CAP_GROUPS.map(g => (
              <section key={g.id} className="bg-card text-card-foreground border rounded-lg p-6">
                <h3 className="text-sm font-medium">{g.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{g.desc}</p>
                <div className="flex flex-col mt-2">
                  {g.caps.map(c => (
                    <div key={c.id} className="py-4 border-b last:border-b-0 last:pb-0 grid md:grid-cols-[1fr_176px] gap-4 items-start">
                      <div className="flex gap-3">
                        <span className="mt-0.5 size-6 shrink-0 rounded-full bg-muted text-muted-foreground text-xs font-medium tabular-nums flex items-center justify-center">{c.no}</span>
                        <div>
                          <Label htmlFor={`cap-${c.id}`} className={cn(cfg.levels[c.id] === "off" && "text-muted-foreground")}>{c.name}</Label>
                          <p className="text-sm text-muted-foreground mt-1">{c.does}</p>
                          <p className="text-sm text-muted-foreground mt-1"><span className="font-medium text-foreground">Giới hạn:</span> {c.limit}</p>
                          {c.id === "route" && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Tuyến đổi kênh, thời gian chờ và người được báo lên cấu hình trong <button type="button" className={linkCls} onClick={onOpenCorun}>Co-run gắn với DW</button>.
                            </p>
                          )}
                          {c.id === "scan" && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Lịch và sự kiện gọi DW dậy vẫn đặt ở <button type="button" className={linkCls} onClick={onOpenTriggers}>Triggers</button>. Trigger không phải là Proactive.
                            </p>
                          )}
                        </div>
                      </div>
                      <Select value={cfg.levels[c.id]} disabled={readOnly} onValueChange={v => setLevel(c.id, v as CapLevel)}>
                        <SelectTrigger id={`cap-${c.id}`} className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>{LEVELS.map(l => <SelectItem key={l} value={l}>{CAP_LEVEL_LABEL[l].name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </TabsContent>

          <TabsContent value="limits" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-medium">Lead và người làm việc cùng</h3>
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

            <section className="bg-card text-card-foreground border rounded-lg p-6 grid md:grid-cols-[1fr_176px] gap-4 items-start">
              <div>
                <Label htmlFor="daily-cap">Số tin chủ động tối đa mỗi người mỗi ngày</Label>
                <p className="text-sm text-muted-foreground mt-1">Hết số này, DW gom phần còn lại vào một tin tổng hợp cuối ngày. Tin báo sự cố không tính vào giới hạn.</p>
              </div>
              <Input id="daily-cap" type="number" min={1} max={50} className="h-9 tabular-nums" disabled={readOnly} value={cfg.dailyCap}
                onChange={e => set({ dailyCap: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} />
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <h3 className="text-sm font-medium">Tuyến đổi kênh và báo lên</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {links.length === 0 ? "DW chưa liên kết Co-run nào, nên chưa có tuyến đổi kênh. Khi quá thời gian chờ, DW chỉ nhắc lại trên kênh cũ."
                    : `DW đi theo tuyến của ${links.length} Co-run đã liên kết: Thời gian chờ, kênh kế tiếp và người được báo lên.`}
                </p>
              </div>
              <Button variant="outline" onClick={onOpenCorun}>{links.length === 0 ? "Liên kết Co-run" : "Xem Co-run đã liên kết"}</Button>
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <h3 className="text-sm font-medium">Tài khoản DW dùng</h3>
                <p className="text-sm text-muted-foreground mt-1">Khi tự liên lạc và tự rà kết nối, DW dùng đúng tài khoản người dựng DW đã thiết lập ở Kênh và Kết nối. Proactive không cấp thêm quyền nào.</p>
              </div>
              <Button variant="outline" onClick={onOpenChannels}>Mở Kênh</Button>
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
