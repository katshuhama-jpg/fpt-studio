import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Alert02Icon, ArrowDataTransferHorizontalIcon, ArrowRight01Icon, Briefcase01Icon,
  CheckmarkCircle01Icon, Clock01Icon, Mail01Icon, FlowCircleIcon, IdentityCardIcon, InformationCircleIcon,
  Loading01Icon, Logout01Icon, MoreHorizontalIcon, PauseIcon, PlayIcon, Plug01Icon, Tick02Icon, UserStar01Icon,
} from "@hugeicons/core-free-icons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getAgent, AGENTS } from "@/components/configure/agentStore";
import { agentConnectorStore } from "@/components/configure/agentConnectorStore";
import { sharedConnectorAccountStore } from "@/components/configure/sharedConnectorAccountStore";
import { agentSkillStore } from "@/components/configure/agentSkillStore";
import { CATALOG } from "@/components/configure/ConnectionsTab";
import { CORUN_WHEN_LABEL, corunLinkStore, useCorunLinks } from "@/components/proactive/proactiveStore";
import { collectMembers, collectUnits, orgTree } from "@/pages/organization/orgData";
import { CURRENT_USER } from "@/components/knowledge/knowledgeBaseStore";
import ManagerPicker from "./ManagerPicker";
import ContactCard, { IdentityChannelLogo, unitName } from "./ContactCard";
import {
  IDENTITY_CHANNELS, IDENTITY_LIMITS, LIFECYCLE, channelMeta, identityStore, lifecycleMeta, useIdentityVersion, workerCode,
  type IdentityChannelId, type LifecycleState,
} from "./identityStore";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NONE = "__none";
const inputCls = "w-full h-9 px-3 rounded-md border bg-transparent text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive disabled:opacity-60";
const btnGhost = "h-8 px-3 rounded-md border text-sm font-medium hover:bg-muted inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40 disabled:cursor-not-allowed";
const btnPrimary = "h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed";

const STATE_CHIP: Record<LifecycleState, string> = {
  hiring: "bg-muted text-muted-foreground",
  onboarding: "bg-primary/10 text-primary",
  working: "bg-success/15 text-success",
  leave: "bg-warning/15 text-warning",
  retired: "bg-muted text-muted-foreground",
};

const fmtDate = (t: number) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const lines = (s?: string) => (s ?? "").split("\n").map(x => x.trim()).filter(Boolean);

