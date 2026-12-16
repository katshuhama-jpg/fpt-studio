import { useNavigate } from "react-router-dom";
import { Add01Icon, AlarmClockIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Icon, SampleNote, Stat } from "@/components/proactive/parts";
import { missingOf, STATUS, usePdws } from "@/components/proactive/pdwStore";

export default function ProactiveDWList() {
  const nav = useNavigate();
  const dws = usePdws();
  const waiting = dws.reduce((n, d) => n + d.tasks.filter(t => t.col === "waiting").length, 0);
  const kpiBad = dws.reduce((n, d) => n + d.kpis.filter(k => k.ok === false).length, 0);

  return (
    <div className="p-6 md:p-8 max-w-[1280px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Proactive DW</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
            DW làm việc như một nhân sự: Có tài khoản chat riêng, tài khoản làm việc riêng, người quản lý, Mục tiêu và KR. Proactive DW luôn được tạo từ một JD.
          </p>
        </div>
        <Button onClick={() => nav("/proactive-dw/new")}><Icon icon={Add01Icon} /> Tạo Proactive DW từ JD</Button>
      </div>

      {dws.length === 0 ? (
        <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
          <Icon icon={AlarmClockIcon} size={24} className="text-muted-foreground" />
          <div className="font-medium">Chưa có Proactive DW nào</div>
          <div className="text-sm text-muted-foreground">Nhập JD hoặc chọn loại công việc để tạo DW đầu tiên.</div>
          <Button className="mt-2" onClick={() => nav("/proactive-dw/new")}>Tạo Proactive DW từ JD</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Proactive DW" value={dws.length} />
            <Stat label="Đang thử việc" value={dws.filter(d => d.status === "trial").length} />
            <Stat label="Việc chờ người trả lời" value={waiting} />
            <Stat label="KR chưa đạt" value={kpiBad} />
          </div>
          <section className="bg-card text-card-foreground border rounded-lg">
            <Table className="text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-muted-foreground font-medium">DW</TableHead>
                  <TableHead className="text-muted-foreground font-medium">Người quản lý</TableHead>
                  <TableHead className="text-muted-foreground font-medium">Trạng thái</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">Chờ người</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">KR đạt</TableHead>
                  <TableHead className="text-muted-foreground font-medium">Còn thiếu</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {dws.map(d => {
                  const measured = d.kpis.filter(k => k.ok !== null);
                  const miss = missingOf(d);
                  return (
                    <TableRow key={d.id} className="cursor-pointer" onClick={() => nav(`/proactive-dw/${d.id}`)}>
                      <TableCell>
                        <div className="font-medium">{d.name}</div>
                        <div className="text-sm text-muted-foreground">{d.title} - {d.team}</div>
                      </TableCell>
                      <TableCell>{d.manager}</TableCell>
                      <TableCell><span className={cn("chip whitespace-nowrap", STATUS[d.status].chip)}>{STATUS[d.status].label}</span></TableCell>
                      <TableCell className="text-right tabular-nums">{d.tasks.filter(t => t.col === "waiting").length}</TableCell>
                      <TableCell className="text-right tabular-nums">{measured.length ? `${measured.filter(k => k.ok).length}/${measured.length}` : "Chưa có số liệu"}</TableCell>
                      <TableCell className="text-muted-foreground">{miss.length ? miss[0] : "Đủ"}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={e => { e.stopPropagation(); nav(`/proactive-dw/${d.id}`); }}>Mở</Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
          <SampleNote>Dữ liệu mẫu để minh họa. Tên người, tài khoản và số liệu đều là giả định.</SampleNote>
        </>
      )}
    </div>
  );
}
