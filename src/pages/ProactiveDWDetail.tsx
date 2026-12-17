import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Analytics01Icon, ChevronLeftIcon, FlowCircleIcon, IdentityCardIcon, PencilEdit01Icon, SquareLock01Icon } from "@hugeicons/core-free-icons";
import { PDW_EMOJI } from "@/pages/ProactiveDWList";
import {
  Add01Icon, Alert02Icon, ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, CheckmarkCircle02Icon, CircleIcon, Loading03Icon, Clock01Icon, Delete02Icon, InformationCircleIcon, KanbanIcon, PauseIcon, PlayIcon,
  Search01Icon, Target02Icon, Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AGENTS } from "@/components/configure/agentStore";
import { Icon, SampleNote, Stat } from "@/components/proactive/parts";
import { type ProactiveTask, type StepState, type TaskCol } from "@/components/proactive/proactiveStore";
import { CHAT_LABEL, missingOf, pdwStore, STATUS, usePdws, type Pdw } from "@/components/proactive/pdwStore";

const CORUNS = AGENTS.filter(a => a.kind === "process");

const STEP_STATE: Record<StepState, { label: string; cls: string }> = {
  done: { label: "Xong", cls: "text-success" },
  running: { label: "Đang làm", cls: "text-primary" },
  asking: { label: "Đang hỏi", cls: "text-warning" },
  waiting: { label: "Chờ", cls: "text-muted-foreground" },
  skipped: { label: "Bỏ qua", cls: "text-muted-foreground" },
};
const NOTE_TONE = { info: "bg-muted text-foreground", success: "bg-muted text-success", danger: "bg-muted text-destructive" } as const;

const DOT = { official: "bg-[hsl(var(--success))]", trial: "bg-[hsl(var(--warning))]", paused: "bg-muted-foreground" } as const;
/** Same shell as the Nhân sự số builder: top bar (back, name, centre tabs, actions) + 240px left nav. */
const GROUPS = [
  { id: "setup", label: "Thiết lập", icon: PencilEdit01Icon, items: [
    { id: "profile", label: "Hồ sơ", icon: IdentityCardIcon }, { id: "accounts", label: "Tài khoản", icon: SquareLock01Icon }, { id: "corun", label: "Co-run", icon: FlowCircleIcon } ] },
  { id: "track", label: "Theo dõi", icon: Analytics01Icon, items: [
    { id: "board", label: "Bảng việc", icon: KanbanIcon }, { id: "kpi", label: "Mục tiêu và KR", icon: Target02Icon } ] },
] as const;

