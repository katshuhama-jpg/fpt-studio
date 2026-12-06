// Export / Import Nhân sự số (TOVA-7749).
// Export gói cấu hình của một Nhân sự số thành một file .json; Import đọc file đó và tạo một
// Nhân sự số Bản nháp mới trong Space được chọn. Không mang theo lịch sử hội thoại, phiên bản,
// quyền chia sẻ, kênh đã publish hay tài khoản connector - builder phải tự kết nối lại.
import { AGENTS, getAgent, type AgentRecord } from "./agentStore";
import { agentSkillStore } from "./agentSkillStore";
import { skillStore } from "./skillStore";
import { agentGuardrailStore } from "./agentGuardrailStore";
import { agentConnectorStore, type ConnectorScope } from "./agentConnectorStore";
import { agentModelStore } from "./agentModelStore";
import { instructionDraftStore } from "./instructionDraftStore";
import { chatOptimizationStore } from "./chatOptimizationStore";
import { triggerStore } from "./triggerStore";
import { CATALOG } from "./ConnectionsTab";
import { customConnectorStore } from "./customConnectorStore";
import { guardrailConsoleStore } from "./guardrailConsoleStore";
// @ts-ignore - ProcessBuilder là file JS-style, chỉ cần draftFlow để đọc các bước của Co-Run mẫu
import { draftFlow } from "@/pages/ProcessBuilder";
import { knowledgeStore } from "@/components/knowledge/knowledgeStore";
import { knowledgeBaseStore } from "@/components/knowledge/knowledgeBaseStore";
import { currentPersona } from "@/lib/demoPersona";
import { getAllTenants, getCurrentTenantId } from "@/lib/spaceStore";
import { processStore, type ProcessGraph } from "@/components/process/processStore";
import { auditLogStore } from "@/components/governance/auditLogStore";

export const EXPORT_FORMAT = "fpt-ai-agents/digital-worker";
export const EXPORT_VERSION = 1;
/** Giới hạn file import (BR-07). */
export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;
export const AGENT_NAME_MAX = 100;

export interface ExportedSkill { sourceId: string; name: string; description: string; body: string; icon: string; iconBg: string; fromSpace: boolean }
export interface ExportedGuardrail { name: string; desc: string; action: string; enabled: boolean; fromSpace?: boolean }
export interface ExportedConnector { connectorId: string; name: string; scope: ConnectorScope; custom: boolean }

export interface AgentExportFile {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  exportedBy: string;
  sourceSpace: string;
  /** Space gốc, để biết custom connector có sẵn ở Space đích không (BR-05). */
  sourceSpaceId?: string;
  /** "process" = Co-Run: mang theo bản vẽ quy trình. */
  kind?: "process";
  process?: { graph: ProcessGraph | null; processId?: string };
  agent: { name: string; emoji: string; bg: string; desc: string; model: string; instructions: string };
  skills: ExportedSkill[];
  guardrails: ExportedGuardrail[];
  connectors: ExportedConnector[];
  conversationSettings: unknown;
  /** Chỉ tên nguồn Knowledge, để báo người import gắn lại; không mang nội dung (BR-03). */
}

/** Những gì KHÔNG đi theo file, hiển thị cho builder trước khi tải (BR-03). */
/** Bước Co-Run dùng connector, Nhân sự số hoặc người duyệt của Space gốc: cần chọn lại sau khi import. */
export interface SpaceBoundStep { title: string; kind: "tool" | "worker" | "human" }
export interface ExportLeftOut { knowledge: number; knowledgeNames: string[]; connectorNames: string[]; spaceBoundSteps: SpaceBoundStep[]; triggers: number; convs: number }

export function connectorName(connectorId: string): { name: string; custom: boolean } {
  if (connectorId.startsWith("custom:")) {
    const c = customConnectorStore.get(connectorId.slice("custom:".length));
    return { name: c?.name ?? "Custom connector", custom: true };
  }
  return { name: CATALOG.find(c => c.id === connectorId)?.name ?? connectorId, custom: false };
}

