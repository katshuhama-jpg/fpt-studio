import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Alert02Icon, ArrowDataTransferHorizontalIcon, ArrowRight01Icon, Briefcase01Icon,
  CheckmarkCircle01Icon, Clock01Icon, Mail01Icon, Cancel01Icon, Target02Icon, Task01Icon, UserGroupIcon, ArrowDown01Icon, FlowCircleIcon, IdentityCardIcon, InformationCircleIcon,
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
import { PERM_HINT, PERM_LABEL, actionsFor, toolPermStore, useToolPermVersion, type ToolPerm } from "./toolPermStore";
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

/** Một mục trong tài liệu Identity: heading như Instructions, nội dung bên dưới. */
function DocSection({ id, title, hint, icon, children }: { id: string; title: string; hint?: string; icon?: any; children: React.ReactNode }) {
  return (
    <section id={`idt-${id}`} className="scroll-mt-6" aria-labelledby={`idt-${id}-h`}>
      <h2 id={`idt-${id}-h`} className="text-base font-semibold flex items-center gap-2">
        {icon && <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center"><HugeiconsIcon icon={icon} size={14} strokeWidth={1.5} /></span>}
        {title}
      </h2>
      {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      <div className="mt-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

/** Khối trong panel phải, cùng kiểu panel Cấu hình của Instructions: icon, tiêu đề, nút +. */
function PanelBlock({ icon, title, count, onAdd, addLabel, children }: {
  icon: any; title: string; count?: string; onAdd?: () => void; addLabel?: string; children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-4 border-b">
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={icon} size={14} strokeWidth={1.5} />
        </span>
        <h3 className="text-sm font-medium flex-1">{title}{count && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{count}</span>}</h3>
        {onAdd && (
          <button type="button" onClick={onAdd} aria-label={addLabel ?? `Thêm ${title}`} title={addLabel}
            className="w-7 h-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-lg border border-dashed px-4 py-4 text-center text-xs text-muted-foreground">{children}</div>
);
const Missing = ({ children = "Chưa có" }: { children?: React.ReactNode }) => <span className="text-muted-foreground italic">{children}</span>;
const docInput = "w-full bg-transparent border border-border rounded-md px-2.5 text-sm outline-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive";

/** Build › Identity, cùng bố cục với Instructions: bên trái là tài liệu "hồ sơ" của DW (Xem trước
 * hoặc Chỉnh sửa theo cấu trúc), bên phải là panel những thứ gắn với DW: vòng đời, kênh liên hệ,
 * công cụ, Co-run, và tab Danh thiếp xem mọi người thấy gì. */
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

  /* ── Tài liệu: hồ sơ + JD, một lần lưu ── */
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const pick = () => ({
    title: idt.title, unitId: idt.unitId, position: idt.position ?? "", managerId: idt.managerId, bio: idt.bio,
    purpose: idt.jd?.purpose ?? "", duties: idt.jd?.duties ?? "", outOfScope: idt.jd?.outOfScope ?? "",
  });
  const [form, setForm] = useState(pick);
  const snapshot = JSON.stringify(pick());
  useEffect(() => { setForm(pick()); }, [agentId, snapshot]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(form) !== snapshot;
  const errs = {
    title: form.title.length > IDENTITY_LIMITS.title ? `Chức danh tối đa ${IDENTITY_LIMITS.title} ký tự.` : "",
    bio: form.bio.length > IDENTITY_LIMITS.bio ? `Giới thiệu tối đa ${IDENTITY_LIMITS.bio} ký tự.` : "",
    purpose: form.purpose.length > IDENTITY_LIMITS.purpose ? `Mục đích tối đa ${IDENTITY_LIMITS.purpose} ký tự.` : "",
  };
  const hasErr = Object.values(errs).some(Boolean);
  const set = (k: keyof ReturnType<typeof pick>) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  const save = () => {
    if (hasErr) return;
    const leadChanged = form.managerId !== idt.managerId && !!idt.managerId;
    identityStore.saveProfile(agentId, fallback, { displayName: fallback, title: form.title, unitId: form.unitId, position: form.position, managerId: form.managerId, bio: form.bio });
    identityStore.saveJd(agentId, fallback, { purpose: form.purpose, duties: form.duties, outOfScope: form.outOfScope });
    if (!idt.history?.length) identityStore.setLifecycle(agentId, fallback, idt.lifecycle, { kind: "hired", by: CURRENT_USER.name, text: "Tạo hồ sơ" });
    toast.success(leadChanged ? "Đã lưu hồ sơ. Từ giờ DW báo cáo cho Lead mới." : "Đã lưu hồ sơ.");
    setMode("preview");
  };
  const skills = agentSkillStore.list(agentId);

  /* ── Panel phải ── */
  const [panel, setPanel] = useState<"config" | "card">("config");
  const connectors = agentConnectorStore.list(agentId);
  const coruns = useCorunLinks(agentId);
  const [connecting, setConnecting] = useState<{ channel: IdentityChannelId; reauth?: string } | null>(null);
  const [unlinking, setUnlinking] = useState<IdentityChannelId | null>(null);
  const activeCount = identityStore.activeContacts(agentId).length;
  const [dialog, setDialog] = useState<"leave" | "move" | "retire" | null>(null);
  const history = [...(idt.history ?? [])].sort((a, b) => b.at - a.at);
  const [allHistory, setAllHistory] = useState(false);
  const firstFree = IDENTITY_CHANNELS.find(c => !idt.channels[c.id]);
  const stepIdx = (s: LifecycleState) => ["hiring", "onboarding", "working", "leave", "retired"].indexOf(s);

  const back = () => { identityStore.setLifecycle(agentId, fallback, undefined, { kind: "back", by: CURRENT_USER.name, text: "Đi làm lại" }); toast.success(`${fallback} đã đi làm lại. Kênh liên hệ hoạt động trở lại.`); };

  return (
    <div className="flex min-h-full">
      {/* ── Tài liệu bên trái ── */}
      <div className="flex-1 min-w-0">
        <div className="px-8 pt-8 pb-5">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-lg border flex items-center justify-center text-2xl shrink-0 ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji ?? "🤖"}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-base font-semibold truncate">{agent?.name}</p>
                <span className={`text-xs font-medium px-1.5 py-0.5 rounded-sm shrink-0 ${STATE_CHIP[state]}`} role="status">{lifecycleMeta(state).label}</span>
              </div>
              <p className="text-sm text-muted-foreground truncate">
                <span className="font-mono text-xs">{workerCode(agentId)}</span>
                <span className="mx-1.5">·</span>{[idt.title || "Chưa có chức danh", unitName(idt.unitId)].filter(Boolean).join(" · ")}
              </p>
            </div>
            {!roProp && !retired && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" aria-label="Thao tác vòng đời" className="w-8 h-8 rounded-md border flex items-center justify-center text-muted-foreground hover:bg-muted shrink-0"><HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={1.5} /></button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {state === "working" && <DropdownMenuItem onSelect={() => setDialog("leave")}>Cho tạm nghỉ</DropdownMenuItem>}
                  {state === "leave" && <DropdownMenuItem onSelect={back}>Cho đi làm lại</DropdownMenuItem>}
                  <DropdownMenuItem onSelect={() => setDialog("move")}>Chuyển vị trí</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDialog("retire")}>Cho nghỉ việc</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <div className="flex items-center h-8 bg-muted rounded-md p-0.5" role="group" aria-label="Chế độ xem">
              {([["preview", "Xem trước"], ["edit", "Chỉnh sửa"]] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setMode(id)} aria-pressed={mode === id} disabled={id === "edit" && readOnly}
                  className={`flex items-center h-7 px-2.5 rounded-sm text-sm font-medium whitespace-nowrap border disabled:opacity-40 ${mode === id ? "bg-background border-border text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                  {label}
                </button>
              ))}
            </div>
            {state === "hiring" && missing.length > 0 && (
              <span className="text-xs text-warning flex items-center gap-1"><HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.5} />Còn thiếu {missing.join(", ")} để DW nhận việc</span>
            )}
          </div>
        </div>

        {retired && (
          <div className="mx-8 mb-5 rounded-lg border bg-muted/50 px-4 py-3 text-sm flex items-start gap-2">
            <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.5} className="shrink-0 mt-0.5 text-muted-foreground" />
            <span>{fallback} đã nghỉ việc{history[0] ? ` ngày ${fmtDate(history[0].at)}` : ""}. Hồ sơ chỉ để xem. Mã {workerCode(agentId)} không cấp lại cho DW khác.</span>
          </div>
        )}

        <div className="px-8 pb-24 max-w-3xl space-y-7">
          {mode === "preview" ? (
            <>
              {/* Thẻ nhân sự: điểm nhấn của trang */}
              <div className="rounded-lg border bg-card overflow-hidden">
                <div className="h-16 bg-primary relative">
                  <span className="absolute right-4 top-3 text-xs font-mono text-primary-foreground/80">{workerCode(agentId)}</span>
                </div>
                <div className="relative px-5 pb-5 -mt-8 flex flex-wrap items-end gap-4">
                  <div className={`w-16 h-16 rounded-lg border-4 border-card flex items-center justify-center text-3xl shrink-0 ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji ?? "🤖"}</div>
                  <div className="min-w-0 flex-1 pb-0.5 pt-9">
                    <p className="text-lg font-semibold leading-tight truncate">{agent?.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{idt.title || "Chưa có chức danh"}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-md mb-1 ${STATE_CHIP[state]}`}>{lifecycleMeta(state).label}</span>
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-4 border-t divide-x">
                  {[
                    ["Đơn vị", unitName(idt.unitId) || "Chưa chọn"],
                    ["Vị trí", idt.position || "Không ghi"],
                    ["Lead", lead?.name ?? "Chưa có"],
                    ["Liên hệ qua", identityStore.activeContacts(agentId).map(c => channelMeta(c.channel).short).join(", ") || "Chưa có"],
                  ].map(([k, v]) => (
                    <div key={k} className="px-4 py-3 min-w-0">
                      <dt className="text-xs text-muted-foreground">{k}</dt>
                      <dd className="text-sm font-medium truncate">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <DocSection id="lead" title="Báo cáo cho" icon={UserGroupIcon}>
                {lead ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2.5 rounded-lg border px-3 py-2">
                      <span className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">{lead.initials}</span>
                      <div><p className="font-medium leading-tight">{lead.name}</p><p className="text-xs text-muted-foreground">Lead · {lead.role}</p></div>
                    </div>
                    <span className="flex flex-col items-center text-[11px] text-muted-foreground leading-tight">
                      <span>giao việc</span>
                      <HugeiconsIcon icon={ArrowDataTransferHorizontalIcon} size={16} strokeWidth={1.5} className="text-primary my-0.5" />
                      <span>báo cáo</span>
                    </span>
                    <div className="flex items-center gap-2.5 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2">
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center text-base ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji}</span>
                      <div><p className="font-medium leading-tight">{agent?.name}</p><p className="text-xs text-muted-foreground">Nhân sự số</p></div>
                    </div>
                  </div>
                ) : <Missing>Chưa có Lead. Bấm Chỉnh sửa để chọn người DW báo cáo.</Missing>}
                <p className="mt-2 text-xs text-muted-foreground">Lead giao việc, nhận báo cáo, được DW hỏi khi vướng, đặt KPI và duyệt thay đổi của DW.</p>
              </DocSection>

              <DocSection id="purpose" title="Mục đích" icon={Target02Icon}>
                {idt.jd?.purpose
                  ? <p className="border-l-4 border-primary pl-4 py-1 text-base font-medium">{idt.jd.purpose}</p>
                  : <Missing />}
              </DocSection>

              <div className="grid gap-6 sm:grid-cols-2">
                <DocSection id="duties" title="Việc chính" icon={Task01Icon}>
                  {lines(idt.jd?.duties).length ? (
                    <ol className="space-y-2">
                      {lines(idt.jd?.duties).map((l, i) => (
                        <li key={i} className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">{i + 1}</span><span>{l}</span></li>
                      ))}
                    </ol>
                  ) : <Missing />}
                </DocSection>
                <DocSection id="out" title="Không làm" icon={Cancel01Icon}>
                  {lines(idt.jd?.outOfScope).length ? (
                    <ul className="space-y-2">
                      {lines(idt.jd?.outOfScope).map((l, i) => (
                        <li key={i} className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0 mt-0.5"><HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} /></span><span>{l}</span></li>
                      ))}
                    </ul>
                  ) : <Missing />}
                </DocSection>
              </div>

              <DocSection id="skills" title="Skills" icon={Briefcase01Icon}>
                {skills.length ? <div className="flex flex-wrap gap-1.5">{skills.map(s => <span key={s.id} className="text-xs px-2 py-1 rounded-md border bg-muted/40">{s.name}</span>)}</div>
                  : <Missing>Chưa có skill, DW làm theo Instructions</Missing>}
              </DocSection>
              <DocSection id="bio" title="Giới thiệu" hint="Hiện trên danh thiếp của DW" icon={IdentityCardIcon}>{idt.bio || <Missing />}</DocSection>
            </>
          ) : (
            <>
              <div className="rounded-lg bg-muted/50 px-4 py-3">
                <p className="text-sm font-medium mb-2">Cách viết hồ sơ</p>
                <ol className="space-y-1.5 text-sm">
                  {[["Vị trí và Lead", "DW ngồi ở đơn vị nào, báo cáo cho ai. Thiếu Lead thì DW chưa nhận việc được."], ["Mục đích và Việc chính", "Một câu DW có mặt để làm gì, rồi liệt kê việc, mỗi dòng một việc."], ["Không làm", "Việc DW phải trả lại cho người. Instructions và skills phải nằm trong phạm vi này."]].map(([t, d], i) => (
                    <li key={t} className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums">{i + 1}</span><span><span className="font-medium">{t}</span><span className="block text-xs text-muted-foreground">{d}</span></span></li>
                  ))}
                </ol>
              </div>
              <DocSection id="position" title="Vị trí">
                <div className="grid grid-cols-[120px_1fr] gap-y-2 items-center">
                  <label htmlFor="idt-title" className="text-muted-foreground">Chức danh</label>
                  <div>
                    <input id="idt-title" className={`${docInput} h-9`} value={form.title} aria-invalid={!!errs.title} onChange={e => set("title")(e.target.value)} placeholder="vd Chuyên viên Onboarding" />
                    {errs.title && <span className="block mt-1 text-xs text-destructive">{errs.title}</span>}
                  </div>
                  <span className="text-muted-foreground">Đơn vị</span>
                  <Select value={form.unitId || NONE} onValueChange={v => set("unitId")(v === NONE ? "" : v)}>
                    <SelectTrigger className="h-9" aria-label="Đơn vị"><SelectValue placeholder="Chọn đơn vị" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Chưa chọn</SelectItem>
                      {units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <label htmlFor="idt-pos" className="text-muted-foreground">Vị trí</label>
                  <input id="idt-pos" className={`${docInput} h-9`} value={form.position} maxLength={IDENTITY_LIMITS.position} onChange={e => set("position")(e.target.value)} placeholder="Không bắt buộc, vd Nhóm Onboarding" />
                </div>
              </DocSection>
              <DocSection id="lead" title="Báo cáo cho" hint="Lead giao việc, nhận báo cáo, đặt KPI và duyệt thay đổi của DW">
                <ManagerPicker members={members} value={form.managerId} onChange={set("managerId")} />
                {form.managerId !== idt.managerId && idt.managerId && <p className="mt-1.5 text-xs text-warning">Đổi Lead thì KPI và việc chờ duyệt chuyển sang Lead mới.</p>}
              </DocSection>
              <DocSection id="purpose" title="Mục đích" hint="DW có mặt để làm gì, cho ai, một câu">
                <input className={`${docInput} h-9`} value={form.purpose} aria-invalid={!!errs.purpose} onChange={e => set("purpose")(e.target.value)} placeholder="vd Giúp nhân viên mới đi làm suôn sẻ trong 90 ngày đầu" />
                {errs.purpose && <span className="block mt-1 text-xs text-destructive">{errs.purpose}</span>}
              </DocSection>
              <DocSection id="duties" title="Việc chính" hint="Mỗi dòng một việc">
                <textarea rows={5} className={`${docInput} py-2 resize-y`} value={form.duties} onChange={e => set("duties")(e.target.value)} placeholder="vd Gửi lịch onboarding theo mốc 30/60/90 ngày" />
              </DocSection>
              <DocSection id="out" title="Không làm" hint="Việc DW phải trả lại cho người, mỗi dòng một việc">
                <textarea rows={3} className={`${docInput} py-2 resize-y`} value={form.outOfScope} onChange={e => set("outOfScope")(e.target.value)} placeholder="vd Không duyệt nghỉ phép" />
              </DocSection>
              <DocSection id="skills" title="Skills">
                <p className="text-muted-foreground">{skills.length ? skills.map(s => s.name).join(", ") : "Chưa có skill"}.{" "}
                  {onNav && <button type="button" onClick={() => onNav("skills")} className="text-primary hover:underline">Quản lý ở mục Skills</button>}</p>
              </DocSection>
              <DocSection id="bio" title="Giới thiệu" hint="Hiện trên danh thiếp của DW">
                <textarea rows={2} className={`${docInput} py-2 resize-none`} value={form.bio} aria-invalid={!!errs.bio} onChange={e => set("bio")(e.target.value)} placeholder="DW giúp được gì, vd Trả lời chính sách nghỉ phép và đặt lịch onboarding." />
                <span className="flex justify-between mt-1 text-xs"><span className="text-destructive">{errs.bio}</span><span className="text-muted-foreground tabular-nums">{form.bio.length}/{IDENTITY_LIMITS.bio}</span></span>
              </DocSection>
            </>
          )}
        </div>

        {mode === "edit" && (
          <div className="sticky bottom-0 border-t bg-background/95 backdrop-blur px-8 py-3 flex items-center justify-end gap-2">
            <span className="text-xs text-muted-foreground mr-auto">{dirty ? "Có thay đổi chưa lưu" : "Chưa có thay đổi"}</span>
            <button type="button" onClick={() => { setForm(pick()); setMode("preview"); }} className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted">Hủy</button>
            <button type="button" disabled={!dirty || hasErr} onClick={save} className={btnPrimary}>Lưu hồ sơ</button>
          </div>
        )}
      </div>

      {/* ── Panel phải, như panel Cấu hình của Instructions ── */}
      <aside className="w-[400px] shrink-0 border-l bg-card hidden lg:flex flex-col sticky top-0 self-start max-h-[calc(100vh-56px)]" aria-label="Gắn với DW">
        <div className="flex items-center gap-1 px-3 h-12 border-b shrink-0">
          {([["config", "Cấu hình"], ["card", "Danh thiếp"]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setPanel(id)} aria-pressed={panel === id}
              className={`h-7 px-2.5 rounded-md text-sm font-medium ${panel === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>
          ))}
        </div>
        <div className="overflow-y-auto flex-1 min-h-0">
          {panel === "card" ? (
            <div className="p-4 space-y-3">
              <p className="text-xs text-muted-foreground">Mọi người thấy danh thiếp này ở danh sách Nhân sự số và nút Liên hệ.</p>
              {!published && !retired && <p className="text-xs text-muted-foreground flex items-start gap-1.5"><HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />DW chưa publish. Mọi người liên hệ được sau khi publish.</p>}
              <ContactCard agentId={agentId} preview />
            </div>
          ) : (
            <>
              {/* Vòng đời */}
              <PanelBlock icon={Clock01Icon} title="Vòng đời">
                <ol className="flex items-center gap-1" aria-label="Vòng đời làm việc">
                  {LIFECYCLE.map((l, i) => {
                    const cur = l.id === state;
                    const passed = !cur && (state === "leave" || state === "retired" ? i < 3 : i < stepIdx(state));
                    return (
                      <li key={l.id} title={l.label} aria-current={cur ? "step" : undefined} className="flex-1">
                        <span className={`block h-1.5 rounded-full ${cur ? "bg-primary" : passed ? "bg-success" : "bg-muted"}`} />
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-sm"><span className="font-medium">{lifecycleMeta(state).label}</span> <span className="text-xs text-muted-foreground">bước {stepIdx(state) + 1}/5</span></p>
                <p className="text-xs text-muted-foreground mt-0.5">{lifecycleMeta(state).desc}</p>
                {!roProp && !retired && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {state === "working" && <button type="button" className={btnGhost} onClick={() => setDialog("leave")}><HugeiconsIcon icon={PauseIcon} size={14} strokeWidth={1.5} /> Cho tạm nghỉ</button>}
                    {state === "leave" && <button type="button" className={btnGhost} onClick={back}><HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={1.5} /> Cho đi làm lại</button>}
                    <button type="button" className={btnGhost} onClick={() => setDialog("move")}><HugeiconsIcon icon={ArrowDataTransferHorizontalIcon} size={14} strokeWidth={1.5} /> Chuyển vị trí</button>
                  </div>
                )}
                {history.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Lịch sử</p>
                    <ol className="space-y-1.5">
                      {(allHistory ? history : history.slice(0, 3)).map((h, i) => (
                        <li key={i} className="text-xs flex gap-2"><span className="text-muted-foreground tabular-nums shrink-0">{fmtDate(h.at)}</span><span className="min-w-0">{h.text} <span className="text-muted-foreground">· {h.by}</span></span></li>
                      ))}
                    </ol>
                    {history.length > 3 && <button type="button" onClick={() => setAllHistory(v => !v)} className="mt-1.5 text-xs text-primary hover:underline">{allHistory ? "Thu gọn" : `Xem tất cả ${history.length}`}</button>}
                  </div>
                )}
              </PanelBlock>

              {/* Kênh liên hệ */}
              <PanelBlock icon={Mail01Icon} title="Kênh liên hệ" count={`${activeCount}/${IDENTITY_CHANNELS.length}`}
                onAdd={!readOnly && firstFree ? () => setConnecting({ channel: firstFree.id }) : undefined} addLabel={firstFree ? `Kết nối ${firstFree.short}` : undefined}>
                {state === "leave" && <p className="mb-2 text-xs text-warning">DW đang tạm nghỉ: ai nhắn tới nhận trả lời tạm ngưng{lead ? `, kèm tên Lead ${lead.name}` : ""}.</p>}
                <ul className="space-y-1">
                  {IDENTITY_CHANNELS.map(c => {
                    const b = idt.channels[c.id];
                    const acc = b ? identityStore.account(b.accountId) : undefined;
                    return (
                      <li key={c.id} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/50">
                        <IdentityChannelLogo channel={c.id} size={24} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm leading-tight">{c.short}
                            {b?.status === "paused" && <span className="ml-1.5 text-xs text-muted-foreground">Đã tắt</span>}
                            {b?.status === "error" && <span className="ml-1.5 text-xs text-destructive">Lỗi kết nối</span>}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{acc?.address ?? (retired ? "Đã thu hồi" : "Chưa kết nối")}</p>
                        </div>
                        {!readOnly && !b && <button type="button" onClick={() => setConnecting({ channel: c.id })} className="text-xs font-medium text-primary hover:underline">Kết nối</button>}
                        {!readOnly && b?.status === "error" && acc && <button type="button" onClick={() => setConnecting({ channel: c.id, reauth: acc.address })} className="text-xs font-medium text-primary hover:underline">Đăng nhập lại</button>}
                        {!readOnly && b && b.status !== "error" && (
                          <Switch checked={b.status === "active"} aria-label={`Bật kênh ${c.label}`}
                            onCheckedChange={on => { identityStore.setStatus(agentId, c.id, on ? "active" : "paused"); toast.success(on ? `Đã bật ${c.short}.` : `Đã tắt ${c.short}. Tin nhắn gửi tới sẽ nhận trả lời tạm ngưng.`); }} />
                        )}
                        {!readOnly && b && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button type="button" aria-label={`Thao tác với ${c.label}`} className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground"><HugeiconsIcon icon={MoreHorizontalIcon} size={14} strokeWidth={1.5} /></button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setConnecting({ channel: c.id })}>Đổi tài khoản</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setUnlinking(c.id)}>Ngắt kết nối</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Tài khoản riêng của DW, mỗi tài khoản chỉ thuộc một DW.</p>
              </PanelBlock>

              <ToolsBlock agentId={agentId} readOnly={readOnly} retired={retired} onNav={onNav} />

              {/* Co-run */}
              <PanelBlock icon={FlowCircleIcon} title="Co-run được giao" count={coruns.length ? String(coruns.length) : undefined}
                onAdd={!readOnly && onNav ? () => onNav("corun") : undefined} addLabel="Liên kết Co-run">
                {coruns.length === 0 ? (
                  <Empty>{retired ? "Đã gỡ khi DW nghỉ việc." : "Chưa giao Co-run nào cho DW."}</Empty>
                ) : (
                  <ul className="space-y-1">
                    {coruns.map(l => (
                      <li key={l.corunId} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/50">
                        <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center"><HugeiconsIcon icon={FlowCircleIcon} size={12} strokeWidth={1.5} /></span>
                        <p className="text-sm flex-1 truncate">{AGENTS.find(a => a.id === l.corunId)?.name ?? l.corunId}</p>
                        <span className="text-xs text-muted-foreground">{CORUN_WHEN_LABEL[l.when]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </PanelBlock>
            </>
          )}
        </div>
      </aside>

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

/** Công cụ làm việc, cùng cách phân quyền với Kết nối trên Production: tách Dùng chung / Riêng
 * người, mỗi công cụ mở ra thấy tài khoản DW dùng và quyền trên từng thao tác (Tự động, Hỏi, Chặn).
 * Thao tác khác Tự động được đếm là ngoại lệ. */
function ToolsBlock({ agentId, readOnly, retired, onNav }: { agentId: string; readOnly: boolean; retired: boolean; onNav?: (s: string) => void }) {
  useToolPermVersion();
  const all = agentConnectorStore.list(agentId);
  const [scope, setScope] = useState<"shared" | "personal">("shared");
  const [open, setOpen] = useState<string | null>(null);
  const list = all.filter(c => c.scope === scope);
  const count = (s: "shared" | "personal") => all.filter(c => c.scope === s).length;
  return (
    <PanelBlock icon={Plug01Icon} title="Công cụ làm việc" onAdd={!readOnly && onNav ? () => onNav("connectors") : undefined} addLabel="Thêm connector">
      <div className="inline-flex items-center h-8 bg-muted rounded-md p-0.5 mb-2" role="group" aria-label="Loại tài khoản">
        {([["shared", "Dùng chung"], ["personal", "Riêng người"]] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setScope(id)} aria-pressed={scope === id}
            className={`h-7 px-2.5 rounded-sm text-xs font-medium border ${scope === id ? "bg-background border-border text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {label} <span className="text-muted-foreground tabular-nums ml-0.5">{count(id)}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mb-2">
        {scope === "shared"
          ? "DW luôn dùng tài khoản riêng của mình trên hệ thống, bất kể ai giao việc. Thu hồi được khi DW nghỉ việc."
          : "DW mượn tài khoản của người đang giao việc. Không thu hồi được khi DW nghỉ việc, nên hạn chế dùng."}
      </p>
      {list.length === 0 ? (
        <Empty>{retired ? "Đã thu hồi khi DW nghỉ việc." : scope === "shared" ? "Chưa có công cụ dùng chung." : "Chưa có công cụ riêng người."}</Empty>
      ) : (
        <ul className="space-y-1.5">
          {list.map(c => {
            const meta = CATALOG.find(x => x.id === c.connectorId);
            const acc = c.accountId ? sharedConnectorAccountStore.get(c.accountId) : undefined;
            const ex = toolPermStore.exceptions(agentId, c.connectorId);
            const isOpen = open === c.connectorId;
            const name = meta?.name ?? c.connectorId.replace("custom:", "Connector riêng ");
            return (
              <li key={c.connectorId} className={`rounded-lg border ${isOpen ? "bg-muted/30" : ""}`}>
                <button type="button" onClick={() => setOpen(isOpen ? null : c.connectorId)} aria-expanded={isOpen}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left rounded-lg hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  {meta?.logo ? <img src={meta.logo} alt="" className="w-6 h-6 object-contain shrink-0" /> : <span className="w-6 h-6 rounded-md bg-muted flex items-center justify-center shrink-0"><HugeiconsIcon icon={Plug01Icon} size={12} strokeWidth={1.5} /></span>}
                  <span className="min-w-0 flex-1 text-sm truncate">
                    <span className="font-medium">{name}</span>
                    <span className="text-xs text-muted-foreground"> · {c.scope === "shared" ? (ex ? `${ex} ngoại lệ` : acc?.email ?? "Chưa chọn tài khoản") : ex ? `${ex} ngoại lệ` : "Theo người dùng"}</span>
                  </span>
                  <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={1.5} className={`text-muted-foreground shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Tài khoản</p>
                      <div className="flex items-center gap-2.5 rounded-md border bg-card px-3 py-2">
                        <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center shrink-0">{c.scope === "shared" ? (acc?.email[0] ?? "?").toUpperCase() : "?"}</span>
                        <div className="min-w-0">
                          <p className="text-sm truncate">{c.scope === "shared" ? acc?.email ?? "Chưa chọn tài khoản" : "Tài khoản của người giao việc"}</p>
                          <p className="text-xs text-muted-foreground">{c.scope === "shared" ? "Tài khoản nhân sự số này dùng" : "Mỗi người đăng nhập tài khoản của mình khi dùng lần đầu"}</p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Quyền trên từng thao tác</p>
                      <ul className="space-y-2">
                        {actionsFor(c.connectorId).map(a => {
                          const p = toolPermStore.get(agentId, c.connectorId, a);
                          return (
                            <li key={a.id}>
                              <p className="text-sm mb-1">{a.name}</p>
                              <div className="inline-flex gap-1" role="radiogroup" aria-label={`Quyền ${a.name}`}>
                                {(["auto", "ask", "block"] as ToolPerm[]).map(v => {
                                  const on = p === v;
                                  const tone = v === "auto" ? "border-success/40 bg-success/10 text-success" : v === "ask" ? "border-warning/40 bg-warning/10 text-warning" : "border-destructive/40 bg-destructive/10 text-destructive";
                                  return (
                                    <button key={v} type="button" role="radio" aria-checked={on} disabled={readOnly} title={PERM_HINT[v]}
                                      onClick={() => { toolPermStore.set(agentId, c.connectorId, a.id, v); toast.success(`${a.name}: ${PERM_LABEL[v]}`); }}
                                      className={`h-7 px-2 rounded-md border text-xs font-medium disabled:cursor-not-allowed ${on ? tone : "border-transparent text-muted-foreground hover:bg-muted"}`}>
                                      {PERM_LABEL[v]}
                                    </button>
                                  );
                                })}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </PanelBlock>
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