export default function ProactiveDWDetail() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const dw = usePdws().find(d => d.id === id);
  const tab = params.get("tab") ?? "board";
  const group = GROUPS.find(g => g.items.some(i => i.id === tab)) ?? GROUPS[1];
  const go = (t: string) => setParams({ tab: t }, { replace: true });

  const back = (
    <>
      <button onClick={() => nav("/proactive-dw")} aria-label="Về danh sách Proactive DW" className="h-8 w-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0">
        <HugeiconsIcon icon={ChevronLeftIcon} size={16} />
      </button>
      <Link to="/proactive-dw" className="hidden xl:inline text-sm text-muted-foreground hover:text-foreground transition-base shrink-0">Proactive DW</Link>
    </>
  );

  if (!dw) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="h-14 border-b border-border bg-background flex items-center px-3 gap-3 shrink-0">{back}</div>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm text-muted-foreground max-w-md mb-4">Không tìm thấy DW này. DW có thể đã mất khi phiên làm việc được làm mới.</p>
          <Link to="/proactive-dw" className="h-9 px-4 rounded-lg border border-border bg-surface hover:bg-surface-muted text-sm font-medium transition-base flex items-center">Về danh sách Proactive DW</Link>
        </div>
      </div>
    );
  }
  const missing = missingOf(dw);
  const paused = dw.status === "paused";
  const waiting = dw.tasks.filter(t => t.col === "waiting").length;
  const pendingAcc = dw.accounts.filter(a => a.state === "pending").length;
  const count: Record<string, number> = { board: waiting, accounts: pendingAcc };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="h-14 border-b border-border bg-background flex items-center px-3 gap-3 shrink-0">
        {back}
        <span className="hidden xl:inline w-px h-5 bg-border shrink-0" aria-hidden />
        <div className="flex items-center gap-2 min-w-[140px] max-w-[320px] shrink">
          <div className="w-7 h-7 rounded-md bg-surface-muted border border-border flex items-center justify-center text-base shrink-0">{PDW_EMOJI[dw.type] ?? "🤖"}</div>
          <span className="font-semibold text-sm truncate">{dw.name}</span>
        </div>

        <div className="flex-1 flex items-center justify-center self-stretch">
          <div className="flex items-stretch gap-1 h-full">
            {GROUPS.map(g => (
              <button key={g.id} onClick={() => go(g.items[0].id)} title={g.label} aria-label={g.label}
                aria-current={group.id === g.id ? "page" : undefined}
                className={`px-3 gap-2 text-sm font-medium flex items-center whitespace-nowrap shrink-0 transition-base border-b-2 -mb-px ${group.id === g.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                <HugeiconsIcon icon={g.icon} size={16} strokeWidth={1.5} className="shrink-0" /> <span className="hidden xl:inline">{g.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-muted text-xs font-medium text-foreground whitespace-nowrap" title={`Người quản lý: ${dw.manager}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${DOT[dw.status]}`} /> {STATUS[dw.status].label}
          </span>
          <button onClick={() => { pdwStore.togglePause(dw.id); toast.success(paused ? `Đã bật lại ${dw.name}` : `Đã tạm dừng ${dw.name}`); }}
            className="h-8 px-3 rounded-md border border-border bg-background hover:bg-muted text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-base">
            <HugeiconsIcon icon={paused ? PlayIcon : PauseIcon} size={14} /> {paused ? "Bật lại" : "Tạm dừng"}
          </button>
          {dw.status === "trial" && (
            <button disabled={missing.length > 0} title={missing.length ? `Còn thiếu: ${missing.join(". ")}` : undefined}
              onClick={() => { pdwStore.makeOfficial(dw.id); toast.success(`${dw.name} đã làm việc chính thức`); }}
              className="btn-primary !h-8 !px-3 !rounded-md shrink-0 disabled:opacity-40 disabled:cursor-not-allowed">Kết thúc thử việc</button>
          )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside className="border-r border-border shrink-0 flex flex-col h-full w-72" style={{ background: "hsl(var(--card))" }}>
          <nav className="flex-1 min-h-0 overflow-y-auto px-2 pt-2 pb-1 flex flex-col" style={{ gap: "4px" }}>
            {group.items.map(it => (
              <button key={it.id} onClick={() => go(it.id)} style={{ height: "36px", fontSize: "14px" }}
                className={`w-full flex items-center rounded-lg px-2.5 font-medium transition-base shrink-0 ${tab === it.id ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                <HugeiconsIcon icon={it.icon} size={18} strokeWidth={1.5} className="shrink-0" />
                <span className="flex-1 text-left truncate ml-2.5">{it.label}</span>
                {count[it.id] > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[hsl(var(--warning-soft))] text-[hsl(var(--warning-strong))] font-medium shrink-0">{count[it.id]}</span>}
              </button>
            ))}
          </nav>
          <div className="shrink-0 px-3 py-3 border-t border-border text-xs text-muted-foreground leading-relaxed">
            <div className="font-medium text-foreground truncate">{dw.title}</div>
            <div className="truncate">{dw.team}</div>
            <div className="truncate">Quản lý: {dw.manager.split(" (")[0]}</div>
          </div>
        </aside>

        <div className="flex-1 overflow-y-auto bg-background">
          <div className="px-8 py-6 max-w-[1120px] mx-auto flex flex-col gap-6">
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight">{group.items.find(i => i.id === tab)?.label ?? "Bảng việc"}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">{SECTION_HINT[tab] ?? SECTION_HINT.board}</p>
            </div>
            {missing.length > 0 && (
              <div className="bg-muted rounded-md p-3 text-sm flex gap-2">
                <Icon icon={Alert02Icon} className="text-warning mt-0.5" />
                <p>Còn thiếu để DW làm việc chính thức: {missing.join(". ")}.</p>
              </div>
            )}
            {tab === "kpi" ? <Kpis dw={dw} /> : tab === "profile" ? <Profile dw={dw} /> : tab === "accounts" ? <Accounts dw={dw} /> : tab === "corun" ? <Coruns dw={dw} /> : <Board dw={dw} />}
          </div>
        </div>
      </div>
    </div>
  );
}

const SECTION_HINT: Record<string, string> = {
  board: "Việc DW đang làm, để giám sát. Giao việc và trả lời DW ở Workspace.",
  kpi: "Mục tiêu của kỳ và các KR người quản lý dùng để đánh giá DW.",
  profile: "Hồ sơ của DW và JD đã dùng để tạo.",
  accounts: "Tài khoản chat để mọi người nhắn DW và tài khoản DW dùng để vào các hệ thống.",
  corun: "Các Co-run trong Space mà DW làm theo.",
};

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
export function Board({ dw }: { dw: Pdw }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [closed, setClosed] = useState<TaskCol[]>(["done", "stopped"]);
  const open = dw.tasks.find(t => t.id === openId) ?? null;
  if (!dw.tasks.length) {
    return <Empty icon={KanbanIcon} title="Chưa có việc nào trên Bảng việc" text="Khi DW tự bắt đầu hoặc được giao việc ở Workspace, mỗi việc hiện thành một dòng ở đây. Dữ liệu mẫu đầy đủ có ở Scrum Master DW." />;
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Việc hôm nay" value={dw.tasks.length} />
        <Stat label="DW tự bắt đầu" value={dw.tasks.filter(t => t.selfStarted).length} hint={`Trên ${dw.tasks.length} việc`} />
        <Stat label="Waiting on people" value={dw.tasks.filter(t => t.col === "waiting").length} />
        <Stat label="Resolved" value={dw.tasks.filter(t => t.col === "done").length} />
      </div>
      <div className="flex flex-col gap-2">
        {GROUPS_ORDER.map(col => {
          const tasks = dw.tasks.filter(t => t.col === col);
          if (!tasks.length) return null;
          const isOpen = !closed.includes(col);
          return (
            <section key={col} aria-label={GROUP_LABEL[col]}>
              <button
                type="button" aria-expanded={isOpen}
                onClick={() => setClosed(c => (isOpen ? [...c, col] : c.filter(x => x !== col)))}
                className="flex items-center gap-1 h-9 px-2 rounded-md text-sm text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span>{GROUP_LABEL[col]}</span><span aria-hidden>·</span><span className="tabular-nums">{tasks.length}</span>
                <Icon icon={isOpen ? ArrowDown01Icon : ArrowRight01Icon} />
              </button>
              {isOpen && <div className="flex flex-col">{tasks.map(t => <TaskRow key={t.id} task={t} onOpen={() => setOpenId(t.id)} />)}</div>}
            </section>
          );
        })}
      </div>
      <SampleNote>Bảng việc ở Console để giám sát. Giao việc, trả lời câu hỏi và chỉnh hướng DW diễn ra ở Workspace.</SampleNote>
      <Sheet open={!!open} onOpenChange={o => !o && setOpenId(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">{open && <TaskDetail task={open} />}</SheetContent>
      </Sheet>
    </div>
  );
}

const GROUPS_ORDER: TaskCol[] = ["waiting", "doing", "new", "done", "stopped"];
const GROUP_LABEL: Record<TaskCol, string> = { waiting: "Waiting on people", doing: "Working", new: "Idle", done: "Resolved", stopped: "Stopped" };
const GROUP_ICON: Record<TaskCol, { icon: typeof KanbanIcon; cls: string }> = {
  waiting: { icon: Clock01Icon, cls: "text-warning" }, doing: { icon: Loading03Icon, cls: "text-primary" },
  new: { icon: CircleIcon, cls: "text-muted-foreground" }, done: { icon: CheckmarkCircle02Icon, cls: "text-muted-foreground" },
  stopped: { icon: PauseIcon, cls: "text-muted-foreground" },
};

function TaskRow({ task, onOpen }: { task: ProactiveTask; onOpen: () => void }) {
  const done = task.steps.filter(s => s.state === "done").length;
  const g = GROUP_ICON[task.col];
  const line = task.ask ? `DW đang hỏi ${task.ask.who.split(" (")[0]}: ${task.ask.question}` : task.meta;
  return (
    <button
      type="button" onClick={onOpen}
      className="flex items-start gap-3 px-2 py-3 rounded-md text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Icon icon={g.icon} className={cn("mt-0.5 shrink-0", g.cls)} />
      <span className="min-w-0 flex-1 flex flex-col gap-1">
        <span className="flex items-center gap-2">
          <span className={cn("text-sm truncate", task.col === "done" || task.col === "stopped" ? "text-muted-foreground" : "font-medium")}>{task.title}</span>
          {task.selfStarted && <span className="chip chip-primary shrink-0">DW tự bắt đầu</span>}
          {task.badge && <span className={cn("chip shrink-0", task.badge.tone === "danger" ? "chip-danger" : "chip-warning")}>{task.badge.text}</span>}
        </span>
        {task.col !== "done" && task.col !== "stopped" && <span className="text-sm text-muted-foreground truncate">{line}</span>}
      </span>
      {task.steps.length > 0 && task.col !== "done" && (
        <span className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">{done}/{task.steps.length} bước</span>
      )}
    </button>
  );
}

function TaskDetail({ task }: { task: ProactiveTask }) {
  return (
    <div className="flex flex-col gap-6">
      <SheetHeader>
        <SheetTitle>{task.title}</SheetTitle>
        <SheetDescription>{GROUP_LABEL[task.col]} - {task.meta}</SheetDescription>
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
          <p className="text-sm text-muted-foreground mt-2">{task.ask.who.split(" (")[0]} trả lời DW ở Workspace.</p>
        </div>
      )}
      {task.steps.length > 0 && (
        <div>
          <h3 className="text-sm font-medium">Kế hoạch DW tự lập</h3>
          <ol className="mt-2 flex flex-col">
            {task.steps.map((s, i) => (
              <li key={i} className="py-2 border-b last:border-b-0 flex items-start justify-between gap-4 text-sm">
                <span className="flex gap-2">
                  <Icon icon={s.state === "done" ? Tick02Icon : Clock01Icon} className={cn("mt-0.5", STEP_STATE[s.state].cls)} />
                  {s.text}
                </span>
                <span className={cn("whitespace-nowrap font-medium", STEP_STATE[s.state].cls)}>{STEP_STATE[s.state].label}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div>
        <h3 className="text-sm font-medium">Nhật ký</h3>
        <ul className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">{task.log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </div>
    </div>
  );
}

/* ---------- KPI ---------- */
export function Kpis({ dw }: { dw: Pdw }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);
  const kpis = dw.kpis.filter(k => k.on);
  const measured = kpis.filter(k => k.ok !== null);
  const add = () => {
    if (!name.trim() || !target.trim()) return;
    pdwStore.addKpi(dw.id, name.trim(), target.trim());
    setName(""); setTarget("");
    toast.success("Đã thêm KR");
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="KR đang đo" value={kpis.length} />
        <Stat label="Đạt" value={measured.filter(k => k.ok).length} />
        <Stat label="Chưa đạt" value={measured.filter(k => !k.ok).length} />
        <Stat label="Kỳ" value="Quý 4" hint={`Người đánh giá: ${dw.manager.split(" (")[0]}`} />
      </div>
      <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-2">
        <Label htmlFor="obj" className="text-lg font-semibold">Mục tiêu</Label>
        <p className="text-sm text-muted-foreground">Điều DW cần đạt trong kỳ này. Lấy từ JD, người quản lý sửa được.</p>
        <Input id="obj" className="h-9" value={dw.objective} onChange={e => pdwStore.setObjective(dw.id, e.target.value)} />
      </section>
      <section className="bg-card text-card-foreground border rounded-lg">
        <div className="p-6 pb-2">
          <h2 className="text-lg font-semibold">KR của Mục tiêu này</h2>
          <p className="text-sm text-muted-foreground mt-1">Người quản lý đặt mức cần đạt cho từng KR. Số thực tế do nền tảng ghi nhận, không dùng số DW tự báo cáo.</p>
        </div>
        {kpis.length === 0 ? (
          <div className="p-12 flex flex-col items-center text-center gap-2">
            <Icon icon={Target02Icon} size={24} className="text-muted-foreground" />
            <div className="font-medium">Mục tiêu này chưa có KR</div>
            <div className="text-sm text-muted-foreground">Thêm KR đầu tiên ở hàng bên dưới.</div>
          </div>
        ) : (
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead className="text-muted-foreground font-medium">KR</TableHead>
                <TableHead className="text-muted-foreground font-medium w-40">Cần đạt</TableHead>
                <TableHead className="text-muted-foreground font-medium text-right">Thực tế kỳ này</TableHead>
                <TableHead className="text-muted-foreground font-medium">Kết quả</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {kpis.map(k => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium">{k.name}</TableCell>
                  <TableCell>
                    <Input className="h-9 tabular-nums" value={k.target} aria-label={`Cần đạt: ${k.name}`} onChange={e => pdwStore.setKpiTarget(dw.id, k.id, e.target.value)} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{k.actual ?? "Chưa có số liệu"}</TableCell>
                  <TableCell>
                    <span className={cn("chip whitespace-nowrap", k.ok === null ? "chip-muted" : k.ok ? "chip-success" : "chip-danger")}>
                      {k.ok === null ? "Đang đo" : k.ok ? "Đạt" : "Chưa đạt"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" aria-label={`Bỏ KR: ${k.name}`} onClick={() => setRemoveId(k.id)}><Icon icon={Delete02Icon} size={20} /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="p-6 pt-4 flex flex-wrap items-end gap-2 border-t">
          <div className="flex flex-col gap-2 flex-1 min-w-60">
            <Label htmlFor="kn">KR mới</Label>
            <Input id="kn" className="h-9" value={name} onChange={e => setName(e.target.value)} placeholder="Ví dụ: Việc được xử lý trong ngày" />
          </div>
          <div className="flex flex-col gap-2 w-40">
            <Label htmlFor="kt">Cần đạt</Label>
            <Input id="kt" className="h-9" value={target} onChange={e => setTarget(e.target.value)} placeholder="≥ 90%" />
          </div>
          <Button variant="outline" onClick={add} disabled={!name.trim() || !target.trim()}><Icon icon={Add01Icon} /> Thêm KR</Button>
        </div>
      </section>
      {dw.status === "trial" && <SampleNote>DW đang thử việc nên chưa đủ số liệu một kỳ. Kết quả KR là căn cứ để người quản lý kết thúc thử việc và nới mức tự làm.</SampleNote>}
      <AlertDialog open={!!removeId} onOpenChange={o => !o && setRemoveId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Bỏ KR này?</AlertDialogTitle>
            <AlertDialogDescription>KR sẽ ngừng được đo từ kỳ sau.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (removeId) pdwStore.removeKpi(dw.id, removeId); setRemoveId(null); toast.success("Đã bỏ KR"); }}>Bỏ KR</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------- Hồ sơ ---------- */
function Profile({ dw }: { dw: Pdw }) {
  const rows: [string, string][] = [
    ["Tên DW", dw.name], ["Chức danh", dw.title], ["Đơn vị", dw.team], ["Người quản lý", dw.manager],
    ["Trạng thái", STATUS[dw.status].label], ["Ngày tạo", dw.created],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="bg-card text-card-foreground border rounded-lg p-6">
        <h2 className="text-lg font-semibold">Hồ sơ</h2>
        <dl className="grid grid-cols-[140px_1fr] gap-y-3 text-sm mt-4">
          {rows.map(([k, v]) => [<dt key={k} className="text-muted-foreground">{k}</dt>, <dd key={`${k}v`}>{v}</dd>])}
        </dl>
      </section>
      <section className="bg-card text-card-foreground border rounded-lg p-6">
        <h2 className="text-lg font-semibold">JD</h2>
        <p className="text-sm text-muted-foreground mt-1">Hồ sơ, tài khoản, Mục tiêu, KR và Co-run gợi ý của DW này được sinh từ JD.</p>
        <p className="text-sm mt-4 whitespace-pre-line">{dw.jd}</p>
      </section>
    </div>
  );
}

/* ---------- Tài khoản ---------- */
function Accounts({ dw }: { dw: Pdw }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="bg-card text-card-foreground border rounded-lg p-6">
        <h2 className="text-lg font-semibold">Tài khoản chat</h2>
        <p className="text-sm text-muted-foreground mt-1">Mọi người nhắn DW qua các tài khoản này. Workspace luôn dùng được.</p>
        <div className="mt-4 flex flex-col">
          {dw.chat.map(c => (
            <div key={c.channel} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`c-${c.channel}`}>{CHAT_LABEL[c.channel]}</Label>
                <p className="text-sm text-muted-foreground">{c.address}</p>
              </div>
              <Switch id={`c-${c.channel}`} checked={c.on} onCheckedChange={on => pdwStore.setChat(dw.id, c.channel, on)} />
            </div>
          ))}
        </div>
      </section>
      <section className="bg-card text-card-foreground border rounded-lg p-6">
        <h2 className="text-lg font-semibold">Tài khoản làm việc</h2>
        <p className="text-sm text-muted-foreground mt-1">DW vào các hệ thống bằng tài khoản riêng của nó. Instructions không chứa connector.</p>
        <div className="mt-4 flex flex-col">
          {dw.accounts.map(a => (
            <div key={a.system} className="py-3 border-b last:border-b-0 flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-medium">{a.system}</div>
                <p className="text-sm text-muted-foreground">{a.scope}. Tài khoản: {a.account}</p>
              </div>
              {a.state === "granted" ? (
                <span className="chip chip-success whitespace-nowrap">Đã cấp</span>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="chip chip-warning whitespace-nowrap">Chờ IT cấp</span>
                  <Button variant="outline" size="sm" onClick={() => { pdwStore.grant(dw.id, a.system); toast.success(`Đã ghi nhận tài khoản ${a.system}`); }}>Đã cấp xong</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- Co-run ---------- */
function Coruns({ dw }: { dw: Pdw }) {
  const toggle = (id: string, on: boolean) => pdwStore.setCoruns(dw.id, on ? [...dw.coruns, id] : dw.coruns.filter(x => x !== id));
  return (
    <section className="bg-card text-card-foreground border rounded-lg p-6 max-w-3xl">
      <h2 className="text-lg font-semibold">Co-run DW làm theo</h2>
      <p className="text-sm text-muted-foreground mt-1">
        Co-run là cách làm của DW: Việc nào thì làm theo các bước nào. Tạo và sửa Co-run ở menu <Link to="/workflows" className="text-primary underline">Co-run</Link>.
      </p>
      <div className="mt-4 flex flex-col">
        {CORUNS.map(c => (
          <label key={c.id} className="py-3 border-b last:border-b-0 flex items-start gap-2 text-sm">
            <Checkbox className="mt-0.5" checked={dw.coruns.includes(c.id)} onCheckedChange={v => toggle(c.id, v === true)} />
            <span>
              <span className="font-medium">{c.name}</span>
              <span className="block text-muted-foreground">{c.desc}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
