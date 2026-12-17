// Identity of a Nhân sự số: who it is at work (display name, job title, unit, the person in
// charge) and the accounts people use to reach it - Microsoft Teams, Outlook, FPT Chat. Kept per
// Nhân sự số in sessionStorage like the other prototype stores.
//
// Identity accounts live in a workspace-level registry, the same way Shared connector accounts
// do: an account is authorised once, then picked by a Nhân sự số. Unlike a Shared connector, one
// identity account belongs to exactly one Nhân sự số at a time - two Nhân sự số answering from
// the same mailbox would leave people unsure who replied.
import { useSyncExternalStore } from "react";
import { loadMap, saveMap } from "@/lib/sessionPersist";

export type IdentityChannelId = "teams" | "outlook" | "fptchat";

export const IDENTITY_CHANNELS: {
  id: IdentityChannelId;
  label: string;
  short: string;
  logoUrl?: string;
  /** What the address means on this channel, shown under the channel name. */
  addressHint: string;
  /** Verb of the open action on the contact card. */
  openLabel: string;
}[] = [
  { id: "teams", label: "Microsoft Teams", short: "Teams", logoUrl: "https://upload.wikimedia.org/wikipedia/commons/9/94/Microsoft_Office_Teams_%282019%E2%80%932025%29.svg", addressHint: "Người dùng tìm tài khoản này trong Teams để chat 1-1 hoặc thêm vào nhóm", openLabel: "Chat trên Teams" },
  { id: "outlook", label: "Outlook", short: "Outlook", logoUrl: "https://upload.wikimedia.org/wikipedia/commons/4/45/Microsoft_Office_Outlook_%282018%E2%80%932024%29.svg", addressHint: "Người dùng gửi email tới địa chỉ này, Nhân sự số trả lời từ chính hộp thư này", openLabel: "Gửi email" },
  { id: "fptchat", label: "FPT Chat", short: "FPT Chat", addressHint: "Người dùng tìm tài khoản này trong FPT Chat để nhắn tin", openLabel: "Nhắn trên FPT Chat" },
];

export const channelMeta = (id: IdentityChannelId) => IDENTITY_CHANNELS.find(c => c.id === id)!;

export interface IdentityAccount {
  id: string;
  channel: IdentityChannelId;
  /** Sign-in address of the account - the address people use to reach the Nhân sự số. */
  address: string;
  connectedBy: string;
  connectedAt: number;
}

export type ChannelStatus = "active" | "paused" | "error";

export interface ChannelBinding {
  accountId: string;
  /** "paused" = turned off by the Builder; "error" = the sign-in expired or was revoked. */
  status: ChannelStatus;
  updatedAt: number;
}

/** Vòng đời làm việc của Nhân sự số, như một nhân sự thường. "Chuyển vị trí" không phải một
 * trạng thái mà là một sự kiện trong lịch sử: DW vẫn Đang làm việc, chỉ đổi đơn vị, chức danh
 * hoặc Lead. */
export type LifecycleState = "hiring" | "onboarding" | "working" | "leave" | "retired";
export const LIFECYCLE: { id: LifecycleState; label: string; desc: string }[] = [
  { id: "hiring", label: "Đang tuyển", desc: "Đang dựng hồ sơ, JD và công cụ. Chưa ai giao việc được." },
  { id: "onboarding", label: "Nhận việc", desc: "Hồ sơ đã đủ, đang chạy thử và chờ publish." },
  { id: "working", label: "Đang làm việc", desc: "Đã publish. Lead và người trong phạm vi giao việc được." },
  { id: "leave", label: "Tạm nghỉ", desc: "Không nhận việc mới. Kênh liên hệ trả lời tạm ngưng kèm tên Lead." },
  { id: "retired", label: "Đã nghỉ việc", desc: "Đã thu hồi kênh liên hệ, công cụ và Co-run. Hồ sơ được lưu, mã DW không dùng lại." },
];
export const lifecycleMeta = (id: LifecycleState) => LIFECYCLE.find(l => l.id === id)!;

