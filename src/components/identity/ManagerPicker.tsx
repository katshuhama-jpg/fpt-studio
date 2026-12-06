import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import type { OrgMember } from "@/pages/organization/orgData";

/** Bỏ dấu để "nguyen van" tìm ra "Nguyễn Văn". */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

/** Người phụ trách: ô chọn có tìm kiếm theo tên, chức vụ, email - tổ chức có hàng trăm người. */
export default function ManagerPicker({ members, value, onChange, disabled }: {
  members: OrgMember[]; value: string; onChange: (id: string) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const active = useMemo(() => members.filter(m => !m.inactive), [members]);
  const selected = members.find(m => m.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative mt-1.5">
        <PopoverTrigger asChild disabled={disabled}>
          <button type="button" role="combobox" aria-expanded={open} aria-label="Người phụ trách"
            className="flex h-9 w-full items-center gap-2 rounded-md border bg-transparent px-3 pr-14 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50">
            {selected ? (
              <>
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-medium">{selected.initials}</span>
                <span className="truncate">{selected.name}</span>
                {selected.role && <span className="truncate text-muted-foreground">- {selected.role}</span>}
              </>
            ) : <span className="text-muted-foreground">Tìm theo tên, chức vụ hoặc email</span>}
          </button>
        </PopoverTrigger>
        {selected && !disabled && (
          <button type="button" aria-label="Bỏ chọn người phụ trách" onClick={() => onChange("")}
            className="absolute right-8 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.5} />
          </button>
        )}
        <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.5} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      </div>
      <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
        <Command filter={(v, search) => (fold(v).includes(fold(search).trim()) ? 1 : 0)}>
          <CommandInput placeholder="Tìm theo tên, chức vụ hoặc email" />
          <CommandList className="max-h-72">
            <CommandEmpty>Không tìm thấy ai - Thử tên khác hoặc email.</CommandEmpty>
            <CommandGroup>
              {active.map(m => (
                <CommandItem key={m.id} value={`${m.name} ${m.role} ${m.email ?? ""} ${m.id}`}
                  onSelect={() => { onChange(m.id); setOpen(false); }} className="gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-medium">{m.initials}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{[m.role, m.email].filter(Boolean).join(" · ")}</span>
                  </span>
                  {m.id === value && <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={1.5} className="text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
