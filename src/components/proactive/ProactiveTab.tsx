import { useState } from "react";
import { toast } from "sonner";
import { AlarmClockIcon } from "@hugeicons/core-free-icons";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  CAP_GROUPS, CAP_LEVEL_LABEL, COL_LABEL, SCAN_EVERY, WHO_LABEL, bgRunTimes, proactiveAgentStore, scrumTasks, useCorunLinks, useProactiveAgents,
  type CapId, type CapLevel, type ScanEvery, type WhoRule,
} from "./proactiveStore";

const LEVELS = Object.keys(CAP_LEVEL_LABEL) as CapLevel[];
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const WHO_ROWS = [["ask", "Ai được hỏi DW"], ["assign", "Ai được giao việc cho DW"], ["comment", "Ai được góp ý cách DW làm"]] as const;
const SAMPLE_TASKS = scrumTasks();
const COL_CHIP = { new: "chip-muted", doing: "chip-primary", waiting: "chip-warning", done: "chip-success", stopped: "chip-danger" } as const;
const CAP_COUNT = CAP_GROUPS.reduce((n, g) => n + g.caps.length, 0);
const SCAN_OPTIONS = Object.keys(SCAN_EVERY) as ScanEvery[];
/** Kết quả minh họa của các lượt đã chạy: Phần lớn lượt tự thức kết thúc bằng im lặng. */
const RUN_RESULTS = [["Im lặng", "chip-muted"], ["Im lặng", "chip-muted"], ["Báo cho Lead", "chip-primary"], ["Im lặng", "chip-muted"], ["Đề xuất một việc", "chip-warning"]] as const;
const CREDIT_PER_RUN = 3; // số minh họa, chưa có mức credit thật cho một lượt chạy ngầm
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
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
  const [confirmOn, setConfirmOn] = useState(false);
  const runs = bgRunTimes(cfg.scanEvery, cfg.workHours);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const doneRuns = runs.filter(m => m <= nowMin);
  const nextRun = runs.find(m => m > nowMin);
  const askToggle = (on: boolean) => (on ? setConfirmOn(true) : toggle(false));
  const toggleBg = (bg: boolean) => {
    set({ bg });
    toast.success(bg ? "Đã bật chạy ngầm" : "Đã tắt chạy ngầm", {
      description: bg ? `DW tự thức ${runs.length} lượt mỗi ngày, mỗi lượt trừ credit của Space.` : "DW không tự thức nữa nên không tốn thêm credit. Việc có người giao và Trigger vẫn chạy.",
    });
  };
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
          <Switch id="proactive-on" checked={cfg.on} disabled={readOnly} onCheckedChange={askToggle} />
        </div>
      </div>

      {!cfg.on ? (
        <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
          <Icon icon={AlarmClockIcon} size={24} className="text-muted-foreground" />
          <div className="font-medium">DW này làm đúng việc được giao rồi dừng</div>
          <div className="text-sm text-muted-foreground max-w-md">
            Bật Proactive để DW tự lên plan, tự sang việc khác khi một bước bị vướng, tự liên lạc với Lead và đổi kênh khi quá hạn chờ. Guardrails và phân quyền dữ liệu vẫn áp dụng như cũ.
          </div>
          <Button className="mt-2" disabled={readOnly} onClick={() => askToggle(true)}>Bật Proactive</Button>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-9 w-fit rounded-lg bg-muted p-[3px]">
            <TabsTrigger value="caps" className="rounded-md h-full">Năng lực</TabsTrigger>
            <TabsTrigger value="bg" className="rounded-md h-full">Chạy ngầm</TabsTrigger>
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

          <TabsContent value="bg" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <Label htmlFor="bg-on">Cho DW tự chạy ngầm</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  DW tự thức theo nhịp để rà kết nối, xem lại mục tiêu và theo các việc đang chờ. Mỗi lượt tự thức trừ credit của Space, kể cả khi DW không thấy gì đáng báo. Tắt thì DW chỉ làm khi có người giao việc hoặc Trigger gọi.
                </p>
              </div>
              <Switch id="bg-on" checked={cfg.bg} disabled={readOnly} onCheckedChange={toggleBg} />
            </section>

            {!cfg.bg ? (
              <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
                <Icon icon={AlarmClockIcon} size={24} className="text-muted-foreground" />
                <div className="font-medium">Chạy ngầm đang tắt</div>
                <div className="text-sm text-muted-foreground max-w-md">DW không tự thức nên không tốn thêm credit. Các năng lực tự rà kết nối, làm theo mục tiêu và đổi kênh sau thời gian chờ sẽ không tự chạy.</div>
                <Button className="mt-2" disabled={readOnly} onClick={() => toggleBg(true)}>Bật chạy ngầm</Button>
              </div>
            ) : (
              <>
                <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
                  <div className="grid md:grid-cols-[1fr_220px] gap-4 items-start">
                    <div>
                      <Label htmlFor="scan-every">Nhịp DW tự thức</Label>
                      <p className="text-sm text-muted-foreground mt-1">Nhịp càng dày thì DW thấy việc càng sớm và càng tốn credit.</p>
                    </div>
                    <Select value={cfg.scanEvery} disabled={readOnly} onValueChange={v => set({ scanEvery: v as ScanEvery })}>
                      <SelectTrigger id="scan-every" className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>{SCAN_OPTIONS.map(o => <SelectItem key={o} value={o}>{SCAN_EVERY[o].name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Label htmlFor="work-hours">Chỉ chạy trong giờ làm việc</Label>
                      <p className="text-sm text-muted-foreground mt-1">Từ 08:00 đến 18:00. Tắt thì DW thức cả ngày lẫn đêm.</p>
                    </div>
                    <Switch id="work-hours" checked={cfg.workHours} disabled={readOnly || cfg.scanEvery === "1d"} onCheckedChange={v => set({ workHours: v })} />
                  </div>
                </section>

                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    ["Lượt tự thức mỗi ngày", String(runs.length)],
                    ["Đã chạy hôm nay", `${doneRuns.length}/${runs.length}`],
                    ["Lượt kế tiếp", nextRun === undefined ? "Ngày mai" : hhmm(nextRun)],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-card text-card-foreground border rounded-lg p-6">
                      <div className="text-sm text-muted-foreground">{k}</div>
                      <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1">{v}</div>
                    </div>
                  ))}
                </div>

                <section className="bg-card text-card-foreground border rounded-lg">
                  <div className="p-6 pb-2">
                    <h3 className="text-sm font-medium">Giờ chạy ngầm hôm nay</h3>
                    <p className="text-sm text-muted-foreground mt-1">Mỗi dòng là một lượt DW tự thức và lượt đó kết thúc bằng gì.</p>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    <Table className="text-sm">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-muted-foreground font-medium">Giờ</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Kết quả</TableHead>
                          <TableHead className="text-muted-foreground font-medium text-right">Credit</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {runs.map((m, i) => {
                          const done = m <= nowMin;
                          const [label, chip] = RUN_RESULTS[i % RUN_RESULTS.length];
                          return (
                            <TableRow key={m}>
                              <TableCell className="tabular-nums">{hhmm(m)}</TableCell>
                              <TableCell>{done ? <span className={cn("chip", chip)}>{label}</span> : <span className="text-muted-foreground">{m === nextRun ? "Lượt kế tiếp" : "Chưa chạy"}</span>}</TableCell>
                              <TableCell className="text-right tabular-nums">{done ? CREDIT_PER_RUN : "-"}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </section>
                <p className="text-sm text-muted-foreground">Kết quả và số credit là dữ liệu minh họa. Ngoài các lượt theo nhịp, DW còn tự hẹn quay lại khi có việc đang chờ, theo thời gian chờ trong Co-run.</p>
              </>
            )}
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

      <AlertDialog open={confirmOn} onOpenChange={setConfirmOn}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Bật Proactive sẽ tốn credit hơn</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                <p>Khi bật, DW không chỉ chạy lúc có người nhắn. DW còn tự thức theo nhịp để rà kết nối, xem lại mục tiêu và theo các việc đang chờ.</p>
                <p>Mỗi lượt tự thức trừ credit của Space, kể cả khi DW không thấy gì đáng báo. Với nhịp đang đặt, DW tự thức <span className="font-medium text-foreground tabular-nums">{runs.length} lượt mỗi ngày</span>.</p>
                <p>Bạn xem được giờ chạy, đổi nhịp hoặc tắt chạy ngầm bất cứ lúc nào ở tab Chạy ngầm.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Chưa bật</AlertDialogCancel>
            <AlertDialogAction onClick={() => toggle(true)}>Bật Proactive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