export type LifecycleEventKind = "hired" | "onboarded" | "published" | "leave" | "back" | "moved" | "retired";
export interface LifecycleEvent { at: number; kind: LifecycleEventKind; by: string; text: string }

export interface DwJd {
  /** DW có mặt để làm gì, một câu. */
  purpose: string;
  /** Việc chính, mỗi dòng một việc. */
  duties: string;
  /** Việc không làm, phải trả lại cho người. */
  outOfScope: string;
}

export interface DwIdentity {
  displayName: string;
  title: string;
  unitId: string;
  /** Vị trí trong đơn vị, vd "Nhóm Onboarding". */
  position?: string;
  /** Lead: người giao việc cho DW và nhận báo cáo. Tên trường giữ nguyên để KPI vẫn đọc được. */
  managerId: string;
  bio: string;
  jd?: DwJd;
  /** Trạng thái đặt tay (Tạm nghỉ, Đã nghỉ việc). Không có = suy ra từ hồ sơ và publish. */
  lifecycle?: LifecycleState;
  history?: LifecycleEvent[];
  channels: Partial<Record<IdentityChannelId, ChannelBinding>>;
}

/** Mã DW: duy nhất trong doanh nghiệp, sinh một lần từ id, không dùng lại khi DW nghỉ việc. */
export function workerCode(agentId: string): string {
  let h = 7;
  for (const ch of agentId) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return `DW-${String(1000 + h).padStart(4, "0")}`;
}

export const IDENTITY_LIMITS = { displayName: 60, title: 60, position: 60, bio: 200, purpose: 200 };

const ID_KEY = "dw_identity_v1";
const ACC_KEY = "dw_identity_accounts_v1";
const SEEDED_KEY = "dw_identity_seeded_v1";
const identities = loadMap<string, DwIdentity>(ID_KEY);
const accounts = loadMap<string, IdentityAccount>(ACC_KEY);
const listeners = new Set<() => void>();
let version = 0;
const emit = () => {
  saveMap(ID_KEY, identities);
  saveMap(ACC_KEY, accounts);
  version++;
  listeners.forEach(l => l());
};

/** Seed: HR Onboarding Bot already has Teams + Outlook (one healthy, one with an expired
 * sign-in), Banking ABC uses cskh.bot@fpt.com on Outlook so that account shows as taken, and a
 * spare Teams account exists so "chọn tài khoản có sẵn" is reachable without signing in. */
