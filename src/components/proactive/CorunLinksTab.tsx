import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Add01Icon, FlowCircleIcon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AGENTS } from "@/components/configure/agentStore";
import { cn } from "@/lib/utils";
import { Icon } from "./parts";
import { CORUN_WHEN_LABEL, corunLinkStore, proactiveAgentStore, useCorunLinks, useProactiveAgents, type CorunWhen } from "./proactiveStore";

const WHENS = Object.keys(CORUN_WHEN_LABEL) as CorunWhen[];

/** Mục Build > Co-run của một Nhân sự số: DW không tự viết cách làm ở đây, mà liên kết với
 *  các Co-run đã tạo ở menu Co-run của Space. Co-run chính là "sổ tay" của DW. */
export function CorunLinksTab({ agentId, agentName, readOnly, onOpenProactive }: {
  agentId: string; agentName: string; readOnly?: boolean; onOpenProactive: () => void;
}) {
  const links = useCorunLinks(agentId);
  useProactiveAgents();
  const proactiveOn = proactiveAgentStore.get(agentId, agentName).on;
  const coruns = AGENTS.filter(a => a.kind === "process");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const openPicker = () => { setDraft(links.map(l => l.corunId)); setOpen(true); };
  const save = () => {
    corunLinkStore.setLinked(agentId, draft);
    setOpen(false);
    toast.success(`Đã liên kết ${draft.length} Co-run với DW`);
  };
  const unlink = (id: string, name: string) => {
    corunLinkStore.unlink(agentId, id);
    toast.success(`Đã bỏ liên kết ${name}`, { description: "Co-run vẫn còn ở menu Co-run." });
  };

  return (
    <div className="p-6 md:p-8 max-w-[960px] mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Co-run</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Co-run là cách làm của DW: Việc nào thì làm theo các bước nào. Ở đây DW chỉ liên kết với Co-run đã có. Tạo và sửa Co-run ở menu{" "}
            <Link to="/workflows" className="text-primary underline underline-offset-4">Co-run</Link>.
          </p>
        </div>
        {links.length > 0 && (
          <Button disabled={readOnly} onClick={openPicker}><Icon icon={Add01Icon} /> Liên kết Co-run</Button>
        )}
      </div>

      {links.length === 0 ? (
        <div className="bg-card border rounded-lg p-12 flex flex-col items-center text-center gap-2">
          <Icon icon={FlowCircleIcon} size={24} className="text-muted-foreground" />
          <div className="font-medium">DW này chưa liên kết Co-run nào</div>
          <div className="text-sm text-muted-foreground max-w-md">Chọn những Co-run đã tạo trong Space để DW làm theo. Một Co-run có thể liên kết với nhiều DW.</div>
          <Button className="mt-2" disabled={readOnly} onClick={openPicker}>Liên kết Co-run</Button>
        </div>
      ) : (
        <section className="bg-card text-card-foreground border rounded-lg px-6">
          {links.map(l => {
            const c = coruns.find(x => x.id === l.corunId);
            if (!c) return null;
            const needsProactive = (l.when === "self" || l.when === "scan") && !proactiveOn;
            return (
              <div key={l.corunId} className="py-4 border-b last:border-b-0 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{c.name}</span>
                    <span className={cn("chip", c.status === "Published" ? "chip-success" : "chip-muted")}>{c.status === "Published" ? "Đã xuất bản" : "Bản nháp"}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{c.desc}</p>
                  {needsProactive && (
                    <p className="text-sm text-warning mt-1">
                      Cần bật Proactive để DW tự chạy Co-run này.{" "}
                      <button type="button" className="underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" onClick={onOpenProactive}>Mở Proactive</button>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={l.when} disabled={readOnly} onValueChange={v => corunLinkStore.setWhen(agentId, l.corunId, v as CorunWhen)}>
                    <SelectTrigger className="h-9 w-52" aria-label={`DW chạy ${c.name} khi nào`}><SelectValue /></SelectTrigger>
                    <SelectContent>{WHENS.map(w => <SelectItem key={w} value={w}>{CORUN_WHEN_LABEL[w]}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" asChild aria-label={`Mở ${c.name}`}>
                    <Link to={`/agents/${c.id}`}><Icon icon={LinkSquare02Icon} size={20} /></Link>
                  </Button>
                  <Button variant="outline" size="sm" disabled={readOnly} onClick={() => unlink(c.id, c.name)}>Bỏ liên kết</Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <p className="text-sm text-muted-foreground">Cột chọn cho biết DW chạy Co-run khi nào. "Đến giờ" và "Có chuyện xảy ra" là Trigger, không cần Proactive. "Tự hẹn quay lại" và "Tự đi rà" cần bật Proactive. Tuyến đổi kênh khi quá thời gian chờ cũng đặt trong Co-run.</p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Liên kết Co-run</DialogTitle>
            <DialogDescription>Chọn trong các Co-run đã tạo ở Space này.</DialogDescription>
          </DialogHeader>
          {coruns.length === 0 ? (
            <p className="text-sm text-muted-foreground">Space chưa có Co-run nào. Hãy tạo ở menu Co-run trước.</p>
          ) : (
            <div className="flex flex-col max-h-80 overflow-y-auto">
              {coruns.map(c => {
                const on = draft.includes(c.id);
                return (
                  <label key={c.id} className="py-3 border-b last:border-b-0 flex items-start gap-3 cursor-pointer">
                    <Checkbox className="mt-0.5" checked={on} onCheckedChange={v => setDraft(d => (v ? [...d, c.id] : d.filter(x => x !== c.id)))} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{c.name}</span>
                        <span className={cn("chip", c.status === "Published" ? "chip-success" : "chip-muted")}>{c.status === "Published" ? "Đã xuất bản" : "Bản nháp"}</span>
                      </span>
                      <span className="block text-sm text-muted-foreground mt-1">{c.desc}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={save} disabled={coruns.length === 0}>Lưu liên kết</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
