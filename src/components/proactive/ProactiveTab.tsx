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
import { Board, Kpis } from "@/pages/ProactiveDWDetail";
import { usePdws } from "./pdwStore";
import { Icon } from "./parts";
import {
  ACT_KINDS, CAP_GROUPS, CAP_LEVEL_LABEL, COL_LABEL, MUST_APPROVE, SCAN_EVERY, WHO_LABEL, bgRunTimes, proactiveAgentStore, scrumTasks, useCorunLinks, useProactiveAgents,
  type ActKind, type CapId, type CapLevel, type ScanEvery, type WhoRule,
} from "./proactiveStore";

const LEVELS = Object.keys(CAP_LEVEL_LABEL) as CapLevel[];
const WHO_RULES = Object.keys(WHO_LABEL) as WhoRule[];
const WHO_ROWS = [["ask", "Ai được hỏi DW"], ["assign", "Ai được giao việc cho DW"], ["comment", "Ai được góp ý cách DW làm"]] as const;
const SAMPLE_TASKS = scrumTasks();
const COL_CHIP = { new: "chip-muted", doing: "chip-primary", waiting: "chip-warning", done: "chip-success", stopped: "chip-danger" } as const;
const CAP_COUNT = CAP_GROUPS.reduce((n, g) => n + g.caps.length, 0);
const SCAN_OPTIONS = Object.keys(SCAN_EVERY) as ScanEvery[];
/** Kết quả minh họa của các lượt đã chạy. Im lặng luôn có lý do; lỗi là một kết quả riêng, không gộp với im lặng.
 *  [kết quả, chip, lý do hoặc chi tiết, có gọi mô hình không] */
const RUN_RESULTS = [
  ["Im lặng", "chip-muted", "Kiểm tra không thấy gì mới", false],
  ["Lỗi", "chip-danger", "Không đọc được ERP, DW thử lại ở lượt sau", false],
  ["Báo cho Lead", "chip-primary", "Một đơn sắp trễ hạn xác nhận", true],
  ["Im lặng", "chip-muted", "Có thư mới nhưng không thuộc mục tiêu được giao", true],
  ["Đề xuất một việc", "chip-warning", "Nhắc nhà cung cấp, chờ duyệt vì gửi ra ngoài công ty", true],
] as const;
// Số minh họa, chưa có mức credit thật: Lượt kiểm tra rẻ hơn lượt gọi mô hình.
const CREDIT_CHECK = 1;
const CREDIT_MODEL = 3;
/** Việc DW đang hẹn quay lại (dữ liệu minh họa). Người giao việc huỷ được từng việc. */
const PENDING_SEED = [
  { id: "p1", when: "Hôm nay 16:00", what: "Xem lại đơn chưa được nhà cung cấp xác nhận", by: "DW tự hẹn sau lần nhắc lúc 10:00" },
  { id: "p2", when: "Ngày mai 09:00", what: "Nhắc Lead nếu chưa duyệt đề xuất đổi ngày giao", by: "DW tự hẹn theo thời gian chờ trong Co-run" },
];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const linkCls = "text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-sm";

/** Mục Build > Proactive của một Nhân sự số. Proactive là một năng lực của DW: Bật một công tắc,
 *  bật hoặc tắt từng năng lực, rồi đặt mức tự quyết theo loại việc. Trigger và lịch chỉ là cách DW được gọi dậy, không phải Proactive.
 *  Giao mục tiêu và làm việc hằng ngày với DW diễn ra ở Workspace. */
