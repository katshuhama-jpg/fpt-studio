import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Alert02Icon, ArrowLeft01Icon, Book02Icon, Clock01Icon, InformationCircleIcon, KanbanIcon, PauseIcon, PlayIcon,
  Search01Icon, SentIcon, Tick02Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Icon, LevelChip, SampleNote, Stat } from "@/components/proactive/parts";
import {
  CHANNELS, COLS, COL_LABEL, START_LABEL, proactiveStore, statusOf, useProactiveDWs,
  type ProactiveDW, type ProactiveTask, type StartKind, type StepState,
} from "@/components/proactive/proactiveStore";

const TABS = [
  ["board", "Bảng việc"], ["rhythm", "Nhịp làm việc"], ["handbook", "Sổ tay"],
  ["channels", "Kênh liên lạc"], ["rights", "Quyền với DW"], ["onboard", "Onboard"],
] as const;

const STEP_STATE: Record<StepState, { label: string; cls: string }> = {
  done: { label: "Xong", cls: "text-success" },
  running: { label: "Đang làm", cls: "text-primary" },
  asking: { label: "Đang hỏi", cls: "text-warning" },
  waiting: { label: "Chờ", cls: "text-muted-foreground" },
  skipped: { label: "Bỏ qua", cls: "text-muted-foreground" },
};

const NOTE_TONE = { info: "bg-muted text-foreground", success: "bg-muted text-success", danger: "bg-muted text-destructive" } as const;