function seed() {
  if (sessionStorage.getItem(SEEDED_KEY)) return;
  sessionStorage.setItem(SEEDED_KEY, "1");
  const now = Date.now();
  const DAY = 86_400_000;
  const acc = (a: IdentityAccount) => accounts.set(a.id, a);
  acc({ id: "ia-teams-hr", channel: "teams", address: "hr.assistant@fpt.com", connectedBy: "Linh Phan", connectedAt: now - 20 * DAY });
  acc({ id: "ia-outlook-hr", channel: "outlook", address: "hr.assistant@fpt.com", connectedBy: "Linh Phan", connectedAt: now - 20 * DAY });
  acc({ id: "ia-outlook-cskh", channel: "outlook", address: "cskh.bot@fpt.com", connectedBy: "Tran Nam", connectedAt: now - 40 * DAY });
  acc({ id: "ia-teams-spare", channel: "teams", address: "ai.assistant@fpt.com", connectedBy: "Tran Nam", connectedAt: now - 9 * DAY });
  identities.set("hr", {
    displayName: "", title: "Chuyên viên Onboarding", unitId: "fsoft", managerId: "m-fsoft-coo",
    bio: "Hướng dẫn nhân viên mới 30/60/90 ngày đầu, trả lời chính sách nhân sự và đặt lịch onboarding.",
    position: "Nhóm Onboarding",
    jd: {
      purpose: "Giúp nhân viên mới đi làm suôn sẻ trong 90 ngày đầu, để Phòng Nhân sự không phải trả lời lặp lại.",
      duties: "Gửi lịch onboarding và nhắc việc theo mốc 30/60/90 ngày\nTrả lời câu hỏi về chính sách nghỉ phép, bảo hiểm, phúc lợi\nĐặt lịch gặp Lead và buddy cho nhân viên mới\nBáo cáo Lead hằng tuần: ai đang chậm, câu hỏi nào lặp lại",
      outOfScope: "Không duyệt nghỉ phép, không trả lời về lương của người khác\nKhông sửa hồ sơ nhân sự, chỉ đọc",
    },
    history: [
      { at: now - 30 * DAY, kind: "hired", by: "Linh Phan", text: "Tạo hồ sơ, Lead là Linh Phan" },
      { at: now - 22 * DAY, kind: "onboarded", by: "Linh Phan", text: "Hồ sơ đủ, bắt đầu chạy thử" },
    ],
    channels: {
      teams: { accountId: "ia-teams-hr", status: "active", updatedAt: now - 20 * DAY },
      outlook: { accountId: "ia-outlook-hr", status: "error", updatedAt: now - 2 * DAY },
    },
  });
  identities.set("three-way-match-agent", {
    displayName: "", title: "Chuyên viên đối chiếu hóa đơn", unitId: "fsoft", managerId: "m-fsoft-ceo",
    bio: "Đối chiếu PO, phiếu nhập kho và hóa đơn, chuẩn bị hồ sơ thanh toán cho Kế toán.",
    channels: {},
  });
  identities.set("cskh", {
    displayName: "", title: "Chuyên viên chăm sóc khách hàng", unitId: "fsoft", managerId: "m-fsoft-ceo",
    bio: "Hỗ trợ khách hàng 24/7 về thẻ, tài khoản và sản phẩm vay.",
    channels: { outlook: { accountId: "ia-outlook-cskh", status: "active", updatedAt: now - 40 * DAY } },
  });
  emit();
}

const blank = (fallbackName: string): DwIdentity => ({ displayName: fallbackName, title: "", unitId: "", managerId: "", bio: "", channels: {} });

