import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import { IdentityChannelLogo } from "./ContactCard";
import { dwHistoryStore, HISTORY_CHANNEL_LABEL, type HistoryChannel } from "./dwHistoryStore";

const fmt = (t: number) => {
  const d = new Date(t);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
};

function ChannelMark({ channel, size = 16 }: { channel: HistoryChannel; size?: number }) {
  if (channel === "workspace")
    return <span title="Workspace" className="inline-flex items-center justify-center rounded-sm bg-primary text-primary-foreground font-semibold shrink-0" style={{ width: size, height: size, fontSize: Math.max(8, size * 0.5) }}>W</span>;
  return <span title={HISTORY_CHANNEL_LABEL[channel]} className="inline-flex"><IdentityChannelLogo channel={channel} size={size} /></span>;
}

/** Tab Lịch sử của Identity: một DW, một danh tính, một lịch sử. Mọi người đã làm việc với DW,
 * trên mọi kênh, gộp theo người. Mở một người ra thấy toàn bộ trao đổi theo thời gian, kênh nào
 * cũng nằm chung một dòng. */
export default function HistoryPanel({ agentId, agentName }: { agentId: string; agentName: string }) {
  const people = useMemo(() => dwHistoryStore.people(agentId), [agentId]);
  const [filter, setFilter] = useState<HistoryChannel | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = people.filter(p => filter === "all" || p.msgs.some(m => m.channel === filter));
  const open = people.find(p => p.id === openId);
  const total = people.reduce((n, p) => n + p.msgs.length, 0);

  if (open) {
    return (
      <div className="p-4">
        <button type="button" onClick={() => setOpenId(null)} className="h-8 -ml-2 px-2 rounded-md text-sm text-muted-foreground hover:bg-muted inline-flex items-center gap-1">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={1.5} /> Tất cả người
        </button>
        <div className="flex items-center gap-2.5 mt-2 mb-4">
          <span className="w-8 h-8 rounded-full bg-muted text-xs font-semibold flex items-center justify-center">{open.initials}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium leading-tight">{open.name}</p>
            <p className="text-xs text-muted-foreground">{open.role}</p>
          </div>
        </div>
        <ol className="space-y-3">
          {open.msgs.map((m, i) => {
            const prev = open.msgs[i - 1];
            const switched = prev && prev.channel !== m.channel;
            return (
              <li key={i}>
                {switched && (
                  <p className="text-[11px] text-muted-foreground text-center my-2">Chuyển sang {HISTORY_CHANNEL_LABEL[m.channel]}, vẫn cùng một cuộc trao đổi</p>
                )}
                <div className={`flex ${m.from === "dw" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.from === "dw" ? "bg-primary/10" : "bg-muted"}`}>
                    <p>{m.text}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
                      <ChannelMark channel={m.channel} size={12} /> {HISTORY_CHANNEL_LABEL[m.channel]} · {m.from === "dw" ? agentName : open.name.split(" ").slice(-1)[0]} · {fmt(m.at)}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground flex items-start gap-1.5">
        <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.5} className="shrink-0 mt-px" />
        <span>Một DW chỉ có một danh tính nên chỉ có một lịch sử. Người dùng nhắn qua kênh nào, DW vẫn nhớ chuyện cũ của họ. DW chỉ nhắc chuyện của người này với người khác khi người kia cũng được xem thông tin đó.</span>
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc theo kênh">
        {(["all", "workspace", "teams", "outlook", "fptchat"] as const).map(c => (
          <button key={c} type="button" onClick={() => setFilter(c)} aria-pressed={filter === c}
            className={`h-7 px-2.5 rounded-md text-xs font-medium border inline-flex items-center gap-1.5 ${filter === c ? "bg-background border-border text-foreground" : "border-transparent text-muted-foreground hover:bg-muted"}`}>
            {c !== "all" && <ChannelMark channel={c} size={12} />}{c === "all" ? "Tất cả kênh" : HISTORY_CHANNEL_LABEL[c]}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">{people.length} người · {total} tin nhắn</p>
      {shown.length === 0 ? (
        <div className="rounded-lg border border-dashed px-4 py-6 text-center text-xs text-muted-foreground">Chưa ai làm việc với DW qua kênh này.</div>
      ) : (
        <ul className="divide-y border rounded-lg">
          {shown.map(p => {
            const last = p.msgs[p.msgs.length - 1];
            const chans = [...new Set(p.msgs.map(m => m.channel))];
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setOpenId(p.id)} className="w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <span className="w-8 h-8 rounded-full bg-muted text-xs font-semibold flex items-center justify-center shrink-0">{p.initials}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{p.name}</span>
                      <span className="ml-auto text-[11px] text-muted-foreground shrink-0">{fmt(last.at)}</span>
                    </span>
                    <span className="block text-xs text-muted-foreground truncate">{last.from === "dw" ? "DW: " : ""}{last.text}</span>
                    <span className="flex items-center gap-1 mt-1">
                      {chans.map(c => <ChannelMark key={c} channel={c} size={14} />)}
                      <span className="text-[11px] text-muted-foreground ml-1">{p.msgs.length} tin · {chans.length} kênh</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
