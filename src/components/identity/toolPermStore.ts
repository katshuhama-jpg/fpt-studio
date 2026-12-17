// Quyền của DW trên từng thao tác của một công cụ (connector), giống Production: mỗi thao tác
// là Tự động, Hỏi (hỏi người trước khi làm) hoặc Chặn. Thao tác không ở mức mặc định của nó là
// một "ngoại lệ". Lưu theo DW + connector trong sessionStorage như các store khác.
import { useSyncExternalStore } from "react";
import { loadMap, saveMap } from "@/lib/sessionPersist";

export type ToolPerm = "auto" | "ask" | "block";
export const PERM_LABEL: Record<ToolPerm, string> = { auto: "Tự động", ask: "Hỏi", block: "Chặn" };
export const PERM_HINT: Record<ToolPerm, string> = {
  auto: "DW tự làm, không cần hỏi",
  ask: "DW hỏi người giao việc trước khi làm",
  block: "DW không được làm",
};

export interface ToolAction { id: string; name: string; write?: boolean }

const ACTIONS: Record<string, ToolAction[]> = {
  gmail: [
    { id: "read", name: "Đọc email" },
    { id: "search", name: "Tìm email" },
    { id: "draft", name: "Soạn nháp", write: true },
    { id: "send", name: "Gửi email", write: true },
    { id: "delete", name: "Xóa email", write: true },
  ],
  sheets: [
    { id: "read", name: "Đọc bảng tính" },
    { id: "write", name: "Ghi dòng mới", write: true },
    { id: "update", name: "Sửa ô", write: true },
  ],
  gdrive: [
    { id: "list", name: "Xem danh sách tệp" },
    { id: "read", name: "Xem thông tin tệp" },
    { id: "share", name: "Tạo liên kết chia sẻ", write: true },
  ],
  slack: [
    { id: "read", name: "Đọc kênh" },
    { id: "send", name: "Gửi tin nhắn", write: true },
  ],
  notion: [
    { id: "read", name: "Đọc trang" },
    { id: "write", name: "Tạo và sửa trang", write: true },
  ],
  hubspot: [
    { id: "read", name: "Xem liên hệ, cơ hội" },
    { id: "update", name: "Cập nhật cơ hội", write: true },
  ],
};
const GENERIC: ToolAction[] = [
  { id: "read", name: "Đọc dữ liệu" },
  { id: "write", name: "Tạo và sửa dữ liệu", write: true },
];

export const actionsFor = (connectorId: string) => ACTIONS[connectorId] ?? GENERIC;
/** Mức mặc định: Production để mọi thao tác Tự động, Builder hạ xuống Hỏi hoặc Chặn khi cần. */
const base = (_a: ToolAction): ToolPerm => "auto";

const KEY = "dw_tool_perm_v1";
const SEEDED = "dw_tool_perm_seeded_v1";
const store = loadMap<string, ToolPerm>(KEY);
const listeners = new Set<() => void>();
let version = 0;
const k = (agentId: string, connectorId: string, actionId: string) => `${agentId}:${connectorId}:${actionId}`;

function seed() {
  if (sessionStorage.getItem(SEEDED)) return;
  sessionStorage.setItem(SEEDED, "1");
  // HR Onboarding Bot: gửi email phải hỏi, không được xóa email, không sửa ô bảng tính.
  store.set(k("hr", "gmail", "send"), "ask");
  store.set(k("hr", "gmail", "delete"), "block");
  store.set(k("hr", "sheets", "update"), "ask");
  saveMap(KEY, store);
}

export const toolPermStore = {
  get(agentId: string, connectorId: string, a: ToolAction): ToolPerm {
    seed();
    return store.get(k(agentId, connectorId, a.id)) ?? base(a);
  },
  set(agentId: string, connectorId: string, actionId: string, p: ToolPerm) {
    store.set(k(agentId, connectorId, actionId), p);
    saveMap(KEY, store);
    version++;
    listeners.forEach(l => l());
  },
  /** Số thao tác khác mức mặc định. */
  exceptions(agentId: string, connectorId: string): number {
    return actionsFor(connectorId).filter(a => toolPermStore.get(agentId, connectorId, a) !== base(a)).length;
  },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};

export function useToolPermVersion() {
  return useSyncExternalStore(toolPermStore.subscribe, () => version);
}
