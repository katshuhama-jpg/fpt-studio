import { HugeiconsIcon } from "@hugeicons/react";
import { ContactBookIcon } from "@hugeicons/core-free-icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import ContactCard, { IdentityChannelLogo } from "./ContactCard";
import { identityStore, useIdentityVersion } from "./identityStore";
import { agentPublishStore } from "@/components/configure/agentPublishStore";

/** Header "Liên hệ" button on a Nhân sự số page. Only shown when the Nhân sự số is Live and at
 * least one contact channel is active - a Bản nháp can't be contacted yet. */
export default function ContactButton({ agentId }: { agentId: string }) {
  useIdentityVersion();
  const contacts = identityStore.activeContacts(agentId);
  if (contacts.length === 0 || !agentPublishStore.isPublished(agentId)) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="h-9 px-3 rounded-lg border border-border bg-surface hover:bg-surface-muted text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-base focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <HugeiconsIcon icon={ContactBookIcon} size={14} strokeWidth={1.5} /> Liên hệ
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0 border-0 shadow-sm">
        <ContactCard agentId={agentId} />
      </PopoverContent>
    </Popover>
  );
}

/** Compact "Liên hệ qua" row for list cards: one logo per active channel, address on hover. */
export function ContactChips({ agentId }: { agentId: string }) {
  useIdentityVersion();
  const contacts = identityStore.activeContacts(agentId);
  if (contacts.length === 0 || !agentPublishStore.isPublished(agentId)) return null;
  return (
    <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground" aria-label="Kênh liên hệ">
      <span>Liên hệ qua</span>
      {contacts.map(c => (
        <span key={c.channel} title={c.address} className="inline-flex"><IdentityChannelLogo channel={c.channel} size={18} /></span>
      ))}
    </div>
  );
}