export function buildExport(agentId: string): { file: AgentExportFile; leftOut: ExportLeftOut } {
  const a = getAgent(agentId);
  const own = agentSkillStore.list(agentId).map<ExportedSkill>(s => ({
    sourceId: s.id, name: s.name, description: s.description, body: s.body, icon: s.icon, iconBg: s.iconBg, fromSpace: false,
  }));
  const linked = agentSkillStore.listAttachedConsoleSkillIds(agentId)
    .map(id => skillStore.get(id))
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map<ExportedSkill>(s => ({ sourceId: s.id, name: s.name, description: s.description, body: s.body, icon: s.icon, iconBg: s.iconBg, fromSpace: true }));
  const tenant = getAllTenants().find(t => t.id === getCurrentTenantId());
  const file: AgentExportFile = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    exportedBy: currentPersona().name,
    sourceSpace: tenant?.name ?? "",
    sourceSpaceId: tenant?.id,
    ...(a.kind === "process" ? { kind: "process" as const, process: { graph: processStore.getGraph(agentId), processId: a.processId } } : {}),
    agent: {
      name: a.name, emoji: a.emoji, bg: a.bg, desc: a.desc,
      model: agentModelStore.get(agentId),
      instructions: instructionDraftStore.get(agentId) ?? a.instructions ?? "",
    },
    skills: [...own, ...linked],
    // Guardrail dùng chung của Space được chép thành guardrail riêng, giống skill dùng chung.
    guardrails: [
      ...agentGuardrailStore.list(agentId).map(g => ({ name: g.name, desc: g.desc, action: g.action, enabled: g.enabled, fromSpace: false })),
      ...agentGuardrailStore.listAttachedConsoleGuardrailIds(agentId)
        .map(id => guardrailConsoleStore.get(id))
        .filter((g): g is NonNullable<typeof g> => !!g)
        .map(g => ({ name: g.name, desc: g.desc, action: g.action, enabled: g.enabled, fromSpace: true })),
    ],
    // Connector và Knowledge không export được: hộp thoại Export báo trước, builder gắn lại sau khi import.
    connectors: [],
    conversationSettings: chatOptimizationStore.get(agentId),
  };
  const leftOut: ExportLeftOut = {
    knowledge: knowledgeStore.list(agentId).length + knowledgeStore.listAttachedConsoleKbIds(agentId).length,
    knowledgeNames: [
      ...knowledgeStore.listAttachedConsoleKbIds(agentId).map(id => knowledgeBaseStore.get(id)?.name).filter((n): n is string => !!n),
      ...knowledgeStore.list(agentId).map(i => i.title || i.name),
    ],
    connectorNames: agentConnectorStore.list(agentId).map(c => connectorName(c.connectorId).name),
    spaceBoundSteps: a.kind === "process" ? spaceBoundSteps(processStore.getGraph(agentId) ?? (a.processId ? safeDraft(a.processId) : null)) : [],
    triggers: triggerStore.list(agentId).length,
    convs: a.convs,
  };
  return { file, leftOut };
}

export function exportFileName(name: string): string {
  const slug = name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nhan-su-so";
  return `${slug}.dw.json`;
}

/** Ghi Audit Log cho export / import (BR-09). */
function audit(action: "dw_exported" | "dw_imported", resourceId: string, resourceName: string, detail: string) {
  const p = currentPersona();
  auditLogStore.log({ at: Date.now(), actorId: p.id, actorName: p.name, action, resourceType: "agent", resourceId, resourceName, detail });
}

