import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Add01Icon, AlarmClockIcon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Icon, SampleNote, Stat } from "@/components/proactive/parts";
import { countsOf, proactiveStore, statusOf, useProactiveDWs } from "@/components/proactive/proactiveStore";

export default function ProactiveDWList() {
  const dws = useProactiveDWs();
  const nav = useNavigate();
  const running = dws.filter(d => !d.paused).length;
  const today = dws.reduce((n, d) => n + countsOf(d).today, 0);
  const waiting = dws.reduce((n, d) => n + countsOf(d).waiting, 0);
  const auto = dws.reduce((n, d) => n + (d.paused ? 0 : d.autoToday), 0);

  const togglePause = (id: string, name: string, paused: boolean) => {
    proactiveStore.togglePause(id);
    toast.success(paused ? `Đã bật lại ${name}` : `Đã tạm dừng ${name}`, {
      description: paused ? "DW tiếp tục tự bắt đầu việc theo nhịp đã đặt." : "DW không tự bắt đầu việc mới cho đến khi được bật lại.",
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Proactive DW</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Digital Worker tự bắt đầu việc theo mục tiêu được giao: Nhận mục tiêu, tự bắt đầu việc, tự lên kế hoạch và theo việc đến cùng. Con người giữ quyền duyệt và dừng. Ở đây là phần thiết lập và giám sát; giao mục tiêu và làm việc với DW diễn ra ở Workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href="/prototypes/proactive-dw-workspace.html" target="_blank" rel="noreferrer">Xem demo Workspace</a>
          </Button>
          <Button onClick={() => nav("/proactive-dw/new")}>
            <Icon icon={Add01Icon} /> Bật Proactive cho DW
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="DW đang chạy" value={running} hint={`Trên tổng ${dws.length} DW`} />
        <Stat label="Việc hôm nay" value={today} />
        <Stat label="DW tự bắt đầu" value={auto} hint="Không ai phải giao" />
        <Stat label="Đang chờ người" value={waiting} hint="Cần trả lời hoặc duyệt" />
      </div>

      {dws.length === 0 ? (
        <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
          <Icon icon={AlarmClockIcon} size={24} className="text-muted-foreground" />
          <div className="font-medium">Chưa có Proactive DW nào</div>
          <div className="text-sm text-muted-foreground">Thêm DW đầu tiên và giao cho nó một mục tiêu.</div>
          <Button className="mt-2" onClick={() => nav("/proactive-dw/new")}>Bật Proactive cho DW</Button>
        </div>
      ) : (
        <div className="bg-card border rounded-lg">
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead className="text-muted-foreground font-medium">Digital Worker</TableHead>
                <TableHead className="text-muted-foreground font-medium">Người phụ trách</TableHead>
                <TableHead className="text-muted-foreground font-medium">Trạng thái</TableHead>
                <TableHead className="text-muted-foreground font-medium text-right">Việc hôm nay</TableHead>
                <TableHead className="text-muted-foreground font-medium text-right">Chờ người</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {dws.map(dw => {
                const st = statusOf(dw);
                const c = countsOf(dw);
                return (
                  <TableRow key={dw.id}>
                    <TableCell>
                      <Link to={`/proactive-dw/${dw.id}`} className="font-medium hover:text-primary focus-visible:outline-none focus-visible:underline">
                        {dw.name}
                      </Link>
                      <div className="text-sm text-muted-foreground">{dw.team}</div>
                    </TableCell>
                    <TableCell>{dw.owner}</TableCell>
                    <TableCell><span className={cn("chip", st.chip)}>{st.label}</span></TableCell>
                    <TableCell className="text-right tabular-nums">{c.today}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.waiting}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => togglePause(dw.id, dw.name, dw.paused)}>
                          <Icon icon={dw.paused ? PlayIcon : PauseIcon} /> {dw.paused ? "Bật lại" : "Tạm dừng"}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => nav(`/proactive-dw/${dw.id}`)}>Mở</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <SampleNote>Đây là prototype của concept Always-on (Phase 1). Tên người, số liệu và công việc là dữ liệu minh họa.</SampleNote>
    </div>
  );
}
