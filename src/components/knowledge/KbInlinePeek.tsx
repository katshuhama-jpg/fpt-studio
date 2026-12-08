import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { knowledgeDocumentStore } from "./knowledgeDocumentStore";
import { KnowledgeStatusPill } from "./knowledgeStatus";
import FileTypeIcon from "./FileTypeIcon";
import ChunkViewerModal from "./ChunkViewerModal";

const PEEK_LIMIT = 5;

/** One-line summary for a knowledge base: "5 tài liệu · 2 đang xử lý · 1 lỗi". */
export function kbDocSummary(kbId: string): { total: number; text: string } {
  const docs = knowledgeDocumentStore.list(kbId).filter(d => !d.isFolder);
  const processing = docs.filter(d => d.status === "pending" || d.status === "processing").length;
  const failed = docs.filter(d => d.status === "failed").length;
  const parts = [`${docs.length} tài liệu`];
  if (processing) parts.push(`${processing} đang xử lý`);
  if (failed) parts.push(`${failed} lỗi`);
  return { total: docs.length, text: parts.join(" · ") };
}

/**
 * Body of an expanded knowledge-base row in the Instructions "Cấu hình" panel. It opens in place,
 * the same way a Kết nối row expands, so the builder never leaves Instructions: the latest few
 * documents with their status, then "Mở trong Tri thức" for the full screen.
 */
export function KbInlinePeek({ kbId, onOpenDoc, onOpenFull }: {
  kbId: string;
  onOpenDoc: (docId: string) => void;
  onOpenFull: () => void;
}) {
  const docs = knowledgeDocumentStore.list(kbId)
    .filter(d => !d.isFolder)
    // Documents that can be opened come first, newest first; the rest keep their status pill.
    .sort((a, b) => Number(b.status === "done") - Number(a.status === "done") || b.updatedAt - a.updatedAt);
  const shown = docs.slice(0, PEEK_LIMIT);

  return (
    <div className="ml-5 mt-1 mb-1 border-l border-border pl-3 flex flex-col gap-1 animate-fade-up">
      {docs.length === 0 ? (
        <p className="text-xs text-muted-foreground py-1">Chưa có tài liệu nào. Mở trong Tri thức để tải tài liệu lên.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-0.5">
            {shown.map(doc => {
              const ready = doc.status === "done";
              const reason = doc.status === "failed"
                ? (doc.statusReason ?? "Xử lý lỗi. Mở trong Tri thức để tải lại.")
                : "Tài liệu đang được xử lý. Xem được khi Hoàn thành.";
              const btn = (
                <button
                  type="button"
                  onClick={ready ? () => onOpenDoc(doc.id) : undefined}
                  aria-disabled={!ready}
                  className={`w-full flex items-center gap-2 rounded-md px-2 py-1 text-left transition-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${ready ? "hover:bg-surface-muted" : "cursor-default"}`}
                >
                  <FileTypeIcon name={doc.name} size={14} />
                  <span className={`text-sm truncate flex-1 ${ready ? "" : "text-muted-foreground"}`} title={doc.name}>{doc.name}</span>
                  {!ready && <KnowledgeStatusPill status={doc.status} compact />}
                </button>
              );
              return (
                <li key={doc.id}>
                  {ready ? btn : (
                    <Tooltip delayDuration={300}>
                      <TooltipTrigger asChild>{btn}</TooltipTrigger>
                      <TooltipContent>{reason}</TooltipContent>
                    </Tooltip>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <button
        type="button"
        onClick={onOpenFull}
        className="self-start flex items-center gap-1 text-xs font-medium text-primary hover:underline px-2 py-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {docs.length > PEEK_LIMIT ? `Xem tất cả ${docs.length} tài liệu trong Tri thức` : "Mở trong Tri thức"}
        <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}

/**
 * Read-only document preview drawer over Instructions. Not full screen, so the Instructions
 * editor stays visible behind it and the builder can tell they never left the page. Closing
 * (✕, Esc, click outside or browser Back) returns to exactly where they were.
 */
export function KbDocPreviewDrawer({ kbId, kbName, docId, onClose, onOpenFull }: {
  kbId: string | null; kbName: string; docId: string | null;
  onClose: () => void;
  onOpenFull: () => void;
}) {
  const doc = kbId && docId ? knowledgeDocumentStore.get(kbId, docId) : undefined;
  const open = !!doc;
  useEffect(() => {
    // A stale link (deleted doc, wrong kb) just closes instead of showing an empty drawer.
    if (kbId && docId && !doc) onClose();
  }, [kbId, docId, doc, onClose]);

  return (
    <Sheet open={open} onOpenChange={o => { if (!o) onClose(); }}>
      <SheetContent side="right" overlayClassName="bg-black/30" className="w-[min(1080px,85vw)] sm:max-w-none p-6 pt-5 flex flex-col [&>button.absolute]:hidden">
        <SheetTitle className="sr-only">{doc?.name ?? "Xem tài liệu"}</SheetTitle>
        <SheetDescription className="sr-only">Xem trước tài liệu trong kho {kbName}. Chỉ đọc.</SheetDescription>
        {doc && kbId && (
          <div className="flex-1 min-h-0">
            <ChunkViewerModal
              inline
              hideBack
              trail={[{ label: kbName, onClick: onOpenFull }]}
              kbId={kbId}
              sourceType="document"
              sourceId={doc.id}
              sourceName={doc.name}
              sourceStatus={doc.status}
              sourceCreatedAt={doc.createdAt}
              sourceUpdatedAt={doc.updatedAt}
              onClose={onClose}
              viewOnly
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
