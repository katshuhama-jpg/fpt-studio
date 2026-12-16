import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Alert02Icon, ArrowLeft01Icon, Cancel01Icon, File01Icon, Loading03Icon, MagicWand01Icon, Tick02Icon, Upload01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AGENTS } from "@/components/configure/agentStore";
import { Icon } from "@/components/proactive/parts";
import { OWNERS, TEMPLATES } from "@/components/proactive/proactiveStore";
import {
  CHAT_LABEL, detectType, draftFromJd, JOB_TYPES, missingOf, pdwStore, SAMPLE_JD, type Draft, type JobType,
} from "@/components/proactive/pdwStore";

const CORUNS = AGENTS.filter(a => a.kind === "process");
const FILE_TYPES = [".pdf", ".docx", ".doc", ".txt", ".md"];
const MAX_FILE_MB = 10;

export default function ProactiveDWCreate() {
  const nav = useNavigate();
  const [jd, setJd] = useState("");
  const [picked, setPicked] = useState<JobType | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [why, setWhy] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [file, setFile] = useState<{ name: string; size: number; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (f: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!f) return;
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    if (!FILE_TYPES.includes(ext)) { setError(`Chỉ nhận file ${FILE_TYPES.join(", ")}.`); return; }
    if (f.size > MAX_FILE_MB * 1024 * 1024) { setError(`File lớn hơn ${MAX_FILE_MB} MB. Hãy chọn file nhỏ hơn.`); return; }
    setError("");
    if (ext === ".txt" || ext === ".md") {
      f.text().then(text => setFile({ name: f.name, size: f.size, text })).catch(() => setError("Không đọc được file này. Hãy thử lại hoặc dán JD vào ô bên dưới."));
    } else {
      setFile({ name: f.name, size: f.size, text: "" });
    }
  };

  const generate = () => {
    // Bản mẫu: file .txt, .md được đọc nội dung; file PDF, Word chỉ mô phỏng bằng tên file.
    const source = [jd, file?.text, file?.name].filter(Boolean).join(" ");
    const found = source.trim() ? detectType(source) : null;
    const type = found?.type ?? picked;
    if (!type) {
      setError(source.trim() ? "Chưa nhận ra loại công việc từ JD này. Hãy chọn một loại công việc bên dưới." : "Hãy tải file JD, dán JD hoặc chọn một loại công việc.");
      return;
    }
    setError("");
    setBusy(true);
    window.setTimeout(() => {
      setWhy(found ? `Nhận ra loại công việc "${TEMPLATES[type].label}" vì JD có nhắc: ${found.hits.join(", ")}.` : `Hồ sơ sinh từ JD mẫu của loại công việc "${TEMPLATES[type].label}".`);
      setDraft(draftFromJd(jd.trim() || file?.text.trim() || SAMPLE_JD[type], type));
      setBusy(false);
    }, 900);
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={() => (draft ? setDraft(null) : nav("/proactive-dw"))}>
          <Icon icon={ArrowLeft01Icon} /> {draft ? "Sửa JD" : "Proactive DW"}
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">{draft ? "Xem hồ sơ DW vừa sinh từ JD" : "Tạo Proactive DW từ JD"}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {draft ? "Kiểm tra và sửa trước khi tạo. DW mới bắt đầu ở trạng thái Thử việc." : "Bước 1 trên 2: Mô tả công việc của DW. Console sinh hồ sơ, tài khoản, Mục tiêu, KR và Co-run gợi ý từ JD."}
        </p>
      </div>

      {!draft ? (
        <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="jd-file">File JD</Label>
            <input
              ref={fileRef} id="jd-file" type="file" className="sr-only" accept={FILE_TYPES.join(",")}
              onChange={e => onFile(e.target.files?.[0])}
            />
            {file ? (
              <div className="border rounded-md px-3 h-9 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 min-w-0">
                  <Icon icon={File01Icon} className="text-muted-foreground" />
                  <span className="truncate">{file.name}</span>
                  <span className="text-muted-foreground tabular-nums whitespace-nowrap">{Math.max(1, Math.round(file.size / 1024))} KB</span>
                </span>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label={`Bỏ file ${file.name}`} onClick={() => setFile(null)}>
                  <Icon icon={Cancel01Icon} />
                </Button>
              </div>
            ) : (
              <Button type="button" variant="outline" className="w-fit" onClick={() => fileRef.current?.click()}>
                <Icon icon={Upload01Icon} /> Tải file JD lên
              </Button>
            )}
            <p className="text-sm text-muted-foreground">Nhận file PDF, Word, .txt, .md, tối đa {MAX_FILE_MB} MB. Có thể dán thêm JD ở ô bên dưới.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="jd">Hoặc dán JD</Label>
            <Textarea
              id="jd" rows={7} value={jd} aria-invalid={!!error}
              onChange={e => { setJd(e.target.value); setError(""); }}
              placeholder="Dán mô tả công việc: DW làm việc gì, cho ai, báo cáo cho ai."
            />
            <p className="text-sm text-muted-foreground">Chưa có JD? Chọn một loại công việc bên dưới để dùng JD mẫu.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Loại công việc</Label>
            <div className="flex flex-wrap gap-2">
              {JOB_TYPES.map(t => (
                <Button
                  key={t} type="button" size="sm" variant={picked === t ? "secondary" : "outline"} aria-pressed={picked === t}
                  onClick={() => { setPicked(t); setJd(SAMPLE_JD[t]); setError(""); }}
                >
                  {picked === t && <Icon icon={Tick02Icon} />}{TEMPLATES[t].label}
                </Button>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => nav("/proactive-dw")}>Hủy</Button>
            <Button onClick={generate} disabled={busy}>
              <Icon icon={busy ? Loading03Icon : MagicWand01Icon} className={busy ? "animate-spin" : undefined} />
              {busy ? "Đang sinh hồ sơ" : "Sinh hồ sơ từ JD"}
            </Button>
          </div>
        </section>
      ) : (
        <Review
          draft={draft} why={why} onChange={setDraft}
          onCreate={() => {
            const id = pdwStore.create(draft);
            toast.success(`Đã tạo ${draft.name}, đang ở trạng thái Thử việc`);
            nav(`/proactive-dw/${id}?tab=profile`);
          }}
        />
      )}
    </div>
  );
}

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="bg-card text-card-foreground border rounded-lg p-6 flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {desc && <p className="text-sm text-muted-foreground mt-1">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

function Review({ draft, why, onChange, onCreate }: { draft: Draft; why: string; onChange: (d: Draft) => void; onCreate: () => void }) {
  const set = (p: Partial<Draft>) => onChange({ ...draft, ...p });
  const missing = missingOf(draft);
  const nameError = !draft.name.trim();
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{why}</p>

      <Card title="Hồ sơ">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="n">Tên DW</Label>
            <Input id="n" className="h-9" value={draft.name} aria-invalid={nameError} onChange={e => set({ name: e.target.value })} />
            {nameError && <p className="text-sm text-destructive">Cần nhập tên DW.</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="t">Chức danh</Label>
            <Input id="t" className="h-9" value={draft.title} onChange={e => set({ title: e.target.value })} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="u">Đơn vị</Label>
            <Input id="u" className="h-9" value={draft.team} onChange={e => set({ team: e.target.value })} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Người quản lý</Label>
            <Select value={draft.manager} onValueChange={v => set({ manager: v })}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Chọn người quản lý" /></SelectTrigger>
              <SelectContent>{OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">Người quản lý đặt Mục tiêu và KR, duyệt việc DW hỏi và quyết định khi nào hết thử việc.</p>
          </div>
        </div>
      </Card>

      <Card title="Tài khoản chat" desc="Mọi người nhắn DW qua các tài khoản này, như nhắn một đồng nghiệp.">
        <div className="flex flex-col">
          {draft.chat.map(c => (
            <div key={c.channel} className="py-3 border-b last:border-b-0 flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`c-${c.channel}`}>{CHAT_LABEL[c.channel]}</Label>
                <p className="text-sm text-muted-foreground">{c.address}</p>
              </div>
              <Switch
                id={`c-${c.channel}`} checked={c.on}
                onCheckedChange={on => set({ chat: draft.chat.map(x => (x.channel === c.channel ? { ...x, on } : x)) })}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Tài khoản làm việc" desc="DW dùng tài khoản riêng để vào các hệ thống, không dùng tài khoản của người khác. Instructions của DW không chứa connector.">
        <div className="flex flex-col">
          {draft.accounts.map(a => (
            <div key={a.system} className="py-3 border-b last:border-b-0 flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-medium">{a.system}</div>
                <p className="text-sm text-muted-foreground">{a.scope}. Tài khoản đề xuất: {a.account}</p>
              </div>
              <span className="chip chip-warning whitespace-nowrap">Cần IT cấp</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Mục tiêu và KR đề xuất" desc="Mục tiêu nói DW cần đạt điều gì. KR là các kết quả đo được cho biết Mục tiêu đã đạt chưa. Người quản lý sửa được sau khi tạo.">
        <div className="flex flex-col gap-2">
          <Label htmlFor="obj">Mục tiêu</Label>
          <Input id="obj" className="h-9" value={draft.objective} onChange={e => set({ objective: e.target.value })} />
        </div>
        <Label>KR</Label>
        <div className="flex flex-col gap-3">
          {draft.kpis.map(k => (
            <label key={k.id} className="flex items-start gap-2 text-sm">
              <Checkbox className="mt-0.5" checked={k.on} onCheckedChange={v => set({ kpis: draft.kpis.map(x => (x.id === k.id ? { ...x, on: v === true } : x)) })} />
              <span className="flex-1">{k.name}</span>
              <span className="text-muted-foreground tabular-nums whitespace-nowrap">{k.target}</span>
            </label>
          ))}
        </div>
      </Card>

      <Card title="Co-run gợi ý" desc="Co-run là cách làm của DW. Chỉ chọn trong các Co-run đã tạo ở menu Co-Run.">
        <div className="flex flex-col gap-3">
          {CORUNS.map(c => (
            <label key={c.id} className="flex items-start gap-2 text-sm">
              <Checkbox
                className="mt-0.5" checked={draft.coruns.includes(c.id)}
                onCheckedChange={v => set({ coruns: v === true ? [...draft.coruns, c.id] : draft.coruns.filter(x => x !== c.id) })}
              />
              <span>{c.name}</span>
            </label>
          ))}
          {draft.coruns.length === 0 && <p className="text-sm text-muted-foreground">Chưa chọn Co-run nào. DW vẫn tạo được, liên kết Co-run sau.</p>}
        </div>
      </Card>

      <section className={cn("border rounded-lg p-6 flex flex-col gap-4", missing.length ? "bg-muted" : "bg-card")}>
        <div className="flex items-start gap-2">
          <Icon icon={missing.length ? Alert02Icon : Tick02Icon} size={20} className={missing.length ? "text-warning mt-0.5" : "text-success mt-0.5"} />
          <div>
            <h2 className="text-sm font-medium">{missing.length ? "Còn thiếu để DW đi làm" : "DW đã đủ điều kiện đi làm"}</h2>
            {missing.length > 0 && <ul className="text-sm text-muted-foreground mt-1 list-disc pl-5">{missing.map(m => <li key={m}>{m}</li>)}</ul>}
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={onCreate} disabled={nameError || !draft.manager}>Tạo Proactive DW</Button>
        </div>
        {!draft.manager && <p className="text-sm text-muted-foreground text-right">Cần chọn người quản lý trước khi tạo. Tài khoản làm việc có thể cấp sau.</p>}
      </section>
    </div>
  );
}