function Section({ id, icon, title, sub, action, children }: { id: string; icon: any; title: string; sub: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={`idt-${id}`} className="rounded-xl border bg-card p-6 scroll-mt-6" aria-labelledby={`idt-${id}-h`}>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <HugeiconsIcon icon={icon} size={16} strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <h2 id={`idt-${id}-h`} className="text-base font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{sub}</p>
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Build › Identity: định danh của Nhân sự số trong doanh nghiệp, như hồ sơ của một nhân sự.
 * Trả lời: DW là ai, làm việc gì, báo cáo cho ai, liên hệ qua đâu, làm bằng công cụ gì, đang ở
 * giai đoạn nào của vòng đời. Công cụ và Co-run chỉ tóm tắt ở đây, sửa ở mục riêng. */
export default function IdentityTab({ agentId, readOnly: roProp = false, published = false, onNav }: {
  agentId: string; readOnly?: boolean; published?: boolean; onNav?: (section: string) => void;
}) {
  useIdentityVersion();
  const agent = getAgent(agentId);
  const fallback = agent?.name ?? "";
  const idt = identityStore.get(agentId, fallback);
  const state = identityStore.lifecycle(agentId, published);
  const retired = state === "retired";
  const readOnly = roProp || retired;
  const missing = identityStore.missing(agentId);

  const units = useMemo(() => collectUnits(orgTree), []);
  const members = useMemo(() => collectMembers(orgTree).filter((m, i, all) => all.findIndex(x => x.id === m.id) === i), []);
  const lead = members.find(m => m.id === idt.managerId);

  /* ── Hồ sơ ── */
  const pick = () => ({ title: idt.title, unitId: idt.unitId, position: idt.position ?? "", managerId: idt.managerId, bio: idt.bio });
  const [form, setForm] = useState(pick);
  useEffect(() => { setForm(pick()); }, [agentId, idt.title, idt.unitId, idt.position, idt.managerId]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(form) !== JSON.stringify(pick());
  const titleErr = form.title.length > IDENTITY_LIMITS.title ? `Chức danh tối đa ${IDENTITY_LIMITS.title} ký tự.` : "";
  const bioErr = form.bio.length > IDENTITY_LIMITS.bio ? `Giới thiệu tối đa ${IDENTITY_LIMITS.bio} ký tự.` : "";
  const saveProfile = () => {
    if (titleErr || bioErr) return;
    const leadChanged = form.managerId !== idt.managerId && !!idt.managerId;
    identityStore.saveProfile(agentId, fallback, { ...form, displayName: fallback });
    if (!idt.history?.length) identityStore.setLifecycle(agentId, fallback, idt.lifecycle, { kind: "hired", by: CURRENT_USER.name, text: "Tạo hồ sơ" });
    toast.success(leadChanged ? "Đã lưu hồ sơ. Từ giờ DW báo cáo cho Lead mới." : "Đã lưu hồ sơ.");
  };

  /* ── JD ── */
  const pickJd = () => ({ purpose: idt.jd?.purpose ?? "", duties: idt.jd?.duties ?? "", outOfScope: idt.jd?.outOfScope ?? "" });
  const [jd, setJd] = useState(pickJd);
  useEffect(() => { setJd(pickJd()); }, [agentId]); // eslint-disable-line react-hooks/exhaustive-deps
  const jdDirty = JSON.stringify(jd) !== JSON.stringify(pickJd());
  const purposeErr = jd.purpose.length > IDENTITY_LIMITS.purpose ? `Mục đích tối đa ${IDENTITY_LIMITS.purpose} ký tự.` : "";
  const skills = agentSkillStore.list(agentId);

  /* ── Công cụ, Co-run ── */
  const connectors = agentConnectorStore.list(agentId);
  const coruns = useCorunLinks(agentId);

  /* ── Kênh liên hệ ── */
  const [connecting, setConnecting] = useState<{ channel: IdentityChannelId; reauth?: string } | null>(null);
  const [unlinking, setUnlinking] = useState<IdentityChannelId | null>(null);
  const activeCount = identityStore.activeContacts(agentId).length;

  /* ── Vòng đời ── */
  const [dialog, setDialog] = useState<"leave" | "move" | "retire" | null>(null);
  const history = [...(idt.history ?? [])].sort((a, b) => b.at - a.at);
  const stepIdx = (s: LifecycleState) => ["hiring", "onboarding", "working", "leave", "retired"].indexOf(s);

  const jump = (id: string) => document.getElementById(`idt-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      {/* Đầu trang */}
      <div className="flex items-start gap-3 mb-5">
        <span className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={IdentityCardIcon} size={20} strokeWidth={1.5} />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Identity</h1>
          <p className="text-sm text-muted-foreground max-w-3xl">Định danh của Nhân sự số trong doanh nghiệp, như hồ sơ của một nhân sự: là ai, làm việc gì, báo cáo cho ai, liên hệ qua đâu và làm việc bằng công cụ gì.</p>
        </div>
      </div>

      {/* Thẻ nhân sự + vòng đời */}
      <div className="rounded-xl border bg-card mb-6">
        <div className="flex flex-wrap items-center gap-4 p-5">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl shrink-0 ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji ?? "🤖"}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-lg font-semibold truncate">{agent?.name}</p>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-md ${STATE_CHIP[state]}`} role="status">{lifecycleMeta(state).label}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {[idt.title || "Chưa có chức danh", unitName(idt.unitId), idt.position].filter(Boolean).join(" · ")}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Mã DW <span className="font-mono text-foreground">{workerCode(agentId)}</span>
              <span className="mx-1.5">·</span>Lead {lead ? <span className="text-foreground">{lead.name}</span> : <span className="text-warning">chưa có</span>}
            </p>
          </div>
          {!roProp && !retired && (
            <div className="flex items-center gap-2">
              {state === "working" && <button type="button" className={btnGhost} onClick={() => setDialog("leave")}><HugeiconsIcon icon={PauseIcon} size={14} strokeWidth={1.5} /> Cho tạm nghỉ</button>}
              {state === "leave" && <button type="button" className={btnGhost} onClick={() => { identityStore.setLifecycle(agentId, fallback, undefined, { kind: "back", by: CURRENT_USER.name, text: "Đi làm lại" }); toast.success(`${fallback} đã đi làm lại. Kênh liên hệ hoạt động trở lại.`); }}><HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={1.5} /> Cho đi làm lại</button>}
              <button type="button" className={btnGhost} onClick={() => setDialog("move")}><HugeiconsIcon icon={ArrowDataTransferHorizontalIcon} size={14} strokeWidth={1.5} /> Chuyển vị trí</button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" aria-label="Thao tác vòng đời" className="h-8 w-8 rounded-md border hover:bg-muted flex items-center justify-center text-muted-foreground"><HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={1.5} /></button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDialog("retire")}>Cho nghỉ việc</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
        {/* Thanh vòng đời */}
        <ol className="grid grid-cols-5 border-t text-xs" aria-label="Vòng đời làm việc">
          {LIFECYCLE.map((l, i) => {
            const cur = l.id === state;
            const passed = state !== "leave" && state !== "retired" ? i < stepIdx(state) : (l.id === "hiring" || l.id === "onboarding" || l.id === "working" || (state === "retired" && l.id === "leave" && history.some(h => h.kind === "leave")));
            return (
              <li key={l.id} aria-current={cur ? "step" : undefined} title={l.desc}
                className={`px-3 py-2.5 flex items-center gap-1.5 border-r last:border-r-0 ${cur ? "bg-primary/5 text-primary font-medium" : passed ? "text-foreground" : "text-muted-foreground"}`}>
                <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${cur ? "bg-primary text-primary-foreground" : passed ? "bg-success/15 text-success" : "border"}`}>
                  {passed && !cur ? <HugeiconsIcon icon={Tick02Icon} size={10} strokeWidth={2} /> : <span className="text-[9px]">{i + 1}</span>}
                </span>
                <span className="truncate">{l.label}</span>
              </li>
            );
          })}
        </ol>
        <p className="border-t px-5 py-2.5 text-xs text-muted-foreground flex items-start gap-1.5">
          <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
          {lifecycleMeta(state).desc}
          {(state === "hiring") && missing.length > 0 && <> Còn thiếu: {missing.join(", ")}.</>}
        </p>
      </div>

      {retired && (
        <div className="rounded-lg border border-border bg-muted/50 px-4 py-3 mb-6 text-sm flex items-start gap-2">
          <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.5} className="shrink-0 mt-0.5 text-muted-foreground" />
          <span>{fallback} đã nghỉ việc{history[0] ? ` ngày ${fmtDate(history[0].at)}` : ""}. Hồ sơ chỉ để xem, kênh liên hệ, công cụ và Co-run đã được thu hồi. Mã {workerCode(agentId)} không cấp lại cho DW khác.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6 min-w-0">
          {/* 1. Hồ sơ */}
          <Section id="profile" icon={IdentityCardIcon} title="Hồ sơ" sub="Tên, chức danh và vị trí của DW trong doanh nghiệp. Mọi người thấy thông tin này trên danh thiếp.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 flex items-center gap-3 rounded-md border bg-muted/40 px-3.5 py-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-base shrink-0 ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji ?? "🤖"}</div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{agent?.name} <span className="font-mono text-xs text-muted-foreground ml-1">{workerCode(agentId)}</span></p>
                  <p className="text-xs text-muted-foreground">Tên và avatar dùng chung trên Workspace, Teams, Outlook và FPT Chat. Đổi tên ở mục Instructions. Mã DW cấp một lần, không đổi.</p>
                </div>
              </div>
              <label className="block">
                <span className="text-sm font-medium">Chức danh</span>
                <input className={`${inputCls} mt-1.5`} value={form.title} disabled={readOnly} aria-invalid={!!titleErr}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="vd Chuyên viên Onboarding" />
                {titleErr && <span className="block mt-1 text-xs text-destructive">{titleErr}</span>}
              </label>
              <div>
                <span className="text-sm font-medium">Đơn vị</span>
                <Select value={form.unitId || NONE} disabled={readOnly} onValueChange={v => setForm(f => ({ ...f, unitId: v === NONE ? "" : v }))}>
                  <SelectTrigger className="mt-1.5 h-9" aria-label="Đơn vị"><SelectValue placeholder="Chọn đơn vị" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Chưa chọn</SelectItem>
                    {units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium">Vị trí <span className="text-muted-foreground font-normal">(không bắt buộc)</span></span>
                <input className={`${inputCls} mt-1.5`} value={form.position} disabled={readOnly} maxLength={IDENTITY_LIMITS.position}
                  onChange={e => setForm(f => ({ ...f, position: e.target.value }))} placeholder="Nhóm hoặc vị trí trong đơn vị, vd Nhóm Onboarding" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium">Giới thiệu ngắn</span>
                <textarea rows={2} className={`${inputCls} h-auto py-2 mt-1.5 resize-none`} value={form.bio} disabled={readOnly} aria-invalid={!!bioErr}
                  onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="DW giúp được gì, vd Trả lời chính sách nghỉ phép và đặt lịch onboarding." />
                <span className="flex justify-between mt-1 text-xs">
                  <span className="text-destructive">{bioErr}</span>
                  <span className="text-muted-foreground tabular-nums">{form.bio.length}/{IDENTITY_LIMITS.bio}</span>
                </span>
              </label>
            </div>
          </Section>

          {/* 2. Lead */}
          <Section id="lead" icon={UserStar01Icon} title="Lead" sub="Người giao việc cho DW và nhận báo cáo. DW có chức danh và đơn vị thì phải có Lead.">
            <ManagerPicker members={members} value={form.managerId} disabled={readOnly} onChange={id => setForm(f => ({ ...f, managerId: id }))} />
            <ul className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-muted-foreground">
              <li className="rounded-md bg-muted/50 px-3 py-2">Giao việc và đổi ưu tiên cho DW</li>
              <li className="rounded-md bg-muted/50 px-3 py-2">Nhận báo cáo, được DW hỏi khi vướng</li>
              <li className="rounded-md bg-muted/50 px-3 py-2">Đặt KPI và duyệt thay đổi của DW</li>
            </ul>
            {form.managerId !== idt.managerId && idt.managerId && (
              <p className="mt-3 text-xs text-warning flex items-start gap-1.5"><HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />Đổi Lead thì KPI và việc đang chờ duyệt chuyển sang Lead mới. Nếu đổi cả đơn vị, hãy dùng Chuyển vị trí.</p>
            )}
            {!readOnly && (
              <div className="flex justify-end gap-2 mt-5 pt-4 border-t">
                <button type="button" disabled={!dirty} onClick={() => setForm(pick())} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed">Hủy thay đổi</button>
                <button type="button" disabled={!dirty || !!titleErr || !!bioErr} onClick={saveProfile} className={btnPrimary}>Lưu hồ sơ và Lead</button>
              </div>
            )}
          </Section>

          {/* 3. Công việc */}
          <Section id="jd" icon={Briefcase01Icon} title="Công việc" sub="JD của DW: làm gì, không làm gì. Instructions và skills phải nằm trong JD này.">
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium">Mục đích</span>
                <input className={`${inputCls} mt-1.5`} value={jd.purpose} disabled={readOnly} aria-invalid={!!purposeErr}
                  onChange={e => setJd(j => ({ ...j, purpose: e.target.value }))} placeholder="DW có mặt để làm gì, cho ai. vd Giúp nhân viên mới đi làm suôn sẻ trong 90 ngày đầu" />
                {purposeErr && <span className="block mt-1 text-xs text-destructive">{purposeErr}</span>}
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium">Việc chính</span>
                  <textarea rows={5} className={`${inputCls} h-auto py-2 mt-1.5 resize-none`} value={jd.duties} disabled={readOnly}
                    onChange={e => setJd(j => ({ ...j, duties: e.target.value }))} placeholder={"Mỗi dòng một việc\nvd Gửi lịch onboarding theo mốc 30/60/90 ngày"} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Không làm</span>
                  <textarea rows={5} className={`${inputCls} h-auto py-2 mt-1.5 resize-none`} value={jd.outOfScope} disabled={readOnly}
                    onChange={e => setJd(j => ({ ...j, outOfScope: e.target.value }))} placeholder={"Việc DW phải trả lại cho người\nvd Không duyệt nghỉ phép"} />
                </label>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Skills</span>
                  {onNav && <button type="button" onClick={() => onNav("skills")} className="text-xs text-primary hover:underline inline-flex items-center gap-1">Quản lý ở mục Skills <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={1.5} /></button>}
                </div>
                {skills.length === 0
                  ? <p className="mt-1.5 text-sm text-muted-foreground">Chưa có skill. DW làm việc theo Instructions. Thêm skill ở mục Skills khi có việc cần làm theo cách riêng.</p>
                  : <div className="mt-2 flex flex-wrap gap-1.5">{skills.map(s => <span key={s.id} className="text-xs px-2 py-1 rounded-md border bg-muted/40">{s.name}</span>)}</div>}
              </div>
            </div>
            {!readOnly && (
              <div className="flex justify-end gap-2 mt-5 pt-4 border-t">
                <button type="button" disabled={!jdDirty} onClick={() => setJd(pickJd())} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed">Hủy thay đổi</button>
                <button type="button" disabled={!jdDirty || !!purposeErr} onClick={() => { identityStore.saveJd(agentId, fallback, jd); toast.success("Đã lưu JD."); }} className={btnPrimary}>Lưu JD</button>
              </div>
            )}
          </Section>

          {/* 4. Kênh liên hệ */}
          <Section id="channels" icon={Mail01Icon} title="Kênh liên hệ"
            sub="Tài khoản chat và email riêng của DW. Mọi người nhắn tới tài khoản này, DW trả lời từ chính tài khoản đó."
            action={<span className="text-sm text-muted-foreground whitespace-nowrap tabular-nums">{activeCount}/{IDENTITY_CHANNELS.length} đang hoạt động</span>}>
            {state === "leave" && <p className="mb-3 text-xs text-warning flex items-start gap-1.5"><HugeiconsIcon icon={PauseIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />DW đang tạm nghỉ: ai nhắn tới đều nhận trả lời tạm ngưng{lead ? `, kèm tên Lead ${lead.name}` : ""}.</p>}
            <ul className="divide-y border rounded-lg">
              {IDENTITY_CHANNELS.map(c => {
                const b = idt.channels[c.id];
                const acc = b ? identityStore.account(b.accountId) : undefined;
                return (
                  <li key={c.id} className="flex items-start gap-3 p-4">
                    <IdentityChannelLogo channel={c.id} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{c.label}</p>
                        {b?.status === "active" && <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-success/15 text-success">Đang hoạt động</span>}
                        {b?.status === "paused" && <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground">Đã tắt</span>}
                        {b?.status === "error" && <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-destructive/10 text-destructive">Lỗi kết nối</span>}
                      </div>
                      {!b && <p className="text-sm text-muted-foreground">{retired ? "Đã thu hồi khi DW nghỉ việc." : `Chưa kết nối - ${c.addressHint}.`}</p>}
                      {b && acc && <p className="text-sm text-muted-foreground truncate">Tài khoản: <span className="text-foreground">{acc.address}</span></p>}
                      {b?.status === "paused" && <p className="text-xs text-muted-foreground mt-1">Kênh này không hiện trên danh thiếp. Ai nhắn tới sẽ nhận trả lời tạm ngưng{lead ? `, kèm tên Lead ${lead.name}` : ""}.</p>}
                      {b?.status === "error" && (
                        <p className="text-xs text-destructive mt-1 flex items-start gap-1">
                          <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
                          Phiên đăng nhập đã hết hạn. Ai nhắn tới sẽ nhận trả lời tạm ngưng. Hãy đăng nhập lại tài khoản.
                        </p>
                      )}
                    </div>
                    {!readOnly && (
                      <div className="flex items-center gap-2 shrink-0">
                        {!b && <button type="button" onClick={() => setConnecting({ channel: c.id })} className={btnGhost}><HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.5} /> Kết nối</button>}
                        {b?.status === "error" && acc && (
                          <button type="button" onClick={() => setConnecting({ channel: c.id, reauth: acc.address })} className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90">Đăng nhập lại</button>
                        )}
                        {b && b.status !== "error" && (
                          <Switch checked={b.status === "active"} aria-label={`Bật kênh ${c.label}`}
                            onCheckedChange={on => {
                              identityStore.setStatus(agentId, c.id, on ? "active" : "paused");
                              toast.success(on ? `Đã bật ${c.short}. Mọi người liên hệ được qua ${c.short}.` : `Đã tắt ${c.short}. Tin nhắn gửi tới sẽ nhận trả lời tạm ngưng.`);
                            }} />
                        )}
                        {b && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button type="button" aria-label={`Thao tác với ${c.label}`} className="h-8 w-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground">
                                <HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={1.5} />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setConnecting({ channel: c.id })}>Đổi tài khoản</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setUnlinking(c.id)}>Ngắt kết nối</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground flex items-start gap-1.5">
              <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
              Dùng tài khoản riêng cho DW (vd hr.assistant@fpt.com), không dùng tài khoản cá nhân. Mỗi tài khoản chỉ thuộc một DW. Chỉ người trong phạm vi publish được DW trả lời.
            </p>
          </Section>

          {/* 5. Công cụ */}
          <Section id="tools" icon={Plug01Icon} title="Công cụ làm việc"
            sub="Connector riêng của DW và tài khoản DW dùng trên từng hệ thống."
            action={onNav && !retired ? <button type="button" onClick={() => onNav("connectors")} className={btnGhost}>Quản lý <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={1.5} /></button> : undefined}>
            {connectors.length === 0 ? (
              <p className="text-sm text-muted-foreground">{retired ? "Đã thu hồi khi DW nghỉ việc." : "DW chưa có công cụ nào. Thêm connector ở mục Connectors để DW làm việc trên hệ thống của doanh nghiệp."}</p>
            ) : (
              <ul className="divide-y border rounded-lg">
                {connectors.map(c => {
                  const meta = CATALOG.find(x => x.id === c.connectorId);
                  const acc = c.accountId ? sharedConnectorAccountStore.get(c.accountId) : undefined;
                  return (
                    <li key={c.connectorId} className="flex items-center gap-3 px-4 py-3">
                      {meta?.logo ? <img src={meta.logo} alt="" className="w-7 h-7 object-contain" /> : <span className="w-7 h-7 rounded-md bg-muted flex items-center justify-center"><HugeiconsIcon icon={Plug01Icon} size={14} strokeWidth={1.5} /></span>}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{meta?.name ?? c.connectorId.replace("custom:", "Connector riêng ")}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {c.scope === "personal" ? "Dùng tài khoản của người đang hỏi" : acc ? `Tài khoản của DW: ${acc.email}` : "Chưa chọn tài khoản"}
                        </p>
                      </div>
                      {c.scope === "personal"
                        ? <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-warning/15 text-warning" title="DW nên làm việc bằng tài khoản riêng để thu hồi được khi nghỉ việc">Mượn tài khoản</span>
                        : acc ? <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-success/15 text-success">Tài khoản riêng</span>
                          : <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground">Chưa kết nối</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          {/* 6. Co-run */}
          <Section id="corun" icon={FlowCircleIcon} title="Co-run được giao"
            sub="Các quy trình DW làm theo, và khi nào DW bắt đầu."
            action={onNav && !retired ? <button type="button" onClick={() => onNav("corun")} className={btnGhost}>Quản lý <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={1.5} /></button> : undefined}>
            {coruns.length === 0 ? (
              <p className="text-sm text-muted-foreground">{retired ? "Đã gỡ khi DW nghỉ việc. Co-run vẫn còn ở menu Co-run." : "Chưa giao Co-run nào. Liên kết Co-run ở mục Co-run khi DW có việc nhiều bước."}</p>
            ) : (
              <ul className="divide-y border rounded-lg">
                {coruns.map(l => (
                  <li key={l.corunId} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-7 h-7 rounded-md bg-primary/10 text-primary flex items-center justify-center"><HugeiconsIcon icon={FlowCircleIcon} size={14} strokeWidth={1.5} /></span>
                    <p className="text-sm font-medium flex-1 truncate">{AGENTS.find(a => a.id === l.corunId)?.name ?? l.corunId}</p>
                    <span className="text-xs text-muted-foreground">{CORUN_WHEN_LABEL[l.when]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* 7. Lịch sử */}
          <Section id="history" icon={Clock01Icon} title="Lịch sử làm việc" sub="Mọi lần tạo, publish, tạm nghỉ, chuyển vị trí và nghỉ việc, ai làm, lúc nào.">
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có sự kiện nào. Lịch sử bắt đầu khi bạn lưu hồ sơ lần đầu.</p>
            ) : (
              <ol className="relative border-l ml-2 space-y-4">
                {history.map((h, i) => (
                  <li key={i} className="pl-4">
                    <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-primary" />
                    <p className="text-sm">{h.text}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(h.at)} · {h.by}</p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        {/* Cột phải */}
        <aside className="space-y-4 lg:sticky lg:top-6 self-start">
          <nav className="rounded-xl border bg-card p-2 text-sm" aria-label="Các mục của Identity">
            {[
              ["profile", "Hồ sơ", !!idt.title && !!idt.unitId],
              ["lead", "Lead", !!idt.managerId],
              ["jd", "Công việc", !!idt.jd?.purpose && !!idt.jd?.duties],
              ["channels", "Kênh liên hệ", activeCount > 0],
              ["tools", "Công cụ làm việc", connectors.length > 0],
              ["corun", "Co-run được giao", coruns.length > 0],
              ["history", "Lịch sử làm việc", history.length > 0],
            ].map(([id, label, ok]) => (
              <button key={id as string} type="button" onClick={() => jump(id as string)}
                className="w-full flex items-center justify-between gap-2 px-3 h-9 rounded-lg hover:bg-muted text-left">
                <span>{label as string}</span>
                {ok ? <HugeiconsIcon icon={CheckmarkCircle01Icon} size={16} strokeWidth={1.5} className="text-success" aria-label="Đã có" />
                  : <span className="w-4 h-4 rounded-full border" aria-label="Chưa có" />}
              </button>
            ))}
          </nav>
          <div>
            <h2 className="text-sm font-semibold">Mọi người thấy gì</h2>
            <p className="text-xs text-muted-foreground mb-2">Danh thiếp ở danh sách Nhân sự số và nút Liên hệ.</p>
            {!published && !retired && (
              <div className="rounded-md border bg-muted/50 px-3 py-2.5 mb-2 text-xs text-muted-foreground flex items-start gap-1.5">
                <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
                DW chưa publish. Mọi người thấy danh thiếp và liên hệ được sau khi publish.
              </div>
            )}
            <ContactCard agentId={agentId} preview />
          </div>
        </aside>
      </div>

      {connecting && (
        <ConnectIdentityDialog agentId={agentId} fallbackName={fallback} channel={connecting.channel} reauth={connecting.reauth} onClose={() => setConnecting(null)} />
      )}

      <AlertDialog open={!!unlinking} onOpenChange={o => !o && setUnlinking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ngắt kết nối {unlinking ? channelMeta(unlinking).short : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              Mọi người sẽ không liên hệ được {fallback} qua {unlinking ? identityStore.account(idt.channels[unlinking]?.accountId ?? "")?.address : ""} nữa. Lịch sử hội thoại vẫn được giữ và bạn có thể kết nối lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ kết nối</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (unlinking) { identityStore.unbind(agentId, unlinking); toast.success(`Đã ngắt kết nối ${channelMeta(unlinking).short}.`); } setUnlinking(null); }}>
              Ngắt kết nối
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Tạm nghỉ */}
      <AlertDialog open={dialog === "leave"} onOpenChange={o => !o && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cho {fallback} tạm nghỉ?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Trong thời gian tạm nghỉ:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>DW không nhận việc mới, việc đang làm dừng ở bước hiện tại.</li>
                  <li>Ai nhắn qua Teams, Outlook, FPT Chat nhận trả lời tạm ngưng{lead ? `, kèm tên Lead ${lead.name}` : ""}.</li>
                  <li>Công cụ và Co-run được giữ nguyên, cho đi làm lại là chạy tiếp.</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Để DW làm tiếp</AlertDialogCancel>
            <AlertDialogAction onClick={() => { identityStore.setLifecycle(agentId, fallback, "leave", { kind: "leave", by: CURRENT_USER.name, text: "Cho tạm nghỉ" }); toast.success(`${fallback} đang tạm nghỉ.`); setDialog(null); }}>Cho tạm nghỉ</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {dialog === "move" && <MoveDialog agentId={agentId} fallback={fallback} onClose={() => setDialog(null)} />}
      {dialog === "retire" && <RetireDialog agentId={agentId} fallback={fallback} leadName={lead?.name} onClose={() => setDialog(null)} />}
    </div>
  );
}

/** Chuyển vị trí: đổi đơn vị, vị trí, chức danh, Lead trong một bước, như điều chuyển nhân sự.
 * Không đụng tới công cụ và Co-run, chỉ nhắc rà lại. */
function MoveDialog({ agentId, fallback, onClose }: { agentId: string; fallback: string; onClose: () => void }) {
  const idt = identityStore.get(agentId, fallback);
  const units = useMemo(() => collectUnits(orgTree), []);
  const members = useMemo(() => collectMembers(orgTree).filter((m, i, all) => all.findIndex(x => x.id === m.id) === i), []);
  const [f, setF] = useState({ title: idt.title, unitId: idt.unitId, position: idt.position ?? "", managerId: idt.managerId });
  const changed = f.title !== idt.title || f.unitId !== idt.unitId || f.position !== (idt.position ?? "") || f.managerId !== idt.managerId;
  const ok = changed && !!f.title.trim() && !!f.unitId && !!f.managerId;
  const submit = () => {
    const parts = [
      f.unitId !== idt.unitId && `sang ${unitName(f.unitId)}`,
      f.title !== idt.title && `chức danh ${f.title}`,
      f.managerId !== idt.managerId && `Lead ${members.find(m => m.id === f.managerId)?.name}`,
    ].filter(Boolean);
    identityStore.move(agentId, fallback, { ...f, title: f.title.trim(), position: f.position.trim() }, { kind: "moved", by: CURRENT_USER.name, text: `Chuyển vị trí${parts.length ? ": " + parts.join(", ") : ""}` });
    toast.success(`Đã chuyển vị trí cho ${fallback}.`, { description: "Hãy rà lại công cụ và Co-run cho hợp với việc mới." });
    onClose();
  };
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Chuyển vị trí cho {fallback}</DialogTitle>
          <DialogDescription>Đổi đơn vị, chức danh hoặc Lead. DW vẫn đang làm việc, việc đang làm vẫn chạy tiếp.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <span className="text-sm font-medium">Đơn vị mới</span>
            <Select value={f.unitId || NONE} onValueChange={v => setF(x => ({ ...x, unitId: v === NONE ? "" : v }))}>
              <SelectTrigger className="mt-1.5 h-9" aria-label="Đơn vị mới"><SelectValue placeholder="Chọn đơn vị" /></SelectTrigger>
              <SelectContent>{units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <label className="block">
            <span className="text-sm font-medium">Chức danh</span>
            <input className={`${inputCls} mt-1.5`} value={f.title} maxLength={IDENTITY_LIMITS.title} onChange={e => setF(x => ({ ...x, title: e.target.value }))} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Vị trí</span>
            <input className={`${inputCls} mt-1.5`} value={f.position} maxLength={IDENTITY_LIMITS.position} onChange={e => setF(x => ({ ...x, position: e.target.value }))} placeholder="vd Nhóm Tuyển dụng" />
          </label>
          <div className="sm:col-span-2">
            <span className="text-sm font-medium">Lead mới</span>
            <ManagerPicker members={members} value={f.managerId} onChange={id => setF(x => ({ ...x, managerId: id }))} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground flex items-start gap-1.5"><HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />Công cụ và Co-run giữ nguyên. Sau khi chuyển, rà lại xem DW còn cần những công cụ nào.</p>
        <DialogFooter>
          <button type="button" onClick={onClose} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted">Hủy</button>
          <button type="button" disabled={!ok} onClick={submit} className={btnPrimary}>Chuyển vị trí</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type RevokeItem = { key: string; label: string; detail: string };

/** Nghỉ việc: liệt kê mọi thứ sẽ thu hồi, thu hồi từng mục và chỉ báo xong khi mọi mục đã
 * thu hồi. Không hoàn tác được. */
function RetireDialog({ agentId, fallback, leadName, onClose }: { agentId: string; fallback: string; leadName?: string; onClose: () => void }) {
  const idt = identityStore.get(agentId, fallback);
  const items: RevokeItem[] = useMemo(() => {
    const out: RevokeItem[] = [];
    for (const c of IDENTITY_CHANNELS) {
      const b = idt.channels[c.id];
      const acc = b ? identityStore.account(b.accountId) : undefined;
      if (acc) out.push({ key: `ch-${c.id}`, label: `Kênh ${c.short}`, detail: `Gỡ ${acc.address} khỏi DW, tài khoản trả về workspace` });
    }
    for (const c of agentConnectorStore.list(agentId)) {
      const meta = CATALOG.find(x => x.id === c.connectorId);
      out.push({ key: `co-${c.connectorId}`, label: `Công cụ ${meta?.name ?? c.connectorId}`, detail: "Gỡ connector, DW không dùng tài khoản này nữa" });
    }
    const n = corunLinkStore.list(agentId).length;
    if (n) out.push({ key: "corun", label: `${n} Co-run`, detail: "Gỡ liên kết, Co-run vẫn còn ở menu Co-run" });
    out.push({ key: "access", label: "Quyền dùng DW", detail: "Ẩn khỏi danh sách của mọi người, không ai giao việc được" });
    return out;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<"confirm" | "running" | "done">("confirm");
  const [doneKeys, setDoneKeys] = useState<string[]>([]);
  const [ack, setAck] = useState(false);

  const run = () => {
    setPhase("running");
    items.forEach((it, i) => setTimeout(() => {
      setDoneKeys(d => [...d, it.key]);
      if (i === items.length - 1) {
        for (const c of agentConnectorStore.list(agentId)) agentConnectorStore.remove(agentId, c.connectorId);
        corunLinkStore.setLinked(agentId, []);
        identityStore.retire(agentId, fallback, { kind: "retired", by: CURRENT_USER.name, text: `Nghỉ việc, đã thu hồi ${items.length} mục` });
        setPhase("done");
      }
    }, 450 * (i + 1)));
  };

  return (
    <Dialog open onOpenChange={o => !o && phase !== "running" && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{phase === "done" ? `${fallback} đã nghỉ việc` : `Cho ${fallback} nghỉ việc?`}</DialogTitle>
          <DialogDescription>
            {phase === "done"
              ? "Đã thu hồi và kiểm tra lại từng mục. Hồ sơ và lịch sử được lưu để tra cứu."
              : "DW sẽ thôi làm việc và mọi thứ dưới đây được thu hồi. Không hoàn tác được: muốn dùng lại phải tạo DW mới với mã mới."}
          </DialogDescription>
        </DialogHeader>
        <ul className="border rounded-lg divide-y">
          {items.map(it => {
            const done = doneKeys.includes(it.key);
            return (
              <li key={it.key} className="flex items-start gap-3 px-3.5 py-2.5">
                <span className="mt-0.5 shrink-0">
                  {done ? <HugeiconsIcon icon={CheckmarkCircle01Icon} size={16} strokeWidth={1.5} className="text-success" />
                    : phase === "running" ? <HugeiconsIcon icon={Loading01Icon} size={16} strokeWidth={1.5} className="animate-spin text-muted-foreground" />
                      : <span className="block w-4 h-4 rounded-full border" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{it.label}{done && <span className="ml-1.5 text-xs font-normal text-success">Đã thu hồi</span>}</p>
                  <p className="text-xs text-muted-foreground">{it.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
        {phase === "confirm" && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={ack} onChange={e => setAck(e.target.checked)} />
            <span>Tôi hiểu {fallback} sẽ thôi làm việc{leadName ? ` và đã báo ${leadName} (Lead)` : ""}.</span>
          </label>
        )}
        <DialogFooter>
          {phase === "confirm" && <>
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted">Giữ DW lại</button>
            <button type="button" disabled={!ack} onClick={run} className="h-9 px-4 rounded-md bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 disabled:opacity-40 disabled:cursor-not-allowed">Cho nghỉ việc và thu hồi</button>
          </>}
          {phase === "running" && <span className="text-sm text-muted-foreground">Đang thu hồi {doneKeys.length}/{items.length}...</span>}
          {phase === "done" && <button type="button" onClick={onClose} className={btnPrimary}>Xong</button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Same two steps as adding a Shared connector: pick a workspace account, or sign in a new one.
 * An account that is already another Nhân sự số's identity can't be picked. */
function ConnectIdentityDialog({ agentId, fallbackName, channel, reauth, onClose }: {
  agentId: string; fallbackName: string; channel: IdentityChannelId; reauth?: string; onClose: () => void;
}) {
  const meta = channelMeta(channel);
  const current = identityStore.get(agentId, fallbackName).channels[channel]?.accountId;
  const accounts = identityStore.accountsFor(channel);
  const [step, setStep] = useState<"account" | "oauth">(reauth || accounts.length === 0 ? "oauth" : "account");
  const [chosen, setChosen] = useState<string | null>(current ?? null);
  const [email, setEmail] = useState(reauth ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const finish = (accountId: string, address: string) => {
    identityStore.bind(agentId, fallbackName, channel, accountId);
    toast.success(reauth ? `Đã kết nối lại ${meta.short}.` : `Đã kết nối ${meta.short}. Người dùng có thể liên hệ qua ${address}.`);
    onClose();
  };

  const authorise = () => {
    const v = email.trim().toLowerCase();
    if (!v) { setErr(`Nhập tài khoản ${meta.short} của Nhân sự số.`); return; }
    if (!EMAIL_RE.test(v)) { setErr("Tài khoản chưa đúng định dạng email, vd hr.assistant@fpt.com."); return; }
    const existing = accounts.find(a => a.address.toLowerCase() === v);
    const owner = existing ? identityStore.usedBy(existing.id, agentId) : undefined;
    if (owner) { setErr(`Tài khoản này đang là danh tính của ${getAgent(owner)?.name ?? "một Nhân sự số khác"}. Hãy dùng tài khoản khác.`); return; }
    setErr("");
    setBusy(true);
    setTimeout(() => {
      const acc = identityStore.addAccount(channel, v, CURRENT_USER.name);
      setBusy(false);
      finish(acc.id, acc.address);
    }, 900);
  };

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><IdentityChannelLogo channel={channel} size={24} /> {reauth ? `Đăng nhập lại ${meta.label}` : `Kết nối ${meta.label}`}</DialogTitle>
          <DialogDescription>{step === "account" ? "Chọn tài khoản làm danh tính của Nhân sự số trên kênh này." : meta.addressHint + "."}</DialogDescription>
        </DialogHeader>

        {step === "account" ? (
          <div className="space-y-2">
            {accounts.map(a => {
              const owner = identityStore.usedBy(a.id, agentId);
              const active = chosen === a.id;
              return (
                <button key={a.id} type="button" disabled={!!owner} onClick={() => setChosen(a.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-md border text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${owner ? "opacity-50 cursor-not-allowed" : active ? "border-primary bg-primary/5" : "hover:bg-muted"}`}>
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? "border-primary" : "border-border"}`}>
                    {active && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium truncate">{a.address}</span>
                    <span className="block text-xs text-muted-foreground truncate">
                      {owner ? `Đang là danh tính của ${getAgent(owner)?.name ?? "Nhân sự số khác"}` : a.id === current ? "Đang dùng cho Nhân sự số này" : `Đã đăng nhập bởi ${a.connectedBy}`}
                    </span>
                  </span>
                </button>
              );
            })}
            <button type="button" onClick={() => { setStep("oauth"); setEmail(""); setErr(""); }}
              className="w-full flex items-center gap-2 px-3.5 py-3 rounded-md border border-dashed text-sm font-medium text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} /> Đăng nhập tài khoản khác
            </button>
          </div>
        ) : (
          <div>
            <label className="text-sm font-medium" htmlFor="idt-email">Tài khoản {meta.short} của Nhân sự số</label>
            <input id="idt-email" autoFocus value={email} readOnly={!!reauth} aria-invalid={!!err}
              onChange={e => { setEmail(e.target.value); setErr(""); }} onKeyDown={e => { if (e.key === "Enter") authorise(); }}
              placeholder="vd hr.assistant@fpt.com"
              className="mt-1.5 w-full h-9 px-3 rounded-md border bg-transparent text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive read-only:bg-muted/50" />
            {err ? <p className="mt-1 text-xs text-destructive">{err}</p> : <p className="mt-1 text-xs text-muted-foreground">Bạn sẽ đăng nhập tài khoản này trên trang của Microsoft hoặc FPT Chat để cấp quyền gửi và nhận tin nhắn.</p>}
            <div className="mt-4 rounded-md border bg-muted/40 px-3.5 py-3">
              <p className="text-xs font-medium text-muted-foreground">Quyền sẽ cấp</p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {(channel === "outlook" ? ["Đọc email gửi tới hộp thư", "Gửi và trả lời email"] : ["Đọc tin nhắn gửi tới tài khoản", "Gửi và trả lời tin nhắn"]).map(p => (
                  <li key={p} className="flex items-center gap-2"><HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} strokeWidth={1.5} className="text-muted-foreground" /> {p}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === "oauth" && accounts.length > 0 && !reauth
            ? <button type="button" onClick={() => { setStep("account"); setErr(""); }} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted">Quay lại</button>
            : <button type="button" onClick={onClose} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted">Hủy</button>}
          {step === "account" ? (
            <button type="button" disabled={!chosen || chosen === current}
              onClick={() => { const a = chosen && identityStore.account(chosen); if (a) finish(a.id, a.address); }}
              className="h-9 px-5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed">Kết nối</button>
          ) : (
            <button type="button" disabled={busy} onClick={authorise}
              className="h-9 px-5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 inline-flex items-center gap-2">
              {busy && <HugeiconsIcon icon={Loading01Icon} size={14} className="animate-spin" />}
              {busy ? "Đang xác thực..." : "Đăng nhập và cấp quyền"}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