export function ProactiveTab({ agentId, agentName, readOnly, onOpenTriggers, onOpenChannels, onOpenCorun }: {
  agentId: string; agentName: string; readOnly?: boolean; onOpenTriggers: () => void; onOpenChannels: () => void; onOpenCorun: () => void;
}) {
  useProactiveAgents();
  const cfg = proactiveAgentStore.get(agentId, agentName);
  const [tab, setTab] = useState("caps");
  const set = (p: Parameters<typeof proactiveAgentStore.set>[2]) => proactiveAgentStore.set(agentId, agentName, p);
  const sampleDw = usePdws().find(d => d.id === "scrum-master");
  const [confirmOn, setConfirmOn] = useState(false);
  const [pending, setPending] = useState(PENDING_SEED);
  const cancelPending = (id: string) => {
    const item = pending.find(x => x.id === id);
    if (!item) return;
    setPending(list => list.filter(x => x.id !== id));
    toast.success("Đã huỷ việc đang chờ", {
      description: `DW không quay lại việc "${item.what}". Lượt hẹn này không trừ credit.`,
      action: { label: "Hoàn tác", onClick: () => setPending(list => [...list, item]) },
    });
  };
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
      description: on ? "Việc nội bộ DW làm rồi báo. Gửi ra ngoài công ty và cam kết thay người luôn cần duyệt." : "DW chỉ làm khi có người nhắn hoặc khi Trigger gọi.",
    });
  };
  const setCap = (id: CapId, v: boolean) => set({ caps: { ...cfg.caps, [id]: v } });
  const setAct = (id: ActKind, v: CapLevel) => set({ acts: { ...cfg.acts, [id]: v } });
  const toggleDry = (dryRun: boolean) => {
    set({ dryRun });
    toast.success(dryRun ? "Đã bật chạy thử" : "Đã tắt chạy thử", {
      description: dryRun ? "DW vẫn thức và cân nhắc, nhưng chỉ ghi lại điều nó định làm. Không tin nào được gửi." : "Từ lượt sau DW làm thật theo mức tự quyết đã đặt.",
    });
  };
  const links = useCorunLinks(agentId);
  const onCount = Object.values(cfg.caps).filter(Boolean).length;

  return (
    <div className="p-6 md:p-8 max-w-[960px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Proactive</h2>
            {cfg.on && <span className="chip chip-success">Đang bật · {onCount}/{CAP_COUNT} năng lực</span>}
            {cfg.on && cfg.dryRun && <span className="chip chip-warning">Chạy thử: Chỉ ghi, không gửi</span>}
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
            <TabsTrigger value="kr" className="rounded-md h-full">Mục tiêu và KR</TabsTrigger>
          </TabsList>

          <TabsContent value="caps" className="mt-6 data-[state=active]:flex flex-col gap-4">
            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <Label htmlFor="dry-run">Chạy thử: Chỉ ghi, không gửi</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  DW vẫn thức, cân nhắc và ghi lại điều nó định làm, nhưng không gửi tin và không ghi vào hệ thống nào. Đọc nhật ký vài ngày rồi mới cho DW làm thật.
                </p>
              </div>
              <Switch id="dry-run" checked={cfg.dryRun} disabled={readOnly} onCheckedChange={toggleDry} />
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-xl">
                  <h3 className="text-sm font-medium">Mức tự quyết theo loại việc</h3>
                  <p className="text-sm text-muted-foreground mt-1">DW được tự quyết tới đâu tuỳ vào loại việc nó sắp làm, không tuỳ vào năng lực. Mức khởi đầu bên dưới là đề xuất.</p>
                </div>
                <Button variant="outline" asChild>
                  <a href="/prototypes/proactive-capabilities.html" target="_blank" rel="noreferrer">Xem demo từng năng lực</a>
                </Button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {LEVELS.map(l => (
                  <div key={l} className="rounded-md bg-muted p-3">
                    <div className="text-sm font-medium">{CAP_LEVEL_LABEL[l].name}</div>
                    <div className="text-sm text-muted-foreground">{CAP_LEVEL_LABEL[l].desc}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col">
                {ACT_KINDS.map(a => (
                  <div key={a.id} className="py-4 border-b last:border-b-0 last:pb-0 grid md:grid-cols-[1fr_176px] gap-4 items-center">
                    <div>
                      <Label htmlFor={`act-${a.id}`}>{a.name}</Label>
                      <p className="text-sm text-muted-foreground mt-1">{a.eg}</p>
                      {a.note && <p className="text-sm text-muted-foreground mt-1">{a.note}</p>}
                    </div>
                    {a.locked ? (
                      <div className="flex flex-col gap-1">
                        <span className="chip chip-warning w-fit">Luôn cần duyệt</span>
                        <span className="text-sm text-muted-foreground">Không nâng mức được</span>
                      </div>
                    ) : (
                      <Select value={cfg.acts[a.id]} disabled={readOnly} onValueChange={v => setAct(a.id, v as CapLevel)}>
                        <SelectTrigger id={`act-${a.id}`} className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>{LEVELS.map(l => <SelectItem key={l} value={l}>{CAP_LEVEL_LABEL[l].name}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                  </div>
                ))}
              </div>
              <div className="rounded-md bg-muted p-4">
                <div className="text-sm font-medium">Chỉ bốn trường hợp bắt buộc có người duyệt</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {MUST_APPROVE.map(m => <span key={m} className="chip chip-warning">{m}</span>)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Bốn trường hợp này thắng mọi mức đã đặt. Ngoài ra, việc hành chính nội bộ thì DW làm rồi báo.</p>
              </div>
            </section>

            <div>
              <h3 className="text-sm font-medium">Mười năng lực: Bật hoặc tắt</h3>
              <p className="text-sm text-muted-foreground mt-1">Tắt một năng lực thì DW không làm việc đó nữa. Năng lực không có mức riêng.</p>
            </div>

            {CAP_GROUPS.map(g => (
              <section key={g.id} className="bg-card text-card-foreground border rounded-lg p-6">
                <h3 className="text-sm font-medium">{g.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{g.desc}</p>
                <div className="flex flex-col mt-2">
                  {g.caps.map(c => (
                    <div key={c.id} className="py-4 border-b last:border-b-0 last:pb-0 flex items-start justify-between gap-4">
                      <div className="flex gap-3">
                        <span className="mt-0.5 size-6 shrink-0 rounded-full bg-muted text-muted-foreground text-xs font-medium tabular-nums flex items-center justify-center">{c.no}</span>
                        <div>
                          <Label htmlFor={`cap-${c.id}`} className={cn(!cfg.caps[c.id] && "text-muted-foreground")}>{c.name}</Label>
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
                      <Switch id={`cap-${c.id}`} checked={cfg.caps[c.id]} disabled={readOnly} onCheckedChange={v => setCap(c.id, v)} aria-label={`Bật ${c.name}`} />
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
                  DW tự thức theo nhịp để rà kết nối, xem lại mục tiêu và theo các việc đang chờ. Mỗi lượt bắt đầu bằng một lượt kiểm tra; có cái mới thì thêm một lượt gọi mô hình. Cả hai đều trừ credit của Space, kể cả khi kết quả là im lặng. Tắt thì DW chỉ làm khi có người giao việc hoặc Trigger gọi.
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

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    ["Lượt kiểm tra mỗi ngày", String(runs.length)],
                    ["Đã kiểm tra hôm nay", `${doneRuns.length}/${runs.length}`],
                    ["Lượt gọi mô hình hôm nay", String(doneRuns.filter((_, i) => RUN_RESULTS[i % RUN_RESULTS.length][3]).length)],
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
                    <p className="text-sm text-muted-foreground mt-1">Mỗi dòng là một lượt DW tự thức. Im lặng luôn kèm lý do. Lỗi là kết quả riêng, không tính là im lặng.</p>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    <Table className="text-sm">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-muted-foreground font-medium">Giờ</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Gọi mô hình</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Kết quả</TableHead>
                          <TableHead className="text-muted-foreground font-medium">Lý do</TableHead>
                          <TableHead className="text-muted-foreground font-medium text-right">Credit</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {runs.map((m, i) => {
                          const done = m <= nowMin;
                          const [label, chip, why, model] = RUN_RESULTS[i % RUN_RESULTS.length];
                          return (
                            <TableRow key={m}>
                              <TableCell className="tabular-nums">{hhmm(m)}</TableCell>
                              <TableCell className="text-muted-foreground">{done ? (model ? "Có" : "Không") : "-"}</TableCell>
                              <TableCell>{done ? <span className={cn("chip", chip)}>{label}</span> : <span className="text-muted-foreground">{m === nextRun ? "Lượt kế tiếp" : "Chưa chạy"}</span>}</TableCell>
                              <TableCell className="text-muted-foreground">{done ? why : "-"}</TableCell>
                              <TableCell className="text-right tabular-nums">{done ? CREDIT_CHECK + (model ? CREDIT_MODEL : 0) : "-"}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </section>
                <section className="bg-card text-card-foreground border rounded-lg p-6">
                  <h3 className="text-sm font-medium">Việc DW đang chờ để quay lại</h3>
                  <p className="text-sm text-muted-foreground mt-1">Huỷ được từng việc. Việc đã huỷ thì DW không tự thức vì nó nữa.</p>
                  {pending.length === 0 ? (
                    <p className="text-sm text-muted-foreground mt-4">Không còn việc nào đang chờ.</p>
                  ) : (
                    <div className="flex flex-col mt-2">
                      {pending.map(x => (
                        <div key={x.id} className="py-4 border-b last:border-b-0 last:pb-0 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <div className="text-sm font-medium">{x.what}</div>
                            <div className="text-sm text-muted-foreground mt-1"><span className="tabular-nums">{x.when}</span> · {x.by}</div>
                          </div>
                          <Button variant="outline" disabled={readOnly} onClick={() => cancelPending(x.id)}>Huỷ việc này</Button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
                <p className="text-sm text-muted-foreground">Kết quả, lý do và số credit là dữ liệu minh họa: Một lượt kiểm tra {CREDIT_CHECK} credit, một lượt gọi mô hình {CREDIT_MODEL} credit. Ngoài các lượt theo nhịp, DW còn tự hẹn quay lại khi có việc đang chờ, theo thời gian chờ trong Co-run.</p>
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
                <Label htmlFor="daily-cap">Số tin chủ động tối đa mỗi người nhận mỗi ngày</Label>
                <p className="text-sm text-muted-foreground mt-1">Tính chung cho mọi DW nhắn cùng một người, không tính riêng từng DW. Hết số này, DW gom phần còn lại vào một tin tổng hợp cuối ngày. Tin báo sự cố không tính vào giới hạn.</p>
              </div>
              <Input id="daily-cap" type="number" min={1} max={50} className="h-9 tabular-nums" disabled={readOnly} value={cfg.dailyCap}
                onChange={e => set({ dailyCap: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} />
            </section>

            <section className="bg-card text-card-foreground border rounded-lg p-6">
              <h3 className="text-sm font-medium">Xét cả người đang đọc</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-xl">Trước khi gửi vào nhóm hoặc kênh, DW xét mọi người có mặt ở đó, không chỉ người nó định nhắn. Nội dung mà một người trong nhóm không được xem thì DW nhắn riêng hoặc lược bớt. Luật này luôn bật.</p>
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
            {sampleDw ? <Board dw={sampleDw} /> : <p className="text-sm text-muted-foreground">Chưa có việc nào.</p>}
            <p className="text-sm text-muted-foreground">Dữ liệu minh họa, lấy theo ví dụ một DW hỗ trợ nhóm Scrum. Bấm vào một việc để xem plan và các bước.</p>
          </TabsContent>

          <TabsContent value="kr" className="mt-6 data-[state=active]:flex flex-col gap-4">
            {sampleDw ? <Kpis dw={sampleDw} /> : <p className="text-sm text-muted-foreground">Chưa có mục tiêu nào.</p>}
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