export function downloadExport(file: AgentExportFile, agentId?: string) {
  if (agentId) audit("dw_exported", agentId, file.agent.name, exportFileName(file.agent.name));
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = exportFileName(file.agent.name);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ParseResult = { ok: true; file: AgentExportFile } | { ok: false; error: string };

/** Kiểm tra file người dùng chọn (BR-06, BR-07). Thông báo lỗi viết cho người dùng cuối. */
export async function parseImportFile(f: File): Promise<ParseResult> {
  if (!f.name.toLowerCase().endsWith(".json")) return { ok: false, error: "Chỉ nhận file .json được export từ FPT AI Agents." };
  if (f.size === 0) return { ok: false, error: "File trống. Hãy export lại Nhân sự số rồi thử lại." };
  if (f.size > IMPORT_MAX_BYTES) return { ok: false, error: "File lớn hơn 10 MB. Hãy chọn file khác." };
  let data: any;
  try { data = JSON.parse(await f.text()); } catch { return { ok: false, error: "Không đọc được file. Hãy export lại Nhân sự số rồi thử lại." }; }
  if (data?.format !== EXPORT_FORMAT || !data?.agent?.name) {
    return { ok: false, error: "File này không phải file export Nhân sự số. Hãy chọn file có đuôi .dw.json." };
  }
  if (typeof data.version !== "number" || data.version > EXPORT_VERSION) {
    return { ok: false, error: "File được export từ phiên bản mới hơn, chưa import được ở đây." };
  }
  return {
    ok: true,
    file: {
      ...data,
      skills: Array.isArray(data.skills) ? data.skills : [],
      guardrails: Array.isArray(data.guardrails) ? data.guardrails : [],
      connectors: Array.isArray(data.connectors) ? data.connectors : [],
    },
  };
}

/** Nhân sự số được import vào Space nào (prototype: Nhân sự số mẫu thuộc mọi Space). */
const IMPORTED_KEY = "agents_imported_v1";
const SPACE_KEY = "agents_imported_space_v1";
const IMPORT_META_KEY = "agents_imported_meta_v1";
function read<T>(key: string, fb: T): T { try { const r = sessionStorage.getItem(key); return r ? JSON.parse(r) as T : fb; } catch { return fb; } }
function write(key: string, v: unknown) { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } }

for (const rec of read<AgentRecord[]>(IMPORTED_KEY, [])) if (!AGENTS.some(a => a.id === rec.id)) AGENTS.push(rec);

export function agentSpaceOf(agentId: string): string | undefined {
  return read<Record<string, string>>(SPACE_KEY, {})[agentId];
}
/** Nhân sự số có hiện trong Space đang mở không. */
/** Space demo trống: Nhân sự số mẫu không hiện ở đây, chỉ Nhân sự số được import vào. */
const BLANK_DEMO_SPACES = ["bo-tai-chinh"];
export function isInSpace(agentId: string, tenantId: string): boolean {
  const s = agentSpaceOf(agentId);
  return s ? s === tenantId : !BLANK_DEMO_SPACES.includes(tenantId);
}

export interface ImportMeta { fileName: string; sourceSpace: string; at: number; byName: string; connectorsToReconnect: number }
export function importMeta(agentId: string): ImportMeta | undefined {
  return read<Record<string, ImportMeta>>(IMPORT_META_KEY, {})[agentId];
}
export function dismissImportBanner(agentId: string) {
  const m = read<Record<string, ImportMeta>>(IMPORT_META_KEY, {});
  delete m[agentId];
  write(IMPORT_META_KEY, m);
}

/** Tên trùng trong Space đích (BR-08). */
export function isNameTaken(name: string, tenantId: string): boolean {
  const n = name.trim().toLowerCase();
  return AGENTS.some(a => a.name.trim().toLowerCase() === n && isInSpace(a.id, tenantId));
}
export function suggestName(name: string, tenantId: string): string {
  const base = name.trim().slice(0, AGENT_NAME_MAX - 12);
  if (!isNameTaken(base, tenantId)) return base;
  for (let i = 1; i < 100; i++) {
    const c = i === 1 ? `${base} (bản sao)` : `${base} (bản sao ${i})`;
    if (!isNameTaken(c, tenantId)) return c;
  }
  return `${base} (bản sao)`;
}