export default function ProactiveDWDetail() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const dw = useProactiveDWs().find(d => d.id === id);
  const tab = params.get("tab") ?? "board";

  if (!dw) {
    return (
      <div className="p-12 flex flex-col items-center text-center gap-2">
        <Icon icon={Search01Icon} size={24} className="text-muted-foreground" />
        <div className="font-medium">Không tìm thấy DW này</div>
        <div className="text-sm text-muted-foreground">DW có thể đã bị xóa khi phiên làm việc được làm mới.</div>
        <Button className="mt-2" onClick={() => nav("/proactive-dw")}>Về danh sách Proactive DW</Button>
      </div>
    );
  }
  const st = statusOf(dw);
  const togglePause = () => {
    proactiveStore.togglePause(dw.id);
    toast.success(dw.paused ? `Đã bật lại ${dw.name}` : `Đã tạm dừng ${dw.name}`);
  };

  return (
    <div className="p-6 md:p-8 max-w-[1280px] mx-auto flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={() => nav("/proactive-dw")}>
          <Icon icon={ArrowLeft01Icon} /> Proactive DW
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4 mt-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{dw.name}</h1>
              <span className={cn("chip", st.chip)}>{st.label}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{dw.team} - Người phụ trách: {dw.owner}</p>
            <p className="text-sm mt-2 max-w-3xl"><span className="text-muted-foreground">Mục tiêu được giao:</span> {dw.goal}</p>
          </div>
          <Button variant="outline" onClick={togglePause}>
            <Icon icon={dw.paused ? PlayIcon : PauseIcon} /> {dw.paused ? "Bật lại" : "Tạm dừng"}
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={v => setParams({ tab: v }, { replace: true })}>
        <div className="overflow-x-auto">
          <TabsList className="h-9 w-fit rounded-lg bg-muted p-[3px]">
            {TABS.map(([v, label]) => <TabsTrigger key={v} value={v} className="rounded-md h-full">{label}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value="board" className="mt-6"><Board dw={dw} /></TabsContent>
        <TabsContent value="rhythm" className="mt-6"><Rhythm dw={dw} /></TabsContent>
        <TabsContent value="handbook" className="mt-6"><Handbook dw={dw} /></TabsContent>
        <TabsContent value="channels" className="mt-6"><Channels dw={dw} /></TabsContent>
        <TabsContent value="rights" className="mt-6"><Rights dw={dw} /></TabsContent>
        <TabsContent value="onboard" className="mt-6"><Onboard dw={dw} /></TabsContent>
      </Tabs>
    </div>
  );
}

function Empty({ icon, title, text }: { icon: typeof KanbanIcon; title: string; text: string }) {
  return (
    <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
      <Icon icon={icon} size={24} className="text-muted-foreground" />
      <div className="font-medium">{title}</div>
      <div className="text-sm text-muted-foreground max-w-md">{text}</div>
    </div>
  );
}

/* ---------- Bảng việc ---------- */
function Board({ dw }: { dw: ProactiveDW }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = dw.tasks.find(t => t.id === openId) ?? null;
  if (!dw.tasks.length) {
    return <Empty icon={KanbanIcon} title="Chưa có việc nào trên Bảng việc" text="Khi DW tự bắt đầu hoặc được giao việc, mỗi việc hiện thành một thẻ ở đây. Dữ liệu mẫu đầy đủ có ở Scrum Master DW." />;
  }
  const self = dw.tasks.filter(t => t.selfStarted).length;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Việc hôm nay" value={dw.tasks.length} />
        <Stat label="DW tự bắt đầu" value={self} hint={`Trên ${dw.tasks.length} việc`} />
        <Stat label="Chờ người" value={dw.tasks.filter(t => t.col === "waiting").length} />
        <Stat label="Xong" value={dw.tasks.filter(t => t.col === "done").length} />
      </div>
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {COLS.map(col => {
          const tasks = dw.tasks.filter(t => t.col === col);
          return (
            <section key={col} className="bg-muted rounded-lg p-2 flex flex-col gap-2 min-h-32" aria-label={COL_LABEL[col]}>
              <div className="flex items-center justify-between px-2 pt-1">
                <h2 className="text-sm font-medium">{COL_LABEL[col]}</h2>
                <span className="text-sm text-muted-foreground tabular-nums">{tasks.length}</span>
              </div>
              {tasks.map(t => <TaskCard key={t.id} task={t} onOpen={() => setOpenId(t.id)} />)}
            </section>
          );
        })}
      </div>
      <SampleNote>Bấm vào một thẻ để xem kế hoạch DW tự lập, câu hỏi đang chờ và nhật ký. Trả lời câu hỏi thì thẻ tự chuyển cột.</SampleNote>
      <Sheet open={!!open} onOpenChange={o => !o && setOpenId(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          {open && <TaskDetail dw={dw} task={open} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function TaskCard({ task, onOpen }: { task: ProactiveTask; onOpen: () => void }) {
  const done = task.steps.filter(s => s.state === "done").length;
  return (
    <button
      type="button" onClick={onOpen}
      className="bg-card text-card-foreground border rounded-lg p-3 text-left flex flex-col gap-2 hover:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className={cn("chip w-fit", task.selfStarted ? "chip-primary" : "chip-muted")}>{task.selfStarted ? "DW tự bắt đầu" : "Được giao"}</span>
      <span className="text-sm font-medium">{task.title}</span>
      <span className="text-sm text-muted-foreground">{task.meta}</span>
      {task.steps.length > 0 && (
        <span className="flex items-center gap-2">
          <Progress value={(done / task.steps.length) * 100} className="h-1" />
          <span className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">{done}/{task.steps.length}</span>
        </span>
      )}
      {task.badge && <span className={cn("chip w-fit", task.badge.tone === "danger" ? "chip-danger" : "chip-warning")}>{task.badge.text}</span>}
    </button>
  );
}

function TaskDetail({ dw, task }: { dw: ProactiveDW; task: ProactiveTask }) {
  const [msg, setMsg] = useState("");
  const answer = (yes: boolean) => {
    proactiveStore.answer(dw.id, task.id, yes);
    toast.success(yes ? "Đã trả lời DW" : "Đã gửi câu trả lời khác", { description: "DW làm tiếp ngay, không cần giao lại việc." });
  };
  const steer = () => {
    if (!msg.trim()) return;
    proactiveStore.steer(dw.id, task.id, msg.trim());
    setMsg("");
    toast.success("DW đã nhận và điều chỉnh kế hoạch");
  };
  const canSteer = task.col === "doing" || task.col === "waiting";
  return (
    <div className="flex flex-col gap-6">
      <SheetHeader>
        <SheetTitle>{task.title}</SheetTitle>
        <SheetDescription>{COL_LABEL[task.col]} - {task.meta}</SheetDescription>
      </SheetHeader>
      <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
        <dt className="text-muted-foreground">Bắt đầu vì</dt><dd>{task.how}</dd>
        <dt className="text-muted-foreground">Từ</dt><dd>{task.from}</dd>
        <dt className="text-muted-foreground">Mức tự làm</dt><dd>{task.level}</dd>
      </dl>

      {task.note && (
        <div className={cn("rounded-md p-3 text-sm flex gap-2", NOTE_TONE[task.note.tone])}>
          <Icon icon={task.note.tone === "danger" ? Alert02Icon : InformationCircleIcon} className="mt-0.5" />
          <p>{task.note.text}</p>
        </div>
      )}

      {task.ask && (
        <div className="border rounded-lg p-4 flex flex-col gap-2">
          <div className="text-sm text-muted-foreground">DW đang hỏi {task.ask.who}</div>
          <div className="text-sm font-medium">{task.ask.question}</div>
          <p className="text-sm"><span className="text-muted-foreground">Đề xuất của DW:</span> {task.ask.proposal}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <Button size="sm" onClick={() => answer(true)}>{task.ask.yes}</Button>
            <Button size="sm" variant="outline" onClick={() => answer(false)}>{task.ask.no}</Button>
          </div>
        </div>
      )}

      {task.steps.length > 0 && (
        <div>
          <h3 className="text-sm font-medium">Kế hoạch DW tự lập</h3>
          <ol className="mt-2 flex flex-col">
            {task.steps.map((s, i) => (
              <li key={i} className="py-2 border-b last:border-b-0 flex items-start justify-between gap-4 text-sm">
                <span className={cn("flex gap-2", s.state === "skipped" && "line-through text-muted-foreground")}>
                  <Icon icon={s.state === "done" ? Tick02Icon : Clock01Icon} className={cn("mt-0.5", STEP_STATE[s.state].cls)} />
                  {s.text}
                </span>
                <span className={cn("whitespace-nowrap font-medium", STEP_STATE[s.state].cls)}>{STEP_STATE[s.state].label}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {canSteer && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="steer">Chỉnh hướng khi DW đang làm dở</Label>
          <div className="flex gap-2">
            <Input
              id="steer" className="h-9" value={msg} placeholder="Ví dụ: Thêm số liệu lỗi sau phát hành"
              onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === "Enter" && steer()}
            />
            <Button variant="secondary" size="sm" onClick={steer} disabled={!msg.trim()}><Icon icon={SentIcon} /> Gửi</Button>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium">Nhật ký</h3>
        <ul className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">
          {task.log.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Nhịp làm việc ---------- */
function Rhythm({ dw }: { dw: ProactiveDW }) {
  if (!dw.rhythms.length) {
    return <Empty icon={Clock01Icon} title="Chưa đặt nhịp làm việc" text="Nhịp làm việc là những lúc DW tự bắt đầu: Đến giờ, có chuyện xảy ra, tự hẹn quay lại và tự đi rà." />;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {(Object.keys(START_LABEL) as StartKind[]).map(kind => {
        const items = dw.rhythms.filter(r => r.kind === kind);
        return (
          <section key={kind} className="bg-card text-card-foreground border rounded-lg p-6">
            <h2 className="text-lg font-semibold">{START_LABEL[kind].name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{START_LABEL[kind].desc}</p>
            <div className="mt-4 flex flex-col">
              {items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có mục nào.</p>}
              {items.map(r => (
                <div key={r.id} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor={`r-${r.id}`}>{r.what}</Label>
                    <p className="text-sm text-muted-foreground">{r.when}</p>
                  </div>
                  <Switch id={`r-${r.id}`} checked={r.on} onCheckedChange={() => proactiveStore.toggleRhythm(dw.id, r.id)} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------- Sổ tay ---------- */
function Handbook({ dw }: { dw: ProactiveDW }) {
  const [sel, setSel] = useState(dw.flows[0]?.id);
  const flow = dw.flows.find(f => f.id === sel) ?? dw.flows[0];
  if (!flow) return <Empty icon={Book02Icon} title="Sổ tay chưa có luồng nào" text="Mỗi loại việc cần một luồng: Bắt đầu khi nào, làm những bước gì, bước nào được tự làm." />;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <nav className="flex flex-col gap-1" aria-label="Loại việc">
          <div className="text-sm text-muted-foreground px-3 pb-1">Việc nào thì làm theo luồng nào</div>
          {dw.flows.map(f => (
            <button
              key={f.id} type="button" onClick={() => setSel(f.id)} aria-current={f.id === flow.id}
              className={cn(
                "rounded-md px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                f.id === flow.id ? "bg-primary-soft text-primary" : "hover:bg-surface-muted",
              )}
            >
              <div className="text-sm font-medium">{f.name}</div>
              <div className={cn("text-sm", f.id === flow.id ? "text-primary" : "text-muted-foreground")}>{f.when}</div>
            </button>
          ))}
        </nav>
        <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold">{flow.name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{flow.goal}</p>
          </div>
          <div className="text-sm"><span className="text-muted-foreground">Bắt đầu khi nào:</span> {flow.when}</div>
          <div>
            <div className="text-sm font-medium">Các bước làm và mức tự làm của từng bước</div>
            <ol className="mt-2 flex flex-col">
              {flow.steps.map((s, i) => (
                <li key={i} className="py-3 border-b last:border-b-0 flex items-start justify-between gap-4">
                  <div className="text-sm">
                    <div>{s.text}</div>
                    {s.note && <div className="text-muted-foreground mt-1">{s.note}</div>}
                  </div>
                  <LevelChip level={s.level} />
                </li>
              ))}
            </ol>
          </div>
          <div className="text-sm"><span className="text-muted-foreground">Xong thì:</span> {flow.done}</div>
        </section>
      </div>
      <section className="bg-card text-card-foreground border rounded-lg p-6">
        <h2 className="text-lg font-semibold">Quy tắc chung</h2>
        <ul className="mt-2 flex flex-col gap-2 text-sm list-disc pl-5">
          <li>Gặp việc không có luồng trong Sổ tay: Hỏi người phụ trách, không tự đoán.</li>
          <li>Một bước phải hỏi thì chỉ bước đó chờ. Các bước không liên quan vẫn làm tiếp.</li>
          <li>Hỏi luôn kèm đề xuất. Chưa có trả lời thì nhắc lại, không tự quyết thay.</li>
          <li>Xong việc thì trả sản phẩm hoàn chỉnh và báo ngay cho đúng người.</li>
        </ul>
      </section>
    </div>
  );
}

/* ---------- Kênh liên lạc ---------- */
function Channels({ dw }: { dw: ProactiveDW }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {CHANNELS.map(c => (
        <section key={c.id} className="bg-card text-card-foreground border rounded-lg p-6 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Label htmlFor={`c-${c.id}`} className="text-lg font-semibold">{c.name}</Label>
              <span className={cn("chip", dw.channels[c.id] ? "chip-success" : "chip-muted")}>{dw.channels[c.id] ? "Đang bật" : "Đang tắt"}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{c.desc}</p>
          </div>
          <Switch
            id={`c-${c.id}`} checked={dw.channels[c.id]} disabled={c.id === "workspace"}
            onCheckedChange={() => proactiveStore.toggleChannel(dw.id, c.id)}
          />
        </section>
      ))}
      <SampleNote>Workspace luôn bật vì đây là nơi xem Bảng việc và duyệt. DW báo ngay khi có kết quả hoặc câu hỏi, trên kênh người nhận đang dùng.</SampleNote>
    </div>
  );
}

/* ---------- Quyền với DW ---------- */
const ACTIONS = [["ask", "Hỏi DW"], ["assign", "Giao việc"], ["comment", "Góp ý"]] as const;
type ActionKey = (typeof ACTIONS)[number][0];

function Rights({ dw }: { dw: ProactiveDW }) {
  const [who, setWho] = useState(dw.people[0]?.name ?? "");
  const [act, setAct] = useState<ActionKey>("assign");
  const person = dw.people.find(p => p.name === who) ?? dw.people[0];
  const allowed = person ? person[act] : false;
  const canDo = (k: ActionKey) => dw.people.filter(p => p[k]).map(p => p.name).join(", ") || "chưa có ai";
  const actLabel = ACTIONS.find(a => a[0] === act)![1].toLowerCase();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="bg-card text-card-foreground border rounded-lg">
        <div className="p-6 pb-2">
          <h2 className="text-lg font-semibold">Ai được làm gì với DW</h2>
          <p className="text-sm text-muted-foreground mt-1">DW có tài khoản riêng nên cần quy định ai được nhờ nó. Phần này không phải Guardrails.</p>
        </div>
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="text-muted-foreground font-medium">Người</TableHead>
              {ACTIONS.map(([k, l]) => <TableHead key={k} className="text-muted-foreground font-medium">{l}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {dw.people.map(p => (
              <TableRow key={p.name}>
                <TableCell>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-sm text-muted-foreground">{p.role}</div>
                </TableCell>
                {ACTIONS.map(([k, l]) => (
                  <TableCell key={k}>
                    <Switch
                      checked={p[k]} disabled={p.locked} aria-label={`${l}: ${p.name}`}
                      onCheckedChange={() => proactiveStore.toggleRight(dw.id, p.name, k)}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-sm text-muted-foreground p-6 pt-4">Người phụ trách luôn có đủ quyền. Duyệt và Phụ trách được đặt ở phần Governance của DW.</p>
      </section>

      <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4 h-fit">
        <div>
          <h2 className="text-lg font-semibold">Thử: Một người nhắn DW</h2>
          <p className="text-sm text-muted-foreground mt-1">Đổi công tắc ở bảng bên rồi xem DW phản ứng thế nào.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label>Người nhắn</Label>
          <Select value={person?.name} onValueChange={setWho}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>{dw.people.map(p => <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label>Muốn</Label>
          <Select value={act} onValueChange={v => setAct(v as ActionKey)}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>{ACTIONS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {person && (
          <div className="bg-muted rounded-md p-4 text-sm flex flex-col gap-2" role="status">
            <span className={cn("chip w-fit", allowed ? "chip-success" : "chip-danger")}>{allowed ? "DW nhận" : "DW từ chối"}</span>
            {allowed ? (
              <p>
                {act === "ask" && `DW trả lời ${person.name} trong phạm vi dữ liệu ${person.name} được xem.`}
                {act === "assign" && `DW nhận việc, tạo thẻ trên Bảng việc và tự lên kế hoạch.`}
                {act === "comment" && `DW ghi nhận góp ý của ${person.name} và đề xuất chỉnh Sổ tay để người phụ trách duyệt.`}
              </p>
            ) : (
              <p>DW trả lời: "{person.name} chưa có quyền {actLabel} với mình. Người làm được việc này: {canDo(act)}." Lần từ chối được lưu vết.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------- Onboard ---------- */
const ONBOARD = [
  ["Giao vị trí", "Tên, đơn vị, mục tiêu và người phụ trách."],
  ["Viết Sổ tay", "Việc nào thì làm theo luồng nào, bước nào được tự làm."],
  ["Cấp kênh và quyền dữ liệu", "Nơi DW nhắn và nhận tin, dữ liệu và công cụ DW được dùng."],
  ["Đặt Quyền với DW", "Ai được hỏi, giao việc và góp ý."],
  ["Chạy thử có giám sát", "Mọi việc ở mức hỏi trước. Người phụ trách xem lại từng việc."],
  ["Chạy chính thức", "Mở dần mức tự làm theo kết quả chạy thử."],
] as const;

function Onboard({ dw }: { dw: ProactiveDW }) {
  const cur = dw.onboardStep; // 1..7, 7 = finished
  const doneCount = Math.min(cur - 1, ONBOARD.length);
  const next = () => {
    proactiveStore.advanceOnboard(dw.id);
    toast.success(cur >= ONBOARD.length ? "DW đã chạy chính thức" : `Đã xong bước: ${ONBOARD[cur - 1][0]}`);
  };
  return (
    <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold">Đưa DW vào làm việc</h2>
        <div className="flex items-center gap-4 mt-2">
          <Progress value={(doneCount / ONBOARD.length) * 100} className="h-1" />
          <span className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">{doneCount}/{ONBOARD.length} bước</span>
        </div>
      </div>
      <ol className="flex flex-col">
        {ONBOARD.map(([name, desc], i) => {
          const n = i + 1;
          const state = n < cur ? "done" : n === cur ? "now" : "todo";
          return (
            <li key={name} className="py-3 border-b last:border-b-0 flex items-start justify-between gap-4">
              <div className="flex gap-2">
                <Icon icon={state === "done" ? Tick02Icon : Clock01Icon} className={cn("mt-0.5", state === "done" ? "text-success" : state === "now" ? "text-primary" : "text-muted-foreground")} />
                <div>
                  <div className={cn("text-sm font-medium", state === "todo" && "text-muted-foreground")}>{name}</div>
                  <div className="text-sm text-muted-foreground">{desc}{n === 5 && state === "now" ? ` Thời gian chạy thử: ${dw.trialLen}.` : ""}</div>
                </div>
              </div>
              <span className={cn("chip whitespace-nowrap", state === "done" ? "chip-success" : state === "now" ? "chip-primary" : "chip-muted")}>
                {state === "done" ? "Xong" : state === "now" ? "Đang ở bước này" : "Chưa tới"}
              </span>
            </li>
          );
        })}
      </ol>
      {cur <= ONBOARD.length ? (
        <Button className="w-fit" onClick={next}>{cur === ONBOARD.length ? "Hoàn tất onboard" : cur === 5 ? "Kết thúc chạy thử, chạy chính thức" : "Xong bước này"}</Button>
      ) : (
        <p className="text-sm text-success">DW đã onboard xong và đang chạy chính thức.</p>
      )}
    </section>
  );
}
