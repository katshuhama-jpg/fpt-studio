// Hộp thoại Export và Import Nhân sự số (TOVA-7749).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon, Cancel01Icon, Download01Icon, Upload01Icon, FileImportIcon, Alert02Icon, Loading03Icon,
} from "@hugeicons/core-free-icons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getMySpaces, getCurrentTenantId, setCurrentTenantId, isOrgConfigured } from "@/lib/spaceStore";
import {
  buildExport, downloadExport, exportFileName, parseImportFile, importAgent, suggestName, isNameTaken,
  AGENT_NAME_MAX, missingConnectors, type AgentExportFile,
} from "./agentTransfer";

function Row({ ok, title, detail }: { ok: boolean; title: string; detail: string }) {
  return (
    <li className="flex items-start gap-2 py-2">
      <HugeiconsIcon icon={ok ? CheckmarkCircle02Icon : Cancel01Icon} size={16} strokeWidth={1.5}
        className={`mt-0.5 shrink-0 ${ok ? "text-primary" : "text-muted-foreground"}`} />
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-sm text-muted-foreground">{detail}</div>
      </div>
    </li>
  );
}

/* ─── Export ─────────────────────────────────────────────────────────── */

export function ExportAgentDialog({ agentId, open, onOpenChange }: { agentId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useMemo(() => (open ? buildExport(agentId) : null), [agentId, open]);
  if (!data) return null;
  const { file, leftOut } = data;
  const own = file.skills.filter(s => !s.fromSpace).length;
  const linked = file.skills.length - own;
  const isProcess = file.kind === "process";
  const steps = file.process?.graph ? file.process.graph.nodes.filter((n: any) => n.type !== "note").length : undefined;
  const thing = isProcess ? "Co-Run" : "Nhân sự số";
  const onDownload = () => {
    downloadExport(file, agentId);
    onOpenChange(false);
    toast.success(`Đã tải "${exportFileName(file.agent.name)}". Dùng file này để import vào Space khác.`);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" onClick={e => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Export "{file.agent.name}"</DialogTitle>
          <DialogDescription>Tải cấu hình {thing} về một file để import vào Space khác. Bản gốc giữ nguyên.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium mb-1">Có trong file</div>
            <ul className="divide-y divide-border rounded-lg border px-3">
              <Row ok title="Identity" detail={isProcess ? "Tên, avatar và mô tả." : "Tên, avatar, mô tả và model."} />
              {isProcess && <Row ok title="Các bước Co-Run" detail={steps !== undefined ? `${steps} bước, gồm cách nối và điều kiện rẽ nhánh.` : "Toàn bộ các bước, cách nối và điều kiện rẽ nhánh."} />}
              {!isProcess && <><Row ok title="Instructions" detail={file.agent.instructions.trim() ? "Toàn bộ nội dung hiện tại, kể cả phần chưa publish." : "Đang trống."} />
              <Row ok title={`Skills (${file.skills.length})`}
                detail={file.skills.length === 0 ? "Chưa có skill nào." : `${own} skill riêng${linked ? `, ${linked} skill dùng chung của Space (chép thành skill riêng)` : ""}.`} />
              <Row ok title={`Connector (${file.connectors.length})`}
                detail={file.connectors.length === 0 ? "Chưa dùng connector nào." : `Chỉ tên connector: ${file.connectors.map(c => c.name).join(", ")}. Sau khi import cần kết nối lại.`} />
              <Row ok title="Guardrails và cài đặt hội thoại" detail={`${file.guardrails.length} guardrail riêng, câu hỏi gợi ý, tin chào, cách hiện nguồn tham khảo.`} /></>}
            </ul>
          </div>
          <div>
            <div className="text-sm font-medium mb-1">Không có trong file</div>
            <ul className="rounded-lg border px-3">
              <Row ok={false} title="Lịch sử và số liệu" detail={isProcess
                ? `Hồ sơ đã chạy${leftOut.convs ? ` (${leftOut.convs.toLocaleString("vi-VN")})` : ""}, Insights, phiên bản cũ.`
                : `Hội thoại${leftOut.convs ? ` (${leftOut.convs.toLocaleString("vi-VN")})` : ""}, lần chạy test, Insights, phiên bản cũ.`} />
              <Row ok={false} title={isProcess ? "Kênh, quyền chia sẻ" : "Knowledge, kênh, quyền chia sẻ"}
                detail={isProcess ? "Kênh đã publish và người được chia sẻ. Thiết lập lại sau khi import."
                  : `${leftOut.knowledge} nguồn Knowledge, kênh đã publish và người được chia sẻ. Thiết lập lại sau khi import.`} />
            </ul>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
          <Button onClick={onDownload}><HugeiconsIcon icon={Download01Icon} size={16} strokeWidth={1.5} /> Tải file</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Import ─────────────────────────────────────────────────────────── */

export function ImportAgentDialog({ open, onOpenChange, onImported, kind = "agent" }: { open: boolean; onOpenChange: (o: boolean) => void; onImported?: () => void; kind?: "agent" | "process" }) {
  const thing = kind === "process" ? "Co-Run" : "Nhân sự số";
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  // Chỉ Space đã thiết lập xong Organization mới nhận Nhân sự số.
  const spaces = getMySpaces().filter(t => isOrgConfigured(t.id));
  const [file, setFile] = useState<AgentExportFile | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [name, setName] = useState("");
  const [tenantId, setTenantId] = useState(getCurrentTenantId());
  const [submitted, setSubmitted] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFile(null); setFileName(""); setError(""); setName(""); setSubmitted(false); setNameTouched(false); setSaving(false);
    setTenantId(getCurrentTenantId());
  }, [open]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError(""); setReading(true); setFileName(f.name);
    const r = await parseImportFile(f);
    setReading(false);
    if (r.ok === false) { setFile(null); setError(r.error); return; }
    if ((r.file.kind === "process") !== (kind === "process")) {
      setFile(null);
      setError(kind === "process" ? "File này là Nhân sự số. Hãy import ở trang Nhân sự số." : "File này là Co-Run. Hãy import ở trang Co-Run.");
      return;
    }
    setFile(r.file);
    // Import luôn sang Space khác Space gốc của file (BR: không import ngược về Space gốc).
    const others = spaces.filter(t => t.id !== r.file.sourceSpaceId);
    if (others.length === 0) { setFile(null); setError("Bạn chưa là thành viên của Space nào khác Space gốc của file này."); return; }
    const dest = r.file.sourceSpaceId === tenantId ? others[0].id : tenantId;
    setTenantId(dest);
    setName(suggestName(r.file.agent.name, dest));
  };

  const trimmed = name.trim();
  const nameError = !trimmed ? `Nhập tên ${thing}.`
    : trimmed.length > AGENT_NAME_MAX ? `Tên tối đa ${AGENT_NAME_MAX} ký tự.`
    : isNameTaken(trimmed, tenantId) ? `Space này đã có ${thing} trùng tên. Hãy đặt tên khác.` : "";
  const target = spaces.find(s => s.id === tenantId);

  const onImport = () => {
    setSubmitted(true);
    if (!file || nameError) return;
    setSaving(true);
    setTimeout(() => {
      const rec = importAgent(file, { name: trimmed, tenantId, fileName });
      setSaving(false);
      onOpenChange(false);
      onImported?.();
      const here = tenantId === getCurrentTenantId();
      const path = rec.kind === "process" ? `/agents/${rec.id}` : `/agents/${rec.id}?tab=build&section=instructions`;
      toast.success(`Đã import "${rec.name}" vào ${target?.name ?? "Space"} dưới dạng Bản nháp.`, {
        action: { label: "Mở", onClick: () => { if (!here) setCurrentTenantId(tenantId); navigate(path); } },
      });
      if (here) navigate(path);
    }, 600);
  };

  return (
    <Dialog open={open} onOpenChange={o => !saving && onOpenChange(o)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import {thing}</DialogTitle>
          <DialogDescription>Chọn file .dw.json đã export. Hệ thống tạo một {thing} mới ở trạng thái Bản nháp.</DialogDescription>
        </DialogHeader>

        {!file ? (
          <div className="space-y-2">
            <button type="button" onClick={() => inputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); void pick(e.dataTransfer.files[0]); }}
              aria-describedby={error ? "imp-err" : undefined}
              className={`w-full rounded-lg border border-dashed p-8 flex flex-col items-center gap-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${dragOver ? "border-primary bg-muted" : error ? "border-destructive" : "border-border hover:bg-muted"}`}>
              <HugeiconsIcon icon={reading ? Loading03Icon : Upload01Icon} size={24} strokeWidth={1.5} className={`text-muted-foreground ${reading ? "animate-spin" : ""}`} />
              <span className="text-sm font-medium">{reading ? `Đang đọc ${fileName}…` : "Kéo thả file vào đây hoặc bấm để chọn"}</span>
              <span className="text-sm text-muted-foreground">Một file .json, tối đa 10 MB</span>
            </button>
            <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={e => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
            {error && <p id="imp-err" role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0 ${file.agent.bg}`}>{file.agent.emoji}</div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{fileName}</div>
                <div className="text-sm text-muted-foreground truncate">
                  {file.sourceSpace ? `Từ ${file.sourceSpace}` : "Không rõ Space gốc"}{file.exportedBy ? ` · ${file.exportedBy}` : ""}{file.exportedAt ? ` · ${new Date(file.exportedAt).toLocaleDateString("vi-VN")}` : ""}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => { setFile(null); setFileName(""); }}>Đổi file</Button>
            </div>

            <div className="space-y-2">
              <label htmlFor="imp-name" className="text-sm font-medium">Tên {thing} <span className="text-destructive">*</span></label>
              <input id="imp-name" value={name} maxLength={AGENT_NAME_MAX + 20} onChange={e => { setName(e.target.value); setNameTouched(true); }}
                aria-invalid={submitted && !!nameError} aria-describedby="imp-name-msg"
                className="h-9 w-full rounded-md border bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive" />
              <div id="imp-name-msg" className="flex justify-between gap-2 text-sm">
                <span className={submitted && nameError ? "text-destructive" : "text-muted-foreground"}>
                  {submitted && nameError ? nameError : trimmed !== file.agent.name.trim() ? `Tên gốc: ${file.agent.name}` : " "}
                </span>
                <span className="text-muted-foreground tabular-nums">{trimmed.length}/{AGENT_NAME_MAX}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Import vào Space</label>
              <Select value={tenantId} onValueChange={v => { setTenantId(v); if (file && (!nameTouched || isNameTaken(trimmed, v))) setName(suggestName(file.agent.name, v)); }}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {spaces.map(s => <SelectItem key={s.id} value={s.id} disabled={s.id === file.sourceSpaceId}>{s.name}{s.id === file.sourceSpaceId ? " (Space gốc của file)" : s.id === getCurrentTenantId() ? " (đang mở)" : ""}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">Chỉ import sang Space khác Space gốc của file.</p>
            </div>

            <div className="rounded-lg bg-muted p-3 text-sm space-y-1">
              <div className="font-medium">Sẽ tạo</div>
              <div className="text-muted-foreground">{file.kind === "process"
                ? `Các bước Co-Run${file.process?.graph ? ` (${file.process.graph.nodes.filter((n: any) => n.type !== "note").length} bước)` : ""} và cài đặt.`
                : `Instructions, ${file.skills.length} skill, ${file.guardrails.length} guardrail và cài đặt hội thoại.`}</div>
              {(() => {
                const missing = missingConnectors(file, tenantId);
                const reconnect = file.connectors.filter(c => !missing.includes(c));
                return <>
                  {reconnect.length > 0 && (
                    <div className="flex items-start gap-2 pt-1">
                      <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                      <span>Cần kết nối lại {reconnect.length} connector: {reconnect.map(c => c.name).join(", ")}.</span>
                    </div>
                  )}
                  {(file.knowledgeNames?.length ?? 0) > 0 && (
                    <div className="flex items-start gap-2 pt-1 text-destructive">
                      <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                      <span>Không import được {file.knowledgeNames!.length} nguồn Knowledge: {file.knowledgeNames!.slice(0, 3).join(", ")}{file.knowledgeNames!.length > 3 ? ` và ${file.knowledgeNames!.length - 3} nguồn khác` : ""}. Gắn lại Knowledge sau khi import.</span>
                    </div>
                  )}
                  {missing.length > 0 && (
                    <div className="flex items-start gap-2 pt-1 text-destructive">
                      <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                      <span>Space này chưa có {missing.map(c => c.name).join(", ")} nên Nhân sự số sẽ không có connector này.</span>
                    </div>
                  )}
                </>;
              })()}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>Huỷ</Button>
          <Button onClick={onImport} disabled={!file || saving}>
            <HugeiconsIcon icon={saving ? Loading03Icon : FileImportIcon} size={16} strokeWidth={1.5} className={saving ? "animate-spin" : ""} />
            {saving ? "Đang import…" : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
