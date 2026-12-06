import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Alert02Icon, CheckmarkCircle01Icon, IdentityCardIcon, InformationCircleIcon,
  Loading01Icon, MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getAgent } from "@/components/configure/agentStore";
import { collectMembers, collectUnits, orgTree } from "@/pages/organization/orgData";
import { CURRENT_USER } from "@/components/knowledge/knowledgeBaseStore";
import ContactCard, { IdentityChannelLogo } from "./ContactCard";
import {
  IDENTITY_CHANNELS, IDENTITY_LIMITS, channelMeta, identityStore, useIdentityVersion,
  type IdentityChannelId,
} from "./identityStore";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NONE = "__none";

/** Build › Identity: who the Nhân sự số is at work and the accounts people reach it on. Comes
 * before KPI - a Nhân sự số needs a name people recognise and a way to be contacted before it
 * can be measured like an employee. */
export default function IdentityTab({ agentId, readOnly = false, published = false }: { agentId: string; readOnly?: boolean; published?: boolean }) {
  useIdentityVersion();
  const agent = getAgent(agentId);
  const fallback = agent?.name ?? "";
  const idt = identityStore.get(agentId, fallback);

  /* ── Hồ sơ ── */
  const [form, setForm] = useState({ displayName: idt.displayName, title: idt.title, unitId: idt.unitId, managerId: idt.managerId, bio: idt.bio });
  const [touched, setTouched] = useState(false);
  useEffect(() => { setForm({ displayName: idt.displayName, title: idt.title, unitId: idt.unitId, managerId: idt.managerId, bio: idt.bio }); setTouched(false); }, [agentId]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = form.displayName !== idt.displayName || form.title !== idt.title || form.unitId !== idt.unitId || form.managerId !== idt.managerId || form.bio !== idt.bio;
  const nameErr = !form.displayName.trim() ? "Nhập tên hiển thị để người dùng nhận ra Nhân sự số." : form.displayName.length > IDENTITY_LIMITS.displayName ? `Tên hiển thị tối đa ${IDENTITY_LIMITS.displayName} ký tự.` : "";
  const titleErr = form.title.length > IDENTITY_LIMITS.title ? `Chức danh tối đa ${IDENTITY_LIMITS.title} ký tự.` : "";
  const bioErr = form.bio.length > IDENTITY_LIMITS.bio ? `Giới thiệu tối đa ${IDENTITY_LIMITS.bio} ký tự.` : "";
  const units = useMemo(() => collectUnits(orgTree), []);
  const members = useMemo(() => collectMembers(orgTree).filter((m, i, all) => all.findIndex(x => x.id === m.id) === i), []);

  const save = () => {
    setTouched(true);
    if (nameErr || titleErr || bioErr) return;
    identityStore.saveProfile(agentId, fallback, form);
    toast.success("Đã lưu hồ sơ Nhân sự số.");
  };

  /* ── Kênh liên hệ ── */
  const [connecting, setConnecting] = useState<{ channel: IdentityChannelId; reauth?: string } | null>(null);
  const [unlinking, setUnlinking] = useState<IdentityChannelId | null>(null);
  const activeCount = identityStore.activeContacts(agentId).length;

  const inputCls = "w-full h-9 px-3 rounded-md border bg-transparent text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[invalid=true]:border-destructive disabled:opacity-60";

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-start gap-3 mb-6">
        <span className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={IdentityCardIcon} size={20} strokeWidth={1.5} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Identity</h1>
          <p className="text-sm text-muted-foreground">Danh tính của Nhân sự số khi làm việc cùng mọi người: Tên, chức danh và các tài khoản để người dùng liên hệ.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 min-w-0">
          {/* Hồ sơ */}
          <section className="rounded-lg border bg-card p-6" aria-labelledby="idt-profile">
            <h2 id="idt-profile" className="text-lg font-semibold">Hồ sơ</h2>
            <p className="text-sm text-muted-foreground mb-5">Thông tin người dùng thấy khi nhắn tin hoặc nhận email từ Nhân sự số.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium">Tên hiển thị <span className="text-destructive">*</span></span>
                <input className={`${inputCls} mt-1.5`} value={form.displayName} disabled={readOnly} maxLength={IDENTITY_LIMITS.displayName + 20}
                  aria-invalid={touched && !!nameErr} onBlur={() => setTouched(true)}
                  onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} placeholder="vd Trợ lý Nhân sự" />
                <span className="flex justify-between mt-1 text-xs">
                  <span className="text-destructive">{touched ? nameErr : ""}</span>
                  <span className="text-muted-foreground tabular-nums">{form.displayName.length}/{IDENTITY_LIMITS.displayName}</span>
                </span>
              </label>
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
              <div className="sm:col-span-2">
                <span className="text-sm font-medium">Người phụ trách</span>
                <Select value={form.managerId || NONE} disabled={readOnly} onValueChange={v => setForm(f => ({ ...f, managerId: v === NONE ? "" : v }))}>
                  <SelectTrigger className="mt-1.5 h-9" aria-label="Người phụ trách"><SelectValue placeholder="Chọn người phụ trách" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Chưa chọn</SelectItem>
                    {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name}{m.role ? ` - ${m.role}` : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
                <span className="block mt-1 text-xs text-muted-foreground">Người dùng liên hệ người này khi cần góp ý hoặc báo lỗi về Nhân sự số.</span>
              </div>
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium">Giới thiệu ngắn</span>
                <textarea rows={3} className={`${inputCls} h-auto py-2 mt-1.5 resize-none`} value={form.bio} disabled={readOnly} aria-invalid={!!bioErr}
                  onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Nhân sự số giúp được gì, vd Trả lời chính sách nghỉ phép và đặt lịch onboarding." />
                <span className="flex justify-between mt-1 text-xs">
                  <span className="text-destructive">{bioErr}</span>
                  <span className="text-muted-foreground tabular-nums">{form.bio.length}/{IDENTITY_LIMITS.bio}</span>
                </span>
              </label>
            </div>
            {!readOnly && (
              <div className="flex justify-end gap-2 mt-5">
                <button type="button" disabled={!dirty} onClick={() => { setForm({ displayName: idt.displayName, title: idt.title, unitId: idt.unitId, managerId: idt.managerId, bio: idt.bio }); setTouched(false); }}
                  className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed">Hủy thay đổi</button>
                <button type="button" disabled={!dirty} onClick={save}
                  className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed">Lưu hồ sơ</button>
              </div>
            )}
          </section>

          {/* Kênh liên hệ */}
          <section className="rounded-lg border bg-card p-6" aria-labelledby="idt-channels">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="idt-channels" className="text-lg font-semibold">Kênh liên hệ</h2>
                <p className="text-sm text-muted-foreground">Kết nối tài khoản riêng của Nhân sự số. Người dùng nhắn tin hoặc gửi email tới tài khoản này, Nhân sự số trả lời từ chính tài khoản đó.</p>
              </div>
              <span className="text-sm text-muted-foreground whitespace-nowrap tabular-nums">{activeCount}/{IDENTITY_CHANNELS.length} kênh đang hoạt động</span>
            </div>
            <ul className="mt-4 divide-y border rounded-lg">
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
                      {!b && <p className="text-sm text-muted-foreground">Chưa kết nối - {c.addressHint}.</p>}
                      {b && acc && <p className="text-sm text-muted-foreground truncate">Tài khoản: <span className="text-foreground">{acc.address}</span></p>}
                      {b?.status === "paused" && <p className="text-xs text-muted-foreground mt-1">Kênh này không hiện trên danh thiếp và Nhân sự số không nhận tin nhắn qua kênh này.</p>}
                      {b?.status === "error" && (
                        <p className="text-xs text-destructive mt-1 flex items-start gap-1">
                          <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
                          Phiên đăng nhập đã hết hạn. Người dùng chưa liên hệ được qua kênh này - Hãy đăng nhập lại tài khoản.
                        </p>
                      )}
                    </div>
                    {!readOnly && (
                      <div className="flex items-center gap-2 shrink-0">
                        {!b && (
                          <button type="button" onClick={() => setConnecting({ channel: c.id })}
                            className="h-8 px-3 rounded-md border text-sm font-medium hover:bg-muted inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                            <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.5} /> Kết nối
                          </button>
                        )}
                        {b?.status === "error" && acc && (
                          <button type="button" onClick={() => setConnecting({ channel: c.id, reauth: acc.address })}
                            className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90">Đăng nhập lại</button>
                        )}
                        {b && b.status !== "error" && (
                          <Switch checked={b.status === "active"} aria-label={`Bật kênh ${c.label}`}
                            onCheckedChange={on => {
                              identityStore.setStatus(agentId, c.id, on ? "active" : "paused");
                              toast.success(on ? `Đã bật ${c.short}. Người dùng có thể liên hệ qua ${c.short}.` : `Đã tắt ${c.short}. Kênh này không còn hiện trên danh thiếp.`);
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
              Dùng tài khoản riêng cho Nhân sự số (vd hr.assistant@fpt.com), không dùng tài khoản cá nhân. Mỗi tài khoản chỉ là danh tính của một Nhân sự số.
            </p>
          </section>
        </div>

        {/* Người dùng thấy gì */}
        <aside className="space-y-3 lg:sticky lg:top-6 self-start">
          <div>
            <h2 className="text-sm font-semibold">Người dùng thấy gì</h2>
            <p className="text-sm text-muted-foreground">Danh thiếp hiện ở danh sách Nhân sự số và nút Liên hệ trên trang Nhân sự số.</p>
          </div>
          {!published && (
            <div className="rounded-md border bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground flex items-start gap-1.5">
              <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
              Nhân sự số chưa Live - Người dùng thấy danh thiếp và liên hệ được sau khi bạn publish.
            </div>
          )}
          <ContactCard agentId={agentId} preview />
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
              Người dùng sẽ không liên hệ được {idt.displayName || fallback} qua {unlinking ? identityStore.account(idt.channels[unlinking]?.accountId ?? "")?.address : ""} nữa. Lịch sử hội thoại vẫn được giữ và bạn có thể kết nối lại bất cứ lúc nào.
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
    </div>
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
