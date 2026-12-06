import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, ContactBookIcon, ExternalLinkIcon } from "@hugeicons/core-free-icons";
import { channelMeta, contactHref, identityStore, useIdentityVersion, type IdentityChannelId } from "./identityStore";
import { getAgent } from "@/components/configure/agentStore";
import { memberById } from "@/components/configure/agentShareStore";
import { collectUnits, orgTree } from "@/pages/organization/orgData";

/** Brand badge of an identity channel. FPT Chat has no public logo asset, so it gets a lettered
 * tile in the brand colour. */
export function IdentityChannelLogo({ channel, size = 20 }: { channel: IdentityChannelId; size?: number }) {
  const meta = channelMeta(channel);
  return (
    <span className="inline-flex items-center justify-center rounded-md bg-card border border-border shrink-0 overflow-hidden" style={{ width: size, height: size }}>
      {meta.logoUrl
        ? <img src={meta.logoUrl} alt="" className="w-full h-full object-contain p-0.5" />
        : <span className="w-full h-full flex items-center justify-center bg-primary text-primary-foreground font-semibold" style={{ fontSize: Math.max(8, Math.round(size * 0.38)) }}>FC</span>}
    </span>
  );
}

export const unitName = (unitId: string) => collectUnits(orgTree).find(u => u.id === unitId)?.name ?? "";

function copy(address: string, label: string) {
  navigator.clipboard?.writeText(address).then(
    () => toast.success(`Đã copy địa chỉ ${label}.`),
    () => toast.error("Chưa copy được - Hãy chọn địa chỉ và copy thủ công."),
  );
}

/** The card people see when they want to reach a Nhân sự số: who it is and the accounts it
 * answers on. Same card in the Identity preview, the header "Liên hệ" popover and anywhere else
 * a Nhân sự số is introduced. `preview` renders actions inert (Builder is looking, not using). */
export default function ContactCard({ agentId, preview = false }: { agentId: string; preview?: boolean }) {
  useIdentityVersion();
  const agent = getAgent(agentId);
  const idt = identityStore.get(agentId, agent?.name ?? "");
  const contacts = identityStore.activeContacts(agentId);
  const manager = idt.managerId ? memberById(idt.managerId)?.name : "";
  const sub = [idt.title, unitName(idt.unitId)].filter(Boolean).join(" · ");

  return (
    <div className="rounded-lg border bg-card text-card-foreground">
      <div className="flex items-start gap-3 p-4">
        <div className={`w-11 h-11 rounded-full flex items-center justify-center text-lg shrink-0 ${agent?.bg ?? "bg-muted"}`}>{agent?.emoji ?? "🤖"}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-sm font-semibold truncate">{idt.displayName || agent?.name}</p>
            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground shrink-0">Nhân sự số</span>
          </div>
          {sub && <p className="text-sm text-muted-foreground truncate">{sub}</p>}
          {manager && <p className="text-xs text-muted-foreground mt-0.5">Người phụ trách: {manager}</p>}
        </div>
      </div>
      {idt.bio && <p className="px-4 -mt-1 pb-3 text-sm text-muted-foreground">{idt.bio}</p>}
      <div className="border-t px-4 py-3">
        <p className="text-xs font-medium text-muted-foreground mb-2">Liên hệ qua</p>
        {contacts.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-1">
            <HugeiconsIcon icon={ContactBookIcon} size={16} strokeWidth={1.5} />
            Chưa có kênh liên hệ - Hãy kết nối Teams, Outlook hoặc FPT Chat ở mục Identity.
          </div>
        ) : (
          <ul className="space-y-2">
            {contacts.map(c => {
              const meta = channelMeta(c.channel);
              const href = contactHref(c.channel, c.address);
              return (
                <li key={c.channel} className="flex items-center gap-2.5 min-w-0">
                  <IdentityChannelLogo channel={c.channel} size={24} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight">{meta.short}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.address}</p>
                  </div>
                  <button type="button" onClick={() => !preview && copy(c.address, meta.short)} disabled={preview}
                    aria-label={`Copy địa chỉ ${meta.short}`} title="Copy địa chỉ"
                    className="h-8 w-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground disabled:cursor-default focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                    <HugeiconsIcon icon={Copy01Icon} size={16} strokeWidth={1.5} />
                  </button>
                  {href && (preview
                    ? <span className="h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 text-muted-foreground">{meta.openLabel}</span>
                    : <a href={href} target="_blank" rel="noreferrer" className="h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                        {meta.openLabel} <HugeiconsIcon icon={ExternalLinkIcon} size={12} strokeWidth={1.5} />
                      </a>)}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