export const identityStore = {
  get(agentId: string, fallbackName = ""): DwIdentity {
    seed();
    return identities.get(agentId) ?? blank(fallbackName);
  },
  has(agentId: string) { seed(); return identities.has(agentId); },
  saveProfile(agentId: string, fallbackName: string, p: Pick<DwIdentity, "displayName" | "title" | "unitId" | "managerId" | "bio"> & { position?: string }) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, ...p, displayName: p.displayName.trim(), title: p.title.trim(), bio: p.bio.trim(), position: (p.position ?? cur.position ?? "").trim() });
    emit();
  },
  saveJd(agentId: string, fallbackName: string, jd: DwJd) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, jd: { purpose: jd.purpose.trim(), duties: jd.duties.trim(), outOfScope: jd.outOfScope.trim() } });
    emit();
  },
  /** Trạng thái vòng đời: đặt tay thắng, còn lại suy ra từ hồ sơ và publish. */
  lifecycle(agentId: string, published: boolean): LifecycleState {
    const idt = identityStore.get(agentId);
    if (idt.lifecycle === "leave" || idt.lifecycle === "retired") return idt.lifecycle;
    if (published) return "working";
    return identityStore.missing(agentId).length === 0 ? "onboarding" : "hiring";
  },
  /** Mục hồ sơ còn thiếu trước khi DW nhận việc. */
  missing(agentId: string): string[] {
    const idt = identityStore.get(agentId);
    const out: string[] = [];
    if (!idt.title) out.push("Chức danh");
    if (!idt.unitId) out.push("Đơn vị");
    if (!idt.managerId) out.push("Lead");
    if (!idt.jd?.purpose || !idt.jd?.duties) out.push("JD");
    return out;
  },
  setLifecycle(agentId: string, fallbackName: string, state: LifecycleState | undefined, ev: Omit<LifecycleEvent, "at">) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, lifecycle: state, history: [...(cur.history ?? []), { ...ev, at: Date.now() }] });
    emit();
  },
  /** Chuyển vị trí: đổi đơn vị, vị trí, chức danh hoặc Lead và ghi một dòng lịch sử. */
  move(agentId: string, fallbackName: string, p: { title: string; unitId: string; position: string; managerId: string }, ev: Omit<LifecycleEvent, "at">) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, ...p, history: [...(cur.history ?? []), { ...ev, at: Date.now() }] });
    emit();
  },
  /** Nghỉ việc: gỡ mọi kênh liên hệ (tài khoản trả về kho của workspace, dùng được cho DW khác). */
  retire(agentId: string, fallbackName: string, ev: Omit<LifecycleEvent, "at">) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, lifecycle: "retired", channels: {}, history: [...(cur.history ?? []), { ...ev, at: Date.now() }] });
    emit();
  },
  accountsFor(channel: IdentityChannelId): IdentityAccount[] {
    seed();
    return [...accounts.values()].filter(a => a.channel === channel).sort((a, b) => a.connectedAt - b.connectedAt);
  },
  account(id: string) { seed(); return accounts.get(id); },
  /** The Nhân sự số (other than `exceptAgentId`) that already uses this account, if any. */
  usedBy(accountId: string, exceptAgentId?: string): string | undefined {
    seed();
    for (const [agentId, idt] of identities) {
      if (agentId === exceptAgentId) continue;
      if (Object.values(idt.channels).some(b => b?.accountId === accountId)) return agentId;
    }
    return undefined;
  },
  addAccount(channel: IdentityChannelId, address: string, connectedBy: string): IdentityAccount {
    seed();
    const trimmed = address.trim().toLowerCase();
    const existing = [...accounts.values()].find(a => a.channel === channel && a.address.toLowerCase() === trimmed);
    if (existing) return existing;
    const a: IdentityAccount = { id: `ia-${Date.now().toString(36)}`, channel, address: trimmed, connectedBy, connectedAt: Date.now() };
    accounts.set(a.id, a);
    emit();
    return a;
  },
  bind(agentId: string, fallbackName: string, channel: IdentityChannelId, accountId: string) {
    const cur = identityStore.get(agentId, fallbackName);
    identities.set(agentId, { ...cur, channels: { ...cur.channels, [channel]: { accountId, status: "active", updatedAt: Date.now() } } });
    emit();
  },
  setStatus(agentId: string, channel: IdentityChannelId, status: ChannelStatus) {
    const cur = identities.get(agentId);
    const b = cur?.channels[channel];
    if (!cur || !b) return;
    identities.set(agentId, { ...cur, channels: { ...cur.channels, [channel]: { ...b, status, updatedAt: Date.now() } } });
    emit();
  },
  unbind(agentId: string, channel: IdentityChannelId) {
    const cur = identities.get(agentId);
    if (!cur) return;
    const channels = { ...cur.channels };
    delete channels[channel];
    identities.set(agentId, { ...cur, channels });
    emit();
  },
  /** Channels people can use right now: connected and active, in the fixed channel order. */
  activeContacts(agentId: string): { channel: IdentityChannelId; address: string }[] {
    const idt = identityStore.get(agentId);
    if (idt.lifecycle === "leave" || idt.lifecycle === "retired") return [];
    return IDENTITY_CHANNELS.flatMap(c => {
      const b = idt.channels[c.id];
      const acc = b && b.status === "active" ? accounts.get(b.accountId) : undefined;
      return acc ? [{ channel: c.id, address: acc.address }] : [];
    });
  },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};

export function useIdentityVersion() {
  return useSyncExternalStore(identityStore.subscribe, () => version);
}

/** Link that opens the channel at the Nhân sự số's address. FPT Chat has no public deep link,
 * so its card offers Copy only. */
export function contactHref(channel: IdentityChannelId, address: string): string | null {
  if (channel === "outlook") return `mailto:${address}`;
  if (channel === "teams") return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(address)}`;
  return null;
}