export function importAgent(file: AgentExportFile, opts: { name: string; tenantId: string; fileName: string }): AgentRecord {
  const p = currentPersona();
  const id = `imp-${Date.now().toString(36)}`;
  const isProcess = file.kind === "process";
  const rec: AgentRecord = {
    id, name: opts.name.trim(), emoji: file.agent.emoji || (isProcess ? "🔀" : "🤖"), bg: file.agent.bg || "bg-primary-soft", accent: "bg-primary",
    status: "Draft", desc: file.agent.desc ?? "", model: file.agent.model, convs: 0, success: 0, channels: [],
    updated: "Just now", instructions: file.agent.instructions ?? "", ownerId: p.id,
    ...(isProcess ? { kind: "process" as const, processId: file.process?.processId } : {}),
  };
  if (isProcess && file.process?.graph) processStore.saveGraph(id, { ...file.process.graph, name: rec.name });
  AGENTS.push(rec);
  write(IMPORTED_KEY, AGENTS.filter(a => a.id.startsWith("imp-")));
  write(SPACE_KEY, { ...read<Record<string, string>>(SPACE_KEY, {}), [id]: opts.tenantId });
  if (file.agent.model) agentModelStore.set(id, file.agent.model);
  // Mọi skill thành skill riêng của Nhân sự số mới; tham chiếu "/" trong Instructions trỏ sang skill mới.
  let instructions = rec.instructions;
  for (const s of file.skills) {
    const created = agentSkillStore.create(id, { name: s.name, description: s.description, body: s.body, ownerId: p.id, ownerName: p.name, sharing: { mode: "private", people: [] } });
    if (s.sourceId) instructions = instructions.split(`{{ref:skill:${s.sourceId}`).join(`{{ref:skill:${created.id}`);
  }
  rec.instructions = instructions;
  write(IMPORTED_KEY, AGENTS.filter(a => a.id.startsWith("imp-")));
  for (const g of file.guardrails) {
    agentGuardrailStore.create(id, { name: g.name, desc: g.desc, action: g.action as any, enabled: g.enabled, ownerId: p.id, ownerName: p.name, sharing: { mode: "private", people: [] } });
  }
  if (file.conversationSettings) chatOptimizationStore.set(id, file.conversationSettings as any);
  write(IMPORT_META_KEY, {
    ...read<Record<string, ImportMeta>>(IMPORT_META_KEY, {}),
    [id]: { fileName: opts.fileName, sourceSpace: file.sourceSpace, at: Date.now(), byName: p.name, connectorsToReconnect: 0 },
  });
  audit("dw_imported", id, rec.name, `Từ ${opts.fileName}${file.sourceSpace ? ` (Space ${file.sourceSpace})` : ""}`);
  return rec;
}

/** Custom connector (MCP) chỉ có trong Space gốc: import sang Space khác thì chưa dùng được (BR-05). */
export function missingConnectors(file: AgentExportFile, tenantId: string): ExportedConnector[] {
  return file.connectors.filter(c => c.custom && (file.sourceSpaceId !== tenantId || !customConnectorStore.get(c.connectorId.slice("custom:".length))));
}


function safeDraft(key: string): { nodes: any[] } | null {
  try { return draftFlow(key); } catch { return null; }
}

/** Bước tool (connector), worker (Nhân sự số), human có người duyệt cụ thể (khác @Initiator). */
export function spaceBoundSteps(graph: { nodes?: any[] } | null): SpaceBoundStep[] {
  if (!graph?.nodes) return [];
  const out: SpaceBoundStep[] = [];
  for (const n of graph.nodes) {
    const c = n.cfg ?? n.data ?? {};
    const title = n.title ?? n.data?.title ?? n.id;
    if (n.type === "tool" && c.tool) out.push({ title, kind: "tool" });
    else if (n.type === "worker" && c.worker) out.push({ title, kind: "worker" });
    else if (n.type === "human" && Array.isArray(c.assignees) && c.assignees.some((x: string) => x && x !== "@Initiator")) out.push({ title, kind: "human" });
  }
  return out;
}
