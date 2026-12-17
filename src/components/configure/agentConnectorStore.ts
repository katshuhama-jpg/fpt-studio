// sessionStorage-backed per-agent connector attachment store — tracks whether each
// connector an agent uses is a shared (organization) account or a personal (per-user) one.
// Mutations survive a page reload and client-side navigation within the same session.
import { loadMap, saveMap, loadSet, saveSet } from "@/lib/sessionPersist";
import { hasTriggers } from "./agentAutomationGuard";

export type ConnectorScope = "shared" | "personal";

export interface AgentConnector {
  connectorId: string;
  scope: ConnectorScope;
  /** Which workspace Shared account this agent runs the connector as (see
   * sharedConnectorAccountStore.ts). Only meaningful for scope "shared" — a personal connector
   * is authorised per end user at run time, so there's nothing to pick here. Optional because
   * connections seeded or made before the account step existed simply don't name one yet. */
  accountId?: string;
}

const STORE_KEY = "agent_connector_store";
const SEEDED_KEY = "agent_connector_store_seeded";
const store = loadMap<string, AgentConnector[]>(STORE_KEY);
const seededAgents = loadSet<string>(SEEDED_KEY);
const persist = () => saveMap(STORE_KEY, store);

/** Demo agents seeded with a sample connection so the Connections tab has something real
 * to show without manual setup. */
const AUTO_SEED: Record<string, AgentConnector[]> = {
  // accountId matches the seeded Gmail account in sharedConnectorAccountStore.ts, so these demo
  // agents show a real "Connected as ..." line instead of an unattributed connection.
  cskh: [{ connectorId: "gmail", scope: "shared", accountId: "sa-gmail-1" }],
  // HR Onboarding Bot: công cụ làm việc bằng tài khoản riêng hr.assistant@fpt.com, kèm một
  // connector mượn tài khoản người hỏi (HubSpot) để màn Identity có đủ hai loại.
  hr: [
    { connectorId: "gmail", scope: "shared", accountId: "sa-gmail-hr" },
    { connectorId: "sheets", scope: "shared", accountId: "sa-sheets-hr" },
    { connectorId: "hubspot", scope: "personal" },
  ],
  "shipping-alerts": [{ connectorId: "gmail", scope: "shared", accountId: "sa-gmail-1" }],
  // "slash-demo" covers every connector state the "/" menu shows: connected Shared accounts
  // (Gmail, Slack), a Shared connector with no account picked yet = "Chưa kết nối" (Sheets), a
  // per-user connector (HubSpot) and a Custom MCP connector (cc-1).
  "slash-demo": [
    { connectorId: "gmail", scope: "shared", accountId: "sa-gmail-1" },
    { connectorId: "slack", scope: "shared", accountId: "sa-slack-1" },
    { connectorId: "sheets", scope: "shared" },
    { connectorId: "hubspot", scope: "personal" },
    { connectorId: "custom:cc-1", scope: "shared" },
  ],
};

function seedAgent(agentId: string) {
  if (seededAgents.has(agentId)) return;
  seededAgents.add(agentId);
  saveSet(SEEDED_KEY, seededAgents);
  const seed = AUTO_SEED[agentId];
  if (!seed) return;
  store.set(agentId, seed);
  persist();
}

export const agentConnectorStore = {
  list(agentId: string): AgentConnector[] {
    seedAgent(agentId);
    return store.get(agentId) ?? [];
  },
  /** Returns false (and writes nothing) when saving a per-user connector on an agent that
   * already has a trigger — an agent can never have both, regardless of what any caller's
   * own UI-level check already did. */
  add(agentId: string, connectorId: string, scope: ConnectorScope, accountId?: string): boolean {
    if (scope === "personal" && hasTriggers(agentId)) return false;
    const list = store.get(agentId) ?? [];
    store.set(agentId, [...list.filter(c => c.connectorId !== connectorId), { connectorId, scope, accountId }]);
    persist();
    return true;
  },
  /** Swaps the Shared account an already-attached connector runs as, without detaching it —
   * used when the user picks a different account for a connector they've already connected. */
  setAccount(agentId: string, connectorId: string, accountId: string) {
    const list = store.get(agentId);
    if (!list) return;
    store.set(agentId, list.map(c => (c.connectorId === connectorId ? { ...c, accountId } : c)));
    persist();
  },
  remove(agentId: string, connectorId: string) {
    const list = store.get(agentId);
    if (!list) return;
    store.set(agentId, list.filter(c => c.connectorId !== connectorId));
    persist();
  },
  /** Switches an already-attached connector's scope in place (e.g. personal -> shared)
   * without detaching/reattaching it — used by the "Đổi sang kết nối Dùng chung" action. */
  setScope(agentId: string, connectorId: string, scope: ConnectorScope) {
    const list = store.get(agentId);
    if (!list || !list.some(c => c.connectorId === connectorId)) return;
    store.set(agentId, list.map(c => (c.connectorId === connectorId ? { ...c, scope } : c)));
    persist();
  },
  hasPersonalConnector(agentId: string): boolean {
    return (store.get(agentId) ?? []).some(c => c.scope === "personal");
  },
};
