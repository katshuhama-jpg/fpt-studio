import { Link, useParams, useNavigate, useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { isCreditExhausted, isBuildBlocked, usageStore, useBuildCap } from "@/lib/usageStore";
import { BuildCapNotice } from "@/components/usage/BuildCapNotice";

import { HugeiconsIcon } from "@hugeicons/react"
import { KbInlinePeek, KbDocPreviewDrawer, kbDocSummary } from "@/components/knowledge/KbInlinePeek";
import { AlarmClockIcon, Target02Icon, IdentityCardIcon, SquareLock01Icon, Activity01Icon, Add01Icon, AiBrain01Icon, Alert01Icon, Analytics01Icon, ArrowRight01Icon, Attachment01Icon, BlockedIcon, BookOpen01Icon, Cancel01Icon, BoltIcon, PauseIcon, CheckListIcon, CheckmarkCircle01Icon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, Clock01Icon, CogIcon, ConnectIcon, CpuIcon, Database01Icon, Delete01Icon, Download01Icon, Edit01Icon, EyeIcon, FileEditIcon, FileQuestionMarkIcon, FlaskConicalIcon, LicenseIcon, FloppyDiskIcon, FlowCircleIcon, Globe02Icon, HistoryIcon, LayerAddIcon, MessageAdd01Icon, Chat01Icon, MoreHorizontalIcon, NoteIcon, PencilEdit01Icon, PlayCircleIcon, Plug01Icon, PuzzleIcon, Robot01Icon, Rocket01Icon, Search01Icon, SentIcon, Shield01Icon, SlidersHorizontalIcon, SmartPhone01Icon, SparklesIcon, StarIcon, TimeScheduleIcon, Touchpad01Icon, Upload01Icon, UserCheck01Icon, UserCircleIcon, UserMultipleIcon, TextBoldIcon, TextItalicIcon, TextStrikethroughIcon, Heading01Icon, Heading02Icon, LeftToRightListBulletIcon, LeftToRightListNumberIcon, CodeIcon, Copy01Icon, SourceCodeIcon, GridViewIcon, Share08Icon, ApiIcon, TelegramIcon, WhatsappIcon, MessengerIcon, Building02Icon, UserIcon, QrCode01Icon, ExternalLinkIcon, InformationCircleIcon, MinusSignIcon, CircleArrowReload01Icon, UserGroupIcon, ArrowLeftDoubleIcon, Notification01Icon } from "@hugeicons/core-free-icons";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AgentToolsTab from "@/components/tool-builder/AgentToolsTab";
import { ProcessCanvas } from "@/pages/ProcessBuilder";
import { processStore } from "@/components/process/processStore";
import TasksGrid from "@/components/tasks/TasksGrid";
import BusinessProcessesGrid from "@/components/business-processes/BusinessProcessesGrid";
import TriggersTab from "@/components/configure/TriggersTab";
import TriggerFormDialog from "@/components/configure/TriggerFormDialog";
import { AlertTriangle, Info, Camera } from "lucide-react";
import { refineChatStore, refineAssistant, useRefineChat, useRefineRunning, useRefineLockTick, newMsgId, type RefineMsg, type RefineToolArgs, type RefineApprovalMode } from "@/components/configure/refineChatStore";
import TriggerBlockedByConnectorNotice from "@/components/configure/TriggerBlockedByConnectorNotice";
import { RevokedChip, RevokedDot, RevokedBanner, RevokedReason, RevokedRemoveButton, REVOKED_ROW_CLASS, useRevokedResources } from "@/components/governance/RevokedBadge";
import { isResourceRevoked, listRevokedResources, REVOKED_COPY, type RevocableType } from "@/components/governance/revokedResources";
import { agentOnlyForIn, saveSharingInAgent } from "@/components/governance/spaceDelete";
import DeleteTriggerDialog from "@/components/configure/DeleteTriggerDialog";
import HistoryTab from "@/components/history/HistoryTab";
import AgentAnalytics, { type AnalyticsSection } from "@/components/insights/AgentAnalytics";
import ProcessCasesTab from "@/components/process/ProcessCasesTab";
import ProcessOverviewTab from "@/components/process/ProcessOverviewTab";
import ProcessEvalTab from "@/components/process/ProcessEvalTab";
import { AgentVersionsPanel } from "@/components/governance/agentVersionsPanel";
import { AgentStatusCluster } from "@/components/governance/agentStatusCluster";
import HistoryChatPanel from "@/components/history/HistoryChatPanel";
import TriggerRunsTab from "@/components/configure/TriggerRunsTab";
import ChatOptimizationTab from "@/components/configure/ChatOptimizationTab";
import { businessProcessStore } from "@/components/business-processes/businessProcessStore";
import { taskStore } from "@/components/tasks/taskStore";
import { triggerStore, triggerNeedsSetup, TRIGGER_LIMIT, EXTERNAL_APP_META, type TriggerRecord } from "@/components/configure/triggerStore";
import { agentConnectorStore, type ConnectorScope } from "@/components/configure/agentConnectorStore";
import ConnectSharedConnectorModal from "@/components/configure/ConnectSharedConnectorModal";
import { sharedConnectorAccountStore } from "@/components/configure/sharedConnectorAccountStore";
import { connectorActionStore } from "@/components/configure/connectorActionStore";
import { hasTriggers, perUserConnector } from "@/components/configure/agentAutomationGuard";
import {
  agentPublishStore, compareVersions,
  CONNECTOR_BLOCKED_BY_TRIGGER_REASON,
  type PublishAudience,
} from "@/components/configure/agentPublishStore";
import { getAgentKind, type AgentKind } from "@/components/configure/agentKindStore";
import { ProactiveTab } from "@/components/proactive/ProactiveTab";
import { CorunLinksTab } from "@/components/proactive/CorunLinksTab";
import { AGENTS, getAgent, deleteAgent } from "@/components/configure/agentStore";
import IdentityTab from "@/components/identity/IdentityTab";
import ContactButton from "@/components/identity/ContactButton";
import { KpiBuildTab } from "@/components/kpi/KpiBuildTab";
import { PublishKpiSection } from "@/components/kpi/PublishKpiSection";
import { useGroupAccess, isOwnedOrShared } from "@/pages/organization/scopeAccess";
import { useOrg } from "@/pages/organization/orgStore";
import { collectMembers, countAll, unitMatches, findMember, type OrgUnit, type OrgMember } from "@/pages/organization/orgData";
import { getCurrentTenantId, isPersonalSpace } from "@/lib/spaceStore";
import { isConnectedToOrg } from "@/lib/orgConnectionStore";
import { CHANNEL_CATALOG, getChannelName, ChannelIcon, type ChannelCatalogEntry } from "@/components/configure/channelCatalog";
import { connectedAccountStore } from "@/components/configure/connectedAccountStore";
import { customConnectorStore, type CustomConnector, type ConnectorAuthType, type ConnectorHeader } from "@/components/configure/customConnectorStore";
import { isAccessibleTo as isCustomConnectorAccessibleTo, type Sharing as CustomConnectorSharingShape } from "@/components/configure/customConnectorSharing";
import CustomConnectorShareModal from "@/components/configure/CustomConnectorShareModal";
import AppLogo from "@/components/configure/AppLogo";
import { TYPE_META, summarizeConfig } from "@/components/configure/TriggersTab";
import { guardrailConsoleStore, type Guardrail, actionLabelVi } from "@/components/configure/guardrailConsoleStore";
import { agentGuardrailStore } from "@/components/configure/agentGuardrailStore";
import CreateGuardrailModal, { type CreateGuardrailData } from "@/components/configure/CreateGuardrailModal";
import GuardrailDetailModal from "@/components/configure/GuardrailDetailModal";
import AgentResourceDetailModal, { type AgentResourceRef } from "@/components/configure/AgentResourceDetailModal";
import { ownershipTags, OwnershipTagList, isCreatorRedundant, isShared } from "@/components/governance/resourceOwnership";
import GuardrailOwnershipTag from "@/components/configure/GuardrailOwnershipTag";
import { isViewOnly as isGuardrailViewOnly, isAccessibleTo as isGuardrailAccessibleTo, type Sharing as GuardrailSharing, type SharingMode as GuardrailSharingMode } from "@/components/configure/guardrailSharing";
import GuardrailMemberPicker from "@/components/configure/GuardrailMemberPicker";
import AttachConsoleGuardrailModal from "@/components/configure/AttachConsoleGuardrailModal";
import { skillStore, type Skill } from "@/components/configure/skillStore";
import { agentSkillStore } from "@/components/configure/agentSkillStore";
import { builtinSkillStore, type BuiltinSkill } from "@/components/configure/builtinSkillStore";
import { agentCapabilityStore } from "@/components/configure/agentCapabilityStore";
import ConversationSettings from "@/components/conversation/ConversationSettings";
import CapabilitiesEditor from "@/components/configure/CapabilitiesEditor";
import { showsSources } from "@/components/configure/agentCapabilityStore";
import { CitationMark, SourcesBlock, mockSourceFor, type RetrievalSource } from "@/components/configure/RetrievalSources";
import CreateSkillModal, { type SkillFormData } from "@/components/configure/CreateSkillModal";
import CreateSkillChoiceModal from "@/components/configure/CreateSkillChoiceModal";
import UploadSkillModal from "@/components/configure/UploadSkillModal";
import SkillOwnershipTag from "@/components/configure/SkillOwnershipTag";
import SkillShareModal from "@/components/configure/SkillShareModal";
import { customApiToolStore, type CustomApiTool } from "@/components/configure/customApiToolStore";
import AddCustomApiToolModal from "@/components/configure/AddCustomApiToolModal";
import AttachConsoleSkillModal from "@/components/configure/AttachConsoleSkillModal";
import { chatOptimizationStore } from "@/components/configure/chatOptimizationStore";
import { updateUser } from "@/lib/onboarding";
import { useMyPermissions } from "@/pages/organization/useMyPermissions";
import BusinessProcessTree from "@/components/general/BusinessProcessTree";
import { toast } from "sonner";
import { testStore as testSuiteStore, useTestStore } from "@/components/testsuite/testSuiteStore";
import EvaluationTab, { EVAL_SUBTABS, evaluationStore, type EvalSection } from "@/components/evaluation/EvaluationTab";
import { EVAL_SECTIONS, evalNavOf } from "@/components/evaluation/shared";
import { PublishEvalCheck } from "@/components/evaluation/PublishGateSection";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { knowledgeStore, OWN_KB_ID, type KnowledgeItem } from "@/components/knowledge/knowledgeStore";
import { scopeLabel, isDocInScope, isDocFolderVisible, PARTIAL_LINK_ENABLED } from "@/components/knowledge/kbLinkScope";
import InstructionsEditor from "@/components/configure/InstructionsEditor";
import BrokenRefsDialog from "@/components/configure/BrokenRefsDialog";
import HandoffSection from "@/components/configure/HandoffSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { handoffStore } from "@/components/configure/handoffStore";
import { RefChip, RefChipTooltip } from "@/components/configure/refChip";
import { instructionDraftStore } from "@/components/configure/instructionDraftStore";
import { BuildChecklist } from "@/components/prodshell/BuildChecklist";
import { ModelSection } from "@/components/prodshell/ModelSection";
import { findBrokenRefs, splitByRefs, type BrokenRef, type Category } from "@/components/configure/instructionRefs";
import { isAccessibleTo as isSkillAccessibleTo, type Sharing as SkillSharing } from "@/components/configure/skillSharing";
import { knowledgeBaseStore, CURRENT_USER as KB_CURRENT_USER, isViewOnly as isKbViewOnly, isAccessibleTo as isKbAccessibleTo, type KnowledgeBase } from "@/components/knowledge/knowledgeBaseStore";
import { governanceStore, listAgentResourceRefs, agentEmoji, externalSnapOf } from "@/components/governance/governanceStore";
import { externalAgentStore, type ExternalAgent } from "@/components/external-agents/externalAgentStore";
import { mockExternalChanges } from "@/components/external-agents/ExternalAgentPublishModal";
import { auditLogStore } from "@/components/governance/auditLogStore";
import { PendingRequestPill } from "@/components/governance/agentRequestPill";
import { agentModelStore, modelName } from "@/components/configure/agentModelStore";
import type { WorkspaceTarget } from "@/components/governance/governanceStore";
import { formatDateTime as formatGovDateTime } from "@/components/governance/governanceUi";
import { useCanAdminUnpublish, useAgentReviewScope } from "@/components/governance/agentReviewScope";
import { notificationStore } from "@/components/notifications/notificationStore";
import { currentPersona } from "@/lib/demoPersona";
import { collabGroupStore, groupReviewers, recheckAgentGroupPublish, QUICK_SHARE_MAX, ORG_SHARE_REVIEW_MIN, type CollabGroup, type GroupReviewers } from "@/components/configure/collabGroupStore";
import { resourceBlockStore } from "@/components/governance/resourceBlockStore";
import { KnowledgeStatusPill } from "@/components/knowledge/knowledgeStatus";
import AttachConsoleKnowledgeBaseModal from "@/components/knowledge/AttachConsoleKnowledgeBaseModal";
import ShareKnowledgeBaseModal from "@/components/knowledge/ShareKnowledgeBaseModal";
import ShareAgentModal, { useCanShareAgent } from "@/components/configure/ShareAgentModal";
import { useAgentShareVersion, useAgentAccessLevel, useAgentPerms, useIsAgentCollaborator, memberById } from "@/components/configure/agentShareStore";
import ShareAgentItemModal from "@/components/knowledge/ShareAgentItemModal";
import OrgSharePicker, { orgSelectionSummary } from "@/components/governance/OrgSharePicker";
import { ACCESS_COPY, RETRIEVAL_COPY } from "@/components/knowledge/QueryScopeSection";
import RetrievalScopeModal from "@/components/knowledge/RetrievalScopeModal";
import ActionMenu, { type ActionMenuItem } from "@/components/ui/ActionMenu";
import GuardrailShareModal from "@/components/configure/GuardrailShareModal";
import CreateKnowledgeBaseModal from "@/components/knowledge/CreateKnowledgeBaseModal";
import KnowledgeBaseView from "@/components/knowledge/KnowledgeBaseView";
import { knowledgeDocumentStore } from "@/components/knowledge/knowledgeDocumentStore";
import { useDrillParam } from "@/components/knowledge/useDrillParam";
import DeleteKnowledgeBaseDialog from "@/components/knowledge/DeleteKnowledgeBaseDialog";
import KnowledgeTypeIcon from "@/components/knowledge/KnowledgeTypeIcon";
import UploadDocumentsModal from "@/components/knowledge/UploadDocumentsModal";
import AddUrlModal from "@/components/knowledge/AddUrlModal";
import AddEditFaqModal from "@/components/knowledge/AddEditFaqModal";
import ChunkViewerModal from "@/components/knowledge/ChunkViewerModal";
import VersionHistoryPanel from "@/components/knowledge/VersionHistoryPanel";
import FileTypeIcon from "@/components/knowledge/FileTypeIcon";
import { formatFileSize } from "@/components/knowledge/formatFileSize";
import KnowledgeSharingChip from "@/components/knowledge/KnowledgeSharingChip";
import { formatVersion } from "@/components/knowledge/formatVersion";
import { CategoryChips } from "@/components/knowledge/FaqCellDisplays";
import { Switch } from "@/components/ui/switch";
import AgentCardBlock, { AgentCardMissingDialog } from "@/components/configure/AgentCardBlock";
import { agentCardStore, useAgentCard } from "@/components/configure/agentCardStore";
import SyncSettingsModal from "@/components/knowledge/SyncSettingsModal";
import ManageSitemapsModal from "@/components/knowledge/ManageSitemapsModal";
import { knowledgeSettingsStore, shortCadenceMulti } from "@/components/knowledge/knowledgeSettingsStore";
import { knowledgeSitemapStore } from "@/components/knowledge/knowledgeSitemapStore";
import { ExportAgentDialog } from "@/components/configure/AgentTransferDialogs";
import { importMeta, dismissImportBanner, type ImportMeta } from "@/components/configure/agentTransfer";

type Tab = "build" | "evaluate" | "channels" | "insights";

// Every section is always visible for every agent — kind is derived from trigger count,
// not a fixed mode, so hiding a section would force a jarring layout change the moment a
// trigger is added or removed. Build screens prevent invalid states by disabling the
// specific control, not by hiding the section it lives in.
const developNav = [
  { id: "identity",     label: "Identity",       icon: IdentityCardIcon },
  { id: "instructions", label: "Instructions", icon: FileEditIcon },
  { id: "kpi",          label: "KPI",            icon: Target02Icon },
  { id: "model",        label: "Model",         icon: CpuIcon },
  { id: "skills",       label: "Kỹ năng",        icon: PuzzleIcon },
  { id: "knowledge",    label: "Tri thức",       icon: NoteIcon },
  { id: "guardrails",   label: "Guardrails",     icon: Shield01Icon },
  { id: "triggers",     label: "Trigger",        icon: TimeScheduleIcon, soon: true },
  { id: "corun",        label: "Co-run",         icon: FlowCircleIcon },
  { id: "proactive",    label: "Proactive",      icon: AlarmClockIcon },
  { id: "advanced",     label: "Cài đặt nâng cao", icon: SlidersHorizontalIcon },
  { id: "versions",     label: "Phiên bản",      icon: HistoryIcon },
  { id: "sub-agents",   label: "Nhân sự số con",     icon: UserMultipleIcon, comingSoon: true, hidden: true },
];

/** Build nav of a Nhân sự số Quy trình - the canvas replaces Instructions/Skills/Knowledge/Triggers
 * (the trigger lives on the canvas's Bắt đầu step); Guardrails and Phiên bản are the same screens
 * every Nhân sự số uses. */
const processNav = [
  { id: "flow",       label: "Quy trình",  icon: FlowCircleIcon },
  { id: "kpi",        label: "KPI",        icon: Target02Icon, isNew: true },
  { id: "versions",   label: "Phiên bản",  icon: HistoryIcon },
];
const PROCESS_SECTIONS = processNav.map(n => n.id);

const INSIGHTS_SUBTABS = [
  { id: "performance", label: "Tổng quan", icon: Analytics01Icon },
  { id: "usage", label: "Sử dụng", icon: UserMultipleIcon },
  { id: "feedback", label: "Chất lượng", icon: StarIcon },
  { id: "topics", label: "Chủ đề", icon: FileQuestionMarkIcon },
  { id: "operations", label: "Hiệu năng", icon: Activity01Icon },
  { id: "cost", label: "Chi phí", icon: CpuIcon },
  { id: "history", label: "History", icon: HistoryIcon },
];

const BUILD_SECTIONS = ["flow", "identity", "kpi", "instructions", "model", "knowledge", "guardrails", "skills", "triggers", "corun", "proactive", "connectors", "versions", "advanced"];
const INSIGHTS_SECTIONS = INSIGHTS_SUBTABS.map(s => s.id);
/** Điều kiện publish tạm ẩn (TOVA-7522 không gồm mục này). */
const SHOW_PUBLISH_EVAL_GATE = false;

const EVAL_ICONS: Record<string, any> = { "test-sets": FlaskConicalIcon, runs: PlayCircleIcon, templates: LicenseIcon, metrics: CheckListIcon, publish: Rocket01Icon };

// Sections that moved out of Build during the v2 nav restructure — audited against the old
// developNav list (see git history), "history" (→ Insights) is the only one with a real new
// home. Old ?tab=build&section=<key> links redirect here instead of hitting an unknown-section
// fallback, so a bookmarked/shared URL still lands on working content.
const LEGACY_BUILD_TO_INSIGHTS: Record<string, string> = {
  history: "history",
};

const monitorNav = [
  { label: "Reports", items: [
    { id: "perf", label: "Performance", icon: Activity01Icon },
    { id: "convs", label: "Conversations", icon: Chat01Icon },
    { id: "users", label: "Users", icon: UserGroupIcon },
  ]},
  { label: "Quality", items: [
    { id: "csat", label: "Satisfaction", icon: StarIcon },
    { id: "review", label: "Conversation review", icon: CheckListIcon },
  ]},
  { label: "History", items: [
    { id: "chat-hist", label: "Chat history", icon: HistoryIcon },
    { id: "trig-hist", label: "Trigger history", icon: BoltIcon },
  ]},
];

export default function AgentBuilder() {
  const { id = "new" } = useParams();
  const agent = getAgent(id);
  const isProcess = agent.kind === "process";
  const access = useGroupAccess("agents");
  const { tree: agentBuilderOrgTree } = useOrg();
  // The Quy trình canvas reads its people directory and Năng suất agent list from these globals
  // (Human Review assignees via @ search, Agent node picker with the live version).
  if (isProcess && typeof window !== "undefined") {
    (window as any).__qtPeople = collectMembers(agentBuilderOrgTree).map(m => `${m.name} · ${m.role}`);
    // Nhân sự số chưa có bản live vẫn chọn được vào node Agent, canvas cảnh báo và chạy thử báo lỗi ở bước đó
    (window as any).__qtAgents = AGENTS.filter(a => a.kind !== "process").map(a => { const p = agentPublishStore.get(a.id); return p.placement ? { name: a.name, ver: p.version, live: true } : { name: a.name, ver: "", live: false }; });
    // Tên Quy trình phải khác các Quy trình khác trong Space
    (window as any).__qtNames = AGENTS.filter(a => a.kind === "process" && a.id !== id).map(a => a.name.trim().toLowerCase());
  }

  // Same anti-bypass re-check as AgentsList, scoped to the single Agent being viewed here — a
  // Builder who opens their own Agent (rather than the list) still gets the live roster-overlap
  // check on load, so there's no route through the app that skips it.
  useEffect(() => {
    if (id !== "new") recheckAgentGroupPublish(id, agentBuilderOrgTree);
  }, [id, agentBuilderOrgTree]);
  const [params, setParams] = useSearchParams();
  const VALID_TABS: Tab[] = ["build", "evaluate", "channels", "insights"];
  // ?tab=test (old "Test" tab, now "Evaluate") still lands on the new tab.
  const rawTab = params.get("tab") === "test" ? "evaluate" : params.get("tab");
  const rawSection = params.get("section");
  // Monitor đã bỏ; link cũ (Evaluate → Monitor, Insights → quality) về Tổng quan.
  const isLegacyBuildSection = (rawTab === "build" && rawSection != null && rawSection in LEGACY_BUILD_TO_INSIGHTS)
    || (rawTab === "evaluate" && rawSection === "monitor");

  const tab: Tab = isLegacyBuildSection
    ? "insights"
    : VALID_TABS.includes(rawTab as Tab) ? (rawTab as Tab) : "build";
  const section0 = isLegacyBuildSection
    ? (rawSection === "monitor" ? "performance" : LEGACY_BUILD_TO_INSIGHTS[rawSection!])
    : tab === "insights"
      ? (INSIGHTS_SECTIONS.includes(rawSection ?? "") ? rawSection! : "performance")
      : tab === "evaluate"
      ? (EVAL_SECTIONS.includes(rawSection as EvalSection) ? rawSection! : "test-sets")
      : (BUILD_SECTIONS.includes(rawSection ?? "") ? rawSection! : "instructions");
  const section = isProcess && tab === "build" && !PROCESS_SECTIONS.includes(section0) ? "flow" : section0;

  // A bookmarked/shared ?tab=build&section=history (or any other slug moved to Insights in
  // v2) still renders the right content immediately via the fallback above — this just fixes
  // the address bar to match, via replace so the stale URL doesn't linger in browser history.
  useEffect(() => {
    if (!isLegacyBuildSection) return;
    const next = new URLSearchParams(params);
    next.set("tab", "insights");
    next.set("section", rawSection === "monitor" ? "performance" : LEGACY_BUILD_TO_INSIGHTS[rawSection!]);
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLegacyBuildSection]);

  const navigate = useNavigate();
  const buildModeParam = params.get("buildMode");
  const [buildMode, setBuildMode] = useState<"manual" | "ai">(buildModeParam === "ai" ? "ai" : "manual");
  const welcome = params.get("welcome") === "1";
  const [showWelcome, setShowWelcome] = useState(welcome);
  const [showPublish, setShowPublish] = useState(false);
  // Publish first checks the Instructions for references that no longer resolve (see
  // instructionRefs.ts); the Builder may still publish anyway.
  const [brokenRefs, setBrokenRefs] = useState<BrokenRef[] | null>(null);
  // Agent card (A2A) on but no description - Publish waits until it has one.
  const [cardMissingDesc, setCardMissingDesc] = useState(false);
  // Space resources whose owner revoked this Agent's access - block publishing until detached.
  const revokedAll = useRevokedResources(id ?? "new");
  const revokedCountFor = (sectionId: string) => revokedAll.filter(r =>
    sectionId === "skills" ? r.type === "skill" : sectionId === "knowledge" ? r.type === "knowledge" : sectionId === "guardrails" ? r.type === "guardrail"
    : sectionId === "instructions" ? r.type === "connector" || r.type === "apiTool" : false).length;
  const [processNoTest, setProcessNoTest] = useState(false);
  const requestPublish = (skipTestCheck = false) => {
    const aid = id ?? "new";
    if (isProcess && processReady && processReady.issueCount > 0) {
      setParams({ tab: "build", section: "flow" });
      setProcessCmd({ kind: "issues", t: Date.now() });
      return;
    }
    if (isProcess && !skipTestCheck && processReady && processReady.items[4] && !processReady.items[4].done) { setProcessNoTest(true); return; }
    const revokedNow = listRevokedResources(aid);
    if (revokedNow.length > 0) { toast.error(REVOKED_COPY.publishBlocked(revokedNow)); return; }
    if (agentCardStore.isMissingDescription(aid)) { setCardMissingDesc(true); return; }
    const text = instructionDraftStore.get(aid) ?? (params.get("agentPrompt") || getAgent(aid).instructions);
    const broken = findBrokenRefs(aid, text);
    if (broken.length > 0) setBrokenRefs(broken); else continuePublish();
  };
  // BR-01: the handoff capability is off while some channels still hand off -> warn, don't block.
  const [handoffWarn, setHandoffWarn] = useState<string[] | null>(null);
  const continuePublish = () => {
    const warn = handoffStore.publishWarning(id ?? "new");
    if (warn.length) setHandoffWarn(warn); else setShowPublish(true);
  };
  const [previewView, setPreviewView] = useState<"config" | "chat">("config");
  const [previewCollapsed, setPreviewCollapsed] = useState(false);
  const [publishTick, setPublishTick] = useState(0);
  const [showAgentMenu, setShowAgentMenu] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [imported, setImported] = useState<ImportMeta | undefined>(() => (id ? importMeta(id) : undefined));
  useEffect(() => { setImported(id ? importMeta(id) : undefined); }, [id]);
  // "Gỡ publish" is destructive (users lose the Agent right away) - always confirm first.
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [unpublishReason, setUnpublishReason] = useState("");
  const [unpublishReasonError, setUnpublishReasonError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showShare, setShowShare] = useState(false);
  useAgentShareVersion();
  const canShareAgent = useCanShareAgent(id ?? "new");
  const [triggerTick, setTriggerTick] = useState(0);
  const [connectionTick, setConnectionTick] = useState(0);
  const kind = (() => { void publishTick; void triggerTick; return getAgentKind(id); })();
  const publishState = (() => { void publishTick; return agentPublishStore.get(id); })();
  const published = publishState.placement !== null;
  // An open (pending) Governance request takes over the top-bar status pill — an agent
  // mid-review isn't meaningfully "Draft" nor is it "Live" yet.
  const openGovRequest = (() => { void publishTick; return governanceStore.getOpenRequestForResource("agent", id); })();
  // Latest request was rejected (and nothing newer sent) → red pill + reason banner for the Builder.
  const [rejectBannerTick, setRejectBannerTick] = useState(0);
  const rejectedGovRequest = (() => {
    void publishTick;
    const latest = governanceStore.latestForResource("agent", id);
    return !openGovRequest && latest?.status === "rejected" ? latest : undefined;
  })();
  const showRejectBanner = (() => { void rejectBannerTick; return !!rejectedGovRequest && !governanceStore.isRejectionDismissed(rejectedGovRequest.id); })();

  useEffect(() => { setShowWelcome(welcome); }, [welcome]);
  const dismissWelcome = () => {
    setShowWelcome(false);
    updateUser({ welcomeSeen: true });
    const p = new URLSearchParams(params);
    p.delete("welcome");
    setParams(p, { replace: true });
  };

  const setTab = (t: Tab) => setParams({ tab: t, section: t === "insights" ? "performance" : t === "evaluate" ? "test-sets" : "instructions" });
  // Insights giữ khoảng thời gian đang chọn khi chuyển giữa các mục.
  const setSection = (s: string) => setParams(tab === "insights"
    ? { tab, section: s, ...Object.fromEntries(["range", "from", "to"].filter(k => params.get(k)).map(k => [k, params.get(k)!])) }
    : { tab, section: s });

  const nav = isProcess ? processNav : developNav.filter((it: any) => !it.hidden);
  // Quy trình canvas state reported up by ProcessCanvas: the "Sẵn sàng publish" checklist, the
  // issue count (blocks publish) and a command channel back down (open issues / open Test run).
  const [processReady, setProcessReady] = useState<{ items: { label: string; done: boolean; failed?: boolean }[]; pick: (() => void)[]; issueCount: number; stepCount: number } | null>(null);
  const [processCmd, setProcessCmd] = useState<{ kind: "issues" | "run" | "details" | "explain" | "refine" | "hide"; t: number } | null>(null);
  const processGraph = useMemo(() => (isProcess ? processStore.getGraph(id) : null), [isProcess, id]);
  const processUsages: { id: string; name: string }[] = []; // Workforce đã bỏ: Quy trình không còn nằm trong Workforce nào
  const currentSectionLabel =
    developNav.find((i: any) => i.id === section)?.label ?? section;

  // A role whose Agents View Scope is "Own & Shared" (or that has no View permission at all)
  // can't reach an agent it doesn't own and wasn't shared with just by typing its URL — only
  // applies to a real, existing agent; "/agents/new" is governed by "agents.create" instead,
  // which has no Scope dimension.
  const existingAgent = id !== "new" ? AGENTS.find(a => a.id === id) : undefined;
  // Space Admin / in-scope Unit Admin may take any live Nhân sự số down (incl. direct publishes),
  // with a reason the Builder sees. They open it read-only when they have no other access.
  const canAdminUnpublish = useCanAdminUnpublish(existingAgent?.id);
  const adminActor = !!existingAgent && canAdminUnpublish && existingAgent.ownerId !== access.userId;
  const ownerName = (existingAgent?.ownerId && memberById(existingAgent.ownerId)?.name) || "Chủ sở hữu";
  const canAccessAgent = !existingAgent || access.canSeeAll || isOwnedOrShared(existingAgent, access.userId) || (adminActor && published);
  // Level on this Agent: "Chỉnh sửa" (picked by hand or via Role) can edit and publish even when
  // the Role alone couldn't; "Chỉ xem" reads it, runs Evaluate and exports history.
  // People added to the Agent get exactly the permissions set in Cấp quyền (Theo Vai trò or Tuỳ
  // chỉnh, may go beyond the Role); the owner keeps going by their Role.
  const accessLevel = useAgentAccessLevel(id ?? "new");
  const agentPerms = useAgentPerms(id ?? "new");
  const sharedPerms = agentPerms && !agentPerms.owner ? agentPerms.perms : null;
  const canPublishAgent = canAccessAgent && (sharedPerms ? sharedPerms.has("publish") : access.canAct("publish", existingAgent ? isOwnedOrShared(existingAgent, access.userId) : true));
  const viewOnly = !!existingAgent && canAccessAgent && (sharedPerms ? !sharedPerms.has("build")
    : accessLevel === null && !access.canAct("manage", isOwnedOrShared(existingAgent, access.userId)));
  // A Quy trình canvas handles view-only itself (pan, open a step to read it, nothing editable).
  useTestStore();
  // Creating testcases (AI / Nhập tay / Upload) takes the whole content area - no left nav.
  const testCreating = tab === "evaluate" && section === "test-sets" && (params.get("view") === "new" || (!!params.get("item") && ["ai", "manual", "upload", "refine"].includes(params.get("view") ?? "")));
  const testRunPending = tab === "evaluate" ? testSuiteStore.pendingCount(id ?? "new") : 0;
  const lockContent = viewOnly && tab !== "insights" && !(isProcess && tab === "build" && section === "flow");
  /** In Evaluate, a view-only person may still run tests and read results - those controls carry
   * data-viewonly-allow. */
  const isAllowed = (t: EventTarget | null) =>
    (tab === "evaluate" && !!(t as HTMLElement | null)?.closest?.("[data-viewonly-allow]"))
    // Someone who lost edit rights can still open their own Refine với AI history (read-only).
    || !!(t as HTMLElement | null)?.closest?.("[data-refine-history]");
  // Refine với AI: editors chat; a view-only person sees it only if they have history of their
  // own (e.g. their edit right was taken away), and then only to read it (22/10).
  const refineReadOnly = viewOnly;
  const refineBuilding = useRefineRunning(id ?? "new");
  const refineAvailable = !refineReadOnly || refineChatStore.hasForAgent(id ?? "new");
  // "View agent history" gates Insights → History (the conversation list and its Trace) on top
  // of just being able to open the Agent — e.g. Viewer can open an Agent shared with them
  // without seeing that Agent's conversation history, since Viewer has no "agents.history" by
  // default. A new, unsaved agent ("new") has no conversations yet, so this never applies there.
  // Added to the Agent (Chỉ xem or Chỉnh sửa) always includes its conversation history.
  // TOVA-7749: Export cần quyền "Export Nhân sự số" (agents.transfer) trong phạm vi của vai trò.
  const canTransfer = !!existingAgent && canAccessAgent && access.canAct("transfer", isOwnedOrShared(existingAgent, access.userId));
  const canDeleteAgent = !!existingAgent && canAccessAgent && (sharedPerms ? sharedPerms.has("delete") : access.canAct("delete", isOwnedOrShared(existingAgent, access.userId)));
  const canSeeHistory = canAccessAgent && (!existingAgent || (sharedPerms ? sharedPerms.has("history") : access.canAct("history", isOwnedOrShared(existingAgent, access.userId))));

  // A deep link straight to ?tab=insights&section=history (bookmarked, shared, or just an old
  // tab) for someone without "View agent history" on this Agent must not leave the pane blank —
  // send them to Performance instead, same as any other unknown/disallowed section falls back.
  useEffect(() => {
    if (tab !== "insights" || section !== "history" || canSeeHistory) return;
    setParams({ tab: "insights", section: "performance" }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, section, canSeeHistory]);

  if (existingAgent && !canAccessAgent) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="h-14 border-b border-border bg-background flex items-center px-3 gap-3 shrink-0">
          <button onClick={() => navigate(isProcess ? "/workflows" : "/agents")} className="h-8 w-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0">
            <HugeiconsIcon icon={ChevronLeftIcon} size={16} />
          </button>
          <Link to={isProcess ? "/workflows" : "/agents"} className="text-sm text-muted-foreground hover:text-foreground transition-base">{isProcess ? "Co-run" : "Nhân sự số"}</Link>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm text-muted-foreground max-w-md mb-4">Bạn không có quyền trên Nhân sự số này. Liên hệ chủ sở hữu Nhân sự số để được cấp quyền.</p>
          <Link to={isProcess ? "/workflows" : "/agents"} className="h-9 px-4 rounded-lg border border-border bg-surface hover:bg-surface-muted text-sm font-medium transition-base flex items-center">
            Về danh sách Nhân sự số
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Top bar */}
      <div className="h-14 border-b border-border bg-background flex items-center px-3 gap-3 shrink-0">
        <button onClick={() => navigate(isProcess ? "/workflows" : "/agents")} className="h-8 w-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0">
          <HugeiconsIcon icon={ChevronLeftIcon} size={16} />
        </button>
        <Link to={isProcess ? "/workflows" : "/agents"} className={`hidden ${isProcess ? "2xl:inline" : "lg:inline"} text-sm text-muted-foreground hover:text-foreground transition-base shrink-0`}>{isProcess ? "Co-run" : "Nhân sự số"}</Link>
        <span aria-hidden className={`hidden ${isProcess ? "2xl:inline" : "lg:inline"} h-5 w-px bg-border shrink-0`} />
        {/* Name keeps a minimum width so it never gets squeezed out by the tabs/status on narrow screens (G12). */}
        <div className={`flex items-center gap-2 ${isProcess ? "min-w-[180px]" : "min-w-[140px]"} max-w-[260px] shrink`}>
          <div className="w-7 h-7 rounded-md bg-surface-muted border border-border flex items-center justify-center text-base shrink-0">{agent.emoji}</div>
          {isProcess ? (
            <button onClick={() => { setParams({ tab: "build", section: "flow" }); setTimeout(() => setProcessCmd({ kind: "details", t: Date.now() }), 0); }}
              title="Đổi tên, mô tả Quy trình" className="group min-w-0 flex items-center gap-1.5 font-semibold text-sm text-left rounded px-1 -mx-1 hover:bg-surface-muted"><span className="truncate">{agent.name}</span><HugeiconsIcon icon={PencilEdit01Icon} size={13} className="shrink-0 text-muted-foreground group-hover:text-foreground" /></button>
          ) : <span className="font-semibold text-sm truncate">{agent.name}</span>}
          {viewOnly && (
            <span title="Bạn có quyền Chỉ xem trên Nhân sự số này." className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-muted text-muted-foreground border border-border shrink-0">
              <HugeiconsIcon icon={EyeIcon} size={11} /> Chỉ xem
            </span>
          )}
          {isProcess && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
              <HugeiconsIcon icon={FlowCircleIcon} size={10} /> <span className="hidden 2xl:inline">Quy trình</span>
            </span>
          )}
          {false && !isProcess && kind === "automation" && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
              <HugeiconsIcon icon={BoltIcon} size={10} /> Automation
            </span>
          )}
        </div>

        {/* Center tabs */}
        <div className="flex-1 flex items-center justify-center self-stretch">
          <div className="flex items-stretch gap-1 h-full">
            {(isProcess ? [
              { id: "flow",       label: "Quy trình",  Icon: FlowCircleIcon },
              { id: "evaluate",   label: "Kiểm thử",   Icon: FlaskConicalIcon },
              { id: "channels",   label: "Kênh triển khai",   Icon: GridViewIcon },
              { id: "insights",   label: "Phân tích",   Icon: Analytics01Icon },
            ] : [
              { id: "build",    label: "Dựng nhân sự số", Icon: PencilEdit01Icon },
              { id: "evaluate", label: "Kiểm thử", Icon: FlaskConicalIcon },
              { id: "channels", label: "Kênh triển khai", Icon: GridViewIcon },
              { id: "insights", label: "Phân tích", Icon: Analytics01Icon },
            ]).map(({ id, label, Icon }) => {
              const on = id === "flow" || id === "guardrails" ? tab === "build" && section === id : tab === id;
              return (
              <button key={id} onClick={() => (id === "flow" || id === "guardrails" ? setParams({ tab: "build", section: id }) : setTab(id as Tab))} title={label} aria-label={label}
                aria-current={on ? "page" : undefined}
                className={`px-3 gap-2 text-sm font-medium flex items-center whitespace-nowrap shrink-0 transition-base border-b-2 -mb-px ${
                  on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}>
                <HugeiconsIcon icon={Icon} size={16} strokeWidth={1.5} className="shrink-0" /> <span className="hidden xl:inline">{label}</span>
              </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <AgentStatusCluster
            agentId={id}
            publishState={publishState}
            isAutomation={kind === "automation"}
            pending={openGovRequest}
            rejected={rejectedGovRequest}
            rejectBannerVisible={showRejectBanner}
            onChanged={() => setPublishTick(t => t + 1)}
            onOpenVersions={() => setParams({ tab: "build", section: "versions" })}
            onOpenVersion={v => setParams({ tab: "build", section: "versions", v })}
            onPublish={() => canPublishAgent && requestPublish()}
            onShowRejectBanner={() => { if (rejectedGovRequest) { governanceStore.restoreRejection(rejectedGovRequest.id); setRejectBannerTick(t => t + 1); } }}
          />
          {isProcess && (
            <button
              onClick={() => { setParams({ tab: "build", section: "flow" }); setTimeout(() => setProcessCmd({ kind: "explain", t: Date.now() }), 0); }}
              title="Kể lại từng bước của Quy trình bằng lời, ai cũng đọc được"
              className="h-8 px-3 rounded-md border border-border bg-background hover:bg-muted text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-base"
            >
              <HugeiconsIcon icon={BookOpen01Icon} size={14} /> <span className="hidden xl:inline">Diễn giải luồng</span>
            </button>
          )}
          {!isProcess && id && id !== "new" && <ContactButton agentId={id} />}
          {canShareAgent && (
            <button
              onClick={() => setShowShare(true)}
              className="h-8 px-3 rounded-md border border-border bg-background hover:bg-muted text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-base"
            >
              <HugeiconsIcon icon={UserCheck01Icon} size={14} /> Cấp quyền
            </button>
          )}
          {refineBuilding && <span role="status" className="text-xs text-muted-foreground whitespace-nowrap shrink-0">Đang dựng...</span>}
          {!viewOnly && <button
            onClick={() => canPublishAgent && requestPublish()}
            disabled={!canPublishAgent || revokedAll.length > 0}
            title={!canPublishAgent ? "Bạn không có quyền publish Nhân sự số này." : revokedAll.length > 0 ? REVOKED_COPY.publishBlocked(revokedAll) : undefined}
            className="btn-primary !h-8 !px-3 !rounded-md disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <HugeiconsIcon icon={Rocket01Icon} size={16} strokeWidth={1.5} /> Publish
          </button>}
          {(!viewOnly || adminActor || isProcess) && <div className="relative">
            <button
              onClick={() => setShowAgentMenu(o => !o)}
              aria-label="Thao tác khác" aria-haspopup="menu" aria-expanded={showAgentMenu}
              className="h-8 w-8 rounded-md border border-border bg-background hover:bg-muted flex items-center justify-center text-foreground transition-base"
            >
              <HugeiconsIcon icon={MoreHorizontalIcon} size={16} />
            </button>
            {showAgentMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowAgentMenu(false)} />
                <div className="absolute right-0 top-full mt-1 z-20 w-44 rounded-lg border border-border bg-white shadow-elev py-1">
                  {isProcess && <>
                    <button onClick={() => { setShowAgentMenu(false); setParams({ tab: "build", section: "versions" }); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-surface-muted">Phiên bản</button>
                    <div className="my-1 h-px bg-border" />
                  </>}
                  <button
                    disabled={!published || !(canPublishAgent || adminActor)}
                    title={!(canPublishAgent || adminActor) ? "Bạn không có quyền publish Nhân sự số này." : !published ? "Nhân sự số chưa publish." : undefined}
                    onClick={() => {
                      setShowAgentMenu(false);
                      setUnpublishReason(""); setUnpublishReasonError(false);
                      setConfirmUnpublish(true);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-surface-muted disabled:text-muted-foreground/50 disabled:cursor-not-allowed"
                  >
                    Gỡ publish
                  </button>
                  {!viewOnly && id && id !== "new" && <button
                    disabled={!canTransfer}
                    title={!canTransfer ? "Bạn cần quyền Export Nhân sự số." : undefined}
                    onClick={() => { setShowAgentMenu(false); setShowExport(true); }}
                    className="w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-surface-muted disabled:text-muted-foreground/50 disabled:cursor-not-allowed"
                  >
                    Export ra file
                  </button>}
                  {!viewOnly && <div className="my-1 h-px bg-border" />}
                  {!viewOnly && <button
                    disabled={!canDeleteAgent}
                    title={!canDeleteAgent ? "Bạn không có quyền xóa Nhân sự số này." : undefined}
                    onClick={() => { setShowAgentMenu(false); setConfirmDelete(true); }}
                    className="w-full text-left px-3 py-1.5 text-xs text-destructive hover:bg-surface-muted disabled:text-muted-foreground/50 disabled:cursor-not-allowed"
                  >
                    {isProcess ? "Xoá Quy trình" : "Xóa Nhân sự số"}
                  </button>}
                </div>
              </>
            )}
          </div>}
        </div>
      </div>
      {showShare && <ShareAgentModal agentId={id ?? "new"} open onClose={() => setShowShare(false)} />}
      {id && id !== "new" && <ExportAgentDialog agentId={id} open={showExport} onOpenChange={setShowExport} />}
      {id && imported && (
        <div role="status" className="mx-4 mt-3 flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
          <HugeiconsIcon icon={InformationCircleIcon} size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-primary" />
          <div className="flex-1 min-w-0">
            <div className="font-medium">{isProcess ? "Co-run" : "Nhân sự số"} được import từ {imported.fileName}{imported.sourceSpace ? ` (Space ${imported.sourceSpace})` : ""}</div>
            <div className="text-muted-foreground">
              {isProcess ? "Kiểm tra người duyệt và connector ở từng bước, chạy thử rồi publish."
                : "Kết nối lại connector và gắn lại Knowledge nếu cần, chạy thử rồi publish."}
            </div>
          </div>
          <button type="button" aria-label="Ẩn thông báo" onClick={() => { dismissImportBanner(id); setImported(undefined); }}
            className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted">
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}
      <AlertDialog open={processNoTest} onOpenChange={setProcessNoTest}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Quy trình chưa được chạy thử</AlertDialogTitle>
            <AlertDialogDescription>Chạy thử một lần để chắc các bước nối và trả kết quả đúng trước khi người khác dùng. Bạn vẫn có thể publish ngay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setParams({ tab: "build", section: "flow" }); setTimeout(() => setProcessCmd({ kind: "run", t: Date.now() }), 0); }}>Chạy thử trước</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setProcessNoTest(false); requestPublish(true); }}>Vẫn publish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmUnpublish} onOpenChange={setConfirmUnpublish}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ publish "{agent.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {adminActor
                ? <>Người dùng trong Workspace sẽ không dùng được Nhân sự số này nữa (đang live {publishState.version}) và Nhân sự số chuyển sang Đã gỡ. {ownerName} và những người đang build Nhân sự số sẽ nhận thông báo kèm lý do.</>
                : <>Người dùng trong Workspace sẽ không dùng được Nhân sự số này nữa (đang live {publishState.version}) và Nhân sự số chuyển sang Đã gỡ. Muốn dùng lại, bạn publish lại hoặc khôi phục một bản đã được duyệt trong Phiên bản.</>}
              {publishState.channels.length > 0 && <> Kênh ngoài vẫn chạy {publishState.channelVersion} - Tắt từng kênh ở tab Channels nếu cần.</>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {adminActor && (
            <div>
              <label htmlFor="admin-unpublish-reason" className="block text-sm font-medium mb-1.5">Lý do gỡ publish <span className="text-destructive">*</span></label>
              <textarea
                id="admin-unpublish-reason"
                rows={3}
                autoFocus
                maxLength={500}
                value={unpublishReason}
                onChange={e => { setUnpublishReason(e.target.value); if (e.target.value.trim()) setUnpublishReasonError(false); }}
                aria-invalid={unpublishReasonError}
                aria-describedby="admin-unpublish-help"
                placeholder="Ví dụ: Nhân sự số trả lời sai chính sách mới, tạm dừng để sửa."
                className={`w-full px-3 py-2.5 rounded-lg border bg-white text-sm outline-none focus:ring-2 transition-base resize-none ${unpublishReasonError ? "border-destructive focus:border-destructive focus:ring-destructive/20" : "border-border focus:border-primary focus:ring-primary/20"}`}
              />
              <div id="admin-unpublish-help" className="flex items-start justify-between gap-3 mt-1">
                <p className={`text-xs ${unpublishReasonError ? "text-destructive" : "text-muted-foreground"}`}>
                  {unpublishReasonError ? "Nhập lý do để người build biết vì sao Nhân sự số bị gỡ." : "Người build sẽ thấy lý do này."}
                </p>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">{unpublishReason.length}/500</span>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={e => {
                if (adminActor) {
                  const reason = unpublishReason.trim();
                  if (!reason) { e.preventDefault(); setUnpublishReasonError(true); return; }
                  const me = currentPersona();
                  agentPublishStore.unpublish(id, { byId: me.id, byName: me.name, reason });
                  notificationStore.push({
                    kind: "agent_admin_unpublished", actorId: me.id, actorName: me.name,
                    recipients: [existingAgent!.ownerId, ...(existingAgent!.sharedWith ?? [])].filter((x): x is string => !!x),
                    title: `${me.name} đã gỡ publish Nhân sự số ${agent.name}`,
                    segments: [[me.name, true], [" đã gỡ publish Nhân sự số "], [agent.name, true]],
                    note: reason, href: `/agents/${id}`, resourceId: id,
                  });
                } else {
                  agentPublishStore.unpublish(id);
                }
                setPublishTick(t => t + 1);
                setConfirmUnpublish(false);
                toast.success(`Đã gỡ publish "${agent.name}". Người dùng không còn dùng được Nhân sự số này.`);
              }}
            >
              Gỡ publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{processUsages.length ? `Chưa xoá được "${agent.name}"` : `Xóa "${agent.name}"?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {processUsages.length ? (
                <>Quy trình này đang là một bước trong {processUsages.length} Workforce. Gỡ Quy trình khỏi các Workforce dưới đây rồi xoá lại:
                  <span className="block mt-2 space-y-1">{processUsages.map(u => <a key={u.id} href={`/workforce/${u.id}`} className="block text-primary hover:underline">{u.name}</a>)}</span>
                </>
              ) : isProcess
                ? (published ? "Quy trình không nhận hồ sơ mới nữa (lệnh /, lịch Định kỳ hay webhook). Hồ sơ đang chạy dở vẫn chạy tiếp đến khi xong và vẫn quản lý được như thường, nhưng builder không còn thấy Quy trình này. Bản vẽ và phiên bản bị xoá hẳn, không khôi phục được." : "Bản vẽ, phiên bản và quyền đã cấp của Quy trình bị xoá hẳn, không khôi phục được.")
                : published
                ? "Nhân sự số đang live sẽ dừng phục vụ người dùng ngay. Cấu hình, phiên bản, quyền đã cấp và lịch sử chat Refine với AI của mọi người sẽ bị xóa hẳn, không khôi phục được."
                : "Cấu hình, phiên bản, quyền đã cấp và lịch sử chat Refine với AI của mọi người sẽ bị xóa hẳn, không khôi phục được."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{processUsages.length ? "Đóng" : "Hủy bỏ"}</AlertDialogCancel>
            {processUsages.length === 0 && <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const name = agent.name;
                if (published) agentPublishStore.unpublish(id);
                deleteAgent(id);
                refineChatStore.removeAgent(id);
                setConfirmDelete(false);
                toast.success(`Đã xóa "${name}".`);
                navigate(isProcess ? "/workflows" : "/agents");
              }}
            >
              {isProcess ? "Xoá Quy trình" : "Xóa Nhân sự số"}
            </AlertDialogAction>}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RefChipTooltip />

      <AgentCardMissingDialog
        open={cardMissingDesc}
        onClose={() => setCardMissingDesc(false)}
        onWrite={() => {
          setCardMissingDesc(false);
          setParams({ tab: "build", section: "advanced", atab: "agent-card" });
          agentCardStore.requestFocus(id ?? "new");
        }}
      />


      <AlertDialog open={!!handoffWarn} onOpenChange={o => { if (!o) setHandoffWarn(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Năng lực "Chuyển cho nhân viên" đang tắt</AlertDialogTitle>
            <AlertDialogDescription>
              {handoffWarn?.join(", ")} vẫn đang bật chuyển cho nhân viên ở Kênh triển khai, nhưng năng lực đã tắt ở Dựng agent nên hội thoại sẽ không được chuyển.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setHandoffWarn(null); setParams({ tab: "build", section: "advanced", atab: "capabilities" }); }}>Mở Năng lực</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setHandoffWarn(null); setShowPublish(true); }}>Vẫn publish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {brokenRefs && (
        <BrokenRefsDialog
          agentId={id ?? "new"}
          broken={brokenRefs}
          onCancel={() => setBrokenRefs(null)}
          onPublishAnyway={() => { setBrokenRefs(null); continuePublish(); }}
          onView={() => {
            setBrokenRefs(null);
            setParams({ tab: "build", section: "instructions" });
            window.setTimeout(() => {
              document.querySelector('[data-ref-error="true"]')?.scrollIntoView({ block: "center", behavior: "smooth" });
            }, 250);
          }}
        />
      )}

      {showPublish && (
        <PublishModal
          agentId={id}
          agentName={agent.name}
          onClose={() => setShowPublish(false)}
          onPublished={() => setPublishTick(t => t + 1)}
          onManageChannels={() => { setShowPublish(false); setTab("channels"); }}
          onManageTriggers={() => { setShowPublish(false); setParams({ tab: "build", section: "triggers" }); }}
        />
      )}

      {/* Rejection banner — the Builder's side of a rejected publish request: why, by whom, and
          the way forward. Hidden with "Ẩn" (per session); clicking the red pill brings it back;
          disappears on its own once a newer request is sent. */}
      {/* Builder's side of an Admin "Gỡ publish": who, when, why - and the way back. Gone once
          the Nhân sự số is published again. */}
      {!published && publishState.removedByAdmin && (
        <div className="px-4 pt-3 shrink-0">
          <div role="status" className="rounded-xl border border-destructive/20 bg-white shadow-soft flex items-start gap-3 pl-3 pr-2 py-2.5 border-l-[3px] border-l-destructive">
            <span className="w-8 h-8 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <HugeiconsIcon icon={Alert01Icon} size={16} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Nhân sự số đã bị gỡ publish
                <span className="font-normal text-muted-foreground"> · {publishState.removedByAdmin.byName} gỡ lúc {formatGovDateTime(publishState.removedByAdmin.at)}</span>
              </p>
              <p className="text-sm text-foreground/80 mt-0.5 leading-relaxed line-clamp-2" title={publishState.removedByAdmin.reason}>“{publishState.removedByAdmin.reason}”</p>
            </div>
            {canPublishAgent && (
              <button
                onClick={() => requestPublish()}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium transition-colors self-center shrink-0"
              >
                Sửa &amp; publish lại
              </button>
            )}
          </div>
        </div>
      )}

      {rejectedGovRequest && showRejectBanner && (
        <div className="px-4 pt-3 shrink-0">
          <div role="status" className="rounded-xl border border-destructive/20 bg-white shadow-soft flex items-start gap-3 pl-3 pr-2 py-2.5 border-l-[3px] border-l-destructive">
            <span className="w-8 h-8 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <HugeiconsIcon icon={Alert01Icon} size={16} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Bản <span className="font-mono">{rejectedGovRequest.version}</span> chưa được duyệt
                <span className="font-normal text-muted-foreground"> · {rejectedGovRequest.reviewerName ?? "Admin"} góp ý lúc {formatGovDateTime(rejectedGovRequest.updatedAt)}</span>
              </p>
              {rejectedGovRequest.reviewNote && (
                <p className="text-sm text-foreground/80 mt-0.5 leading-relaxed line-clamp-2" title={rejectedGovRequest.reviewNote}>“{rejectedGovRequest.reviewNote}”</p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0 self-center">
              <button
                onClick={() => rejectedGovRequest.version && setParams({ tab: "build", section: "versions", v: rejectedGovRequest.version })}
                className="h-8 px-3 rounded-lg text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
              >
                Xem chi tiết
              </button>
              <button
                onClick={() => canPublishAgent && requestPublish()}
                disabled={!canPublishAgent}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium transition-colors disabled:opacity-40"
              >
                Sửa &amp; gửi lại
              </button>
              <button
                onClick={() => { governanceStore.dismissRejection(rejectedGovRequest.id); setRejectBannerTick(t => t + 1); }}
                aria-label="Ẩn thông báo"
                title="Ẩn thông báo"
                className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-surface-muted flex items-center justify-center transition-colors"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Welcome banner (first-time onboarding success) */}
      {showWelcome && (
        <div className="border-b border-primary/20 bg-primary-soft px-4 py-3 flex items-center gap-3 animate-fade-up shrink-0">
          <div className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center text-primary-foreground shrink-0">
            <HugeiconsIcon icon={SparklesIcon} size={14} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground">🎉 Nhân sự số đầu tiên của bạn đã sẵn sàng</div>
            <div className="text-xs text-muted-foreground truncate">
              Try chatting on the right, or tweak knowledge & tools below.
            </div>
          </div>
          <button onClick={dismissWelcome} className="btn-secondary h-8 px-3 text-xs">Got it</button>
          <button onClick={dismissWelcome} className="btn-primary h-8 px-3 text-xs">
            <HugeiconsIcon icon={PlayCircleIcon} size={12} /> Test now
          </button>
          <button onClick={dismissWelcome} className="h-8 w-8 rounded-lg hover:bg-surface flex items-center justify-center text-muted-foreground" aria-label="Dismiss">
            <HugeiconsIcon icon={Cancel01Icon} size={14} />
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left sidebar */}
        <aside
          className="border-r border-border overflow-hidden shrink-0 flex flex-col h-full"
          style={{
            background:"hsl(var(--card))",
            width: (((isProcess ? false : buildMode === "manual") && tab === "build") || tab === "insights" || (tab === "evaluate" && !testCreating)) ? "288px" : "0px",
            opacity: (((isProcess ? false : buildMode === "manual") && tab === "build") || tab === "insights" || (tab === "evaluate" && !testCreating)) ? 1 : 0,
            transition: "width 320ms cubic-bezier(0.4,0,0.2,1), opacity 280ms ease",
            minWidth: 0,
          }}
        >
          {/* Nav items — this region scrolls if it doesn't fit, so "Ready to publish" below
              stays fully visible and pinned to the bottom, same layout as the External Agent
              detail sidebar's Setup checklist. */}
          <nav className="flex-1 min-h-0 overflow-y-auto px-2 pt-2 pb-1 flex flex-col" style={{ gap: "4px" }}>
            {tab === "build" && nav.map((it: any) => (
              <button
                key={it.id}
                onClick={() => !it.comingSoon && setSection(it.id)}
                disabled={it.comingSoon}
                style={{ height: "36px", fontSize: "14px" }}
                className={`w-full flex items-center rounded-lg px-2.5 font-medium transition-base shrink-0 ${
                  section === it.id && !it.comingSoon
                    ? "bg-primary-soft text-primary-strong"
                    : it.comingSoon
                    ? "text-muted-foreground cursor-default opacity-60"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <HugeiconsIcon icon={it.icon} size={18} strokeWidth={1.5} className="shrink-0" />
                <span className="flex-1 text-left truncate ml-2.5">{it.label}</span>
                {it.soon && <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-border text-muted-foreground shrink-0 whitespace-nowrap">Sắp có</span>}
                <RevokedDot count={revokedCountFor(it.id)} />
                {it.isNew && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))] font-medium shrink-0">Mới</span>}
                {it.comingSoon && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface border border-border text-muted-foreground shrink-0 whitespace-nowrap">Coming soon</span>
                )}
              </button>
            ))}
            {tab === "evaluate" && (isProcess ? EVAL_SUBTABS.filter(s => s.id === "test-sets").map(s => ({ ...s, label: "Test case" })) : EVAL_SUBTABS).map(s => (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                title={s.desc}
                aria-current={evalNavOf(section as EvalSection) === s.id ? "page" : undefined}
                style={{ height: "36px", fontSize: "14px" }}
                className={`w-full flex items-center rounded-lg px-2.5 font-medium transition-base shrink-0 ${
                  evalNavOf(section as EvalSection) === s.id ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <HugeiconsIcon icon={EVAL_ICONS[s.id]} size={18} className="shrink-0" />
                <span className="flex-1 text-left truncate ml-2.5">{s.label}</span>
                {s.id === "runs" && testRunPending > 0 && (
                  <span className="ml-1.5 min-w-5 rounded-full bg-warning/15 px-1.5 text-center text-[11px] font-semibold tabular-nums text-warning" title={`${testRunPending} lần chạy chờ xác nhận`}>{testRunPending}</span>
                )}
              </button>
            ))}
            {tab === "insights" && INSIGHTS_SUBTABS.filter(s => (s.id !== "history" || canSeeHistory) && (!isProcess || ["performance", "cost", "history"].includes(s.id))).map(s => isProcess && s.id === "history" ? { ...s, label: "Hồ sơ" } : s).map(s => (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                style={{ height: "36px", fontSize: "14px" }}
                className={`w-full flex items-center rounded-lg px-2.5 font-medium transition-base shrink-0 ${
                  section === s.id ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <HugeiconsIcon icon={s.icon} size={18} className="shrink-0" />
                <span className="flex-1 text-left truncate ml-2.5">{s.label}</span>
                {(s as any).isNew && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[hsl(var(--success-soft))] text-[hsl(var(--success-strong))] font-medium shrink-0">Mới</span>}
              </button>
            ))}
          </nav>

          {/* Collapse — Build-tab only, pinned at the bottom of the nav. */}
          {tab === "build" && !isProcess && (
            <BuildChecklist items={[
              { label: "Đã có Instructions", done: !!(instructionDraftStore.get(id ?? "new") ?? agent.instructions) },
              { label: "Đã chọn model", done: true },
              { label: "Đã gắn công cụ", done: agentConnectorStore.list(id ?? "new").length > 0 },
              { label: "Đã gắn kỹ năng", done: agentSkillStore.list(id ?? "new").length + agentSkillStore.listAttachedConsoleSkillIds(id ?? "new").length > 0 },
              { label: "Đã thêm tri thức", done: knowledgeStore.listAttachedConsoleKbIds(id ?? "new").length > 0 },
              { label: "Đã cấu hình guardrails", done: agentGuardrailStore.list(id ?? "new").length > 0 },
              { label: "Đã chạy thử", done: previewView === "chat" },
            ]} />
          )}
          {tab === "build" && (
          <div className="shrink-0 px-2 py-2 border-t border-border">
            {!viewOnly && <button
              onClick={() => setBuildMode("ai")}
              className="w-full h-8 rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground text-[13px] flex items-center gap-2.5 px-2.5 transition-base"
            >
              <HugeiconsIcon icon={ArrowLeftDoubleIcon} size={16} strokeWidth={1.5} /> Thu gọn thanh điều hướng
            </button>}
          </div>
          )}
        </aside>

        {/* AI chat sidebar — slides in from left */}
        <div
          style={{
            width: buildMode === "ai" && !isProcess && refineAvailable ? "476px" : "0px",
            opacity: buildMode === "ai" && !isProcess && refineAvailable ? 1 : 0,
            overflow: "hidden",
            flexShrink: 0,
            transition: "width 320ms cubic-bezier(0.4,0,0.2,1), opacity 280ms ease",
            minWidth: 0,
            height: "100%",
          }}
        >
          <AiBuildSidebar
            agentId={id ?? "new"}
            readOnly={refineReadOnly}
            publishTick={publishTick}
            onClose={() => setBuildMode("manual")}
            contextLabel={currentSectionLabel}
            sections={nav.flatMap((g: any) => g.items ?? [g])}
            currentSection={section}
            onSectionChange={setSection}
            seedPrompt={params.get("agentPrompt") || ""}
          />
        </div>

        {/* Content + Preview — locked for a view-only member (Insights stays browsable). */}
        <div
          className={`flex-1 flex overflow-hidden ${lockContent ? "agent-view-only" : ""}`}
          title={lockContent ? "Bạn chỉ xem được Nhân sự số này." : undefined}
          onClickCapture={e => { if (lockContent && !isAllowed(e.target)) { e.preventDefault(); e.stopPropagation(); } }}
          onPointerDownCapture={e => { if (lockContent && !isAllowed(e.target)) { e.preventDefault(); e.stopPropagation(); } }}
          onMouseDownCapture={e => { if (lockContent && !isAllowed(e.target)) { e.preventDefault(); e.stopPropagation(); } }}
          onKeyDownCapture={e => {
            // Tab and scrolling keys still move around the page; anything that would act is dropped.
            if (!lockContent || isAllowed(e.target)) return;
            const passThrough = ["Tab", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Shift"];
            if (!passThrough.includes(e.key)) { e.preventDefault(); e.stopPropagation(); }
          }}
          onBeforeInputCapture={e => { if (lockContent && !isAllowed(e.target)) e.preventDefault(); }}
          onPasteCapture={e => { if (lockContent) e.preventDefault(); }}
          onDropCapture={e => { if (lockContent) e.preventDefault(); }}
        >
          <div className="flex-1 flex flex-col overflow-hidden">

            {isProcess && tab === "build" && section === "flow" && (
              <div className="flex-1 min-h-0 flex relative">
                <ProcessCanvas
                  key={id}
                  draft={agent.processId || null}
                  name={agent.name}
                  initial={processGraph}
                  prompt={!processGraph && params.get("fromAi") === "1" ? agent.instructions : ""}
                  readOnly={viewOnly}
                  pendingVersion={openGovRequest ? (openGovRequest as any).version ?? "v1" : null}
                  command={processCmd}
                  onReady={setProcessReady}
                  onSave={(g: any) => { processStore.saveGraph(id, g); if (g.name !== agent.name || g.desc !== agent.desc) { processStore.rename(id, g.name, g.desc); setPublishTick(t => t + 1); } }}
                  onBack={() => navigate(isProcess ? "/workflows" : "/agents")}
                  onNav={(sec: string) => setParams({ tab: "build", section: sec })}
                />
              </div>
            )}
            <div className={`flex-1 overflow-y-auto bg-background ${isProcess && tab === "build" && section === "flow" ? "hidden" : ""}`}>
              {tab === "build" && section === "instructions" && <GeneralTab key={id ?? "new"} agentId={id ?? "new"} onRefineWithAI={refineAvailable ? () => setBuildMode(m => (m === "ai" ? "manual" : "ai")) : undefined} refineOpen={buildMode === "ai"} onChatToTest={() => { setBuildMode("manual"); setPreviewView("chat"); }} previewCollapsed={previewCollapsed} onReopenPreview={() => setPreviewCollapsed(false)} />}
              {tab === "build" && section === "identity" && !isProcess && <IdentityTab agentId={id ?? "new"} readOnly={viewOnly} published={published} onNav={(sec: string) => setParams({ tab: "build", section: sec })} />}
              {tab === "build" && section === "model" && <ModelSection agentId={id ?? "new"} readOnly={viewOnly} />}
              {tab === "build" && section === "knowledge" && <KnowledgeTab agentId={id ?? "new"} />}
              {tab === "build" && section === "guardrails" && <GuardrailsAgentTab agentId={id ?? "new"} />}
              {tab === "build" && section === "skills" && <SkillsAgentTab agentId={id ?? "new"} />}
              {isProcess && tab === "build" && section === "versions" && (
                <div className="px-8 pt-5 -mb-2">
                  <button onClick={() => setSection("flow")} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <HugeiconsIcon icon={ChevronLeftIcon} size={14} /> Quay lại Quy trình
                  </button>
                </div>
              )}
              {tab === "build" && section === "advanced" && <AdvancedSettingsTab agentId={id ?? "new"} agentName={agent.name} readOnly={viewOnly} />}
              {tab === "build" && section === "versions" && (
                <AgentVersionsPanel key={publishTick} agentId={id ?? "new"} onPublish={() => canPublishAgent && requestPublish()} onChanged={() => setPublishTick(t => t + 1)} />
              )}
              {tab === "build" && section === "kpi" && (
                <KpiBuildTab agentId={id ?? "new"} readOnly={viewOnly} onOpenIdentity={isProcess ? undefined : () => setParams({ tab: "build", section: "identity" })} onRefine={isProcess ? undefined : () => setParams({ tab: "build", section: "instructions", buildMode: "ai" })} onOpenRecords={() => setParams({ tab: "insights", section: "history" })} />
              )}
              {tab === "build" && section === "triggers" && (
                <TriggersTab agentId={id ?? "new"} onChange={() => setTriggerTick(t => t + 1)} />
              )}
              {tab === "build" && section === "corun" && !isProcess && (
                <CorunLinksTab agentId={id ?? "new"} agentName={agent.name} readOnly={viewOnly} onOpenProactive={() => setParams({ tab: "build", section: "proactive" })} />
              )}
              {tab === "build" && section === "proactive" && !isProcess && (
                <ProactiveTab agentId={id ?? "new"} agentName={agent.name} readOnly={viewOnly} onOpenTriggers={() => setParams({ tab: "build", section: "triggers" })} onOpenChannels={() => setTab("channels")} onOpenCorun={() => setParams({ tab: "build", section: "corun" })} />
              )}
              {tab === "evaluate" && isProcess && <ProcessEvalTab agentId={id ?? "new"} readOnly={viewOnly} />}
              {tab === "evaluate" && !isProcess && <EvaluationTab agentId={id ?? "new"} agentName={agent.name} section={section as EvalSection} readOnly={viewOnly} onRefineWithAI={() => setParams({ tab: "build", section: "instructions", buildMode: "ai" })} />}
              {tab === "channels" && <DeployTab agentId={id} onViewTriggers={() => setParams({ tab: "build", section: "triggers" })} onViewVersions={() => setParams({ tab: "build", section: "versions" })} onOpenPublish={() => canPublishAgent && requestPublish()} onOpenCapabilities={() => setParams({ tab: "build", section: "advanced", atab: "capabilities" })} />}
              {tab === "insights" && isProcess && section === "performance" && <ProcessOverviewTab agentId={id ?? "new"} published={published} onPublish={canPublishAgent ? () => requestPublish() : undefined} onOpenCases={() => setParams({ tab: "insights", section: "history" })} />}
              {tab === "insights" && ["performance", "usage", "feedback", "topics", "operations", "cost"].includes(section) && !(isProcess && section === "performance") && <AgentAnalytics agentId={id ?? "new"} section={section as AnalyticsSection} kind={isProcess ? "process" : kind === "automation" ? "automation" : "conversational"} published={published} onPublish={canPublishAgent ? () => requestPublish() : undefined} onOpenChannels={() => setParams({ tab: "channels" })} canEdit={!viewOnly} />}
              {tab === "insights" && section === "history" && canSeeHistory && (
                isProcess
                  ? <div className="p-8"><ProcessCasesTab agentId={id ?? "new"} readOnly={viewOnly} /></div>
                  : kind === "automation"
                  ? <div className="p-8"><TriggerRunsTab agentId={id ?? "new"} /></div>
                  : <HistoryTab agentId={id ?? "new"} />
              )}
            </div>
          </div>

          {tab === "build" && section === "instructions" && !previewCollapsed && <PreviewPanel agentId={id ?? "new"} view={previewView} onViewChange={setPreviewView} onConnectionsChange={() => setConnectionTick(t => t + 1)} onClose={() => setPreviewCollapsed(true)} />}
          {tab === "insights" && section === "history" && canSeeHistory && kind === "conversational" && !isProcess && <HistoryChatPanel agentId={id ?? "new"} />}
        </div>
      </div>
    </div>
  );
}

/* ============ AI BUILD SIDEBAR (left chat panel) ============ */
// Matches production console-agents.fpt.ai (30/10): banner, plain chat, tool-call rows,
// approval card for edit_file in Thủ công mode, "+" (Thêm tệp hoặc ảnh / Chụp ảnh màn hình),
// Chế độ duyệt, send that turns into Dừng while the assistant works. On top of production: the
// thread is kept per Agent and per person (refineChatStore) and paged 40 items at a time.

const REFINE_PAGE = 40;
// What the person reads for each step (27/11): plain words, never the tool name, its arguments,
// file paths or logs. Steps from older threads without a saved label fall back to this map.
const STEP_LABEL: Record<string, string> = {
  read_file: "Đọc Instructions hiện tại",
  write_file: "Tạo Instructions khởi đầu từ mô tả của bạn",
  edit_file: "Sửa Instructions",
  ls: "Xem cấu hình hiện có",
  explore_tools: "Xem các công cụ có thể dùng",
  read_skill: "Đọc hướng dẫn tự cấu hình",
  read_config: "Xem cấu hình hiện có",
  update_config: "Cập nhật cấu hình",
  list_skills: "Xem các Skill đang có",
  create_skill: "Tạo Skill mới",
  search_library: "Tìm Skill phù hợp trong thư viện của Space",
};
const stepLabel = (m: { name: string; label?: string }) => m.label ?? STEP_LABEL[m.name] ?? "Xử lý yêu cầu";
const STOPPED_NOTE = "Đã dừng - Nhân sự số đã bị thay đổi thông tin";

type StepMsg = Extract<RefineMsg, { kind: "tool" }>;
type ChangeArgs = { old_string?: string; new_string?: string; skill_name?: string; skill_description?: string; field?: string; old_value?: string; new_value?: string };
/** A step that changed something (Instructions or a new Skill) is shown as a change card. */
const isChangeArgs = (a?: ChangeArgs) => !!a && (a.new_string !== undefined || a.skill_name !== undefined || a.field !== undefined);
const CHANGE_PREVIEW_LINES = 8;

/** Lines removed / added by a change, for the "Thay đổi" block (common start and end trimmed). */
function changeLines(args: ChangeArgs): { removed: string[]; added: string[] } {
  if (args.field !== undefined) {
    // A field: old value struck through, new value added (only what actually differs).
    const o = (args.old_value ?? "").split("\n").filter(l => l.trim());
    const n = (args.new_value ?? "").split("\n").filter(l => l.trim());
    return { removed: o.filter(l => !n.includes(l)), added: n.filter(l => !o.includes(l)) };
  }
  if (args.skill_name !== undefined) return { removed: [], added: [`Tên: ${args.skill_name}`, `Mô tả: ${args.skill_description ?? ""}`] };
  const a = (args.old_string ?? "").split("\n");
  const b = (args.new_string ?? "").split("\n");
  if (!args.old_string) return { removed: [], added: b.filter(l => l.trim()) };
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return { removed: a.slice(i, a.length - j).filter(l => l.trim()), added: b.slice(i, b.length - j).filter(l => l.trim()) };
}

/** Consecutive steps collapsed into one line - "Đang thực hiện 2 bước · 12 giây" while the
 * assistant works, "Đã làm 3 bước" when done - with a dropdown listing each step in plain words. */
function RefineSteps({ steps }: { steps: StepMsg[] }) {
  const [open, setOpen] = useState(false);
  const running = steps.some(s => !s.done);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) return;
    const iv = window.setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(iv);
  }, [running]);
  const secs = Math.max(0, Math.round((Date.now() - steps[0].at) / 1000));
  const elapsed = secs < 60 ? `${secs} giây` : `${Math.floor(secs / 60)} phút ${secs % 60} giây`;
  const stopped = !running && steps.some(s => s.outcome === "stopped");
  return (
    <div>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="flex items-center gap-2 px-1 py-1 -mx-1 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 transition-base">
        {running
          ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary/30 border-t-primary animate-spin shrink-0" aria-hidden />
          : <HugeiconsIcon icon={stopped ? MinusSignIcon : CheckmarkCircle01Icon} size={16} strokeWidth={1.5} className={stopped ? "" : "text-success"} />}
        <span>{running ? `Đang thực hiện ${steps.length} bước` : stopped ? `Đã dừng sau ${steps.length} bước` : `Đã làm ${steps.length} bước`}</span>
        {running && <span className="tabular-nums">{elapsed}</span>}
        <HugeiconsIcon icon={ChevronRightIcon} size={14} strokeWidth={1.5} className={`transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <ul className="mt-1 ml-1.5 pl-3 border-l border-border space-y-1">
          {steps.map(s => (
            <li key={s.id} className="flex items-start gap-2 text-sm">
              {!s.done
                ? <span className="w-3.5 h-3.5 mt-0.5 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin shrink-0" aria-label="Đang làm" />
                : s.outcome === "failed"
                  ? <HugeiconsIcon icon={Alert01Icon} size={14} strokeWidth={1.5} className="mt-0.5 text-warning shrink-0" />
                : s.outcome === "stopped" || s.outcome === "rejected"
                  ? <HugeiconsIcon icon={MinusSignIcon} size={14} strokeWidth={1.5} className="mt-0.5 text-muted-foreground shrink-0" />
                  : <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} strokeWidth={1.5} className="mt-0.5 text-success shrink-0" />}
              <span className={s.done ? "text-foreground" : "text-muted-foreground"}>
                {stepLabel(s)}
                {s.outcome === "failed" && <span className="block text-muted-foreground">{s.note ?? "Chưa làm được - trợ lý thử cách khác"}</span>}
                {s.outcome === "stopped" && <span className="text-muted-foreground"> - {s.reason === "Bạn đã dừng" ? "bạn đã dừng" : "đã dừng vì Nhân sự số đã bị thay đổi thông tin"}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Kế hoạch - the assistant's plan for this request, ticked off as it works (same as production). */
function RefinePlan({ msg, live }: { msg: Extract<RefineMsg, { kind: "plan" }>; live: boolean }) {
  const done = msg.items.filter(i => i.status === "done").length;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <div className="flex items-center gap-2 mb-1.5">
        <HugeiconsIcon icon={CheckListIcon} size={16} strokeWidth={1.5} className="text-muted-foreground" />
        <span className="text-sm font-medium flex-1">Kế hoạch</span>
        <span className="text-xs text-muted-foreground tabular-nums">{done}/{msg.items.length} việc</span>
      </div>
      <ul className="space-y-1">
        {msg.items.map((it, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            {it.status === "doing" && live
              ? <span className="w-3.5 h-3.5 mt-0.5 rounded-full border-2 border-primary/30 border-t-primary animate-spin shrink-0" aria-label="Đang làm" />
              : it.status === "done"
                ? <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} strokeWidth={1.5} className="mt-0.5 text-success shrink-0" />
                : it.status === "waiting"
                  ? <HugeiconsIcon icon={Clock01Icon} size={14} strokeWidth={1.5} className="mt-0.5 text-warning shrink-0" />
                  : it.status === "skipped"
                    ? <HugeiconsIcon icon={MinusSignIcon} size={14} strokeWidth={1.5} className="mt-0.5 text-muted-foreground shrink-0" />
                    : <span className="w-3.5 h-3.5 mt-0.5 rounded-full border border-muted-foreground/40 shrink-0" aria-hidden />}
            <span className={it.status === "doing" && live ? "text-primary" : it.status === "skipped" ? "text-muted-foreground line-through" : it.status === "todo" ? "text-muted-foreground" : "text-foreground"}>
              {it.text}
              {it.status === "waiting" && <span className="text-muted-foreground"> - Chờ bạn duyệt</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One change - waiting for approval or already decided - as what changes and why. */
function RefineChangeCard({ title, change, why, args, status, reason, running, footer, editing, onEditAdded, onEditSkill }: {
  title: string;
  change?: string;
  why?: string;
  args: ChangeArgs;
  status: "pending" | "approved" | "rejected" | "stopped";
  reason?: string;
  running?: boolean;
  footer?: React.ReactNode;
  editing?: boolean;
  onEditAdded?: (text: string) => void;
  onEditSkill?: (patch: { skill_name?: string; skill_description?: string }) => void;
}) {
  const { removed, added } = changeLines(args);
  const [showAll, setShowAll] = useState(false);
  const total = removed.length + added.length;
  const cut = showAll ? Infinity : CHANGE_PREVIEW_LINES;
  const shownRemoved = removed.slice(0, cut);
  const shownAdded = added.slice(0, Math.max(0, cut - removed.length));
  const badge = running ? { text: "Đang áp dụng", cls: "bg-muted text-muted-foreground" }
    : status === "pending" ? { text: "Chờ bạn duyệt", cls: "bg-warning-soft text-warning" }
    : status === "approved" ? { text: "Đã áp dụng", cls: "bg-success/10 text-success" }
    : status === "rejected" ? { text: "Đã từ chối", cls: "bg-muted text-muted-foreground" }
    : { text: "Đã dừng", cls: "bg-muted text-muted-foreground" };
  return (
    <div className={`rounded-lg border bg-card overflow-hidden ${status === "pending" && !running ? "border-warning/50" : "border-border"}`}>
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
        <HugeiconsIcon icon={FileEditIcon} size={16} strokeWidth={1.5} className="text-primary shrink-0" />
        <div className="text-sm font-medium flex-1">{title}</div>
        <span className={`text-xs px-1.5 py-0.5 rounded-sm ${badge.cls}`}>{badge.text}</span>
      </div>
      <div className="p-3 space-y-3">
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-1">Thay đổi</div>
          {change && <div className="text-sm mb-1.5">{change}</div>}
          {editing && args.skill_name !== undefined && onEditSkill ? (
            <div className="space-y-2">
              <input value={args.skill_name} onChange={e => onEditSkill({ skill_name: e.target.value })} aria-label="Tên Skill"
                className="w-full h-9 text-sm px-2.5 rounded-md border border-border bg-transparent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
              <textarea value={args.skill_description ?? ""} onChange={e => onEditSkill({ skill_description: e.target.value })} rows={3} aria-label="Mô tả Skill"
                className="w-full resize-y text-sm px-2.5 py-2 rounded-md border border-border bg-transparent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
            </div>
          ) : editing && onEditAdded ? (
            <textarea value={added.map(l => l.replace(/^- /, "")).join("\n")} onChange={e => onEditAdded(e.target.value)} rows={Math.min(5, added.length + 1)}
              aria-label="Nội dung thêm vào"
              className="w-full resize-y text-sm px-2.5 py-2 rounded-md border border-border bg-transparent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
          ) : (
            <div className="rounded-md border border-border overflow-hidden text-sm">
              {shownRemoved.map((l, i) => (
                <div key={`r${i}`} className="flex gap-2 px-2.5 py-1 bg-destructive/5 text-muted-foreground line-through"><span aria-hidden className="no-underline">-</span><span className="whitespace-pre-wrap break-words">{l.replace(/^- /, "")}</span></div>
              ))}
              {shownAdded.map((l, i) => (
                <div key={`a${i}`} className="flex gap-2 px-2.5 py-1 bg-success/10"><span aria-hidden className="text-success">+</span><span className="whitespace-pre-wrap break-words">{l.replace(/^- /, "")}</span></div>
              ))}
              {!removed.length && !added.length && <div className="px-2.5 py-1 text-muted-foreground">Không có nội dung thay đổi</div>}
              {total > CHANGE_PREVIEW_LINES && (
                <button type="button" onClick={() => setShowAll(v => !v)}
                  className="w-full text-left px-2.5 py-1 text-sm text-primary hover:bg-muted border-t border-border focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  {showAll ? "Thu gọn" : `Xem thêm ${total - CHANGE_PREVIEW_LINES} dòng`}
                </button>
              )}
            </div>
          )}
        </div>
        {why && (
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1">Lý do</div>
            <div className="text-sm whitespace-pre-wrap break-words">{why}</div>
          </div>
        )}
        {status === "rejected" && reason && <div className="text-sm text-muted-foreground">Bạn từ chối: {reason}</div>}
        {status === "stopped" && <div className="text-sm text-muted-foreground">{STOPPED_NOTE}. Chưa có gì được áp dụng.</div>}
        {footer}
      </div>
    </div>
  );
}

function RefineApprovalCard({ msg, readOnly, busy, blockedBy, onDecide }: {
  msg: Extract<RefineMsg, { kind: "approval" }>;
  readOnly: boolean;
  busy: boolean;
  /** Someone else holds this Agent's Refine turn (the card waited over 10 minutes). */
  blockedBy?: string;
  onDecide: (approve: boolean, reason: string, args: RefineToolArgs) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [args, setArgs] = useState<RefineToolArgs>(msg.args);
  const [reason, setReason] = useState("");
  const pending = msg.status === "pending" && !msg.running;
  // Editing touches only the lines the change adds; the rest of the Instructions stays as is.
  const editAdded = (text: string) => setArgs(a => {
    if (msg.args.field !== undefined) {
      const orig = (msg.args.new_value ?? "").split("\n");
      const keep = (msg.args.old_value ?? "").split("\n").filter(l => l.trim() && orig.includes(l));
      return { ...a, new_value: [...keep, ...text.split("\n").filter(l => l.trim())].join("\n") };
    }
    const base = msg.args.old_string ?? "";
    const lines = text.split("\n").filter(l => l.trim());
    const bullet = /^- /.test(base.split("\n").pop() ?? "") ? "- " : "";
    return { ...a, new_string: [base, ...lines.map(l => (bullet && !l.startsWith("- ") ? bullet + l : l))].filter(Boolean).join("\n") };
  });
  return (
    <RefineChangeCard
      title={pending ? "Đề xuất thay đổi" : msg.status === "approved" ? "Đã thay đổi" : "Đề xuất thay đổi"}
      change={msg.change ?? "Sửa Instructions"} why={msg.why} args={args} status={msg.status} reason={msg.reason} running={msg.running}
      editing={editing} onEditAdded={editAdded} onEditSkill={p => setArgs(a => ({ ...a, ...p }))}
      footer={!pending ? null : readOnly ? (
        <div className="text-sm text-muted-foreground">Chưa phê duyệt</div>
      ) : (
        <>
          <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Lý do từ chối (không bắt buộc)" aria-label="Lý do từ chối"
            className="w-full h-9 text-sm px-2.5 rounded-md border border-border bg-transparent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
          {blockedBy && <div className="text-sm text-muted-foreground">{blockedBy} đang Refine với AI. Bạn phê duyệt hoặc từ chối được khi họ xong.</div>}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setEditing(e => !e)}
              className="h-8 px-2.5 rounded-md text-xs text-muted-foreground hover:bg-muted flex items-center gap-1.5 transition-base">
              <HugeiconsIcon icon={PencilEdit01Icon} size={14} strokeWidth={1.5} /> {editing ? "Xong" : "Chỉnh nội dung"}
            </button>
            <div className="flex-1" />
            <button type="button" disabled={busy || !!blockedBy} onClick={() => onDecide(false, reason, args)}
              className="h-8 px-3 rounded-md border border-border text-xs hover:bg-muted disabled:opacity-40 flex items-center gap-1 transition-base">
              <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.5} /> Từ chối
            </button>
            <button type="button" disabled={busy || !!blockedBy} onClick={() => onDecide(true, "", args)}
              className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-40 flex items-center gap-1 transition-base">
              <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} strokeWidth={1.5} /> Phê duyệt
            </button>
          </div>
        </>
      )} />
  );
}

function AiBuildSidebar({
  agentId, readOnly = false, onClose, contextLabel, sections, currentSection, onSectionChange, seedPrompt, publishTick,
}: {
  agentId: string;
  /** No edit right on this Agent any more: read the thread, no chatting or deciding. */
  readOnly?: boolean;
  onClose: () => void;
  contextLabel: string;
  sections: any[];
  currentSection: string;
  onSectionChange: (s: string) => void;
  seedPrompt?: string;
  publishTick?: number;
}) {
  void sections; void currentSection; void onSectionChange; void publishTick; void contextLabel; void onClose;
  const chatKey = refineChatStore.key(agentId, seedPrompt);
  const ctx = { agentId, getInstructions: () => instructionDraftStore.get(agentId) ?? (seedPrompt || getAgent(agentId)?.instructions || "") };

  // The opening chat of an Agent created from a prompt - written once, then it's just history.
  const seed = (): RefineMsg[] => {
    if (!seedPrompt) return [];
    const at = Date.now();
    return [
      { id: newMsgId(), at, kind: "text", role: "user", text: seedPrompt },
      { id: newMsgId(), at, kind: "tool", name: "write_file", label: "Tạo Instructions khởi đầu từ mô tả của bạn", done: true },
      { id: newMsgId(), at, kind: "text", role: "ai", text: "Mình đã tạo Instructions khởi đầu từ mô tả của bạn. Cần chỉnh gì, bạn cứ nhắn ở đây." },
    ];
  };
  const messages = useRefineChat(chatKey, seed);
  const busy = refineChatStore.isRunning(chatKey);
  const pending = refineChatStore.hasPendingApproval(chatKey);
  // One Refine run per Nhân sự số: someone else's turn blocks sending (drafting is fine).
  useRefineLockTick();
  const other = readOnly ? null : refineChatStore.otherHolder(agentId);
  const sawOtherRef = useRef(false);
  if (other) sawOtherRef.current = true;
  const doneBy = !other && sawOtherRef.current ? refineChatStore.lastDoneByOther(agentId) : null;
  const hhmm = (t: number) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

  const [input, setInput] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [mode, setModeState] = useState<RefineApprovalMode>(() => refineChatStore.getMode());
  const [modeOpen, setModeOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [shown, setShown] = useState(REFINE_PAGE);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const keepOffsetRef = useRef<number | null>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const plusRef = useRef<HTMLDivElement>(null);

  const setMode = (m: RefineApprovalMode) => { setModeState(m); refineChatStore.setMode(m); setModeOpen(false); };
  useEffect(() => {
    if (!modeOpen && !plusOpen) return;
    const onDown = (e: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) setModeOpen(false);
      if (plusRef.current && !plusRef.current.contains(e.target as Node)) setPlusOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setModeOpen(false); setPlusOpen(false); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [modeOpen, plusOpen]);

  // Follow new messages (and a reply as it streams in), but not when older ones are being loaded.
  const last = messages[messages.length - 1];
  const lastSig = last ? `${last.id}:${last.kind === "text" ? last.text.length : ""}:${busy}` : "";
  useEffect(() => {
    if (keepOffsetRef.current !== null) return;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastSig, messages.length]);
  useEffect(() => {
    const el = scrollRef.current;
    if (el && keepOffsetRef.current !== null) {
      el.scrollTop = el.scrollHeight - keepOffsetRef.current;
      keepOffsetRef.current = null;
    }
  }, [shown]);

  const start = Math.max(0, messages.length - shown);
  const loadOlder = () => {
    if (start === 0) return;
    const el = scrollRef.current;
    keepOffsetRef.current = el ? el.scrollHeight - el.scrollTop : null;
    setShown(s => s + REFINE_PAGE);
  };

  const buildCap = useBuildCap();
  const send = () => {
    const text = input.trim();
    if (!text || busy || other || buildCap.blocked) return;
    usageStore.addBuildUsage(60);
    setInput(""); setFiles([]);
    refineAssistant.send(chatKey, ctx, text, files);
  };

  const renderMsg = (msg: RefineMsg) => {
    if (msg.kind === "text" && msg.role === "user") return (
      <div key={msg.id} className="flex flex-col items-end gap-1">
        {msg.files?.map(f => <span key={f} className="text-xs px-2 py-1 rounded-md bg-surface-muted border border-border flex items-center gap-1"><HugeiconsIcon icon={Attachment01Icon} size={11} />{f}</span>)}
        <div className="bg-primary text-primary-foreground rounded-xl px-3 py-2 text-sm max-w-[90%] leading-relaxed whitespace-pre-wrap">{msg.text}</div>
      </div>
    );
    if (msg.kind === "text") return (
      <div key={msg.id} className="bg-surface border border-border rounded-xl px-3 py-2 text-sm leading-relaxed max-w-[90%] whitespace-pre-wrap">
        {msg.text}{msg.streaming && <span className="inline-block w-0.5 h-3 bg-muted-foreground ml-0.5 animate-pulse align-middle" />}
      </div>
    );
    // A step that changed something (Tự động) is shown as its change, not as a step.
    if (msg.kind === "tool" && isChangeArgs(msg.args)) return (
      <RefineChangeCard key={msg.id} title={msg.done && msg.outcome !== "stopped" ? "Đã thay đổi" : "Đề xuất thay đổi"} change={msg.change ?? "Sửa Instructions"}
        why={msg.why} args={msg.args!} running={!msg.done}
        status={msg.outcome === "stopped" ? "stopped" : msg.outcome === "rejected" ? "rejected" : msg.done ? "approved" : "pending"} reason={msg.reason} />
    );
    if (msg.kind === "tool") return <RefineSteps key={msg.id} steps={[msg]} />;
    if (msg.kind === "plan") return <RefinePlan key={msg.id} msg={msg} live={busy} />;
    if (msg.kind === "approval") return (
      <RefineApprovalCard key={msg.id} msg={msg} readOnly={readOnly} busy={busy} blockedBy={other?.name}
        onDecide={(approve, reason, args) => refineAssistant.decide(chatKey, ctx, msg.id, approve, reason, args)} />
    );
    return null;
  };

  const visible = messages.slice(start);
  /** Plain steps in a row (not changes) are shown together as one checklist. */
  const groupSteps = (list: RefineMsg[]): (RefineMsg | StepMsg[])[] => {
    const out: (RefineMsg | StepMsg[])[] = [];
    for (const m of list) {
      const isStep = m.kind === "tool" && !isChangeArgs(m.args);
      const prev = out[out.length - 1];
      if (isStep && Array.isArray(prev)) prev.push(m as StepMsg);
      else out.push(isStep ? [m as StepMsg] : m);
    }
    return out;
  };
  const streaming = visible.some(m => m.kind === "text" && m.streaming);

  return (
    <aside className="w-[448px] border-r border-border flex flex-col shrink-0 h-full" style={{ background: "hsl(var(--card))", minWidth: "448px" }}>
      {/* Header - same as production: icon + title only; the Refine với AI button toggles the panel. */}
      <div className="h-11 px-3 border-b border-border flex items-center gap-2 shrink-0">
        <HugeiconsIcon icon={SparklesIcon} size={14} className="text-primary" />
        <div className="text-sm font-semibold">Refine với AI</div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={e => { if (e.currentTarget.scrollTop < 40 && start > 0) loadOlder(); }} className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="rounded-lg bg-primary-soft/40 px-3 py-2 text-xs text-muted-foreground leading-relaxed flex gap-2">
          <HugeiconsIcon icon={UserCircleIcon} size={13} className="text-primary shrink-0 mt-0.5" />
          <span>{readOnly
            ? "Bạn đang xem lại lịch sử chat của mình. Bạn không còn quyền sửa Nhân sự số này nên không chat tiếp hay phê duyệt được."
            : "Bạn đang trò chuyện với chính nhân sự số này. Nó tự chỉnh cấu hình của mình trên bản nháp - chỉ có hiệu lực khi bạn Publish. Model, guardrails và credentials vẫn do bạn đặt."}</span>
        </div>
        {start > 0 && (
          <button onClick={loadOlder} className="w-full text-xs text-primary hover:underline py-1">Xem tin nhắn cũ hơn</button>
        )}
        {groupSteps(visible).map(g => (Array.isArray(g) ? <RefineSteps key={g[0].id} steps={g} /> : renderMsg(g)))}
        {busy && !streaming && <div className="flex gap-1 px-1 py-1" aria-label="Đang trả lời"><span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" /><span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:120ms]" /><span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:240ms]" /></div>}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      {readOnly ? (
        <div className="border-t border-border px-3 py-3 shrink-0 bg-surface text-xs text-muted-foreground leading-relaxed">
          Chỉ xem lại. Muốn chat tiếp, hãy nhờ chủ sở hữu hoặc Admin cấp lại quyền sửa Nhân sự số này.
        </div>
      ) : (
        <div className="p-2.5 shrink-0">
          {other && (
            <div role="status" className="mb-2 rounded-lg border border-warning/40 bg-warning-soft/40 px-3 py-2 text-xs leading-relaxed flex gap-2">
              <HugeiconsIcon icon={UserCircleIcon} size={13} className="text-warning shrink-0 mt-0.5" />
              <span><b>{other.name}</b> đang Refine với AI từ {hhmm(other.since)}. Mỗi lúc chỉ một người Refine một Nhân sự số - bạn soạn trước được, gửi khi họ xong.</span>
            </div>
          )}
          <BuildCapNotice className="mb-2" />
          {doneBy && (
            <div role="status" className="mb-2 rounded-lg border border-primary/20 bg-primary-soft/40 px-3 py-2 text-xs leading-relaxed">
              <b>{doneBy.name}</b> đã Refine xong lúc {hhmm(doneBy.at)}. Bạn gửi yêu cầu được rồi - trợ lý sẽ làm trên bản đã có thay đổi của họ.
            </div>
          )}
          <div className={`rounded-xl border bg-surface transition-base p-2 ${busy ? "border-border opacity-80" : "border-border focus-within:border-primary"}`}>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {files.map(f => (
                  <span key={f} className="text-xs px-2 py-1 rounded-md bg-surface-muted border border-border flex items-center gap-1">
                    <HugeiconsIcon icon={Attachment01Icon} size={11} />{f}
                    <button onClick={() => setFiles(fs => fs.filter(x => x !== f))} aria-label={`Bỏ ${f}`} className="text-muted-foreground hover:text-foreground"><HugeiconsIcon icon={Cancel01Icon} size={10} /></button>
                  </span>
                ))}
              </div>
            )}
            <textarea rows={2} value={input} onChange={e => setInput(e.target.value)} disabled={busy || buildCap.blocked}
              aria-label="Nói bạn muốn sửa gì"
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={busy ? "Trợ lý đang làm việc..." : other ? "Soạn trước yêu cầu của bạn..." : "Nói bạn muốn sửa gì..."}
              className="w-full resize-none bg-transparent text-sm placeholder:text-muted-foreground outline-none px-1 py-0.5 max-h-32 disabled:cursor-not-allowed" />
            <div className="flex items-center gap-1">
              <div ref={plusRef} className="relative">
                <button onClick={() => setPlusOpen(o => !o)} disabled={busy} aria-label="Thêm" aria-haspopup="menu" aria-expanded={plusOpen}
                  className="h-7 w-7 rounded-md hover:bg-surface-muted flex items-center justify-center text-muted-foreground disabled:opacity-40 transition-base">
                  <HugeiconsIcon icon={Add01Icon} size={15} />
                </button>
                {plusOpen && (
                  <div role="menu" className="absolute bottom-9 left-0 w-52 z-50 bg-surface border border-border rounded-xl shadow-lg p-1">
                    <button role="menuitem" onClick={() => { setPlusOpen(false); fileRef.current?.click(); }} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm hover:bg-surface-muted text-left">
                      <HugeiconsIcon icon={Upload01Icon} size={14} className="text-muted-foreground" /> Thêm tệp hoặc ảnh
                    </button>
                    <button role="menuitem" onClick={() => { setPlusOpen(false); setFiles(fs => [...fs, `Ảnh chụp màn hình ${fs.length + 1}.png`]); }} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm hover:bg-surface-muted text-left">
                      <Camera size={14} className="text-muted-foreground" /> Chụp ảnh màn hình
                    </button>
                  </div>
                )}
                <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.txt,.md,.csv" className="hidden"
                  onChange={e => { const names = Array.from(e.target.files ?? []).map(f => f.name); setFiles(fs => [...fs, ...names]); e.target.value = ""; }} />
              </div>
              <div ref={modeRef} className="relative">
                <button onClick={() => setModeOpen(o => !o)} aria-haspopup="menu" aria-expanded={modeOpen}
                  className="h-7 px-2 rounded-md hover:bg-surface-muted text-xs text-muted-foreground flex items-center gap-1 transition-base">
                  <HugeiconsIcon icon={mode === "manual" ? Shield01Icon : BoltIcon} size={12} className={mode === "manual" ? "" : "text-warning"} />
                  {mode === "manual" ? "Thủ công" : "Tự động"}
                </button>
                {modeOpen && (
                  <div role="menu" className="absolute bottom-9 left-0 w-72 z-50 bg-surface border border-border rounded-xl shadow-lg p-2">
                    <div className="px-2 pt-1 pb-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Chế độ duyệt</div>
                    {([
                      { k: "manual", icon: Shield01Icon, title: "Thủ công", desc: "Luôn cần xác nhận trước khi thay đổi cấu hình" },
                      { k: "auto", icon: BoltIcon, title: "Tự động", desc: "Tự duyệt thay đổi cấu hình. Công cụ kết nối ngoài vẫn hỏi.", tag: "Mặc định" },
                    ] as const).map(o => (
                      <button key={o.k} role="menuitemradio" aria-checked={mode === o.k} onClick={() => setMode(o.k)}
                        className={`w-full flex items-start gap-2 px-2 py-2 rounded-lg text-left hover:bg-surface-muted transition-base ${mode === o.k ? "bg-primary-soft/40" : ""}`}>
                        <HugeiconsIcon icon={o.icon} size={14} className="mt-0.5 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium flex items-center gap-1.5">{o.title}{"tag" in o && <span className="chip text-[10px]">{o.tag}</span>}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{o.desc}</div>
                        </div>
                        {mode === o.k && <HugeiconsIcon icon={CheckmarkCircle01Icon} size={13} className="text-primary mt-0.5" />}
                      </button>
                    ))}
                    <div className="border-t border-border mt-1 pt-1.5 px-2 text-[11px] text-muted-foreground">Lựa chọn được lưu cho các phiên sau.</div>
                  </div>
                )}
              </div>
              <div className="flex-1" />
              {busy ? (
                <button onClick={() => refineAssistant.stop(chatKey)} aria-label="Dừng" title="Dừng"
                  className="h-7 w-7 rounded-md bg-primary text-primary-foreground hover:bg-primary-glow flex items-center justify-center transition-base">
                  <span className="w-2.5 h-2.5 rounded-[2px] border-2 border-primary-foreground" />
                </button>
              ) : (
                <button onClick={send} aria-label="Gửi" disabled={!input.trim() || !!other} title={other ? `${other.name} đang Refine với AI` : undefined}
                  className="h-7 w-7 rounded-md bg-primary text-primary-foreground hover:bg-primary-glow disabled:bg-surface-muted disabled:text-muted-foreground flex items-center justify-center transition-base">
                  <HugeiconsIcon icon={SentIcon} size={12} />
                </button>
              )}
            </div>
          </div>
          {pending && <div className="text-xs text-muted-foreground mt-1.5 px-1">Duyệt đề xuất ở thẻ phía trên, hoặc nhắn yêu cầu khác để bỏ qua đề xuất này.</div>}
        </div>
      )}
    </aside>
  );
}

/* ============ GENERAL ============ */
const MODELS = [
  { id: "deepseek-v4-flash", name: "DeepSeek V4 Flash", desc: "Model nhanh, tiết kiệm, hợp với phần lớn việc của Nhân sự số.", badge: "Recommended", icon: "⚡" },
  { id: "glm-5-1",           name: "GLM 5.1",           desc: "Most capable model for hard reasoning.",             badge: "Powerful",     icon: "🧠" },
  { id: "deepseek-v4",       name: "DeepSeek V4",        desc: "Balanced performance and cost.",                    badge: "",             icon: "✨" },
  { id: "qwen-turbo",        name: "Qwen Turbo",         desc: "Ultra-fast responses, great for simple tasks.",    badge: "Fast",         icon: "🚀" },
];

function ModelDropdown({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = MODELS.find(m => m.id === value) ?? MODELS[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="ds-input w-full flex items-center gap-2 cursor-pointer text-left"
      >
        <span className="w-6 h-6 rounded bg-accent-soft flex items-center justify-center text-xs shrink-0">{selected.icon}</span>
        <span className="flex-1 text-sm font-medium">{selected.name}</span>
        {selected.badge && <span className="chip chip-primary text-xs">{selected.badge}</span>}
        <HugeiconsIcon icon={ChevronDownIcon} size={14} className={`text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
          <div className="px-3 pt-2.5 pb-1 border-b border-border">
            <span className="section-eyebrow">Choose a model</span>
          </div>
          {MODELS.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => { onChange(m.id); setOpen(false); }}
              className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-base hover:bg-surface-muted ${m.id === value ? "bg-primary-soft/40" : ""} ${idx < MODELS.length - 1 ? "border-b border-border/50" : ""}`}
            >
              <span className="text-base mt-0.5 shrink-0">{m.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{m.name}</span>
                  {m.badge && <span className="chip chip-primary text-xs">{m.badge}</span>}
                  {m.id === value && <HugeiconsIcon icon={CheckmarkCircle01Icon} size={12} className="text-primary ml-auto" />}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{m.desc}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* Simple markdown → JSX renderer */
function renderMarkdown(md: string, agentId?: string): React.ReactNode {
  const lines = md.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { nodes.push(<div key={i} className="h-3" />); i++; continue; }
    if (line.startsWith("# "))  { nodes.push(<h1 key={i} className="text-xl font-bold mb-2 mt-4 first:mt-0">{inlineFormat(line.slice(2), agentId)}</h1>); i++; continue; }
    if (line.startsWith("## ")) { nodes.push(<h2 key={i} className="text-base font-semibold mb-1.5 mt-3">{inlineFormat(line.slice(3), agentId)}</h2>); i++; continue; }
    if (line.startsWith("### ")){ nodes.push(<h3 key={i} className="text-sm font-semibold mb-1 mt-2">{inlineFormat(line.slice(4), agentId)}</h3>); i++; continue; }
    // unordered list block
    if (line.match(/^[-*] /)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && lines[i].match(/^[-*] /)) {
        items.push(<li key={i} className="ml-4 list-disc">{inlineFormat(lines[i].slice(2), agentId)}</li>);
        i++;
      }
      nodes.push(<ul key={`ul-${i}`} className="mb-2 space-y-0.5 text-sm">{items}</ul>);
      continue;
    }
    // ordered list block
    if (line.match(/^\d+\. /)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && lines[i].match(/^\d+\. /)) {
        items.push(<li key={i} className="ml-4 list-decimal">{inlineFormat(lines[i].replace(/^\d+\. /, ""), agentId)}</li>);
        i++;
      }
      nodes.push(<ol key={`ol-${i}`} className="mb-2 space-y-0.5 text-sm">{items}</ol>);
      continue;
    }
    nodes.push(<p key={i} className="text-sm leading-relaxed mb-1">{inlineFormat(line, agentId)}</p>);
    i++;
  }
  return nodes;
}
function inlineFormat(text: string, agentId?: string): React.ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((p, i) => {
    const inner = agentId && p.includes("{{ref:")
      ? splitByRefs(p).map((seg, j) => seg.type === "text" ? seg.text : <RefChip key={j} agentId={agentId} reference={seg.ref} />)
      : p;
    return i % 2 === 1 ? <strong key={i}>{inner}</strong> : <span key={i}>{inner}</span>;
  });
}


function GeneralTab({ agentId, onRefineWithAI, refineOpen, onChatToTest, previewCollapsed, onReopenPreview }: {
  agentId: string; onRefineWithAI?: () => void; refineOpen?: boolean; onChatToTest?: () => void;
  previewCollapsed?: boolean; onReopenPreview?: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const agent = getAgent(agentId);
  const initialName = params.get("agentName") || agent.name;
  const initialPrompt = params.get("agentPrompt") || "";
  const [avatar, setAvatar] = useState(agent.emoji);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "markdown" | "ai" | "chat">("preview");
  const defaultInstructions = initialPrompt || agent.instructions;
  // Starts from whatever the Builder last typed (so switching tabs keeps edits), else the default.
  const [instructions, setInstructions] = useState(() => instructionDraftStore.get(agentId) ?? defaultInstructions);
  const emojiOptions = ["🏦","🤖","💼","🧠","🎯","🛡️","⚡","🌐","📊","🔧","💡","🚀"];

  // While Refine với AI is working on this Agent the Instructions are locked (same as production).
  const refineBusy = useRefineRunning(agentId);
  const onInstructionsChange = (next: string) => {
    if (refineBusy) return;
    setInstructions(next);
    instructionDraftStore.set(agentId, next);
  };
  // Áp dụng in Refine với AI writes the Instructions from outside this editor - show it here.
  useEffect(() => instructionDraftStore.subscribe(aid => {
    if (aid === agentId) setInstructions(instructionDraftStore.get(agentId) ?? defaultInstructions);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [agentId]);
  // "Thêm" in an empty "/" menu category -> the screen where that resource is managed.
  const goAdd = (cat: Category) =>
    setParams({ tab: "build", section: cat === "skills" ? "skills" : cat === "knowledge" ? "knowledge" : "connectors" });

  return (
    <div className="w-full animate-fade-up">
      {/* ── Sticky header ── */}
      <div className="px-8 pt-8 pb-5">
        <div className="flex items-center gap-3">
          {/* Avatar with edit hint */}
          <div className="relative shrink-0">
            <button
              onClick={() => setEditingAvatar(o => !o)}
              className="w-12 h-12 rounded-xl bg-primary-soft border border-border hover:border-primary/40 flex items-center justify-center text-2xl transition-base"
            >
              {avatar}
            </button>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-surface border border-border flex items-center justify-center pointer-events-none">
              <HugeiconsIcon icon={PencilEdit01Icon} size={9} className="text-muted-foreground" />
            </span>
            {editingAvatar && (
              <div className="absolute top-full left-0 mt-2 z-20 bg-surface border border-border rounded-xl shadow-lg p-2.5 grid grid-cols-6 gap-1 w-[180px]">
                {emojiOptions.map(e => (
                  <button
                    key={e}
                    onClick={() => { setAvatar(e); setEditingAvatar(false); }}
                    className={`w-8 h-8 rounded-lg text-xl flex items-center justify-center hover:bg-primary-soft transition-base ${avatar === e ? "bg-primary-soft ring-1 ring-primary" : ""}`}
                  >
                    {e}
                  </button>
                ))}
                <label className="col-span-6 mt-1 flex items-center justify-center gap-1.5 text-xs text-primary cursor-pointer hover:underline">
                  <HugeiconsIcon icon={Upload01Icon} size={10} /> Upload01Icon image
                  <input type="file" className="hidden" accept="image/*" />
                </label>
              </div>
            )}
          </div>

          {/* Editable name + description (1 line each, ellipsis) */}
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <input
              className="w-full text-base font-semibold bg-transparent border border-transparent rounded-md px-2 py-0.5 -mx-2 outline-none hover:border-border hover:bg-surface focus:border-ring focus:bg-surface transition-base"
              defaultValue={initialName}
              placeholder="Tên Nhân sự số…"
            />
            <input
              className="w-full text-sm text-muted-foreground bg-transparent border border-transparent rounded-md px-2 py-0.5 -mx-2 outline-none hover:border-border hover:bg-surface focus:border-ring focus:bg-surface transition-base truncate"
              defaultValue={agent.desc}
              placeholder="Short description…"
              style={{ textOverflow: "ellipsis" }}
            />
          </div>

          {/* 3-dot menu */}
          <button className="w-8 h-8 rounded-lg border border-border bg-surface flex items-center justify-center text-muted-foreground hover:bg-surface-muted transition-base shrink-0">
            <HugeiconsIcon icon={MoreHorizontalIcon} size={15} />
          </button>

          {previewCollapsed && (
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onReopenPreview?.()}
                  aria-label="Open configuration panel"
                  className="w-8 h-8 rounded-lg border border-border bg-surface flex items-center justify-center text-muted-foreground hover:bg-surface-muted transition-base shrink-0"
                >
                  <HugeiconsIcon icon={ArrowLeftDoubleIcon} size={15} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={8}>Open configuration panel</TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* View action buttons */}
        <div className="flex items-center gap-2 mt-4 flex-wrap">
          {/* Toggle: Preview / Markdown */}
          <div className="flex items-center h-8 bg-muted rounded-md p-0.5">
            {([
              { id: "preview",  label: "Xem trước",  icon: EyeIcon },
              { id: "markdown", label: "Markdown", icon: FileEditIcon },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button key={id}
                onClick={() => setViewMode(id)}
                aria-pressed={viewMode === id}
                className={`flex items-center h-7 px-2.5 rounded-sm text-sm font-medium transition-base whitespace-nowrap border ${
                  viewMode === id
                    ? "bg-background border-border text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Action buttons */}
          {onRefineWithAI && <button onClick={() => onRefineWithAI()} data-refine-history aria-pressed={!!refineOpen}
            className={`flex items-center gap-2 h-8 px-3 rounded-md border text-sm font-medium text-foreground transition-base whitespace-nowrap shrink-0 ${refineOpen ? "border-primary/40 bg-primary-soft" : "border-border bg-background hover:bg-muted"}`}>
            <HugeiconsIcon icon={SparklesIcon} size={16} strokeWidth={1.5} className="text-primary" /> Refine với AI
          </button>}
          <button onClick={() => onChatToTest?.()}
            className="flex items-center gap-2 h-8 px-3 rounded-md border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-base whitespace-nowrap shrink-0">
            <HugeiconsIcon icon={Chat01Icon} size={16} strokeWidth={1.5} /> Chat thử
          </button>
        </div>
      </div>

      {/* ── Instructions ── */}
      <div className="px-8 pb-8">
        {viewMode === "markdown" && (
          <div className="flex items-center justify-between mb-3">
            <span className="section-eyebrow">Instructions</span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <HugeiconsIcon icon={FileEditIcon} size={11} /> Markdown supported
            </span>
          </div>
        )}
        {viewMode === "preview" && (
          <div className="prose prose-sm max-w-none text-foreground">
            {renderMarkdown(instructions, agentId)}
          </div>
        )}
        {viewMode === "markdown" && refineBusy && (
          <div role="status" className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-3 h-3 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" aria-hidden />
            Refine với AI đang sửa Instructions - bạn sửa tiếp được khi trợ lý xong.
          </div>
        )}
        {viewMode === "markdown" && (
          <div className={refineBusy ? "pointer-events-none opacity-60" : undefined} aria-busy={refineBusy}>
          <InstructionsEditor
            agentId={agentId}
            value={instructions}
            onChange={onInstructionsChange}
            onAdd={goAdd}
            placeholder="Viết hướng dẫn cho Nhân sự số ở đây… Gõ / để chèn Skill, Tool hoặc file Knowledge."
            className="w-full bg-transparent border border-transparent rounded-xl px-3 py-3 -mx-3 text-sm leading-relaxed hover:border-border hover:bg-surface focus:border-ring focus:bg-surface transition-base font-sans min-h-[160px]"
          />
          </div>
        )}
        {(viewMode === "ai" || viewMode === "chat") && (
          <div className="prose prose-sm max-w-none text-foreground opacity-50 select-none pointer-events-none">
            {renderMarkdown(instructions, agentId)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ----- General accordion atoms ----- */
function ConfigAccordion({
  icon: Icon, title, desc, count, onManage, children,
}: {
  icon: any; title: string; desc?: string; count?: number;
  onManage: () => void; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
            <HugeiconsIcon icon={Icon} size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display font-semibold text-sm">{title}</h3>
              {typeof count === "number" && (
                <span className="chip text-xs">{count}</span>
              )}
            </div>
            {desc && <p className="text-xs text-muted-foreground mt-0.5 truncate">{desc}</p>}
          </div>
          <HugeiconsIcon icon={ChevronDownIcon}
            size={16}
            className={`text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        <button
          onClick={onManage}
          className="text-xs font-medium text-primary hover:bg-primary-soft px-2.5 h-8 rounded-md flex items-center gap-1 transition-base shrink-0"
        >
          Manage <HugeiconsIcon icon={ArrowRight01Icon} size={12} />
        </button>
      </div>
      {open && (
        <div className="border-t border-border bg-surface-muted/30 px-4 py-3 space-y-1">
          {children}
        </div>
      )}
    </div>
  );
}

function SummaryRow({
  name, meta, chip, enabled,
}: { name: string; meta?: string; chip?: string; enabled?: boolean }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-surface transition-base">
      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${enabled ? "bg-success" : "bg-muted-foreground/40"}`} />
      <span className="text-sm font-medium truncate flex-1">{name}</span>
      {chip && <span className="chip chip-primary text-xs">{chip}</span>}
      {meta && <span className="text-xs text-muted-foreground capitalize">{meta}</span>}
    </div>
  );
}

function MoreLink({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-xs text-primary hover:underline px-2 py-1.5 text-left"
    >
      + {count} more…
    </button>
  );
}

/* ============ KNOWLEDGE ============ */
/** Shared row for a linked/owned knowledge source — used by both the sidebar "Tri thức" card
 * and the Knowledge screen's "Kho tri thức đã liên kết" section so the two read identically.
 * The chip stays visible at all times; the action icons live in their own reserved slot that's
 * always in the layout (only its opacity changes on hover/focus), so nothing shifts or vanishes
 * under the cursor. */
const KNOWLEDGE_SOURCE_ROW_MENU_WIDTH = 176; // w-44
const KNOWLEDGE_SOURCE_ROW_MENU_HEIGHT_ESTIMATE = 90; // 2 items + container padding

function KnowledgeSourceRow({ icon, name, chip, revoked, onOpen, onRemove, removeBlocked, onShare, onRetrieval, onScope, shareLabel = ACCESS_COPY.menu, openLabel = "Xem chi tiết", removeLabel = "Gỡ nguồn tri thức", disabled = false, disabledReason = "Nguồn tri thức đang được xử lý.", href, twoLine = false, hideOpen = false, expanded, openFull, summary }: {
  icon: any; name: string; chip: React.ReactNode; onOpen: () => void; onRemove: () => void;
  /** Set when the resource's owner revoked this Agent's access: red row + "Đã bị thu hồi" chip,
   * and the menu keeps only open + remove (sharing actions no longer apply). */
  revoked?: { ownerName: string; type: RevocableType; deletedBy?: string; id?: string };
  /** Why the remove action is unavailable for this user (shown as a disabled item). */
  removeBlocked?: string;
  /** Owner-only "Chia sẻ" action (e.g. a knowledge item that exists only in this Agent). */
  onShare?: () => void;
  /** Agent's own knowledge only: "Agent trả lời cho ai". */
  onRetrieval?: () => void;
  /** Linked Space knowledge base only: "Đổi phạm vi liên kết" (whole knowledge base or some items). */
  onScope?: () => void;
  shareLabel?: string;
  openLabel?: string; removeLabel?: string; disabled?: boolean; disabledReason?: string;
  /** When set, opens in a new tab via a real anchor instead of calling onOpen in-place — used
   * for a linked Console knowledge group so it never navigates the Agent Builder away from
   * unsaved Instructions edits. */
  href?: string;
  /** Stacks the badges under the title instead of packing them onto the same line — used only
   * by the Instructions sidebar "Tri thức" widget, where up to two badges left too little room
   * for the title. The full Knowledge tab's own list keeps the single-line layout. */
  twoLine?: boolean;
  /** Instructions sidebar "Tri thức" widget only (Round 4 Prompt G): the row isn't clickable to
   * open a detail/chunk view from here, and the "..." menu drops its open item entirely — only
   * the remove action remains. Viewing/editing content happens on the full Knowledge screen or
   * in Console. */
  hideOpen?: boolean;
  /** Instructions sidebar only: the row expands in place (like a Kết nối row) instead of
   * navigating to the Tri thức section. Set = show a chevron and aria-expanded. */
  expanded?: boolean;
  /** With `expanded`: the "..." menu's open item goes to the full Tri thức screen instead. */
  openFull?: () => void;
  /** Muted line under the name, e.g. "5 tài liệu · 1 lỗi". */
  summary?: string;
}) {
  if (revoked) { onScope = undefined; onShare = undefined; onRetrieval = undefined; chip = <RevokedChip ownerName={revoked.ownerName} type={revoked.type} deletedBy={revoked.deletedBy} id={revoked.id} />; twoLine = true; }
  const rowClassName = `group flex ${twoLine ? "items-start" : "items-center"} gap-2 px-2.5 py-1.5 rounded-lg border ${revoked ? REVOKED_ROW_CLASS : "border-border bg-surface"} transition-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
    disabled || hideOpen ? "cursor-default" : "hover:bg-surface-muted cursor-pointer"
  }`;

  const menuItems: ActionMenuItem[] = [
    ...(openFull ? [{ label: "Mở trong Tri thức", icon: ArrowRight01Icon, onSelect: openFull }] : hideOpen ? [] : [{
      label: openLabel,
      icon: href ? ExternalLinkIcon : EyeIcon,
      onSelect: () => { if (href) window.open(href, "_blank", "noopener,noreferrer"); else onOpen(); },
      disabledReason: disabled ? disabledReason : undefined,
    }]),
    ...(onScope ? [{ label: "Đổi phạm vi liên kết", icon: ConnectIcon, onSelect: onScope }] : []),
    ...(onShare ? [{ label: shareLabel, icon: UserMultipleIcon, onSelect: onShare }] : []),
    ...(onRetrieval ? [{ label: RETRIEVAL_COPY.menu, icon: Chat01Icon, onSelect: onRetrieval }] : []),
    { label: removeLabel, icon: Delete01Icon, onSelect: onRemove, destructive: true, disabledReason: removeBlocked },
  ];
  // Unavailable resource: one trash button to detach it (the only thing left to do with it).
  const actionsMenu = revoked ? <span className="self-center"><RevokedRemoveButton label={`${removeLabel} ${name}`} onRemove={onRemove} /></span> : (
    <div className={`shrink-0 ${twoLine ? "self-center" : ""}`} onClick={e => { e.preventDefault(); e.stopPropagation(); }}>
      <ActionMenu items={menuItems} triggerLabel={`Thao tác với ${name}`} />
    </div>
  );

  const chevron = expanded === undefined || revoked ? null : (
    <HugeiconsIcon icon={ChevronDownIcon} size={14} strokeWidth={1.5} aria-hidden className={`shrink-0 text-muted-foreground transition-transform ${twoLine ? "self-center" : ""} ${expanded ? "rotate-180" : ""}`} />
  );
  const rowInner = twoLine ? (
    <>
      <HugeiconsIcon icon={icon} size={13} className={`${revoked ? "text-destructive" : "text-muted-foreground"} shrink-0 mt-0.5`} />
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-medium truncate ${disabled ? "text-muted-foreground" : ""}`} title={name}>{name}</div>
        {summary && <div className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">{summary}</div>}
        {chip && <div className="flex items-center gap-1 mt-1">{chip}</div>}
        {revoked?.id && <RevokedReason type={revoked.type} id={revoked.id} className="mt-1" />}
      </div>
      {chevron}
      {actionsMenu}
    </>
  ) : (
    <>
      <HugeiconsIcon icon={icon} size={13} className={`${revoked ? "text-destructive" : "text-muted-foreground"} shrink-0`} />
      <span className={`text-sm font-medium flex-1 truncate ${disabled ? "text-muted-foreground" : ""}`} title={name}>{name}</span>
      <span className="shrink-0">{chip}</span>
      {chevron}
      {actionsMenu}
    </>
  );

  const row = href && !disabled && !hideOpen ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={rowClassName}>{rowInner}</a>
  ) : (
    <div
      role={disabled || hideOpen ? undefined : "button"}
      tabIndex={disabled || hideOpen ? undefined : 0}
      aria-expanded={expanded}
      onClick={disabled || hideOpen ? undefined : onOpen}
      onKeyDown={disabled || hideOpen ? undefined : (e => { if (e.key === "Enter") onOpen(); })}
      className={rowClassName}
    >
      {rowInner}
    </div>
  );

  if (!disabled) return row;
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>{row}</TooltipTrigger>
      <TooltipContent>{disabledReason}</TooltipContent>
    </Tooltip>
  );
}


/** Card "..." menu for section=knowledge's card grid (Round 6 Prompt K) — same action set as
 * Console's own /knowledge card menu (Mở / Đổi tên / Chia sẻ / Xóa), with `openOnly` for the
 * synthetic "Cá nhân" card, which isn't a real Knowledge Base record and so only ever offers
 * "Mở". The destructive action is "Gỡ liên kết": it only detaches the KB from this Agent, without
 * touching the KB's Console listing or its attachment to any other Agent. */
function AgentKbCardMenu({ onOpen, onEdit, onScope, onShare, onRetrieval, onDetach, onDelete, editBlocked, shareBlocked, removeBlocked, openBlocked, openOnly }: {
  onOpen: () => void; onEdit?: () => void; onScope?: () => void; onShare?: () => void; onRetrieval?: () => void; onDetach?: () => void; onDelete?: () => void;
  editBlocked?: string; shareBlocked?: string; removeBlocked?: string; openBlocked?: string; openOnly?: boolean;
}) {
  const items: ActionMenuItem[] = openOnly
    ? [{ label: "Xem chi tiết", icon: EyeIcon, onSelect: onOpen }]
    : [
        { label: "Xem chi tiết", icon: EyeIcon, onSelect: onOpen, disabledReason: openBlocked },
        ...(onEdit ? [{ label: "Đổi tên", icon: PencilEdit01Icon, onSelect: onEdit, disabledReason: editBlocked }] : []),
        ...(onScope ? [{ label: "Đổi phạm vi liên kết", icon: ConnectIcon, onSelect: onScope, disabledReason: removeBlocked }] : []),
        ...(onShare ? [{ label: "Chia sẻ", icon: UserMultipleIcon, onSelect: onShare, disabledReason: shareBlocked }] : []),
        ...(onRetrieval ? [{ label: RETRIEVAL_COPY.menu, icon: Chat01Icon, onSelect: onRetrieval, disabledReason: shareBlocked }] : []),
        ...(onDetach ? [{ label: "Gỡ khỏi Nhân sự số", icon: Delete01Icon, onSelect: onDetach, destructive: true, disabledReason: removeBlocked }] : []),
        ...(onDelete ? [{ label: "Xóa", icon: Delete01Icon, onSelect: onDelete, destructive: true, disabledReason: removeBlocked }] : []),
      ];
  return <ActionMenu items={items} triggerLabel="Thao tác với kho tri thức" />;
}


/** One Knowledge Base card — restyled to match SkillsAgentTab/GuardrailsAgentTab's card (p-4
 * border bg-white, opacity-60 when inactive, Switch + menu in the bottom row) so all three
 * "attached resource" grids in Agent Details read as one consistent card system. `icon` is a
 * fully-formed node (the same tinted tile Console uses — see KnowledgeTypeIcon) rather than a
 * bare glyph, so a real linked KB renders with the exact same color coding as its Console card. */
function AgentKbCard({ icon, name, description, onOpen, menu, scope, revoked, answerNote, meta, origin, blockedReason }: {
  /** Linked knowledge base only: "Từ Space · Mai Hoang", on its own line so it never gets cut. */
  origin?: string;
  icon: React.ReactNode; name: string; description?: string;
  /** "6 tài liệu · 1 đang xử lý · Từ Space · Mai Hoang" - what's inside before opening it. */
  meta?: string;
  /** The Digital Worker's own knowledge base: "Trả lời: Mọi người trò chuyện với Nhân sự số này"
   * (Production) - who gets answers from it follows the Digital Worker's own audience. */
  answerNote?: boolean;
  onOpen: () => void; menu: React.ReactNode;
  /** Linked knowledge bases only: "Toàn bộ kho" / "8 mục được chọn", or a warning when the
   * chosen items are gone from the knowledge base. */
  scope?: { label: string; empty: boolean };
  /** Linked knowledge base whose owner revoked this Agent's access. */
  revoked?: { ownerName: string; deletedBy?: string; id?: string };
  /** The viewer may not open this knowledge base (no View permission on it): the card stays in
   * the list so the Builder knows it is attached, but it cannot be opened. */
  blockedReason?: string;
}) {
  const card = (
    <div
      role={blockedReason ? undefined : "button"}
      tabIndex={0}
      aria-disabled={blockedReason ? true : undefined}
      onClick={blockedReason ? undefined : onOpen}
      onKeyDown={blockedReason ? undefined : (e => { if (e.key === "Enter") onOpen(); })}
      className={`flex flex-col gap-3 p-4 rounded-xl border ${revoked ? REVOKED_ROW_CLASS : blockedReason ? "border-border bg-surface-muted/40" : "border-border bg-white hover:border-primary/30"} transition-base ${blockedReason ? "cursor-default" : "hover:shadow-soft cursor-pointer"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
    >
      <div className="flex items-start gap-3">
        {icon}
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold truncate">{name}</div>
          {meta && <div className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums" title={meta}>{meta}</div>}
          {origin && <div className="text-xs text-muted-foreground truncate" title={origin}>{origin}</div>}
        </div>
      </div>
      {revoked?.id ? <RevokedReason type="knowledge" id={revoked.id} className="flex-1" /> : (
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 flex-1">
          {description || <span className="italic">Chưa có mô tả</span>}
        </p>
      )}
      {answerNote && !revoked && (
        <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <HugeiconsIcon icon={UserMultipleIcon} size={13} className="shrink-0 mt-px" />
          <span className="flex-1">Trả lời: Mọi người trò chuyện với Nhân sự số này</span>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <span tabIndex={0} onClick={e => e.stopPropagation()} className="shrink-0 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm" aria-label="Ai nhận câu trả lời từ kho này">
                <HugeiconsIcon icon={InformationCircleIcon} size={13} />
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">Kho riêng trả lời cùng đối tượng với Nhân sự số. Để giới hạn, chỉnh đối tượng ở Kênh triển khai.</TooltipContent>
          </Tooltip>
        </div>
      )}
      <div className={`flex items-center gap-2 mt-1 ${scope || revoked ? "justify-between" : "justify-end"}`}>
        {revoked && <span onClick={e => e.stopPropagation()}><RevokedChip ownerName={revoked.ownerName} type="knowledge" deletedBy={revoked.deletedBy} id={revoked.id} /></span>}
        {!revoked && scope && (
          scope.empty ? (
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild><span className="chip chip-warning min-w-0 truncate">Chưa chọn mục nào</span></TooltipTrigger>
              <TooltipContent className="max-w-xs">Các mục đã chọn không còn trong kho. Chọn lại phạm vi để Nhân sự số tiếp tục tra cứu.</TooltipContent>
            </Tooltip>
          ) : <span className="chip chip-muted min-w-0 truncate">{scope.label}</span>
        )}
        {menu}
      </div>
    </div>
  );
  if (!blockedReason) return card;
  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent className="max-w-xs">{blockedReason}</TooltipContent>
    </Tooltip>
  );
}


/** section=knowledge (Agent Details → Knowledge → "Tri thức của Agent"). Same section layout as
 * Skills/Guardrails in Agent Details: the Agent's own knowledge bases first ("Chỉ Agent này"),
 * then knowledge bases linked from the Space. An own knowledge base is a real knowledge base -
 * folders, documents, websites, FAQ and permissions work exactly like in the Space library. */
function KnowledgeTab({ agentId }: { agentId: string }) {
  const [params, setParams] = useSearchParams();
  // Older links (and the Instructions sidebar) may still carry view=own from the former
  // "Cá nhân" page - drop it, the grid now holds everything.
  useEffect(() => {
    if (!params.has("view") && !params.has("quickAdd")) return;
    const next = new URLSearchParams(params);
    next.delete("view"); next.delete("quickAdd"); next.delete("itemId"); next.delete("kind");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A knowledge base / document opens inside this content area (Production): the Digital Worker
  // header and left menu stay, and the browser Back button closes it instead of leaving the page.
  const kbDrill = useDrillParam("kb", ["file"]);
  const fileDrill = useDrillParam("file");
  if (kbDrill.value) {
    return (
      <KnowledgeBaseView
        key={kbDrill.value}
        kbId={kbDrill.value}
        variant="agent"
        agentId={agentId}
        backLabel="Tri thức của Nhân sự số"
        onBack={kbDrill.close}
        openDocId={fileDrill.value}
        onOpenDoc={fileDrill.open}
        onCloseDoc={fileDrill.close}
        onDeleted={kbDrill.close}
        onOpenChannels={() => setParams({ tab: "channels" })}
      />
    );
  }
  return <AgentKnowledgeGrid agentId={agentId} onOpenKb={kbDrill.open} />;
}

/** Who may do what with knowledge inside an Agent (same rule as useAgentContextAccess):
 * - Change the Agent's knowledge (create own KB, link, unlink): whoever can build this Agent.
 * - Rename / "Ai được dùng" / "Agent trả lời cho ai" / delete a KB: its owner, and only if
 *   their Role has Build / Publish / Delete for Knowledge.
 * Messages explain which of the two is missing. */
const NO_AGENT_BUILD = "Bạn chưa có quyền chỉnh sửa Nhân sự số này.";
function kbActionBlocks(kb: { ownerId: string; agentOnlyFor?: string; sharing?: { mode: string } }, kbAccess: ReturnType<typeof useGroupAccess>, agentLevel?: "owner" | "edit" | "view" | null) {
  const isOwner = kb.ownerId === KB_CURRENT_USER.id;
  const spaceAdmin = kbAccess.hasPermission("manage") && kbAccess.scopeOf("manage") === "all";
  // Added to the Agent at "Chỉnh sửa": edits the Agent's own knowledge bases ("Chỉ Agent này")
  // like their owner. A knowledge base from the Space library is view-and-use only.
  const collaborator = !isOwner && !spaceAdmin && agentLevel === "edit";
  const notMine = !kb.agentOnlyFor && !spaceAdmin
    ? "Kho tri thức của Space - Bạn chỉ xem và dùng được trong Nhân sự số này."
    : collaborator ? undefined : "Chỉ chủ sở hữu mới có thể sửa kho tri thức này.";
  return {
    edit: !isOwner ? notMine : !kbAccess.hasPermission("manage") ? "Vai trò của bạn chưa có quyền sửa kho tri thức." : undefined,
    share: !isOwner ? "Chỉ chủ sở hữu mới đổi được quyền của kho tri thức này." : !kbAccess.hasPermission("publish") ? "Vai trò của bạn chưa có quyền đổi quyền kho tri thức." : undefined,
    del: !isOwner ? (collaborator && kb.agentOnlyFor ? undefined : "Chỉ chủ sở hữu mới xóa được kho tri thức này.") : !kbAccess.hasPermission("delete") ? "Vai trò của bạn chưa có quyền xóa kho tri thức." : undefined,
  };
}
function useCanBuildAgent(agentId: string) {
  const agentAccess = useGroupAccess("agents");
  const level = useAgentAccessLevel(agentId);
  const rec = AGENTS.find(a => a.id === agentId);
  if (!rec || level === "owner" || level === "edit") return true;
  if (level === "view") return false;
  return agentAccess.canAct("manage", isOwnedOrShared(rec, agentAccess.userId));
}

function AgentKnowledgeGrid({ agentId, onOpenKb }: { agentId: string; onOpenKb: (kbId: string) => void }) {
  const kbAccess = useGroupAccess("knowledge");
  const canBuildAgent = useCanBuildAgent(agentId);
  const agentLevelForKb = useAgentAccessLevel(agentId);
  const kbCollaborator = useIsAgentCollaborator(agentId);
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  void tick;

  const [searchInput, setSearchInput] = useState("");
  const [showAttach, setShowAttach] = useState(false);
  const [showCreateKb, setShowCreateKb] = useState(false);
  const [editKbTarget, setEditKbTarget] = useState<KnowledgeBase | null>(null);
  const [shareKbTarget, setShareKbTarget] = useState<KnowledgeBase | null>(null);
  const [retrievalKbTarget, setRetrievalKbTarget] = useState<KnowledgeBase | null>(null);
  const [detachKbTarget, setDetachKbTarget] = useState<KnowledgeBase | null>(null);
  const [deleteKbTarget, setDeleteKbTarget] = useState<KnowledgeBase | null>(null);
  // "Đổi phạm vi liên kết" reopens the link popup focused on that knowledge base.
  const [scopeKbId, setScopeKbId] = useState<string | null>(null);

  const attachedKbs = knowledgeStore.listAttachedConsoleKbIds(agentId)
    .map(kid => knowledgeBaseStore.get(kid))
    .filter((kb): kb is KnowledgeBase => !!kb);
  const ownKbs = attachedKbs.filter(kb => kb.agentOnlyFor === agentId);
  const linkedKbs = attachedKbs.filter(kb => kb.agentOnlyFor !== agentId)
    .sort((a, b) => Number(isResourceRevoked(agentId, "knowledge", b.id)) - Number(isResourceRevoked(agentId, "knowledge", a.id)));
  const revokedKbCount = linkedKbs.filter(kb => isResourceRevoked(agentId, "knowledge", kb.id)).length;

  const q = searchInput.trim().toLowerCase();
  const matches = (kb: KnowledgeBase) => !q || kb.name.toLowerCase().includes(q);
  const filteredOwn = ownKbs.filter(matches);
  const filteredLinked = linkedKbs.filter(matches);

  const renderCardFor = (kb: KnowledgeBase) => {
    const isOwn = kb.agentOnlyFor === agentId;
    const blocks = kbActionBlocks(kb, kbAccess, agentLevelForKb);
    // Opens in place (section=knowledge&kb=…), like Skills / Guardrails details on this page.
    const onOpen = () => onOpenKb(kb.id);
    // Linked from the Space and the viewer has no View permission on it: listed, not openable.
    const cannotView = !isOwn && !kbAccess.canSeeAll && !isKbAccessibleTo(kb, kbAccess.userId)
      && !(kbAccess.hasPermission("view") || kbAccess.hasPermission("manage"));
    const blockedReason = cannotView ? "Bạn không có quyền xem kho tri thức này. Liên hệ " + kb.ownerName + " nếu cần được chia sẻ." : undefined;
    return (
      <AgentKbCard
        key={kb.id}
        blockedReason={blockedReason}
        icon={<KnowledgeTypeIcon type={kb.type} className="w-10 h-10 rounded-xl" />}
        name={kb.name}
        description={kb.description}
        answerNote={isOwn}
        meta={(() => {
          const files = knowledgeDocumentStore.list(kb.id).filter(d => !d.isFolder);
          const busy = files.filter(d => d.status === "pending" || d.status === "processing").length;
          const failed = files.filter(d => d.status === "failed").length;
          return [
            `${files.length} tài liệu`,
            busy ? `${busy} đang xử lý` : "",
            failed ? `${failed} lỗi` : "",
          ].filter(Boolean).join(" · ");
        })()}
        origin={!isOwn ? `Từ Space · ${kb.ownerId === KB_CURRENT_USER.id ? "Bạn" : kb.ownerName}` : undefined}
        onOpen={onOpen}
        revoked={!isOwn && isResourceRevoked(agentId, "knowledge", kb.id) ? { ownerName: kb.ownerName, deletedBy: kb.deletedFromSpace?.byName, id: kb.id } : undefined}
        scope={!isOwn && PARTIAL_LINK_ENABLED ? scopeLabel(kb.id, knowledgeStore.getLinkScope(agentId, kb.id)) : undefined}
        menu={
          <AgentKbCardMenu
            onOpen={onOpen}
            openBlocked={blockedReason}
            onEdit={isOwn ? () => setEditKbTarget(kb) : undefined}
            onShare={isOwn && !isResourceRevoked(agentId, "knowledge", kb.id) ? () => setShareKbTarget(kb) : undefined}
            onDetach={isOwn ? undefined : () => setDetachKbTarget(kb)}
            onDelete={isOwn ? () => setDeleteKbTarget(kb) : undefined}
            editBlocked={blocks.edit}
            shareBlocked={blocks.share}
            removeBlocked={isOwn ? blocks.del : !canBuildAgent ? NO_AGENT_BUILD : undefined}
          />
        }
      />
    );
  };

  const emptyBox = (title: string, hint: string) => (
    <div className="rounded-lg border border-dashed border-border p-8 text-center">
      {title ? <p className="text-sm font-medium mb-1">{title}</p> : <HugeiconsIcon icon={ConnectIcon} size={20} className="mx-auto mb-2 text-muted-foreground" />}
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );

  const sectionHeader = (label: string, count: number) => (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-xs font-bold uppercase tracking-wide text-foreground">{label}</span>
      <span className="min-w-[20px] h-5 px-1 rounded-full bg-surface-muted text-muted-foreground text-xs font-semibold flex items-center justify-center">{count}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );

  const noMatch = <p className="text-sm text-muted-foreground text-center py-6">Không tìm thấy kho tri thức phù hợp.</p>;
  const GRID = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4";

  return (
    <div className="p-8 max-w-6xl mx-auto w-full space-y-8 animate-fade-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-xl font-semibold">Tri thức của Nhân sự số</h2>
          <p className="text-sm text-muted-foreground mt-0.5 max-w-2xl">Kho tri thức Nhân sự số này dùng để tra cứu khi trả lời. Gồm kho riêng của Nhân sự số và kho liên kết từ Space.</p>
          {revokedKbCount > 0 && <div className="mt-3 max-w-2xl"><RevokedBanner count={revokedKbCount} /></div>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => canBuildAgent && setShowAttach(true)} disabled={!canBuildAgent} title={!canBuildAgent ? NO_AGENT_BUILD : undefined} className="h-9 px-4 rounded-lg border border-border bg-white hover:bg-surface-muted text-sm font-medium flex items-center gap-1.5 transition-base whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
            <HugeiconsIcon icon={ConnectIcon} size={14} /> Liên kết kho tri thức có sẵn
          </button>
          <button onClick={() => canBuildAgent && setShowCreateKb(true)} disabled={!canBuildAgent} title={!canBuildAgent ? NO_AGENT_BUILD : undefined} className="btn-primary h-9 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
            <HugeiconsIcon icon={Add01Icon} size={14} /> Tạo mới
          </button>
        </div>
      </div>

      <div className="relative w-full sm:w-72">
        <HugeiconsIcon icon={Search01Icon} size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          placeholder="Tìm kho tri thức..."
          className="h-9 w-full pl-8 pr-3 rounded-lg bg-surface-muted border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
      </div>

      <div>
        {sectionHeader("Tri thức riêng của Nhân sự số", filteredOwn.length)}
        {ownKbs.length === 0 ? (
          emptyBox("Chưa có kho tri thức riêng", "Tạo kho tri thức để tải lên tài liệu chỉ Nhân sự số này dùng.")
        ) : filteredOwn.length === 0 ? noMatch : (
          <div className={GRID}>{filteredOwn.map(renderCardFor)}</div>
        )}
      </div>

      <div>
        {sectionHeader("Kho tri thức đã liên kết", filteredLinked.length)}
        {linkedKbs.length === 0 ? (
          emptyBox("", "Liên kết một kho tri thức có sẵn trong Space để dùng lại ở đây.")
        ) : filteredLinked.length === 0 ? noMatch : (
          <div className={GRID}>{filteredLinked.map(renderCardFor)}</div>
        )}
      </div>

      {(showAttach || scopeKbId) && (
        <AttachConsoleKnowledgeBaseModal
          agentId={agentId}
          userId={KB_CURRENT_USER.id}
          initialFocusKbId={scopeKbId ?? undefined}
          onClose={() => { setShowAttach(false); setScopeKbId(null); refresh(); }}
        />
      )}
      {showCreateKb && (
        <CreateKnowledgeBaseModal
          open={showCreateKb}
          agentOnlyFor={agentId}
          onClose={() => setShowCreateKb(false)}
          onCreated={kb => { knowledgeStore.attachConsoleKb(agentId, kb.id); refresh(); }}
        />
      )}
      {editKbTarget && (
        <CreateKnowledgeBaseModal open={!!editKbTarget} editingKb={editKbTarget} onClose={() => setEditKbTarget(null)} onCreated={refresh} />
      )}
      {retrievalKbTarget && (
        <RetrievalScopeModal
          name={retrievalKbTarget.name}
          value={retrievalKbTarget.querySharing}
          onSave={q => knowledgeBaseStore.updateQuerySharing(retrievalKbTarget.id, q)}
          onClose={() => { setRetrievalKbTarget(null); refresh(); }}
        />
      )}
      {shareKbTarget && (
        <ShareKnowledgeBaseModal
          open={!!shareKbTarget}
          name={shareKbTarget.name}
          ownerName={shareKbTarget.ownerName}
          sharing={shareKbTarget.sharing}
          resourceOwnerId={shareKbTarget.ownerId}
          attachedAgentIds={shareKbTarget.attachedByAgentIds}
          agentOnlyFor={shareKbTarget.agentOnlyFor ?? agentOnlyForIn(shareKbTarget, agentId)}
          onSave={sharing => {
            // Sharing an Agent-only knowledge base opens it to the Space ("Đã liên kết"). Turning
            // sharing off on one this Agent created takes it back here; others stay in the Space.
            if (shareKbTarget.agentOnlyFor) knowledgeBaseStore.updateSharing(shareKbTarget.id, sharing);
            else saveSharingInAgent("knowledge", shareKbTarget, agentId, sharing, s => knowledgeBaseStore.updateSharing(shareKbTarget.id, s));
          }}
          onClose={() => { setShareKbTarget(null); refresh(); }}
        />
      )}
      <AlertDialog open={!!detachKbTarget} onOpenChange={v => !v && setDetachKbTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ kho tri thức khỏi Nhân sự số?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ không còn tra cứu được nội dung trong kho này. Kho tri thức vẫn được giữ nguyên.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachKbTarget) knowledgeStore.detachConsoleKb(agentId, detachKbTarget.id); setDetachKbTarget(null); refresh(); }}
            >
              Gỡ khỏi Nhân sự số
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deleteKbTarget} onOpenChange={v => !v && setDeleteKbTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa kho tri thức?</AlertDialogTitle>
            <AlertDialogDescription>Kho "{deleteKbTarget?.name}" cùng toàn bộ thư mục và tài liệu bên trong sẽ bị xóa vĩnh viễn. Hành động này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteKbTarget) { knowledgeStore.deleteOwnKb(agentId, deleteKbTarget.id); toast.success(`Đã xóa kho tri thức "${deleteKbTarget.name}".`); }
                setDeleteKbTarget(null); refresh();
              }}
            >
              Xóa kho tri thức
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const KNOWLEDGE_ITEM_ROW_MENU_WIDTH = 224; // w-56
const KNOWLEDGE_ITEM_ROW_MENU_HEIGHT_ESTIMATE = 190; // 4 items + danger separator + padding

function KnowledgeItemRowMenu({ onOpen, openLabel = "Xem chi tiết", onShare, onRetrieval, onReprocess, onDelete, reprocessDisabled, reprocessTooltip }: {
  onOpen: () => void; openLabel?: string; onShare: () => void; onRetrieval: () => void; onReprocess: () => void; onDelete: () => void;
  reprocessDisabled?: boolean; reprocessTooltip?: string;
}) {
  const items: ActionMenuItem[] = [
    { label: openLabel, icon: ExternalLinkIcon, onSelect: onOpen },
    { label: ACCESS_COPY.menu, icon: UserMultipleIcon, onSelect: onShare },
    { label: RETRIEVAL_COPY.menu, icon: Chat01Icon, onSelect: onRetrieval },
    { label: "Xử lý lại", icon: CircleArrowReload01Icon, onSelect: onReprocess, disabledReason: reprocessDisabled ? (reprocessTooltip ?? "Chưa thể xử lý lại nguồn này.") : undefined },
    { label: "Xóa", icon: Delete01Icon, onSelect: onDelete, destructive: true },
  ];
  return <ActionMenu items={items} triggerLabel="Thao tác với nguồn tri thức" width={224} />;
}

/* ============ TASKS LIST ============ */
function TasksList({ agentId }: { agentId: string }) {
  const tasks = [
    { id: "lock-card", name: "Lock credit card", type: "Workflow", steps: 5, version: "v3", updated: "2m ago", status: "active" },
    { id: "lookup", name: "Product information lookup", type: "QnA", steps: 2, version: "v1", updated: "1d ago", status: "active" },
    { id: "schedule", name: "Schedule consultation", type: "Workflow", steps: 4, version: "v2", updated: "3d ago", status: "draft" },
  ];
  return (
    <div className="p-8 w-full animate-fade-up">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 className="font-display text-xl font-semibold">Tasks</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Each task is a self-contained skill. Click to open the full editor.</p>
        </div>
        <button className="btn-primary h-9"><HugeiconsIcon icon={Add01Icon} size={13} /> New task</button>
      </div>

      <div className="rounded-xl bg-surface border border-border overflow-hidden">
        <div className="grid grid-cols-[1fr,110px,80px,80px,110px,40px] gap-3 px-5 py-3 bg-surface-muted section-eyebrow">
          <div>Task</div><div>Type</div><div>Steps</div><div>Version</div><div>Updated</div><div></div>
        </div>
        {tasks.map(t => (
          <Link
            key={t.id}
            to={`/agents/${agentId}/tasks/${t.id}`}
            className="grid grid-cols-[1fr,110px,80px,80px,110px,40px] gap-3 px-5 py-3.5 border-t border-border items-center hover:bg-surface-muted/50 transition-base group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-2 h-2 rounded-full ${t.status === "active" ? "bg-success" : "bg-muted-foreground/40"}`} />
              <span className="text-sm font-medium truncate">{t.name}</span>
            </div>
            <div><span className={`chip ${t.type === "Workflow" ? "chip-accent" : "chip-primary"} text-xs`}>{t.type}</span></div>
            <div className="text-xs font-mono">{t.steps}</div>
            <div className="text-xs"><span className="chip text-xs">{t.version}</span></div>
            <div className="text-xs text-muted-foreground">{t.updated}</div>
            <HugeiconsIcon icon={ArrowRight01Icon} size={13} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-base" />
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ============ ADVANCED (consolidated) ============ */
function AdvancedTab() {
  const [active, setActive] = useState("opening");
  const groups = [
    { id: "opening", label: "Opening questions", desc: "Suggested first messages shown to users." },
    { id: "suggest", label: "Auto-suggestion", desc: "Follow-up prompts surfaced after each reply." },
    { id: "ref", label: "Show references", desc: "Display source citations alongside answers." },
    { id: "convo", label: "Conversation memory", desc: "Nhân sự số nhớ ngữ cảnh trong bao lâu." },
    { id: "topics", label: "Topics", desc: "Giới hạn Nhân sự số trong các chủ đề đã định." },
    { id: "reminders", label: "Reminders", desc: "Scheduled nudges and re-engagement." },
    { id: "auth", label: "Credentials", desc: "Secret và API token riêng của Nhân sự số." },
  ];
  return (
    <div className="p-8 w-full animate-fade-up">
      <div className="mb-5">
        <h2 className="font-display text-xl font-semibold">Advanced</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Power-user settings consolidated in one place.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[220px,1fr] gap-6">
        <nav className="space-y-0.5">
          {groups.map(g => (
            <button
              key={g.id}
              onClick={() => setActive(g.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-base ${
                active === g.id ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {g.label}
            </button>
          ))}
        </nav>
        <div className="rounded-xl bg-surface border border-border p-6">
          <h3 className="font-display font-semibold text-base mb-1">{groups.find(g => g.id === active)?.label}</h3>
          <p className="text-xs text-muted-foreground mb-5">{groups.find(g => g.id === active)?.desc}</p>
          {active === "opening" ? (
            <div className="space-y-2">
              {["What products do you offer?", "How do I lock my card?", "Book a consultation"].map((q, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-muted">
                  <span className="text-xs font-mono text-muted-foreground w-6">#{i + 1}</span>
                  <input defaultValue={q} className="flex-1 bg-transparent text-sm outline-none" />
                  <button className="text-muted-foreground hover:text-destructive transition-base"><HugeiconsIcon icon={Delete01Icon} size={12} /></button>
                </div>
              ))}
              <button className="btn-ghost"><HugeiconsIcon icon={Add01Icon} size={11} /> Add question</button>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground py-8 text-center">Settings for this section.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============ MONITOR / PERFORMANCE ============ */
function PerformanceTab() {
  return (
    <div className="p-8 w-full space-y-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Performance</h2>
        <div className="flex items-center gap-1 bg-surface border border-border rounded-lg p-1">
          {["7d", "30d", "Custom"].map((t, i) => (
            <button key={t} className={`px-3 h-7 rounded text-xs font-medium transition-base ${i === 0 ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {t}
            </button>
          ))}
          <button className="ml-1 h-7 px-2 rounded hover:bg-surface-muted text-muted-foreground transition-base"><HugeiconsIcon icon={Download01Icon} size={13} /></button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map(m => (
          <div key={m.label} className="surface-card p-4">
            <div className="text-xs text-muted-foreground mb-1">{m.label}</div>
            <div className="font-display text-2xl font-semibold tracking-tight">{m.value}</div>
            <div className={`text-xs mt-1 ${m.trend === "up" ? "text-success" : "text-destructive"}`}>
              {m.trend === "up" ? "↑" : "↓"} {m.delta}
            </div>
          </div>
        ))}
      </div>

      <div className="surface-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-sm font-semibold">Conversations by day</h3>
          <span className="text-xs text-muted-foreground">Last 7 days</span>
        </div>
        <div className="flex items-end gap-2 h-40 mb-2">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end group cursor-pointer">
              <div
                className={`rounded-t-md transition-base ${i === 5 ? "bg-accent" : "bg-primary"} ${i !== 5 ? "opacity-70" : ""}`}
                style={{ height: `${h}%` }}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => (
            <div key={d} className="flex-1 text-center text-xs text-muted-foreground">{d}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* TOOLS — moved to src/components/tool-builder/AgentToolsTab.tsx */

function PublishAgentModal({ onClose, onPublish }: {
  onClose: () => void;
  onPublish: (audience: string) => void;
}) {
  const [audience, setAudience] = useState<"workspace" | "org" | "me">("workspace");

  const options = [
    {
      id: "workspace" as const, icon: UserGroupIcon, label: "Everyone in the Workspace",
      desc: "Mọi người trong Workspace dùng được Nhân sự số này sau khi publish.",
    },
    {
      id: "org" as const, icon: Building02Icon, label: "Company / Department", badge: "Coming soon", disabled: true,
      desc: "Chọn nhân viên cụ thể trong tổ chức được dùng Nhân sự số này.",
    },
    {
      id: "me" as const, icon: UserIcon, label: "Only me",
      desc: "Chỉ bạn dùng được - Nhân sự số vào thẳng mục Nhân sự số của tôi trong Workspace.",
    },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col animate-fade-up">
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-1">
          <div>
            <h2 className="text-xl font-bold">Publish Nhân sự số</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Chọn ai được dùng Nhân sự số này</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pt-5 pb-2">
          {/* Workspace row */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0" style={{ background: "#FEF3E2", color: "#C2703D" }}>
              TN
            </div>
            <span className="text-base font-medium">Trang Nguyen Huyen Workspace</span>
          </div>

          {/* Section label */}
          <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground mb-2.5">
            <HugeiconsIcon icon={UserGroupIcon} size={15} />
            Audience
          </div>

          {/* Options */}
          <div className="flex flex-col gap-2.5 mb-2">
            {options.map(opt => {
              const active = audience === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => !opt.disabled && setAudience(opt.id)}
                  className={`text-left rounded-xl border px-4 py-3.5 transition-base ${
                    opt.disabled
                      ? "border-border bg-surface-muted/60 opacity-70 cursor-not-allowed"
                      : active
                      ? "border-primary bg-primary-soft/40 ring-1 ring-primary"
                      : "border-border bg-surface-muted/60 hover:bg-surface-muted"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {!opt.disabled && (
                      <span className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${active ? "border-primary" : "border-border"}`}>
                        {active && <span className="w-2 h-2 rounded-full bg-primary" />}
                      </span>
                    )}
                    <HugeiconsIcon icon={opt.icon} size={16} className="text-foreground shrink-0" />
                    <span className="text-sm font-semibold">{opt.label}</span>
                    {opt.badge && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-surface border border-border text-muted-foreground">{opt.badge}</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed ml-6">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-5">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            onClick={() => { onPublish(audience); onClose(); }}
            className="btn-primary"
          >
            <HugeiconsIcon icon={Rocket01Icon} size={14} /> Publish
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function PublishSuccessModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col items-center text-center px-8 py-8 animate-fade-up">
        <div className="flex items-center justify-center gap-2 mb-2">
          <h2 className="text-xl font-bold text-success">Published successfully</h2>
          <HugeiconsIcon icon={CheckmarkCircle01Icon} size={22} className="text-success" />
        </div>
        <p className="text-sm text-muted-foreground mb-6">Nhân sự số đã được publish lên Workspace.</p>

        <div className="w-full text-left mb-6">
          <p className="text-sm font-semibold mb-2">Chia sẻ link công khai trên Workspace</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-11 px-3.5 rounded-xl border border-border bg-surface-muted flex items-center text-sm text-muted-foreground truncate">
              {url}
            </div>
            <button title="QR code" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
              <HugeiconsIcon icon={QrCode01Icon} size={18} />
            </button>
            <button onClick={handleCopy} title="Copy" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
              <HugeiconsIcon icon={copied ? CheckmarkCircle01Icon : Copy01Icon} size={18} className={copied ? "text-success" : ""} />
            </button>
            <a href={url} target="_blank" rel="noopener noreferrer" title="Open" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
              <HugeiconsIcon icon={ExternalLinkIcon} size={18} />
            </a>
          </div>
        </div>

        <button
          onClick={onClose}
          className="h-11 px-8 rounded-xl bg-success text-white text-sm font-semibold hover:opacity-90 transition-base"
        >
          Done
        </button>
      </div>
    </div>,
    document.body
  );
}

const AGENT_VERSIONS = [
  { id: "v1.0.2", date: "Aug 17, 2026" },
  { id: "v1.0.1", date: "Aug 17, 2026" },
  { id: "v1.0.0", date: "Aug 17, 2026" },
];

function VersionSelectModal({ currentVersion, onClose, onRelease }: {
  currentVersion: string;
  onClose: () => void;
  onRelease: (version: string) => void;
}) {
  const [selected, setSelected] = useState(currentVersion);
  const isSame = selected === currentVersion;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col px-6 py-6 animate-fade-up">
        {/* Header */}
        <div className="flex items-start justify-between mb-1">
          <h2 className="text-xl font-bold">Choose release version</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 -mt-1 -mr-1">
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>
        <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
          The version you choose will apply to all live channels.
        </p>

        {/* Version list */}
        <div className="flex flex-col gap-2.5 mb-4">
          {AGENT_VERSIONS.map(v => {
            const active = selected === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelected(v.id)}
                className={`text-left rounded-xl border px-4 py-3.5 transition-base ${
                  active ? "border-primary bg-primary-soft/40 ring-1 ring-primary" : "border-border bg-surface-muted/60 hover:bg-surface-muted"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base font-semibold font-mono">{v.id}</span>
                  {v.id === currentVersion && (
                    <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-white border border-border">
                      <span className="w-1.5 h-1.5 rounded-full bg-success" /> Live
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Released on {v.date}</p>
              </button>
            );
          })}
        </div>

        <p className="text-sm text-muted-foreground mb-5">
          {isSame ? `Re-release ${selected} to all channels.` : `Switch all channels to ${selected}.`}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button
            onClick={() => { onRelease(selected); onClose(); }}
            className="btn-primary"
          >
            {isSame ? "Re-release" : "Release"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

const AUDIENCE_INFO: Record<string, { name: string; sub: string }> = {
  workspace: { name: "Trang Nguyen Huyen Workspace", sub: "Everyone in Workspace" },
  org:       { name: "Trang Nguyen Huyen Workspace", sub: "Company / Department" },
  me:        { name: "Trang Nguyen Huyen", sub: "Only me" },
};

/* ============ Web widget configuration (right sheet) ============ */
const CUSTOMIZE_SUBTABS = [
  { id: "theme",   label: "Theme" },
  { id: "general", label: "General" },
  { id: "starter", label: "Starter" },
  { id: "welcome", label: "Welcome" },
  { id: "chat",    label: "Chat" },
] as const;

function CounterTextarea({ label, value, onChange, maxLength, placeholder }: { label: string; value: string; onChange: (v: string) => void; maxLength: number; placeholder?: string }) {
  return (
    <div>
      <p className="text-sm font-semibold mb-1.5">{label}</p>
      <div className="relative">
        <textarea
          value={value}
          maxLength={maxLength}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="ds-textarea w-full resize-none pb-6"
        />
        <span className="absolute right-3 bottom-2 text-xs text-muted-foreground">{value.length}/{maxLength}</span>
      </div>
    </div>
  );
}

function CounterField({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (v: string) => void; maxLength: number }) {
  return (
    <div>
      <p className="text-sm font-semibold mb-1.5">{label}</p>
      <div className="relative">
        <input
          value={value}
          maxLength={maxLength}
          onChange={e => onChange(e.target.value)}
          className="ds-input w-full pr-14"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{value.length}/{maxLength}</span>
      </div>
    </div>
  );
}

function SwitchField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`w-10 h-6 rounded-full p-0.5 transition-base shrink-0 ${checked ? "bg-[#22C55E]" : "bg-border-strong"}`}
      >
        <div className={`w-5 h-5 rounded-full bg-white shadow-soft transition-base ${checked ? "translate-x-4" : ""}`} />
      </button>
      <span className="text-sm">{label}</span>
    </label>
  );
}

function UploadBox({ hint }: { hint: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-16 h-16 rounded-xl bg-surface-muted flex items-center justify-center shrink-0">
        <HugeiconsIcon icon={Upload01Icon} size={18} className="text-muted-foreground" />
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{hint}</p>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="text-sm font-semibold mb-1.5">{label}</p>
      <div className="flex items-center gap-2">
        <label className="w-9 h-9 rounded-lg border border-border shrink-0 cursor-pointer overflow-hidden" style={{ background: value }}>
          <input type="color" value={value} onChange={e => onChange(e.target.value)} className="opacity-0 w-full h-full cursor-pointer" />
        </label>
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          className="ds-input w-32 font-mono text-xs uppercase"
        />
      </div>
    </div>
  );
}

function WebWidgetConfigModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"config" | "customize">("config");
  const [domains, setDomains] = useState<string[]>([""]);
  const [customizeTab, setCustomizeTab] = useState<typeof CUSTOMIZE_SUBTABS[number]["id"]>("theme");
  const [previewState, setPreviewState] = useState<"minimized" | "welcome" | "chat">("welcome");
  const [copied, setCopied] = useState<"url" | "code" | null>(null);

  const [theme, setTheme] = useState({
    background: "#FFFFFF",
    brand: "#0052CC",
    brandText: "#FFFFFF",
    customerBubble: "#0052CC",
    customerText: "#FFFFFF",
    botBubble: "#F4F4F5",
    botText: "#262626",
    header: "#0052CC",
  });
  const [general, setGeneral] = useState({ companyName: "" });
  const [starterGreeting, setStarterGreeting] = useState("Hi! How can I help you?");
  const [welcome, setWelcome] = useState({ enabled: true, guestMode: false, title: "Chat with Us", description: "How can I help you?", buttonLabel: "Start chat", placeholderInput: "Enter your name" });
  const [chat, setChat] = useState({ headerTitle: "Test", showLogoHeader: true, placeholderMessage: "Enter your message", aiDisclaimer: "" });

  const url = "https://agents.fpt.ai/live-chat/chat?tenant_id=01JED250RPXCYQE6MAVTNSQCAM";

  const embedCode = `<script>
  window.tovaAsyncInit = function() {
    tova.init({
      tenant_id: "01JED250RPXCYQE6MAVTNSQCAM",
      bot_code: "01JMVB17JRYN1VPBS7N1DWD5HD",
      ui_config: {
        position: "right",
        hide_greeting: false
      },
      extra: {}
    });
  };
  (function(d, s, id) {
    var js, fjs = d.getElementsByTagName(s)[0];
    if (d.getElementById(id)) return;
    js = d.createElement(s); js.id = id;
    js.src = "https://cdn.fpt.ai/tova/sdk.js";
    fjs.parentNode.insertBefore(js, fjs);
  })(document, "script", "tova-jssdk");
</script>`;

  const copy = (which: "url" | "code", text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  };

  const addDomain = () => setDomains(prev => [...prev, ""]);
  const removeDomain = (i: number) => setDomains(prev => prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev);
  const updateDomain = (i: number, v: string) => setDomains(prev => prev.map((d, idx) => idx === i ? v : d));

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className="relative z-10 h-full bg-white shadow-2xl flex flex-col shrink-0"
        style={{ width: "1100px", maxWidth: "95vw", animation: "slideInRight 0.22s ease" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 shrink-0 border-b border-border">
          <div>
            <h2 className="text-xl font-bold">Web client configuration</h2>
            <p className="text-sm text-muted-foreground mt-0.5">You can easily configure live-chat integration into your business website.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>

        {/* Top-level tabs */}
        <div className="px-6 pt-4 pb-1 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-muted w-fit">
            <button
              onClick={() => setTab("config")}
              className={`h-9 px-5 rounded-md text-sm font-semibold transition-base ${tab === "config" ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Config
            </button>
            <button
              onClick={() => setTab("customize")}
              className={`h-9 px-5 rounded-md text-sm font-semibold transition-base ${tab === "customize" ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Customize widget
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {tab === "config" ? (
            <div className="px-6 py-5">
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Cấu hình live chat cho website doanh nghiệp bằng cách khai báo các domain được phép. Sau đó dùng URL để trò chuyện trực tiếp với Nhân sự số hoặc nhúng script vào website.
              </p>

              {/* Whitelist domains */}
              <div className="mb-6">
                <div className="flex items-center gap-1.5 mb-1">
                  <p className="text-sm font-semibold">Whitelist domains</p>
                  <HugeiconsIcon icon={InformationCircleIcon} size={14} className="text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground italic mb-3">Whitelist domains below. Only domains added here be able to display the chat widget.</p>
                <div className="flex flex-col gap-2">
                  {domains.map((d, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        value={d}
                        onChange={e => updateDomain(i, e.target.value)}
                        placeholder="https://sampleurl.com"
                        className="ds-input flex-1"
                      />
                      <button
                        onClick={() => removeDomain(i)}
                        className="w-9 h-9 rounded-lg bg-surface-muted hover:bg-border/40 flex items-center justify-center text-muted-foreground transition-base shrink-0"
                      >
                        <HugeiconsIcon icon={MinusSignIcon} size={15} />
                      </button>
                      <button
                        onClick={addDomain}
                        className="w-9 h-9 rounded-lg bg-primary hover:opacity-90 flex items-center justify-center text-primary-foreground transition-base shrink-0"
                      >
                        <HugeiconsIcon icon={Add01Icon} size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* URL */}
              <div className="mb-6">
                <p className="text-sm font-semibold mb-1">URL</p>
                <p className="text-xs text-muted-foreground italic mb-3">Gửi URL này cho người dùng để trò chuyện với Nhân sự số.</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-11 px-3.5 rounded-xl border border-border bg-surface-muted flex items-center text-sm text-muted-foreground truncate font-mono">
                    {url}
                  </div>
                  <button title="QR code" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
                    <HugeiconsIcon icon={QrCode01Icon} size={18} />
                  </button>
                  <button onClick={() => copy("url", url)} title="Copy" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
                    <HugeiconsIcon icon={copied === "url" ? CheckmarkCircle01Icon : Copy01Icon} size={18} className={copied === "url" ? "text-success" : ""} />
                  </button>
                  <a href={url} target="_blank" rel="noopener noreferrer" title="Open" className="w-11 h-11 rounded-xl border border-border bg-surface hover:bg-surface-muted flex items-center justify-center text-foreground transition-base shrink-0">
                    <HugeiconsIcon icon={ExternalLinkIcon} size={18} />
                  </a>
                </div>
              </div>

              {/* Embed code */}
              <div>
                <p className="text-sm font-semibold mb-1">Embed code</p>
                <p className="text-xs text-muted-foreground italic mb-3">Copy this code and paste it before the closing &lt;/body&gt; tag on every page of your website.</p>
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="flex items-center justify-end px-3 py-2 bg-surface-muted border-b border-border">
                    <button onClick={() => copy("code", embedCode)} className="flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary transition-base">
                      <HugeiconsIcon icon={copied === "code" ? CheckmarkCircle01Icon : Copy01Icon} size={13} className={copied === "code" ? "text-success" : ""} />
                      {copied === "code" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="overflow-x-auto px-4 py-3 text-xs font-mono leading-relaxed bg-white max-h-72 overflow-y-auto">
                    <code>
                      {embedCode.split("\n").map((line, i) => (
                        <div key={i} className="flex">
                          <span className="text-muted-foreground/50 select-none w-6 text-right pr-3 shrink-0">{i + 1}</span>
                          <span className="text-foreground whitespace-pre">{line}</span>
                        </div>
                      ))}
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-0">
              {/* Settings */}
              <div className="flex-1 overflow-y-auto flex flex-col">
                <div className="flex items-center gap-6 px-6 shrink-0" style={{ height: "49px" }}>
                  {CUSTOMIZE_SUBTABS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => { setCustomizeTab(t.id); setPreviewState(t.id === "chat" ? "chat" : t.id === "starter" ? "minimized" : "welcome"); }}
                      className={`px-0 py-3.5 text-sm font-medium border-b-2 transition-base ${customizeTab === t.id ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="px-6 py-5">
                {customizeTab === "theme" && (
                  <div>
                    <ColorField label="Background color" value={theme.background} onChange={v => setTheme(t => ({ ...t, background: v }))} />
                    <div className="grid grid-cols-2 gap-x-8 gap-y-5 mt-5">
                      <ColorField label="Brand color" value={theme.brand} onChange={v => setTheme(t => ({ ...t, brand: v }))} />
                      <ColorField label="Brand Text" value={theme.brandText} onChange={v => setTheme(t => ({ ...t, brandText: v }))} />
                      <ColorField label="Customer bubble" value={theme.customerBubble} onChange={v => setTheme(t => ({ ...t, customerBubble: v }))} />
                      <ColorField label="Customer text" value={theme.customerText} onChange={v => setTheme(t => ({ ...t, customerText: v }))} />
                      <ColorField label="Bot bubble" value={theme.botBubble} onChange={v => setTheme(t => ({ ...t, botBubble: v }))} />
                      <ColorField label="Bot Text" value={theme.botText} onChange={v => setTheme(t => ({ ...t, botText: v }))} />
                    </div>
                    <div className="mt-5 max-w-[200px]">
                      <div className="flex items-center gap-2 mb-1.5">
                        <p className="text-sm font-semibold">Header</p>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-surface-muted border border-border text-muted-foreground">Solid</span>
                      </div>
                      <ColorField label="" value={theme.header} onChange={v => setTheme(t => ({ ...t, header: v }))} />
                    </div>
                    <button
                      onClick={() => setTheme({ background: "#FFFFFF", brand: "#0052CC", brandText: "#FFFFFF", customerBubble: "#0052CC", customerText: "#FFFFFF", botBubble: "#F4F4F5", botText: "#262626", header: "#0052CC" })}
                      className="text-xs font-medium text-primary hover:underline mt-6"
                    >
                      Reset default
                    </button>
                  </div>
                )}

                {customizeTab === "general" && (
                  <div className="flex flex-col gap-6 max-w-md">
                    <CounterField label="Company name" value={general.companyName} onChange={v => setGeneral(g => ({ ...g, companyName: v }))} maxLength={30} />
                    <div>
                      <p className="text-sm font-semibold mb-1.5">Chatbot icon</p>
                      <UploadBox hint="Images in 1:1 ratio with minimum size 256 \u00d7 256. Supports PNG/JPG/GIF formats" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold mb-1.5">Brand logo</p>
                      <UploadBox hint="Images in 1:1 ratio with minimum size 256 \u00d7 256. Supports PNG/JPG/GIF formats" />
                    </div>
                    <button
                      onClick={() => setGeneral({ companyName: "" })}
                      className="text-xs font-medium text-primary hover:underline w-fit"
                    >
                      Reset default
                    </button>
                  </div>
                )}

                {customizeTab === "starter" && (
                  <div className="flex flex-col gap-6 max-w-md">
                    <CounterField label="Greeting" value={starterGreeting} onChange={setStarterGreeting} maxLength={30} />
                    <button
                      onClick={() => setStarterGreeting("Hi! How can I help you?")}
                      className="text-xs font-medium text-primary hover:underline w-fit"
                    >
                      Reset default
                    </button>
                  </div>
                )}

                {customizeTab === "welcome" && (
                  <div className="flex flex-col gap-6 max-w-md">
                    <div className="flex items-center gap-8">
                      <SwitchField label="Welcome screen" checked={welcome.enabled} onChange={v => setWelcome(w => ({ ...w, enabled: v }))} />
                      <SwitchField label="Guest mode" checked={welcome.guestMode} onChange={v => setWelcome(w => ({ ...w, guestMode: v }))} />
                    </div>
                    <CounterField label="Title" value={welcome.title} onChange={v => setWelcome(w => ({ ...w, title: v }))} maxLength={30} />
                    <CounterField label="Description" value={welcome.description} onChange={v => setWelcome(w => ({ ...w, description: v }))} maxLength={90} />
                    <CounterField label="Button text" value={welcome.buttonLabel} onChange={v => setWelcome(w => ({ ...w, buttonLabel: v }))} maxLength={30} />
                    <CounterField label="Placeholder input" value={welcome.placeholderInput} onChange={v => setWelcome(w => ({ ...w, placeholderInput: v }))} maxLength={30} />
                    <button
                      onClick={() => setWelcome({ enabled: true, guestMode: false, title: "Chat with Us", description: "How can I help you?", buttonLabel: "Start chat", placeholderInput: "Enter your name" })}
                      className="text-xs font-medium text-primary hover:underline w-fit"
                    >
                      Reset default
                    </button>
                  </div>
                )}

                {customizeTab === "chat" && (
                  <div className="flex flex-col gap-6 max-w-md">
                    <SwitchField label="Show logo header" checked={chat.showLogoHeader} onChange={v => setChat(c => ({ ...c, showLogoHeader: v }))} />
                    <CounterField label="Placeholder message" value={chat.placeholderMessage} onChange={v => setChat(c => ({ ...c, placeholderMessage: v }))} maxLength={30} />
                    <CounterTextarea
                      label="AI Disclaimer"
                      value={chat.aiDisclaimer}
                      onChange={v => setChat(c => ({ ...c, aiDisclaimer: v }))}
                      maxLength={120}
                      placeholder="Eg. AI may provide inaccurate info. Double-check its responses."
                    />
                    <button
                      onClick={() => setChat(c => ({ ...c, showLogoHeader: true, placeholderMessage: "Enter your message", aiDisclaimer: "" }))}
                      className="text-xs font-medium text-primary hover:underline w-fit"
                    >
                      Reset default
                    </button>
                  </div>
                )}
                </div>
              </div>

              {/* Live preview */}
              <div className="w-[460px] shrink-0 p-4 flex flex-col min-h-0">
              <div className="flex-1 rounded-2xl border border-border shadow-md overflow-hidden flex flex-col min-h-0">
                <div className="flex items-center justify-center gap-5 shrink-0" style={{ height: "49px" }}>
                  {(["minimized", "welcome", "chat"] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setPreviewState(s)}
                      className={`px-0 py-3.5 text-sm font-medium capitalize border-b-2 transition-base ${previewState === s ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex-1 flex justify-end p-4 min-h-0">
                    {previewState === "minimized" && (
                      <div className="flex items-center gap-2.5 self-end">
                        {starterGreeting && (
                          <div
                            className="flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full shadow-md"
                            style={{ background: theme.brand }}
                          >
                            <span className="text-sm font-medium whitespace-nowrap" style={{ color: theme.brandText }}>{starterGreeting}</span>
                            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                              <HugeiconsIcon icon={ArrowRight01Icon} size={13} style={{ color: theme.brandText }} />
                            </span>
                          </div>
                        )}
                        <button
                          className="w-11 h-11 rounded-full flex items-center justify-center shadow-md shrink-0"
                          style={{ background: theme.brand }}
                        >
                          <HugeiconsIcon icon={Chat01Icon} size={18} className="text-white" />
                        </button>
                      </div>
                    )}
                    {previewState !== "minimized" && (
                      <div className="w-full h-full rounded-xl border border-border bg-white shadow-md overflow-hidden flex flex-col min-h-0">
                        <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ background: theme.header }}>
                          <div className="flex items-center gap-2">
                            {chat.showLogoHeader && (
                              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                                <HugeiconsIcon icon={Chat01Icon} size={13} style={{ color: theme.brandText }} />
                              </div>
                            )}
                            <span className="text-sm font-semibold" style={{ color: theme.brandText }}>{chat.headerTitle}</span>
                          </div>
                          <div className="flex items-center gap-2" style={{ color: theme.brandText }}>
                            <HugeiconsIcon icon={ArrowRight01Icon} size={13} className="rotate-[-45deg]" />
                            <span className="text-lg leading-none">–</span>
                          </div>
                        </div>
                        {previewState === "welcome" ? (
                          welcome.enabled ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-center px-6" style={{ background: theme.background }}>
                              <div className="w-16 h-16 rounded-2xl bg-primary-soft flex items-center justify-center mb-4">
                                <HugeiconsIcon icon={Chat01Icon} size={26} className="text-primary" />
                              </div>
                              <p className="text-base font-bold mb-1" style={{ color: theme.botText }}>{welcome.title}</p>
                              <p className="text-sm mb-5" style={{ color: theme.botText, opacity: 0.7 }}>{welcome.description}</p>
                              {!welcome.guestMode && (
                                <input
                                  readOnly
                                  placeholder={welcome.placeholderInput}
                                  className="w-full h-10 rounded-lg border border-border px-3 text-sm mb-2.5 placeholder:text-muted-foreground"
                                />
                              )}
                              <button className="w-full h-10 rounded-lg text-sm font-semibold" style={{ background: theme.customerBubble, color: theme.customerText }}>
                                {welcome.buttonLabel}
                              </button>
                            </div>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-1.5" style={{ background: theme.background }}>
                              <HugeiconsIcon icon={InformationCircleIcon} size={18} className="text-muted-foreground" />
                              <p className="text-xs text-muted-foreground">Welcome screen is disabled</p>
                            </div>
                          )
                        ) : (
                          <div className="flex-1 flex flex-col gap-2 p-3 overflow-y-auto min-h-0" style={{ background: theme.background }}>
                            <p className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground opacity-70">Today</p>

                            <div className="self-end max-w-[85%] rounded-xl rounded-tr-sm px-3 py-2 text-xs" style={{ background: theme.customerBubble, color: theme.customerText }}>
                              What kind of messages do you support?
                            </div>

                            {/* 1. Text + attachments */}
                            <div className="self-start max-w-[85%] flex flex-col gap-1.5">
                              <div className="rounded-xl rounded-tl-sm px-3 py-2 text-xs" style={{ background: theme.botBubble, color: theme.botText }}>
                                This is a plain text message.
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                <span className="flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-white text-[10px] font-semibold" style={{ color: "#D33B3B" }}>
                                  <span className="w-3.5 h-3.5 rounded bg-[#D33B3B] text-white flex items-center justify-center text-[6px] font-bold">PDF</span>
                                  Reference doc
                                </span>
                                <span className="px-2 py-1 rounded-lg border border-border bg-white text-[10px] font-semibold" style={{ color: theme.brand }}>1</span>
                                <span className="px-2 py-1 rounded-lg border border-border bg-white text-[10px] font-semibold" style={{ color: theme.brand }}>2</span>
                                <span className="flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-white text-[10px] font-semibold" style={{ color: theme.brand }}>
                                  <HugeiconsIcon icon={ExternalLinkIcon} size={10} /> Go to link
                                </span>
                              </div>
                            </div>

                            {/* 2. Button list */}
                            <div className="self-start max-w-[85%] flex flex-col gap-1.5 w-full">
                              <div className="rounded-xl rounded-tl-sm px-3 py-2 text-xs" style={{ background: theme.botBubble, color: theme.botText }}>
                                This is a button-list message.
                              </div>
                              <div className="flex flex-col gap-1.5 w-full">
                                <button className="w-full h-8 rounded-lg border text-xs font-semibold bg-white" style={{ borderColor: theme.brand, color: theme.brand }}>FPT AI</button>
                                <button className="w-full h-8 rounded-lg border text-xs font-semibold bg-white" style={{ borderColor: theme.brand, color: theme.brand }}>FPT Cloud</button>
                              </div>
                            </div>

                            {/* 3. Quick replies */}
                            <div className="self-start max-w-[85%] flex flex-col gap-1.5">
                              <div className="rounded-xl rounded-tl-sm px-3 py-2 text-xs" style={{ background: theme.botBubble, color: theme.botText }}>
                                Here are 3 quick replies.
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {["How can I help you?", "Thank you!", "Got it"].map(t => (
                                  <button key={t} className="px-2.5 py-1.5 rounded-full border text-[10px] font-semibold bg-white" style={{ borderColor: theme.brand, color: theme.brand }}>{t}</button>
                                ))}
                              </div>
                            </div>

                            {/* 4. Carousel */}
                            <div className="self-start flex flex-col gap-1.5" style={{ maxWidth: "100%" }}>
                              <div className="rounded-xl rounded-tl-sm px-3 py-2 text-xs w-fit" style={{ background: theme.botBubble, color: theme.botText }}>
                                This is a carousel message.
                              </div>
                              <div className="flex gap-2 overflow-x-auto pb-1">
                                {[{ title: "Visa Credit Card", sub: "Up to 5% cashback", color: theme.brand }, { title: "24/7 Support", sub: "Nói chuyện với nhân viên hỗ trợ", color: "#F5A623" }].map((c, i) => (
                                  <div key={i} className="shrink-0 rounded-lg border border-border bg-white overflow-hidden" style={{ width: "132px" }}>
                                    <div className="h-14 flex items-center justify-center text-[9px] font-bold text-white text-center px-2 leading-tight" style={{ background: c.color }}>{c.title}</div>
                                    <div className="p-2 flex flex-col gap-1">
                                      <p className="text-[10px] font-semibold leading-tight">{c.title}</p>
                                      <p className="text-[9px] text-muted-foreground leading-tight">{c.sub}</p>
                                      <button className="mt-1 h-6 rounded text-[9px] font-semibold" style={{ background: theme.customerBubble, color: theme.customerText }}>View details</button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="mt-auto pt-2 border-t border-border">
                              <div className="flex items-center gap-2">
                                <button className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground shrink-0 hover:bg-surface-muted transition-base">
                                  <HugeiconsIcon icon={Attachment01Icon} size={15} />
                                </button>
                                <div className="flex-1 h-9 rounded-xl border border-border bg-white flex items-center px-3 text-xs text-muted-foreground truncate">
                                  {chat.placeholderMessage}
                                </div>
                                <button className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: theme.customerBubble }}>
                                  <HugeiconsIcon icon={SentIcon} size={14} style={{ color: theme.customerText }} />
                                </button>
                              </div>
                              {chat.aiDisclaimer && (
                                <p className="text-[10px] text-muted-foreground text-center mt-1.5 leading-snug">{chat.aiDisclaimer}</p>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="text-center py-2 text-[11px] text-muted-foreground shrink-0 border-t border-border/60">
                          Powered by FPT.AI
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0">
          <button className="flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline">
            <HugeiconsIcon icon={CircleArrowReload01Icon} size={15} /> Remove configuration
          </button>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button onClick={onClose} className="btn-primary">Save configuration</button>
          </div>
        </div>
      </div>
      <style>{`@keyframes slideInRight{from{transform:translateX(100%)}to{transform:translateX(0)}}`}</style>
    </div>,
    document.body
  );
}

function DeployTab({ agentId, onViewTriggers, onViewVersions, onOpenPublish, onOpenCapabilities }: { agentId: string; onViewTriggers?: () => void; onViewVersions?: () => void; onOpenPublish?: () => void; onOpenCapabilities?: () => void }) {
  const access = useGroupAccess("agents");
  const ownedAgent = AGENTS.find(a => a.id === agentId);
  const isProc = ownedAgent?.kind === "process";
  const deployPerms = useAgentPerms(agentId ?? "new");
  const canPublishAgent = deployPerms && !deployPerms.owner ? deployPerms.perms.has("publish") : access.canAct("publish", ownedAgent ? isOwnedOrShared(ownedAgent, access.userId) : true);
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  const [showPublish, setShowPublish] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showWebWidgetConfig, setShowWebWidgetConfig] = useState(false);
  const [recipients, setRecipients] = useState<{ id: number; name: string; sub: string }[]>([]);
  const agentTriggers = triggerStore.list(agentId);
  const isAutomation = agentTriggers.length > 0;
  void tick;
  const publishState = agentPublishStore.get(agentId);
  const published = publishState.placement !== null;
  const servingVersion = publishState.version;
  // Automation counts as one live destination alongside external channels — otherwise the
  // header pill reads "Automation · v1.0.2" while this summary bar contradicts it with 0.
  const liveDestinationCount = publishState.channels.length + (published && isAutomation ? 1 : 0);

  // External channels (confirmed with Tyler 19/10): Workspace is just one channel. External
  // channels only ever run a version that has cleared review, every one of them runs the same
  // pinned version, and switching one ON / moving them to a newer version needs a Space Admin.
  // Switching one OFF only narrows who can reach the Agent, so it applies immediately.
  const channelRequest = governanceStore.getOpenRequestForResource("agent", agentId, "channels");
  const reviewPending = channelRequest?.channelsPurpose === "review";
  const updatePending = !!channelRequest && !reviewPending && !(channelRequest.channelsAdded ?? []).length;
  const pendingChannels = new Set(reviewPending ? [] : channelRequest?.channelsAdded ?? []);
  const latestApproved = agentPublishStore.latestApproved(agentId);
  const channelVersion = publishState.channelVersion;
  const channelsLive = publishState.channels.length > 0;
  /** The version a newly switched-on channel runs: the pinned one, else the newest approved. */
  const onVersion = channelVersion ?? latestApproved;
  const canUpdateChannels = channelsLive && !!latestApproved && !!channelVersion && compareVersions(latestApproved, channelVersion) > 0;
  const [channelConfirm, setChannelConfirm] = useState<{ id: string; mode: "on" | "off" } | null>(null);
  const [deployParams, setDeployParams] = useSearchParams();
  const channelTab: "deploy" | "external" = deployParams.get("ctab") === "external" ? "external" : "deploy";
  const setChannelTab = (t: "deploy" | "external") => {
    const next = new URLSearchParams(deployParams);
    if (t === "external") next.set("ctab", "external"); else next.delete("ctab");
    setDeployParams(next, { replace: true });
  };
  const [channelAsk, setChannelAsk] = useState<"review" | "update" | null>(null);
  const submitChannelRequest = (input: { channelsAdded?: string[]; version: string; purpose?: "review"; note: string }) => {
    const agent = getAgent(agentId);
    governanceStore.submit({
      kind: "channels", channelsAdded: input.channelsAdded ?? [], channelsPurpose: input.purpose, channels: publishState.channels,
      resourceType: "agent", resourceId: agentId, resourceName: agent.name, resourceIcon: agent.emoji,
      requesterId: KB_CURRENT_USER.id, requesterName: KB_CURRENT_USER.name,
      audience: publishState.audience === "community" ? "community" : publishState.audience === "group" ? "group" : "org",
      scopeSummary: publishState.scopeSummary, version: input.version,
      // Same Workspace scope the live version was approved with — unchanged by this request.
      workspaceTargets: governanceStore.listForResource("agent", agentId)
        .find(r => (r.kind ?? "publish") === "publish" && r.status === "approved" && r.version === servingVersion)?.workspaceTargets,
      note: input.note,
      resourceRefs: listAgentResourceRefs(agentId),
      selfApprove: channelSelfApprove,
    });
    refresh();
  };
  // Tyler 28/10: kênh ngoài cấu hình trước được; chỉ khi bật (publish lên kênh) mới cần duyệt.
  // Chưa có bản được duyệt thì yêu cầu bật kênh mang theo bản đang phục vụ để Space Admin duyệt luôn.
  const { isSpaceAdmin: channelSelfApprove } = useAgentReviewScope();
  const requestChannelOn = (id: string) => {
    const v = onVersion ?? servingVersion;
    submitChannelRequest({ channelsAdded: [id], version: v, note: `Bật kênh ${getChannelName(id)} với ${v}.` });
    toast.success(channelSelfApprove ? `Đã bật ${getChannelName(id)} với ${v}.` : `Đã gửi yêu cầu bật ${getChannelName(id)}. Kênh hoạt động khi Space Admin duyệt.`);
  };
  const requestReview = () => {
    submitChannelRequest({ version: servingVersion, purpose: "review", note: `Duyệt ${servingVersion} để chạy trên kênh ngoài.` });
    toast.success(`Đã gửi ${servingVersion} cho Space Admin duyệt.`);
  };
  const requestUpdate = () => {
    if (!latestApproved) return;
    submitChannelRequest({ version: latestApproved, note: `Chuyển kênh ngoài từ ${channelVersion} lên ${latestApproved}.` });
    toast.success(`Đã gửi yêu cầu cập nhật kênh ngoài lên ${latestApproved}.`);
  };
  const turnChannelOff = (id: string) => {
    agentPublishStore.setChannels(agentId, publishState.channels.filter(c => c !== id));
    auditLogStore.log({
      actorId: KB_CURRENT_USER.id, actorName: KB_CURRENT_USER.name, action: "channel_off",
      resourceType: "agent", resourceId: agentId, resourceName: getAgent(agentId).name,
      note: `Tắt kênh ${getChannelName(id)}`, at: Date.now(),
    });
    toast.success(`Đã tắt ${getChannelName(id)}. Nhân sự số không còn nhận tin nhắn từ kênh này.`);
    refresh();
  };

  return (
    <div className="max-w-[1040px] mx-auto px-8 py-8">
      {showWebWidgetConfig && (
        <WebWidgetConfigModal onClose={() => setShowWebWidgetConfig(false)} />
      )}
      {showPublish && (
        <PublishAgentModal
          onClose={() => setShowPublish(false)}
          onPublish={audience => {
            const info = AUDIENCE_INFO[audience] ?? AUDIENCE_INFO.me;
            setRecipients(prev => [...prev, { id: Date.now(), name: info.name, sub: info.sub }]);
            agentPublishStore.publish(agentId, "workspace", publishState.channels, servingVersion);
            refresh();
            setShowSuccess(true);
          }}
        />
      )}
      {showSuccess && (
        <PublishSuccessModal
          url="https://agents-staging.fpt.ai/marketplace"
          onClose={() => setShowSuccess(false)}
        />
      )}
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-primary-soft flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={GridViewIcon} size={20} className="text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Kênh triển khai</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{isProc ? "Quy trình mở cho ai trong Workspace và đang chạy phiên bản nào. Với trigger Agent khởi chạy, người dùng mở hồ sơ bằng lệnh / trong chat; với Định kỳ hoặc HTTP, hồ sơ tự tạo và Quy trình không hiện trong menu /." : "Nhân sự số đang chạy ở đâu và người dùng đang dùng phiên bản nào."}</p>
        </div>
      </div>

      {/* Version / channel summary bar */}
      <div className="rounded-xl border border-border bg-surface flex items-center justify-between px-5 py-4 mb-8">
        <div className="flex items-center gap-10">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Workspace</p>
            <p className="text-base font-semibold font-mono">{published ? servingVersion : <span className="font-sans text-muted-foreground font-normal text-sm">Chưa publish</span>}</p>
          </div>
          {!isProc && <div>
            <p className="text-sm text-muted-foreground mb-1">Kênh ngoài</p>
            <p className="text-base font-semibold font-mono">{channelsLive ? channelVersion : <span className="font-sans text-muted-foreground font-normal text-sm">Chưa bật</span>}</p>
          </div>}
          <div className={isProc ? "hidden" : ""}>
            <p className="text-sm text-muted-foreground mb-1">Kênh đang live</p>
            <p className="text-base font-semibold">{liveDestinationCount}</p>
          </div>
        </div>
        {/* Switching the live version happens only on Build › Phiên bản (rollback to a version that
            was approved/live before) — never freely from here, so there's no way to put an
            unreviewed version live by picking it in a list. */}
        <button onClick={onViewVersions} className="btn-secondary">
          <HugeiconsIcon icon={HistoryIcon} size={14} /> Xem phiên bản
        </button>
      </div>

      {/* Two tabs: where the Nhân sự số is deployed (Workspace / Automation) and the external
          channels — with "Chuyển cho nhân viên", which only applies to external channels. */}
      <Tabs value={channelTab} onValueChange={v => setChannelTab(v as "deploy" | "external")}>
        {isProc && <p className="text-xs text-muted-foreground -mt-4 mb-6">Khởi chạy Quy trình từ kênh ngoài (Zalo, Teams, API) và bằng lời nói tự nhiên: V2.</p>}
        <TabsList className={`h-9 w-fit rounded-lg bg-muted p-[3px] text-muted-foreground mb-6 ${isProc ? "hidden" : ""}`}>
          <TabsTrigger value="deploy" className="h-full flex-none rounded-md border border-transparent px-3 py-1 text-sm font-medium text-muted-foreground hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-0">Kênh triển khai</TabsTrigger>
          <TabsTrigger value="external" className="h-full flex-none rounded-md border border-transparent px-3 py-1 text-sm font-medium text-muted-foreground hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-0">Kênh ngoài</TabsTrigger>
        </TabsList>
        <TabsContent value="deploy" className="mt-0">
      {/* Agent Workspace (conversational) / Automation (has triggers) — mutually exclusive.
          Independent of the Publish modal's "Publish to" section, which only picks audience
          (Only me / Company-department / FPT AI Agent community) now, not Workspace vs
          Automation — Automation is driven purely by whether the agent has any Trigger. */}
      {isAutomation ? (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold">Automation</h2>
            <span className="text-sm text-muted-foreground">Đang chạy theo {agentTriggers.length} trigger</span>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white border border-indigo-200 flex items-center justify-center shrink-0 text-indigo-600">
                <HugeiconsIcon icon={BoltIcon} size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground mb-1">Automation</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Nhân sự số tự chạy theo {agentTriggers.length} trigger đã cài trong Space, cho cả tổ chức. Không ai cài Nhân sự số này vào Workspace hay chat trực tiếp với nó.
                </p>
                {onViewTriggers && (
                  <button type="button" onClick={onViewTriggers} className="text-sm font-semibold text-primary hover:underline mt-2">
                    Xem trigger
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold">Workspace</h2>
            {published && recipients.length === 0 ? (
              <span className="text-sm text-muted-foreground">Đang live cho: <span className="text-foreground font-medium">{publishState.scopeSummary ?? "Chỉ mình tôi"}</span></span>
            ) : recipients.length > 0 ? (
              <>
                <span className="text-sm text-muted-foreground">{recipients.length} người nhận</span>
                <a href="#" className="text-sm font-medium text-primary hover:underline flex items-center gap-0.5 ml-auto">
                  Mở trong Workspace <HugeiconsIcon icon={ChevronRightIcon} size={12} />
                </a>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">Chưa mở cho ai</span>
            )}
          </div>

          {published && recipients.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface px-4 py-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center shrink-0">
                <HugeiconsIcon icon={UserGroupIcon} size={16} className="text-success" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{publishState.scopeSummary ?? "Chỉ mình tôi"}</p>
                <p className="text-xs text-success">Live {servingVersion}</p>
              </div>
              <button
                onClick={() => canPublishAgent && (onOpenPublish ? onOpenPublish() : setShowPublish(true))}
                disabled={!canPublishAgent}
                className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              >Đổi phạm vi</button>
            </div>
          ) : recipients.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center text-center py-16 px-6">
              <div className="w-12 h-12 rounded-xl bg-surface-muted flex items-center justify-center mb-4">
                <HugeiconsIcon icon={Share08Icon} size={20} className="text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold mb-1.5">Chưa ai dùng được Nhân sự số này</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-5 leading-relaxed">
                Publish cho một nhóm nhỏ trước, rồi mở rộng dần.
              </p>
              <button
                onClick={() => canPublishAgent && (onOpenPublish ? onOpenPublish() : setShowPublish(true))}
                disabled={!canPublishAgent}
                title={!canPublishAgent ? "Bạn không có quyền publish Nhân sự số này." : undefined}
                className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Publish
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden">
              {recipients.map((r, i) => (
                <div key={r.id} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                  <div className="w-9 h-9 rounded-lg bg-surface-muted flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={UserIcon} size={16} className="text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{r.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{r.sub}</p>
                  </div>
                  <button
                    onClick={() => setRecipients(prev => prev.filter(x => x.id !== r.id))}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-base shrink-0"
                    title="Gỡ"
                  >
                    <HugeiconsIcon icon={Delete01Icon} size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

        </TabsContent>
        <TabsContent value="external" className="mt-0">
      {/* External channels — one shared list with the Publish modal, in CHANNEL_CATALOG's order. */}
      <div>
        <div className="flex items-baseline gap-2 mb-3">
          <h2 className="text-lg font-semibold">Kênh ngoài</h2>
          {channelsLive && <span className="text-sm text-muted-foreground">Đang chạy <span className="font-mono text-foreground">{channelVersion}</span></span>}
          {canUpdateChannels && (updatePending ? (
            <Link to={`/governance/requests/${channelRequest!.id}`} target="_blank" rel="noopener noreferrer" className="ml-auto text-sm font-medium text-warning hover:underline">Chờ duyệt cập nhật lên {channelRequest!.version}</Link>
          ) : canPublishAgent ? (
            <button onClick={() => setChannelAsk("update")} className="ml-auto btn-secondary h-8 text-sm">Cập nhật kênh ngoài lên {latestApproved}</button>
          ) : null)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {CHANNEL_CATALOG.map(c => {
            const live = publishState.channels.includes(c.id);
            const pending = !live && pendingChannels.has(c.id);
            const unavailable = c.available === false;
            return (
              <div
                key={c.id}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left transition-base ${
                  !unavailable ? "border-border bg-surface" : "border-border bg-surface-muted/40 opacity-70"
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center shrink-0">
                  <ChannelIcon ch={c} size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className={`text-xs truncate ${live ? "text-success" : pending ? "text-warning" : "text-muted-foreground"}`}>
                    {c.available === false ? "Sắp có" : live ? `Live · ${channelVersion}` : pending ? "Chờ Space Admin duyệt" : "Chưa bật · Cấu hình trước được"}
                  </p>
                </div>
                {!unavailable && (
                  live ? (
                    <div className="flex items-center gap-1 shrink-0">
                      {c.id === "web" && (
                        <button onClick={() => setShowWebWidgetConfig(true)} className="h-7 px-2 rounded-md text-xs font-medium text-muted-foreground hover:bg-surface-muted">Cấu hình</button>
                      )}
                      {canPublishAgent && <button onClick={() => setChannelConfirm({ id: c.id, mode: "off" })} className="h-7 px-2.5 rounded-md border border-border text-xs font-medium hover:bg-surface-muted">Tắt</button>}
                    </div>
                  ) : pending ? (
                    <Link to={`/governance/requests/${channelRequest!.id}`} target="_blank" rel="noopener noreferrer" className="h-7 px-2 rounded-md text-xs font-medium text-primary hover:bg-primary-soft flex items-center shrink-0">Xem yêu cầu</Link>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      {c.id === "web" && (
                        <button onClick={() => setShowWebWidgetConfig(true)} className="h-7 px-2 rounded-md text-xs font-medium text-muted-foreground hover:bg-surface-muted">Cấu hình</button>
                      )}
                      {canPublishAgent && <button onClick={() => setChannelConfirm({ id: c.id, mode: "on" })} className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90">Bật</button>}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>

      <HandoffSection agentId={agentId} onOpenCapabilities={onOpenCapabilities} />

        </TabsContent>
      </Tabs>

      <AlertDialog open={!!channelConfirm} onOpenChange={o => !o && setChannelConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {channelConfirm?.mode === "on" ? `${channelSelfApprove ? "Bật" : "Gửi yêu cầu bật"} ${channelConfirm ? getChannelName(channelConfirm.id) : ""}?` : `Tắt ${channelConfirm ? getChannelName(channelConfirm.id) : ""}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {channelConfirm?.mode === "on"
                ? (channelSelfApprove ? `Bạn là Space Admin nên kênh hoạt động ngay với ${onVersion ?? servingVersion}. Workspace giữ nguyên.` : `Kênh ngoài đưa Nhân sự số ra ngoài tổ chức nên cần Space Admin duyệt trước khi hoạt động. Kênh sẽ chạy ${onVersion ?? servingVersion}${onVersion ? " - Bản đã được duyệt" : " - Space Admin duyệt bản này cùng lúc"}. Workspace giữ nguyên.`)
                : `Nhân sự số sẽ ngừng nhận tin nhắn từ kênh này ngay. Muốn bật lại sẽ cần Space Admin duyệt.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (!channelConfirm) return; channelConfirm.mode === "on" ? requestChannelOn(channelConfirm.id) : turnChannelOff(channelConfirm.id); setChannelConfirm(null); }}
              className={channelConfirm?.mode === "off" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
            >
              {channelConfirm?.mode === "on" ? (channelSelfApprove ? "Bật kênh" : "Gửi yêu cầu") : "Tắt kênh"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!channelAsk} onOpenChange={o => !o && setChannelAsk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{channelAsk === "review" ? `Gửi ${servingVersion} cho Space Admin duyệt?` : `Cập nhật kênh ngoài lên ${latestApproved}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {channelAsk === "review"
                ? `Kênh ngoài chỉ chạy bản đã được duyệt. Sau khi ${servingVersion} được duyệt, bạn bật từng kênh - Mỗi lần bật vẫn cần Space Admin duyệt. Phạm vi Workspace giữ nguyên.`
                : `Mọi kênh ngoài đang chạy ${channelVersion} sẽ chuyển sang ${latestApproved} khi Space Admin duyệt. Trong lúc chờ, kênh vẫn chạy ${channelVersion}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => { channelAsk === "review" ? requestReview() : requestUpdate(); setChannelAsk(null); }}>Gửi yêu cầu</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ============ PREVIEW PANEL — clearly distinct (device frame) ============ */
/* ============ RIGHT CONFIG PANEL ============ */
function ConfigSection({ icon: Icon, title, badge, children }: {
  icon: any; title: string; badge?: React.ReactNode; children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-surface-muted transition-base">
        <HugeiconsIcon icon={Icon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">{title}</span>
        {badge}
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

const GMAIL_PERMS = [
  "Read Emails", "Send Email", "Draft Email", "Mark as Read",
  "Archive Email", "Apply Label", "Create Label", "Get Thread", "List Labels",
];

function ConnectorItem({ logo, name, connected, color }: { logo: string; name: string; connected?: boolean; color: string }) {
  const [expanded, setExpanded] = useState(false);
  const [perms, setPerms] = useState<Record<string, "auto"|"ask">>({});
  const toggle = (p: string) => setPerms(prev => ({ ...prev, [p]: prev[p] === "ask" ? "auto" : "ask" }));

  return (
    <div className="mb-2">
      <div className="flex items-center gap-2 py-1.5 group">
        <div className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${color}`}>{logo}</div>
        <span className="text-sm flex-1">{name}</span>
        {connected && (
          <span className="flex items-center gap-1 text-xs text-success font-medium mr-1">
            <span className="w-1.5 h-1.5 rounded-full bg-success" /> Connected
          </span>
        )}
        <button
          onClick={() => setExpanded(o => !o)}
          className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-base"
          title="View permissions"
        >
          <HugeiconsIcon icon={ChevronDownIcon} size={13} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        <button className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive transition-base">
          <HugeiconsIcon icon={Delete01Icon} size={12} />
        </button>
      </div>
      {expanded && (
        <div className="ml-8 mt-1 mb-2 rounded-lg border border-border bg-surface-muted/40 overflow-hidden">
          {GMAIL_PERMS.map(p => (
            <div key={p} className="flex items-center px-3 py-2 border-b border-border/50 last:border-b-0">
              <span className="text-sm flex-1 text-foreground">{p}</span>
              <div className="flex items-center gap-1 bg-surface rounded-full border border-border p-0.5">
                <button
                  onClick={() => toggle(p)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-base ${(perms[p] ?? "auto") === "auto" ? "bg-success/15 text-success" : "text-muted-foreground hover:bg-surface-muted"}`}
                >
                  <HugeiconsIcon icon={BoltIcon} size={10} /> Auto
                </button>
                <button
                  onClick={() => toggle(p)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-base ${(perms[p] ?? "auto") === "ask" ? "bg-surface-muted text-foreground" : "text-muted-foreground hover:bg-surface-muted"}`}
                >
                  <HugeiconsIcon icon={Touchpad01Icon} size={10} /> Ask
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RightConfigPanel({ agentId, embedded, model, onModelChange }: { agentId: string; embedded?: boolean; model?: string; onModelChange?: (id: string) => void }) {
  const inner = (
    <div className="flex flex-col gap-2 p-3">
      {/* Model */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          <HugeiconsIcon icon={CogIcon} size={15} className="text-muted-foreground shrink-0" />
          <span className="text-sm font-medium flex-1">Model</span>
        </div>
        <div className="px-3 pb-3">
          <ModelDropdown value={model ?? "deepseek-v4-flash"} onChange={onModelChange ?? (() => {})} />
        </div>
      </div>
      {/* Knowledge */}
      <ConfigSection icon={BookOpen01Icon} title="Knowledge" badge={<span className="text-xs text-warning font-medium mr-1">Not set</span>}>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">Tài liệu và nguồn Nhân sự số tra cứu được.</p>
        <button className="flex items-center gap-1 text-xs text-primary hover:underline"><HugeiconsIcon icon={Add01Icon} size={12} /> Add</button>
      </ConfigSection>
      {/* Skills */}
      <ConfigSection icon={PuzzleIcon} title="Skills" badge={<span className="text-xs text-warning font-medium mr-1">Not set</span>}>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">Reusable abilities you've taught it.</p>
        <button className="flex items-center gap-1 text-xs text-primary hover:underline"><HugeiconsIcon icon={Add01Icon} size={12} /> Add</button>
      </ConfigSection>
      {/* Shared Connectors */}
      <ConfigSection icon={UserCheck01Icon} title="Shared Connectors">
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">Nhân sự số luôn dùng cùng một tài khoản, dù ai hỏi.</p>
        <ConnectorItem logo="G" name="Google Docs" connected color="bg-primary-soft text-primary" />
        <button className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"><HugeiconsIcon icon={Add01Icon} size={12} /> Add connection</button>
      </ConfigSection>
      {/* Per-user Connectors */}
      <ConfigSection icon={UserGroupIcon} title="Per-user Connectors">
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">Each person connects and uses their own account.</p>
        <ConnectorItem logo="G" name="Gmail" color="bg-destructive/10 text-destructive" />
        <button className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"><HugeiconsIcon icon={Add01Icon} size={12} /> Add connection</button>
      </ConfigSection>
      {/* Guardrails */}
      <GuardrailsConfigSection agentId={agentId} />
      {/* Schedules */}
      <ConfigSection icon={Clock01Icon} title="Schedules" badge={<span className="text-xs text-warning font-medium mr-1">Not set</span>}>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">Chạy Nhân sự số này tự động - Ví dụ bản tóm tắt hằng ngày.</p>
        <button className="flex items-center gap-1 text-xs text-primary hover:underline"><HugeiconsIcon icon={Add01Icon} size={12} /> Add</button>
      </ConfigSection>
      {/* Sub-Agents */}
      <ConfigSection icon={Robot01Icon} title="Nhân sự số con" badge={<span className="text-xs text-muted-foreground mr-1">1 subagent</span>}>
        <div className="flex items-center gap-2 py-1 mb-1">
          <div className="w-6 h-6 rounded-lg bg-surface-muted border border-border flex items-center justify-center shrink-0"><HugeiconsIcon icon={Robot01Icon} size={12} className="text-muted-foreground" /></div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">candidate-email-sender</p>
            <p className="text-xs text-muted-foreground truncate">Use when sending recruiting emails…</p>
          </div>
          <button className="text-muted-foreground hover:text-destructive transition-base"><HugeiconsIcon icon={Delete01Icon} size={12} /></button>
        </div>
        <button className="flex items-center gap-1 text-xs text-primary hover:underline"><HugeiconsIcon icon={Add01Icon} size={12} /> Add</button>
      </ConfigSection>
    </div>
  );
  if (embedded) return inner;
  return (
    <aside className="w-[476px] border-l border-border bg-surface flex flex-col shrink-0 overflow-y-auto">
      {inner}
    </aside>
  );
}

function RightCard({ icon: Icon, title, notSet, desc, addLabel }: {
  icon: any; title: string; notSet?: boolean; desc?: string; addLabel?: string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-muted transition-base"
      >
        <HugeiconsIcon icon={Icon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">{title}</span>
        {notSet && (
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-warning-soft text-warning font-semibold">Not set</span>
        )}
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-3 pb-2">
          {desc && <p className="text-xs text-muted-foreground mt-2 mb-1 leading-relaxed">{desc}</p>}
          {addLabel && (
            <button className="flex items-center gap-1 text-xs text-primary mt-1 hover:underline">
              <HugeiconsIcon icon={Add01Icon} size={12} /> {addLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SharedConnectorsCard() {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-muted transition-base">
        <HugeiconsIcon icon={UserCheck01Icon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">Shared Connectors</span>
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-3 pb-2">
          <p className="text-xs text-muted-foreground mt-2 mb-2 leading-relaxed">Nhân sự số luôn dùng cùng một tài khoản, dù ai hỏi.</p>
          <div className="flex items-center gap-2 py-1.5">
            <div className="w-5 h-5 rounded bg-primary-soft flex items-center justify-center text-xs font-bold text-primary shrink-0">G</div>
            <span className="text-xs flex-1">Google Docs</span>
            <span className="flex items-center gap-1 text-xs text-success font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-success" /> Connected
            </span>
            <button className="text-muted-foreground hover:text-destructive transition-base"><HugeiconsIcon icon={Delete01Icon} size={12} /></button>
          </div>
          <button className="flex items-center gap-1 text-xs text-primary mt-1 hover:underline">
            <HugeiconsIcon icon={Add01Icon} size={12} /> Add connection
          </button>
        </div>
      )}
    </div>
  );
}

function PerUserConnectorsCard() {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-muted transition-base">
        <HugeiconsIcon icon={UserGroupIcon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">Per-user Connectors</span>
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-3 pb-2">
          <p className="text-xs text-muted-foreground mt-2 mb-2 leading-relaxed">Each person connects and uses their own account.</p>
          <div className="flex items-center gap-2 py-1.5">
            <div className="w-5 h-5 rounded bg-destructive/10 flex items-center justify-center text-xs font-bold text-destructive shrink-0">G</div>
            <span className="text-xs flex-1">Gmail</span>
            <button className="text-muted-foreground hover:text-destructive transition-base"><HugeiconsIcon icon={Delete01Icon} size={12} /></button>
          </div>
          <button className="flex items-center gap-1 text-xs text-primary mt-1 hover:underline">
            <HugeiconsIcon icon={Add01Icon} size={12} /> Add connection
          </button>
        </div>
      )}
    </div>
  );
}

function SchedulesCard() {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-muted transition-base">
        <HugeiconsIcon icon={Clock01Icon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">Schedules</span>
        <span className="text-xs px-1.5 py-0.5 rounded-full bg-warning-soft text-warning font-semibold">Not set</span>
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-3 pb-2">
          <p className="text-xs text-muted-foreground mt-2 mb-1 leading-relaxed">Chưa có lịch nào. Thêm lịch để chạy Nhân sự số này tự động - Ví dụ bản tóm tắt hằng ngày.</p>
          <button className="flex items-center gap-1 text-xs text-primary mt-1 hover:underline">
            <HugeiconsIcon icon={Add01Icon} size={12} /> Add
          </button>
        </div>
      )}
    </div>
  );
}

function SubAgentsCard() {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-muted transition-base">
        <HugeiconsIcon icon={Robot01Icon} size={15} className="text-muted-foreground shrink-0" />
        <span className="text-sm font-medium flex-1 text-left">Nhân sự số con</span>
        <span className="text-xs text-muted-foreground">1 subagent</span>
        {open ? <HugeiconsIcon icon={ChevronUpIcon} size={13} className="text-muted-foreground" /> : <HugeiconsIcon icon={ChevronDownIcon} size={13} className="text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-3 pb-2">
          <div className="flex items-center gap-2 py-1.5">
            <div className="w-6 h-6 rounded-lg bg-surface-muted flex items-center justify-center shrink-0">
              <HugeiconsIcon icon={Robot01Icon} size={12} className="text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">candidate-email-sender</p>
              <p className="text-xs text-muted-foreground truncate">Use when sending recruiting emails to …</p>
            </div>
            <button className="text-muted-foreground hover:text-destructive transition-base"><HugeiconsIcon icon={Delete01Icon} size={12} /></button>
          </div>
          <button className="flex items-center gap-1 text-xs text-primary mt-1 hover:underline">
            <HugeiconsIcon icon={Add01Icon} size={12} /> Add
          </button>
        </div>
      )}
    </div>
  );
}


function GuardrailsConfigSection({ agentId }: { agentId: string }) {
  return (
    <ConfigSection
      icon={Shield01Icon}
      title="Guardrails"
    >
      <GuardrailsInner agentId={agentId} />
    </ConfigSection>
  );
}


/* ============ NEW CONFIGURATION PANEL (right side) ============ */
function EmptyStateBox({ icon, description, addLabel, onAdd, disabled, disabledReason }: {
  icon: any; description: string; addLabel?: string; onAdd?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean; disabledReason?: string;
}) {
  return (
    <div className="rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 py-6 px-4 text-center">
      <HugeiconsIcon icon={icon} size={22} className="text-muted-foreground/50" />
      <p className="text-xs text-muted-foreground max-w-[240px] leading-relaxed">{description}</p>
      {addLabel && (
        <button
          onClick={disabled ? undefined : onAdd}
          aria-disabled={disabled}
          tabIndex={disabled ? -1 : undefined}
          className={`flex items-center gap-1 text-xs font-semibold transition-base ${
            disabled ? "text-primary opacity-[0.45] cursor-not-allowed no-underline" : "text-primary hover:underline"
          }`}
        >
          <HugeiconsIcon icon={Add01Icon} size={12} /> {addLabel}
        </button>
      )}
      {disabled && disabledReason && (
        <p className="text-[11px] text-muted-foreground max-w-[240px] leading-relaxed">{disabledReason}</p>
      )}
    </div>
  );
}

const ADVANCED_TABS = [
  { id: "starter-prompts", label: "Starter Prompts", icon: Chat01Icon },
  { id: "agent-card", label: "Danh thiếp Nhân sự số", icon: UserCheck01Icon },
  { id: "capabilities", label: "Khả năng của Nhân sự số", icon: BoltIcon },
  { id: "conversation", label: "Cài đặt hội thoại", icon: Notification01Icon },
] as const;
type AdvancedTabId = typeof ADVANCED_TABS[number]["id"];

/** Build › Cài đặt nâng cao — what used to be the "Advanced settings" group at the bottom of the
 * config rail, now its own left-nav section with one tab per item (?atab= keeps the tab).
 * Nhân sự số con stays in the config rail. */
function AdvancedSettingsTab({ agentId, agentName, readOnly }: { agentId: string; agentName?: string; readOnly?: boolean }) {
  const [params, setParams] = useSearchParams();
  useAgentCard(agentId);
  // Old links (?atab=inactive-reminder) land on Cài đặt hội thoại.
  const atab = params.get("atab") === "inactive-reminder" ? "conversation" : params.get("atab");
  const fromUrl = ADVANCED_TABS.find(t => t.id === atab)?.id;
  const current: AdvancedTabId = fromUrl ?? (agentCardStore.peekFocus(agentId) ? "agent-card" : "starter-prompts");
  const select = (t: string) => { const next = new URLSearchParams(params); next.set("atab", t); setParams(next, { replace: true }); };
  const trigger = "h-full flex-none gap-1.5 rounded-md border border-transparent px-3 py-1 text-sm font-medium text-muted-foreground hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-0";
  return (
    <div className="max-w-[880px] mx-auto px-8 py-8">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-primary-soft flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={SlidersHorizontalIcon} size={20} className="text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Cài đặt nâng cao</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gợi ý mở đầu, danh thiếp, năng lực mặc định và cài đặt hội thoại.</p>
        </div>
      </div>
      <Tabs value={current} onValueChange={select}>
        <div className="overflow-x-auto mb-6">
          <TabsList className="h-9 w-fit rounded-lg bg-muted p-[3px] text-muted-foreground">
            {ADVANCED_TABS.map(t => (
              <TabsTrigger key={t.id} value={t.id} className={trigger}>
                <HugeiconsIcon icon={t.icon} size={16} strokeWidth={1.5} /> {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="starter-prompts" className="mt-0"><StarterPromptsInner /></TabsContent>
        <TabsContent value="agent-card" className="mt-0"><AgentCardBlock agentId={agentId} /></TabsContent>
        <TabsContent value="capabilities" className="mt-0"><CapabilitiesEditor agentId={agentId} readOnly={readOnly} /></TabsContent>
        <TabsContent value="conversation" className="mt-0"><ConversationSettings agentId={agentId} agentName={agentName} readOnly={readOnly} /></TabsContent>
      </Tabs>
    </div>
  );
}

function NewConfigPanel({ agentId, model, onModelChange, onConnectionsChange }: { agentId: string; model: string; onModelChange: (id: string) => void; onConnectionsChange?: () => void }) {
  const { can } = useMyPermissions();
  const canManageSubAgents = can("agents.manage");
  const [open, setOpen] = useState<Record<string, boolean>>({ connectors: true, skills: true, knowledge: true, guardrails: true, triggers: true, "sub-agents": true, "starter-prompts": true });
  const guardrailsAddRef = useRef<((pos:{top:number;left:number}) => void) | null>(null);
  const skillsAddRef = useRef<((pos:{top:number;left:number}) => void) | null>(null);
  const knowledgeAddRef = useRef<((pos:{top:number;left:number}) => void) | null>(null);
  const connectorsAddRef = useRef<((pos:{top:number;left:number}) => void) | null>(null);
  const triggersAddRef = useRef<(() => void) | null>(null);
  const revokedAll = useRevokedResources(agentId);
  const revokedIn = (types: RevocableType[]) => revokedAll.filter(r => types.includes(r.type)).length;
  const REVOKED_BY_SECTION: Record<string, RevocableType[]> = { connectors: ["connector", "apiTool"], skills: ["skill"], knowledge: ["knowledge"], guardrails: ["guardrail"] };

  const sections = [
    {
      id: "connectors", icon: ConnectIcon, label: "Kết nối",
      onAdd: (pos: {top:number;left:number}) => connectorsAddRef.current?.(pos),
      content: (
        <ConnectorsInner agentId={agentId} onRegisterAdd={(fn) => { connectorsAddRef.current = fn; }} onChange={onConnectionsChange} />
      ),
    },
    {
      id: "skills", icon: PuzzleIcon, label: "Kỹ năng",
      onAdd: (pos: {top:number;left:number}) => skillsAddRef.current?.(pos),
      content: (
        <SkillsInner agentId={agentId} onRegisterAdd={(fn) => { skillsAddRef.current = fn; }} />
      ),
    },
    {
      id: "knowledge", icon: NoteIcon, label: "Tri thức",
      onAdd: (pos: {top:number;left:number}) => knowledgeAddRef.current?.(pos),
      content: (
        <KnowledgeInner agentId={agentId} onRegisterAdd={(fn) => { knowledgeAddRef.current = fn; }} />
      ),
    },
    {
      id: "triggers", icon: TimeScheduleIcon, label: "Trigger",
      onAdd: () => triggersAddRef.current?.(),
      disabled: perUserConnector(agentId) !== null,
      content: (
        <TriggersInner agentId={agentId} onRegisterAdd={(fn) => { triggersAddRef.current = fn; }} onConnectionsChange={onConnectionsChange} />
      ),
    },
    {
      id: "guardrails", icon: Shield01Icon, label: "Guardrails",
      onAdd: (pos: {top:number;left:number}) => guardrailsAddRef.current?.(pos),
      content: (
        <GuardrailsInner agentId={agentId} onRegisterAdd={(fn) => { guardrailsAddRef.current = fn; }} />
      ),
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Model row */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
        <div className="rounded-lg bg-primary-soft flex items-center justify-center shrink-0" style={{width:"28px",height:"28px"}}>
          <HugeiconsIcon icon={CpuIcon} size={16} className="text-primary" />
        </div>
        <span className="text-sm font-medium flex-1">Model</span>
        <ModelDropdown value={model} onChange={onModelChange} />
      </div>
      {revokedAll.length > 0 && (
        <div className="px-4 pt-3"><RevokedBanner count={revokedAll.length} /></div>
      )}

      {/* Accordion sections */}
      {sections.map((s: any) => {
        const isOpen = !s.comingSoon && open[s.id];
        const toggle = () => { if (!s.comingSoon) setOpen(o => ({ ...o, [s.id]: !o[s.id] })); };
        return (
          <div key={s.id} className="border-b border-border">
            <div className="w-full flex items-center gap-2.5 px-4 py-3">
              {/* Icon — colored bg, hover shows chevron hint, click toggles */}
              <button
                onClick={toggle}
                disabled={!!s.comingSoon}
                className="group rounded-lg bg-primary-soft flex items-center justify-center shrink-0 text-primary transition-base relative"
                style={{ width: "28px", height: "28px", opacity: s.comingSoon ? 0.5 : 1 }}
              >
                <HugeiconsIcon icon={s.icon} size={16} className="group-hover:opacity-0 transition-opacity" />
                <HugeiconsIcon icon={ChevronUpIcon} size={14} className="absolute opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <span className="text-sm font-medium flex-1 text-left flex items-center gap-1.5">{s.label}<RevokedDot count={revokedIn(REVOKED_BY_SECTION[s.id] ?? [])} /></span>
              {s.comingSoon
                ? <span className="text-xs px-2 py-0.5 rounded-full bg-surface-muted border border-border text-muted-foreground">Coming soon</span>
                : <button
                  aria-disabled={!!s.disabled}
                  className={`transition-base ${s.disabled ? "text-muted-foreground opacity-[0.45] cursor-not-allowed" : "text-muted-foreground hover:text-foreground"}`}
                  onClick={(e) => {
                    if (s.disabled) return;
                    setOpen(o => ({ ...o, [s.id]: true }));
                    if (s.onAdd) {
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      s.onAdd({ top: r.bottom + 4, left: r.right });
                    }
                  }}
                ><HugeiconsIcon icon={Add01Icon} size={15} /></button>}
            </div>
            {isOpen && (
              <div className="px-4 pb-3">
                {s.content}
              </div>
            )}
          </div>
        );
      })}

      {/* Nhân sự số con — kept in the config rail (the rest of Advanced settings moved to Build › Cài đặt nâng cao). */}
      <div className="px-4 py-3 border-b border-border">
        <SubAgentsInner />
      </div>

    </div>
  );
}

const PREVIEW_SUGGESTIONS: Record<string, string[]> = {
  cskh: ["Lock my credit card", "Loan interest rates", "Open an account"],
  faq: ["Bảo hành máy lọc nước bao lâu?", "Đổi trả trong bao nhiêu ngày?", "Đặt lịch kỹ thuật viên"],
};

function PreviewPanel({ agentId, view, onViewChange, onConnectionsChange, onClose }: { agentId: string; view: "config" | "chat"; onViewChange: (v: "config" | "chat") => void; onConnectionsChange?: () => void; onClose?: () => void }) {
  const setView = onViewChange;
  // Persisted per Agent (agentModelStore) — the list card, Publish diff and governance request
  // all read this same value, so the Agent never shows a different model in different places.
  const [selectedModel, setSelectedModelState] = useState(() => agentModelStore.get(agentId));
  const setSelectedModel = (id: string) => { agentModelStore.set(agentId, id); setSelectedModelState(id); };
  // Test run greets as the Agent actually open in the builder (was hard-coded to Banking ABC).
  const previewAgent = getAgent(agentId);
  const greeting = `Xin chào! Mình là ${previewAgent.name}. Mình có thể giúp gì cho bạn?`;
  const [messages, setMessages] = useState<{ role: "user" | "agent"; text: string; sources?: RetrievalSource[] }[]>([
    { role: "agent", text: greeting },
  ]);
  const [input, setInput] = useState("");
  // Unavailable resources (unshared, taken back, deleted) are not applied in the test chat.
  const unavailableForChat = useRevokedResources(agentId);

  const testCap = useBuildCap();
  const send = () => {
    if (!input.trim() || isBuildBlocked()) return;
    const userMsg = input.trim();
    setMessages(m => [...m, { role: "user", text: userMsg }]);
    setInput("");
    // Space hết credit (BR-03): Nhân sự số dừng, Test run cũng không chạy.
    if (!isCreditExhausted()) usageStore.addBuildUsage(40);
    if (isCreditExhausted()) {
      setTimeout(() => setMessages(m => [...m, { role: "agent", text: "Space đã hết credit nên Nhân sự số đang tạm dừng. Liên hệ Admin của Space để mua thêm credit, sau đó thử lại." }]), 300);
      return;
    }
    setTimeout(() => {
      // TOVA-7091: Test run follows the saved "Hiển thị nguồn truy xuất" setting right away, like
      // the published channels do after publish. Off = same text, no citation, no Nguồn block.
      const text = `Theo tài liệu hiện có, đây là thông tin cho câu hỏi "${userMsg}". Bạn cần mình giải thích thêm phần nào không?`;
      setMessages(m => [...m, { role: "agent", text, sources: showsSources(agentId) ? [mockSourceFor(agentId)] : undefined }]);
    }, 800);
  };

  return (
    <aside className="w-[476px] border-l border-border bg-background flex flex-col shrink-0">
      {/* Toggle header */}
      <div className="h-11 px-3 border-b border-border flex items-center gap-1 shrink-0">
        <button
          onClick={() => setView("config")}
          className={`h-7 px-2.5 rounded-md text-xs font-medium transition-base ${
            view === "config" ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Cấu hình
        </button>
        <button
          onClick={() => setView("chat")}
          className={`h-7 px-2.5 rounded-md text-xs font-medium transition-base ${
            view === "chat" ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Chạy thử
        </button>
        <div className="flex-1" />
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-base"
          aria-label="Close configuration panel"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={16} />
        </button>
      </div>

      {view === "config" ? (
        <div className="flex-1 overflow-y-auto pb-[96px]">
          <NewConfigPanel agentId={agentId} model={selectedModel} onModelChange={setSelectedModel} onConnectionsChange={onConnectionsChange} />
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Agent header */}
          <div className="px-4 py-3 border-b border-border flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary-soft flex items-center justify-center text-lg shrink-0">{previewAgent.emoji}</div>
            <div>
              <div className="text-sm font-semibold leading-tight">{previewAgent.name}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-success" />
                <span className="text-xs text-muted-foreground">Test mode</span>
              </div>
            </div>
            <button
              onClick={() => setMessages([{ role: "agent", text: greeting }])}
              className="ml-auto text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-base"
            >
              <HugeiconsIcon icon={HistoryIcon} size={11} /> Reset
            </button>
          </div>

          {unavailableForChat.length > 0 && (
            <div role="status" className="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive shrink-0">
              <HugeiconsIcon icon={Alert01Icon} size={14} className="shrink-0 mt-px" />
              <span>{REVOKED_COPY.testChat(unavailableForChat)} Gỡ khỏi Nhân sự số để publish được.</span>
            </div>
          )}
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "agent" && (
                  <div className="w-6 h-6 rounded-full bg-primary-soft flex items-center justify-center text-sm mr-2 shrink-0 mt-0.5">{previewAgent.emoji}</div>
                )}
                <div
                  className={`max-w-[82%] text-xs leading-relaxed rounded-2xl px-3 py-2 ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-surface-muted border border-border rounded-bl-sm"
                  }`}
                >
                  {m.text}
                  {m.sources && m.sources.length > 0 && <CitationMark n={1} />}
                  {m.sources && <SourcesBlock sources={m.sources} />}
                </div>
              </div>
            ))}
          </div>

          {/* Quick replies */}
          <div className="px-3 pb-2 flex gap-1.5 flex-wrap shrink-0">
            {(PREVIEW_SUGGESTIONS[agentId] ?? ["Bạn làm được những gì?", "Hướng dẫn mình bắt đầu", "Liên hệ hỗ trợ"]).map(q => (
              <button
                key={q}
                onClick={() => { setInput(q); }}
                className="text-xs px-2.5 py-1 rounded-full border border-border bg-surface hover:bg-primary-soft hover:text-primary hover:border-primary/30 transition-base"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border shrink-0">
            <BuildCapNotice className="mb-2" />
            <div className="flex items-center gap-2 bg-surface-muted rounded-xl border border-border px-3 py-2 focus-within:border-primary focus-within:ring-glow transition-base">
              <input
                disabled={testCap.blocked}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                placeholder={testCap.blocked ? "Đã dùng hết hạn mức chạy thử tháng này" : "Type a message to test…"}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && send()}
              />
              <button
                onClick={send}
                className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary-glow transition-base shrink-0"
              >
                <HugeiconsIcon icon={SentIcon} size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

/* ============ atoms ============ */
function Section({ icon: Icon, title, desc, children, action }: any) {
  return (
    <section>
      <header className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
          <HugeiconsIcon icon={Icon} size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-sm">{title}</h3>
          {desc && <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>}
        </div>
        {action}
      </header>
      <div>{children}</div>
    </section>
  );
}
function Field({ label, children }: any) {
  return (
    <div className="mb-3 last:mb-0">
      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
}
function Toggle({ on }: { on: boolean }) {
  const [v, setV] = useState(on);
  return (
    <button
      onClick={() => setV(!v)}
      className={`w-9 h-5 rounded-full p-0.5 transition-base shrink-0 ${v ? "bg-primary" : "bg-border-strong"}`}
    >
      <div className={`w-4 h-4 rounded-full bg-white shadow-soft transition-base ${v ? "translate-x-4" : ""}`} />
    </button>
  );
}
function ProcessItem({ num, name, type, typeColor, highlighted }: any) {
  return (
    <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg transition-base ${highlighted ? "bg-primary-soft/50 ring-1 ring-primary/20" : "bg-surface-muted hover:bg-surface-muted/70"}`}>
      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold font-display flex items-center justify-center shrink-0">{num}</div>
      <span className="text-sm font-medium flex-1">{name}</span>
      <span className={`text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${typeColor}`}>{type}</span>
      <HugeiconsIcon icon={ChevronDownIcon} size={14} className="text-muted-foreground" />
    </div>
  );
}
function Bubble({ side, children }: { side: "user" | "agent"; children: any }) {
  return (
    <div className={`flex ${side === "user" ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] text-xs leading-relaxed rounded-2xl px-2.5 py-1.5 ${
          side === "user" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-surface border border-border rounded-bl-sm"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/* ============ data ============ */
const guardrails = [
  { kind: "Block", text: "Do not discuss competitors or rival banks.", on: true },
  { kind: "Block", text: "Never provide legal or investment advice.", on: true },
  { kind: "Limit", text: "Stay within the scope of ABC Bank products and services.", on: true },
];
const metrics = [
  { label: "Total conversations", value: "2,841", delta: "12% vs last week", trend: "up" },
  { label: "Resolution rate", value: "84%", delta: "3% vs last week", trend: "up" },
  { label: "Avg. response time", value: "1.4s", delta: "0.2s improved", trend: "up" },
  { label: "Human handoff", value: "8.2%", delta: "1.1% vs last week", trend: "down" },
];
const bars = [50, 62, 45, 75, 68, 95, 80];

/* ============ PublishModal ============ */

interface PublishChange {
  id: string; label: string; marker: "~" | "+" | "-";
  /** "value" (e.g. Model) shows beforeLabel → afterLabel as plain text, no line-count delta
   * chip. "diff" (Instructions/Skills/Guardrails) keeps the numeric before/after line count. */
  kind: "diff" | "value";
  before: number; after: number;
  beforeLabel?: string; afterLabel?: string;
}

const PUBLISH_CHANGE_CANDIDATES: { id: string; label: string }[] = [
  { id: "instructions", label: "Instructions" },
  { id: "model",        label: "Model" },
  { id: "skills",       label: "Skills" },
  { id: "guardrails",   label: "Guardrails" },
];

function hashString(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Deterministic mock "what changed since last publish" list — this prototype has no real
 * version-diff data, so derive a small, stable set from the agentId (same pattern as
 * mockInstallCount) instead of randomizing on every render. Occasionally empty on purpose so
 * the "hide the section when nothing changed" path is reachable. */
function mockPublishChanges(agentId: string): PublishChange[] {
  const h = hashString(agentId);
  const count = h % 4; // 0..3
  const out: PublishChange[] = [];
  for (let i = 0; i < PUBLISH_CHANGE_CANDIDATES.length && out.length < count; i++) {
    const c = PUBLISH_CHANGE_CANDIDATES[(h >>> (i * 3)) % PUBLISH_CHANGE_CANDIDATES.length];
    if (out.some(o => o.id === c.id)) continue;
    const seed = hashString(agentId + c.id);
    if (c.id === "model") {
      // "After" is the Agent's real current model (agentModelStore); "before" is a stable mock.
      const currentId = agentModelStore.get(agentId);
      const others = MODELS.filter(m => m.id !== currentId);
      out.push({
        id: c.id, label: c.label, marker: "~", kind: "value", before: 0, after: 0,
        beforeLabel: others[seed % others.length].name, afterLabel: modelName(currentId),
      });
      continue;
    }
    const marker: PublishChange["marker"] = seed % 5 === 0 ? "+" : seed % 7 === 0 ? "-" : "~";
    const base = 30 + (seed % 90);
    const delta = marker === "~" ? (seed % 13) - 6 : marker === "+" ? 5 + (seed % 20) : -(5 + (seed % 15));
    const before = marker === "+" ? 0 : base;
    const after = marker === "-" ? 0 : Math.max(0, base + delta);
    out.push({ id: c.id, label: c.label, marker, kind: "diff", before, after });
  }
  return out;
}

/** Quy trình không có Instructions, Skills hay Guardrails: phần Thay đổi nói về số bước so với bản đang live. */
const PROCESS_STEP_DIFF: Record<string, [number, number]> = { "qt-procure": [28, 29], "qt-invoice": [10, 11], "claim-rules-process": [12, 12] };
function processPublishChanges(agentId: string): PublishChange[] {
  const d = PROCESS_STEP_DIFF[agentId];
  if (!d || d[0] === d[1]) return [];
  return [{ id: "steps", label: "Các bước", marker: "~", kind: "value", before: 0, after: 0, beforeLabel: `${d[0]} bước`, afterLabel: `${d[1]} bước` }];
}

function LiveDotChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-success bg-success/10 border border-success/20 rounded-full px-2 py-0.5 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" /> {label}
    </span>
  );
}

const AUDIENCE_LABEL: Record<PublishAudience, string> = {
  me: "Chỉ mình tôi",
  quick_share: "Chia sẻ nhanh",
  group: "Nhóm cộng tác",
  org: "Công ty / phòng ban",
  community: "Cộng đồng FPT AI EOS",
};

/** The muted pill next to the "Publish to" checkbox — reflects the currently live audience
 * (not the in-progress radio selection below), so it still reads correctly even while the
 * checkbox is unchecked and the picker is collapsed. */
function AudiencePill({ audience }: { audience: PublishAudience }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-surface-muted border border-border rounded-full px-2.5 py-1 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" /> {AUDIENCE_LABEL[audience]}
    </span>
  );
}

function AudienceRadioRow({ icon, title, description, selected, liveNow, liveLabel = "Đang live", review, disabled, onClick, children }: {
  icon: any; title: string; description: string;
  selected: boolean; liveNow?: boolean; liveLabel?: string;
  /** Whether choosing this option publishes instantly or goes to Org/Unit Admin review —
   * shown up front so the Builder knows before picking, not only when the CTA changes. */
  review?: "instant" | "required" | "maybe" | "threshold";
  disabled?: boolean; onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
        className={`w-full flex items-start gap-3 text-left rounded-xl border px-4 py-3.5 transition-base ${
          disabled
            ? "opacity-[0.45] cursor-not-allowed border-border bg-surface"
            : selected ? "border-primary bg-primary-soft/50 ring-1 ring-primary cursor-pointer" : "border-border bg-surface hover:border-primary/40 hover:bg-surface-muted cursor-pointer"
        }`}
      >
        <span
          className={`mt-[3px] w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-base ${
            selected ? "border-primary" : "border-border"
          }`}
        >
          {selected && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
        </span>
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-base ${
            selected ? "bg-white text-primary" : "bg-surface-muted text-muted-foreground"
          }`}
        >
          <HugeiconsIcon icon={icon} size={16} />
        </span>
        <span className="flex-1 min-w-0 pt-px">
          <span className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground">{title}</span>
            {review && (
              <span className={`text-[11px] font-medium rounded-full px-2 py-0.5 border whitespace-nowrap ${
                review === "instant" ? "bg-success/10 border-success/20 text-success"
                : review === "required" ? "bg-warning/10 border-warning/25 text-warning"
                : "bg-surface-muted border-border text-muted-foreground"
              }`}>
                {review === "instant" ? "Publish ngay" : review === "required" ? "Cần duyệt" : review === "threshold" ? "Cần duyệt" : "Có thể cần duyệt"}
              </span>
            )}
            {liveNow && <LiveDotChip label={liveLabel} />}
          </span>
          <span className="block text-xs text-muted-foreground leading-relaxed mt-0.5">{description}</span>
        </span>
      </button>
      {children}
    </div>
  );
}

/** Total headcount the current org selection reaches — counts a selected unit's whole subtree
 * once (via countAll) and never double-counts a descendant that's covered by an already-
 * selected ancestor. Mirrors the selection semantics in OrgSharePicker below. */
function orgSelectionReach(unit: OrgUnit, selection: Set<string>, ancestorSelected: boolean): number {
  const selfSelected = ancestorSelected || selection.has(`u:${unit.id}`);
  if (selfSelected) return ancestorSelected ? 0 : countAll(unit);
  let total = 0;
  for (const m of unit.members) if (selection.has(`m:${m.id}`)) total += 1;
  for (const child of unit.units) total += orgSelectionReach(child, selection, false);
  return total;
}

/** Structured version of orgSelectionSummary for the governance request's "Kênh triển khai"
 * section: each selected unit becomes one target (the corporation and its direct subsidiaries
 * are "company", anything deeper is "department"); individually picked people are grouped into
 * one "Cá nhân" target. */
function orgSelectionTargets(tree: OrgUnit, selection: Set<string>): WorkspaceTarget[] {
  const units: WorkspaceTarget[] = [];
  const people: string[] = [];
  const walk = (unit: OrgUnit, depth: number) => {
    if (selection.has(`u:${unit.id}`)) {
      units.push({ kind: depth <= 1 ? "company" : "department", name: unit.name, members: countAll(unit) });
      return;
    }
    for (const m of unit.members) if (selection.has(`m:${m.id}`)) people.push(m.name);
    for (const child of unit.units) walk(child, depth + 1);
  };
  walk(tree, 0);
  if (people.length > 0) units.push({ kind: "people", name: people.join(", "), members: people.length });
  return units;
}

/** Every member id the current org selection reaches (a selected unit's whole subtree). */
function orgSelectionMemberIds(tree: OrgUnit, selection: Set<string>): string[] {
  const out = new Set<string>();
  const all = (u: OrgUnit) => { u.members.forEach(m => out.add(m.id)); u.units.forEach(all); };
  const walk = (u: OrgUnit) => {
    if (selection.has(`u:${u.id}`)) { all(u); return; }
    u.members.forEach(m => { if (selection.has(`m:${m.id}`)) out.add(m.id); });
    u.units.forEach(walk);
  };
  walk(tree);
  return [...out];
}

/** Live status under the Company / department picker: how many people will see the Agent, and
 * whether that publishes now (< ORG_SHARE_REVIEW_MIN) or needs an Admin — and which one. */
function OrgReachNotice({ count, summary, reviewers, selfApprove }: { count: number; summary: string; reviewers?: GroupReviewers; selfApprove?: boolean }) {
  if (count === 0) {
    return <p className="mt-2 text-xs text-muted-foreground">Chọn công ty, phòng ban hoặc tìm người theo tên, email.</p>;
  }
  if (selfApprove) {
    return (
      <div role="status" className="mt-2 flex items-start gap-2 rounded-lg border border-success/25 bg-success/5 px-3 py-2">
        <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} className="text-success shrink-0 mt-0.5" />
        <div className="min-w-0 text-xs leading-relaxed">
          <p className="text-foreground"><b>Publish ngay cho {count} người</b> · Bạn là Space Admin nên không cần chờ duyệt.</p>
          <p className="text-muted-foreground truncate" title={summary}>{summary}</p>
        </div>
      </div>
    );
  }
  if (count < ORG_SHARE_REVIEW_MIN) {
    return (
      <div role="status" className="mt-2 flex items-start gap-2 rounded-lg border border-success/25 bg-success/5 px-3 py-2">
        <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} className="text-success shrink-0 mt-0.5" />
        <div className="min-w-0 text-xs leading-relaxed">
          <p className="text-foreground"><b>Publish ngay cho {count} người</b> · không cần duyệt.</p>
          <p className="text-muted-foreground truncate" title={summary}>{summary}</p>
          <p className="text-muted-foreground">Chọn từ {ORG_SHARE_REVIEW_MIN} người trở lên sẽ cần Admin duyệt.</p>
        </div>
      </div>
    );
  }
  return (
    <div role="status" className="mt-2 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2">
      <HugeiconsIcon icon={Alert01Icon} size={14} className="text-warning shrink-0 mt-0.5" />
      <div className="min-w-0 text-xs leading-relaxed">
        <p className="text-foreground"><b>Cần Admin duyệt</b> · Nhân sự số sẽ hiển thị cho khoảng {count} người.</p>
        <p className="text-muted-foreground truncate" title={summary}>{summary}</p>
        <p className="text-foreground mt-0.5">
          <span className="text-muted-foreground">Người duyệt: </span><b>Space Admin</b>
        </p>
      </div>
    </div>
  );
}

/** Read-only — external channels are never picked inside the Publish modal: a new version keeps
 * the channels already live, and switching a channel ON is its own request from the Channels
 * tab (reviewed separately). This row just says which is which. */
function PublishChannelStatusRow({ ch, live }: { ch: ChannelCatalogEntry; live: boolean }) {
  const status = ch.available === false ? "Sắp có" : live ? "Live · giữ nguyên" : "Chưa bật";
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2.5 rounded-lg border border-border bg-surface-muted/40">
      <span className="w-5 h-5 flex items-center justify-center shrink-0 opacity-70"><ChannelIcon ch={ch} size={16} /></span>
      {/* No truncate/flex-1 here — the name must never clip. If the status text doesn't fit on
          this line, flex-wrap drops it to a second line instead. */}
      <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">{ch.name}</span>
      <span className={`text-[11px] font-medium shrink-0 whitespace-nowrap ml-auto ${live ? "text-success" : "text-muted-foreground"}`}>{status}</span>
    </div>
  );
}

/** The one Publish modal for every Agent — internal Agents and External Agents (pass `external`)
 * share the same scope choices, review rules, versioning, pending/withdraw logic and requests. */
export function PublishModal({ agentId, agentName, onClose, onPublished, onManageChannels, onManageTriggers, external }: {
  agentId: string; agentName: string; onClose: () => void; onPublished?: () => void;
  onManageChannels?: () => void; onManageTriggers?: () => void;
  /** External Agent being published — swaps the internal-only parts (model, knowledge, change
   * list) for the External Agent's connection snapshot, and keeps its own status in sync. */
  external?: ExternalAgent;
}) {
  // Space Admin có toàn quyền (Tyler 28/10): publish ra mọi phạm vi là lên live ngay.
  const { isSpaceAdmin: selfApprove } = useAgentReviewScope();
  const agentTriggers = triggerStore.list(agentId);
  const triggerCount = agentTriggers.length;
  const hasTrigger = triggerCount > 0;
  const needsSetupCount = agentTriggers.filter(triggerNeedsSetup).length;
  const activeTriggerCount = agentTriggers.filter(t => t.enabled && !triggerNeedsSetup(t)).length;
  const agentConnectors = agentConnectorStore.list(agentId);
  const hasPersonalConnector = agentConnectorStore.hasPersonalConnector(agentId);
  const current = agentPublishStore.get(agentId);
  // A pending governance request for this Agent (if any). Submitting a new review request
  // replaces it (governanceStore.submit withdraws it), so the new version must count up from
  // whichever is higher — the live version or the pending one — never step backwards.
  const pendingRequest = governanceStore.getOpenRequestForResource("agent", agentId);
  // What the Admin reviews = exactly what this submission contains: the Agent's current model,
  // the external channels configured on its Deploy tab, and its own (Agent-private) knowledge.
  const requestSnapshot = () => external
    ? { channels: [...current.channels], externalSnap: externalSnapOf(agentId) }
    : {
        model: agentModelStore.label(agentId),
        channels: [...current.channels],
        privateKnowledge: knowledgeStore.list(agentId).map(k => ({ name: k.kind === "url" ? (k.title || k.name) : k.name, kind: k.kind })),
      };
  // A direct (no-review) publish of an External Agent also flips its own status to published.
  const syncExternalLive = () => {
    if (!external) return;
    const live = agentPublishStore.get(agentId);
    externalAgentStore.applyGovernance(agentId, { status: "published", version: versionName, rejection: null, channels: live.channels }, `Đã publish ${versionName} (phạm vi không cần duyệt)`);
  };
  const parseVer = (v?: string) => (v ?? "v0.0.0").replace(/^v/, "").split(".").map(n => Number(n) || 0);
  const cmpVer = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  // Also never reuse the number of a rejected/withdrawn request — "v1.0.2 bị từ chối" followed by a
  // brand-new "v1.0.2" would read as the same version.
  const BASE = (() => {
    const candidates = [parseVer(current.version), ...governanceStore.listForResource("agent", agentId).filter(r => r.version).map(r => parseVer(r.version))];
    return candidates.reduce((a, b) => (cmpVer(b, a) > 0 ? b : a));
  })();

  // Which Space owns this Agent decides what "Agent Workspace" (audience) options make sense:
  // a personal Space has no company/department to share into, so "Company / department" is
  // hidden entirely rather than shown and silently doing nothing meaningful (was the bug PM
  // flagged — the option used to render for every user regardless of Space type).
  const { tree: orgTree } = useOrg();
  const personalSpace = isPersonalSpace(getCurrentTenantId());
  // §10 (BRAINSTORM_Governance_OrgTenantPublishScope.md): Space and Org are independent
  // entities — "Công ty / phòng ban" only makes sense once a Super Admin has connected this
  // Space to an Org. A Personal Space can never be connected (isConnectedToOrg already returns
  // false for it), so this one flag covers both gates the UI below used to check separately.
  const canPublishToOrg = !personalSpace && isConnectedToOrg(getCurrentTenantId());

  const [versionType, setVersionType] = useState<"patch" | "minor" | "major">("patch");
  // Never published and never sent for review: the first version is v1.0.0, whatever the type.
  const firstRelease = agentPublishStore.releases(agentId).length === 0 && governanceStore.listForResource("agent", agentId).length === 0 && !current.placement;
  const newVersion = (() => {
    if (firstRelease) return [1, 0, 0];
    const [maj, min, pat] = BASE;
    if (versionType === "major") return [maj + 1, 0, 0];
    if (versionType === "minor") return [maj, min + 1, 0];
    return [maj, min, pat + 1];
  })();
  const versionName = `v${newVersion.join(".")}`;

  const changes: PublishChange[] = external
    ? mockExternalChanges(external).map(c => c.kind === "diff"
        ? { id: c.id, label: c.label, marker: c.marker, kind: "diff" as const, before: c.before, after: c.after }
        : { id: c.id, label: c.label, marker: c.marker, kind: "value" as const, before: 0, after: 0, afterLabel: c.countLabel })
    : getAgent(agentId)?.kind === "process"
      ? processPublishChanges(agentId)
      : mockPublishChanges(agentId);
  const [changesOpen, setChangesOpen] = useState(true);
  const totalChangeRows = changes.length + (agentConnectors.length > 0 ? 1 : 0) + (triggerCount > 0 ? 1 : 0);

  const NOTE_MAX = 2000;
  const [note, setNote] = useState("");

  // "Publish to" — off by default once the agent already has a live audience (this release
  // just bumps the version, keeping distribution as-is); on by default for a first-ever
  // publish, since there's nothing to "keep unchanged" yet.
  const [publishToOpen, setPublishToOpen] = useState(current.placement === null);
  const [audience, setAudience] = useState<PublishAudience>(() => {
    // Chia sẻ nhanh / Nhóm cộng tác are retired (production model): people are picked inside
    // Company / department. A live Agent still on one of those opens on Company / department.
    const raw = current.audience ?? "me";
    const initial: PublishAudience = raw === "quick_share" || raw === "group" ? "org" : raw;
    // Guard against stale/seeded state pointing at "org" from a Space that (still, or now)
    // can't publish there — personal, or not connected to any Org — that combination can no
    // longer be chosen, so fall back to "Only me" rather than render a selected-but-hidden
    // option.
    return !canPublishToOrg && initial === "org" ? "me" : initial;
  });
  const currentAudience: PublishAudience = current.audience ?? "me";

  // Company/department scope — which org units/members the Agent gets shared with. Keys are
  // "u:<unitId>" or "m:<memberId>". Selecting a unit supersedes (and clears) any individually
  // selected descendants, so the reach count below never double-counts.
  const [orgSelection, setOrgSelection] = useState<Set<string>>(new Set());
  const clearDescendantSelections = (unit: OrgUnit, set: Set<string>) => {
    for (const child of unit.units) { set.delete(`u:${child.id}`); clearDescendantSelections(child, set); }
    for (const m of unit.members) set.delete(`m:${m.id}`);
  };
  const toggleOrgUnit = (unit: OrgUnit) => {
    setOrgSelection(prev => {
      const next = new Set(prev);
      const key = `u:${unit.id}`;
      if (next.has(key)) next.delete(key);
      else { next.add(key); clearDescendantSelections(unit, next); }
      return next;
    });
  };
  const toggleOrgMember = (member: OrgMember) => {
    setOrgSelection(prev => {
      const next = new Set(prev);
      const key = `m:${member.id}`;
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };
  const orgReachCount = orgSelectionReach(orgTree, orgSelection, false);
  const orgReachSummary = orgSelectionSummary(orgTree, orgSelection, false).join(", ");
  // Who reviews a ≥ ORG_SHARE_REVIEW_MIN selection: same member-share rule as before (one unit
  // holding ≥80% of the picked people → its Admin; otherwise any of their departments' Admins).
  const orgReviewers = orgReachCount > 0 ? groupReviewers(orgSelectionMemberIds(orgTree, orgSelection), orgTree) : undefined;

  // Chia sẻ nhanh — up to 10 hand-picked people, instant, no review (see Vấn đề 2 in the
  // Governance solution note: this is the genuinely-small-ad-hoc case, split out from the
  // rostered "Nhóm cộng tác" below so neither has to compromise on what it's for).
  const [quickShareSelection, setQuickShareSelection] = useState<Set<string>>(new Set());
  const toggleQuickShareMember = (id: string) => setQuickShareSelection(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else if (next.size < QUICK_SHARE_MAX) next.add(id);
    return next;
  });

  // Nhóm cộng tác — a named, rostered group (collabGroupStore.ts). Instant while its overlap
  // with every real Org/Unit stays below GROUP_APPROVAL_THRESHOLD; the moment it's at or above
  // that threshold it routes through Org/Unit Admin review exactly like Company/department, and
  // stays subject to the same continuous re-check afterward (see collabGroupStore.
  // recheckAgentGroupPublish, run from WorkspaceLayout/AgentsList on normal navigation) — there is
  // no safe moment to quietly remove one person and dodge review.
  const existingGroups = collabGroupStore.list(orgTree);
  const [groupMode, setGroupMode] = useState<"existing" | "new">(existingGroups.length > 0 ? "existing" : "new");
  const [selectedGroupId, setSelectedGroupId] = useState<string>(current.groupId ?? "");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupMembers, setNewGroupMembers] = useState<Set<string>>(new Set());
  const groupPreview: CollabGroup | undefined = groupMode === "existing"
    ? existingGroups.find(g => g.id === selectedGroupId)
    : newGroupMembers.size > 0
      ? { id: "draft", name: newGroupName.trim() || "(nhóm mới)", ownerId: KB_CURRENT_USER.id, ownerName: KB_CURRENT_USER.name, memberIds: [...newGroupMembers], createdAt: Date.now() }
      : undefined;
  // Nhóm cộng tác always goes through review; this only decides WHO reviews (collabGroupStore).
  const groupReview = groupPreview ? groupReviewers(groupPreview.memberIds, orgTree) : undefined;
  const groupSelectionValid = groupMode === "existing" ? !!selectedGroupId : (newGroupName.trim().length > 0 && newGroupMembers.size > 0);

  const draftNoteFromChanges = () => {
    if (changes.length === 0) return;
    setNote(changes.map(c => c.kind === "value"
      ? `- ${c.label}: ${c.beforeLabel} → ${c.afterLabel}`
      : `- ${c.label}: ${c.before} → ${c.after} lines`
    ).join("\n"));
  };

  // "Only me" stays a plain instant publish (no reviewer needed for a private agent). Chia sẻ
  // nhanh and a Nhóm cộng tác under the overlap threshold are the same — genuinely small/ad-hoc
  // reach, same trust level as "me". Anything wider — a brand-new "Company / department"/
  // "community" publish, a Nhóm cộng tác that's crossed the overlap threshold, or re-publishing
  // an agent that's already at one of those audiences — goes through Governance instead of going
  // live immediately. The Agent's own resources are attached only as read-only context for the
  // reviewer (see listAgentResourceRefs) — never bundled into what gets approved/rejected here;
  // whether each resource is shared for reuse by other builders is that resource's own,
  // independent request (see governanceStore.ts's module doc comment).
  // Only "Chỉ mình tôi" skips review (Tyler 22/10). A legacy live "Chia sẻ nhanh" scope counts as
  // Công ty / phòng ban, so republishing it now goes to an Admin too.
  const rawAudience: PublishAudience = publishToOpen ? audience : (current.audience ?? "me");
  const effectiveAudience: PublishAudience = rawAudience === "quick_share" ? "org" : rawAudience;
  const keepingLiveScope = !publishToOpen && current.placement !== null;
  // Company / department: always reviewed (ORG_SHARE_REVIEW_MIN = 1).
  // Kept as a flag so the old direct-publish branch below stays readable; it is now always true.
  const orgNeedsReview = true;
  const requiresReview = (effectiveAudience === "org" && orgNeedsReview) || effectiveAudience === "community" || effectiveAudience === "group";

  const blockedResourceItems = () => {
    const refs = listAgentResourceRefs(agentId);
    return refs.filter(it => (it.type === "guardrail" || it.type === "connector") && resourceBlockStore.isBlocked(it.type, it.resourceId));
  };
  // Also refuse while a linked Space resource has been revoked (its owner took access away).
  const revokedAtPublish = () => listRevokedResources(agentId);
  const blockedToastMessage = (items: ReturnType<typeof listAgentResourceRefs>) =>
    `Không thể tiếp tục - Nhân sự số đang dùng ${items.length} thành phần đã bị chặn sử dụng trong Nhân sự số mới: ${items.map(it => it.name).join(", ")}. Vui lòng gỡ thành phần này khỏi Nhân sự số trước khi publish.`;

  // G10: a direct (no-review) publish while a request is still pending would let that older
  // request get approved later and roll the Agent back — so it withdraws the pending one first.
  const withdrawPendingForDirect = () => {
    if (!pendingRequest) return;
    governanceStore.withdraw(pendingRequest.id, KB_CURRENT_USER.id, KB_CURRENT_USER.name,
      `Được thay bằng bản ${versionName} publish trực tiếp (phạm vi không cần duyệt).`);
  };
  const doPublish = () => {
    if (effectiveAudience === "me") {
      if (publishToOpen) {
        withdrawPendingForDirect();

        agentPublishStore.publish(agentId, "workspace", current.channels, versionName, audience, { scopeSummary: "Chỉ mình tôi", groupId: undefined });
        syncExternalLive();
      } else {
        withdrawPendingForDirect();

        agentPublishStore.publish(agentId, current.placement, current.channels, versionName, current.audience);
        syncExternalLive();
      }
      toast.success(`Đã publish ${versionName}.`);
      onPublished?.();
      onClose();
      return;
    }

    if ((effectiveAudience as PublishAudience) === "quick_share" && !publishToOpen && current.placement !== null) {
      // Keep the same hand-picked people (G9) — new version, same scope.
      withdrawPendingForDirect();

      agentPublishStore.publish(agentId, "workspace", current.channels, versionName, "quick_share", { scopeSummary: current.scopeSummary, groupId: undefined });
      syncExternalLive();
      toast.success(`Đã publish ${versionName} cho ${current.scopeSummary ?? "những người đã chọn"}.`);
      onPublished?.();
      onClose();
      return;
    }
    if ((effectiveAudience as PublishAudience) === "quick_share") {
      if (quickShareSelection.size === 0) {
        toast.error("Chọn ít nhất 1 người để Chia sẻ nhanh.");
        return;
      }
      { const rv = revokedAtPublish(); if (rv.length > 0) { toast.error(REVOKED_COPY.publishBlocked(rv)); return; } }
      const blocked = blockedResourceItems();
      if (blocked.length > 0) { toast.error(blockedToastMessage(blocked)); return; }
      const names = [...quickShareSelection].map(mid => findMember(orgTree, mid)?.name).filter((n): n is string => !!n);
      withdrawPendingForDirect();

      agentPublishStore.publish(agentId, "workspace", current.channels, versionName, "quick_share", {
        groupId: undefined,
        scopeSummary: `${quickShareSelection.size} người: ${names.join(", ")}`,
      });
      syncExternalLive();
      toast.success(`Đã publish ${versionName} cho ${quickShareSelection.size} người.`);
      onPublished?.();
      onClose();
      return;
    }

    if (effectiveAudience === "group") {
      if (!groupSelectionValid) {
        toast.error(groupMode === "existing" ? "Chọn một Nhóm cộng tác." : "Đặt tên nhóm và chọn ít nhất 1 thành viên.");
        return;
      }
      { const rv = revokedAtPublish(); if (rv.length > 0) { toast.error(REVOKED_COPY.publishBlocked(rv)); return; } }
      const blocked = blockedResourceItems();
      if (blocked.length > 0) { toast.error(blockedToastMessage(blocked)); return; }

      const group = groupMode === "existing"
        ? existingGroups.find(g => g.id === selectedGroupId)!
        : collabGroupStore.create({ name: newGroupName.trim(), ownerId: KB_CURRENT_USER.id, ownerName: KB_CURRENT_USER.name, memberIds: [...newGroupMembers] });
      const reviewers = groupReviewers(group.memberIds, orgTree);
      const summary = `Nhóm cộng tác "${group.name}" (${group.memberIds.length} người)`;
      governanceStore.submit({
        resourceType: "agent", resourceId: agentId, resourceName: agentName, resourceIcon: (external?.emoji ?? agentEmoji(agentId)),
        requesterId: KB_CURRENT_USER.id, requesterName: KB_CURRENT_USER.name,
        audience: "group", note: note.trim(), version: versionName,
        resourceRefs: listAgentResourceRefs(agentId),
        scopeSummary: summary,
        ...requestSnapshot(),
        workspaceTargets: [{ kind: "group", name: group.name, members: group.memberIds.length }],
        groupId: group.id, groupMemberIds: [...group.memberIds],
        reviewUnits: reviewers.units, reviewMode: reviewers.mode,
      });
      toast.success(`Đã gửi yêu cầu duyệt ${versionName} tới Space Admin.`);
      onPublished?.();
      onClose();
      return;
    }

    // A Company/department request has to name a scope — "who exactly" is the whole point of
    // this gate (see PM's original report: publishing wide used to be a single click with no
    // statement of who'd see it). Community has no scope to pick, it's everyone by definition.
    // Not ticking "Publish tới" on a live Agent = send this new version to exactly the scope it's
    // live at now (G9) — reuse that scope instead of forcing the Builder to re-pick every unit.
    if (effectiveAudience === "org" && !orgNeedsReview) {
      const keep = !publishToOpen && current.placement !== null;
      if (!keep && orgSelection.size === 0) {
        toast.error("Chọn công ty, phòng ban hoặc người sẽ thấy Nhân sự số này.");
        return;
      }
      { const rv = revokedAtPublish(); if (rv.length > 0) { toast.error(REVOKED_COPY.publishBlocked(rv)); return; } }
      const blockedNow = blockedResourceItems();
      if (blockedNow.length > 0) { toast.error(blockedToastMessage(blockedNow)); return; }
      withdrawPendingForDirect();
      const reach = keep ? (current.reach ?? 0) : orgReachCount;
      agentPublishStore.publish(agentId, "workspace", current.channels, versionName, "org", {
        scopeSummary: keep ? current.scopeSummary : `${orgReachCount} người: ${orgReachSummary}`, groupId: undefined, reach,
      });
      syncExternalLive();
      toast.success(`Đã publish ${versionName} cho ${reach} người.`);
      onPublished?.();
      onClose();
      return;
    }

    const keepScope = !publishToOpen && current.placement !== null;
    const keptTargets = keepScope
      ? governanceStore.listForResource("agent", agentId)
          .find(r => (r.kind ?? "publish") === "publish" && r.status === "approved" && r.version === current.version)?.workspaceTargets
      : undefined;
    if (!keepScope && effectiveAudience === "org" && orgSelection.size === 0) {
      toast.error("Chọn công ty, phòng ban hoặc nhân viên cụ thể sẽ thấy được Nhân sự số này trước khi gửi duyệt.");
      return;
    }
    { const rv = revokedAtPublish(); if (rv.length > 0) { toast.error(REVOKED_COPY.publishBlocked(rv)); return; } }
    const blocked = blockedResourceItems();
    if (blocked.length > 0) { toast.error(blockedToastMessage(blocked)); return; }
    governanceStore.submit({
      resourceType: "agent", resourceId: agentId, resourceName: agentName, resourceIcon: (external?.emoji ?? agentEmoji(agentId)),
      requesterId: KB_CURRENT_USER.id, requesterName: KB_CURRENT_USER.name,
      audience: effectiveAudience, note: note.trim(), version: versionName,
      resourceRefs: listAgentResourceRefs(agentId),
      scopeSummary: keepScope ? current.scopeSummary : effectiveAudience === "org" ? orgReachSummary : undefined,
      ...requestSnapshot(),
      workspaceTargets: keepScope && effectiveAudience !== "community"
        ? (keptTargets ?? [{ kind: "company", name: current.scopeSummary ?? "Phạm vi đang live" }])
        : effectiveAudience === "org"
        ? orgSelectionTargets(orgTree, orgSelection)
        : [{ kind: "community", name: "Cộng đồng FPT AI EOS" }],
      ...(!keepScope && effectiveAudience === "org" && orgReviewers ? { reviewUnits: orgReviewers.units, reviewMode: orgReviewers.mode } : {}),
      selfApprove,
    });
    if (selfApprove) { syncExternalLive(); toast.success(`Đã publish ${versionName}.`); }
    else toast.success(`Đã gửi yêu cầu duyệt ${versionName}. Nhân sự số sẽ được publish khi Admin duyệt - Theo dõi trạng thái ngay trên trang này.`);
    onPublished?.();
    onClose();
  };

  const [evalStatus, setEvalStatus] = useState<"none" | "running" | "passed" | "warn" | "blocked">("none");
  const navigateToEval = () => { const u = new URL(window.location.href); u.searchParams.set("tab", "evaluate"); u.searchParams.set("section", "publish"); u.searchParams.delete("item"); window.history.pushState({}, "", u); window.dispatchEvent(new PopStateEvent("popstate")); };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{position:"fixed",top:0,left:0,right:0,bottom:0}}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-5xl mx-4 bg-white rounded-2xl border border-border shadow-lg animate-fade-up flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-border shrink-0">
          <div>
            <h2 className="font-display text-lg font-semibold">Publish "{agentName}"</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {requiresReview && !selfApprove
                ? `Gửi yêu cầu duyệt ${versionName} tới Admin trước khi publish.`
                : current.placement === null
                  ? `Publish sẽ tạo ${versionName}.`
                  : `Publish sẽ tạo ${versionName} và thay bản đang live.`}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={15} />
          </button>
        </div>

        {/* Two columns: Cập nhật (left) | Kênh (right), one shared scroll */}
        <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-border">
        <section aria-labelledby="pub-col-update" className="px-6 py-5 space-y-5">
          <h3 id="pub-col-update" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cập nhật</h3>
          {pendingRequest && !requiresReview && (
            <div className="flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning/5 px-3.5 py-3">
              <HugeiconsIcon icon={Clock01Icon} size={15} className="text-warning shrink-0 mt-0.5" />
              <p className="text-sm text-foreground leading-relaxed">
                Yêu cầu <span className="font-medium">{pendingRequest.version}</span> đang chờ duyệt. Publish {versionName} trực tiếp sẽ rút yêu cầu đó - Admin không cần duyệt bản cũ nữa.
              </p>
            </div>
          )}
          {pendingRequest && requiresReview && (
            <div className="flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning/5 px-3.5 py-3">
              <HugeiconsIcon icon={Clock01Icon} size={15} className="text-warning shrink-0 mt-0.5" />
              <p className="text-sm text-foreground leading-relaxed">
                Yêu cầu <span className="font-medium">{pendingRequest.version}</span> đang chờ duyệt. Gửi bản {versionName} sẽ thay thế yêu cầu đó - Admin chỉ cần duyệt bản mới nhất.
              </p>
            </div>
          )}
          {/* Section 1 — Changes */}
          {totalChangeRows > 0 && (
            <div>
              <button type="button" onClick={() => setChangesOpen(o => !o)} className="w-full flex items-center justify-between mb-2">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Thay đổi</span>
                  <span className="text-sm text-muted-foreground">{totalChangeRows}</span>
                </span>
                <HugeiconsIcon icon={changesOpen ? ChevronUpIcon : ChevronDownIcon} size={16} className="text-muted-foreground" />
              </button>
              {changesOpen && (
                <div className="space-y-1.5">
                  {changes.map(c => (
                    <div key={c.id} className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-surface-muted/60">
                      <span className={`w-4 text-center text-sm font-semibold shrink-0 ${
                        c.marker === "+" ? "text-success" : c.marker === "-" ? "text-destructive" : "text-muted-foreground"
                      }`}>{c.marker}</span>
                      <span className="text-sm font-medium shrink-0">{c.label}</span>
                      {c.kind === "value" ? (
                        <span className="flex-1 text-sm text-muted-foreground text-right">{c.beforeLabel ? `${c.beforeLabel} → ` : ""}{c.afterLabel}</span>
                      ) : (
                        <>
                          <span className="flex-1 text-sm text-muted-foreground text-right">{c.before} → {c.after} dòng</span>
                          <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                            c.after - c.before > 0 ? "bg-success/10 text-success" : c.after - c.before < 0 ? "bg-destructive/10 text-destructive" : "bg-surface-muted text-muted-foreground"
                          }`}>{c.after - c.before > 0 ? `+${c.after - c.before}` : c.after - c.before}</span>
                        </>
                      )}
                    </div>
                  ))}
                  {agentConnectors.length > 0 && (
                    <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-surface-muted/60">
                      <span className="w-4 text-center text-sm font-semibold shrink-0 text-muted-foreground">~</span>
                      <span className="text-sm font-medium shrink-0">Kết nối</span>
                      <span className="flex-1 text-sm text-muted-foreground text-right">
                        {agentConnectors.length} kết nối · {hasPersonalConnector ? "Riêng người" : "Dùng chung"}
                      </span>
                    </div>
                  )}
                  {triggerCount > 0 && (
                    <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-surface-muted/60">
                      <span className="w-4 text-center text-sm font-semibold shrink-0 text-muted-foreground">~</span>
                      <span className="text-sm font-medium shrink-0">Triggers</span>
                      <span className="flex-1 text-sm text-muted-foreground text-right">
                        {triggerCount} trigger{triggerCount > 1 ? "s" : ""} · {activeTriggerCount} active
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Section 2 — Version type */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium">Loại phiên bản</p>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Phiên bản mới</p>
                <p className="text-xl font-bold tracking-tight text-foreground font-display">
                  v<span className={!firstRelease && versionType === "major" ? "text-primary underline underline-offset-4 decoration-2" : ""}>{newVersion[0]}</span>
                  .
                  <span className={!firstRelease && versionType === "minor" ? "text-primary underline underline-offset-4 decoration-2" : ""}>{newVersion[1]}</span>
                  .
                  <span className={!firstRelease && versionType === "patch" ? "text-primary underline underline-offset-4 decoration-2" : ""}>{newVersion[2]}</span>
                </p>
              </div>
            </div>
            {firstRelease ? <p className="text-sm text-muted-foreground">Bản đầu tiên của {agentName}. Các lần publish sau mới chọn Major, Minor hoặc Patch.</p> : <>
            <div className="flex gap-2 mb-2">
              {([
                { key: "major", label: "Major" },
                { key: "minor", label: "Minor" },
                { key: "patch", label: "Patch" },
              ] as const).map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setVersionType(opt.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-base ${
                    versionType === opt.key
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  }`}
                >
                  {versionType === opt.key && <HugeiconsIcon icon={CheckmarkCircle01Icon} size={13} />}
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              {versionType === "patch" && "Sửa lỗi nhỏ - Các tính năng hiện có giữ nguyên."}
              {versionType === "minor" && "Thêm tính năng mới, không thay đổi cách Nhân sự số đang hoạt động."}
              {versionType === "major" && "Thay đổi lớn, có thể không tương thích với bản trước."}
            </p>
            </>}
          </div>

          {/* KPI và mức tự chủ ban đầu (Tyler 13/11, phương án C) - không bắt buộc */}
          {!external && <PublishKpiSection agentId={agentId} onClose={onClose} />}

          {/* Section 3 — Release notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium">Ghi chú phát hành</label>
              <button type="button" onClick={draftNoteFromChanges} className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                <HugeiconsIcon icon={SparklesIcon} size={12} /> Viết từ thay đổi
              </button>
            </div>
            <div className="relative">
              <textarea
                rows={3}
                maxLength={NOTE_MAX}
                placeholder="Bản này có gì mới? Người dùng Nhân sự số sẽ đọc phần này."
                className="w-full px-3 pt-2.5 pb-7 rounded-lg border border-border bg-white text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-base resize-none"
                value={note}
                onChange={e => setNote(e.target.value)}
              />
              <span className="absolute right-3 bottom-2 text-sm text-muted-foreground pointer-events-none">{note.length}/{NOTE_MAX}</span>
            </div>
          </div>

        </section>

        <section aria-labelledby="pub-col-channels" className="px-6 py-5 space-y-4 border-t md:border-t-0 border-border">
          <h3 id="pub-col-channels" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Kênh</h3>
          {/* Publish to */}
          <div className="rounded-xl border border-border p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={publishToOpen}
                onChange={e => setPublishToOpen(e.target.checked)}
                className="w-5 h-5 rounded-md accent-primary shrink-0"
              />
              <span className="text-sm font-semibold">Publish tới</span>
              <AudiencePill audience={currentAudience} />
            </label>
            {!publishToOpen && current.placement !== null && (
              <p className="text-xs text-muted-foreground mt-2 ml-8 leading-relaxed">
                Giữ phạm vi đang live: <span className="text-foreground font-medium">{current.scopeSummary ?? "Chỉ mình tôi"}</span>
                {current.channels.length > 0 && <> · Kênh ngoài: <span className="text-foreground">{current.channels.map(getChannelName).join(", ")}</span></>}.
                {" "}Tick để đổi phạm vi.
              </p>
            )}

            {publishToOpen && (
              <div className="mt-4 pt-4 border-t border-border space-y-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Workspace</p>
                  {hasTrigger && needsSetupCount > 0 && (
                    <p className="text-xs text-warning mb-2">
                      {needsSetupCount} trigger{needsSetupCount > 1 ? "s" : ""} still need setup and won't run after publishing.{" "}
                      {onManageTriggers && (
                        <button type="button" onClick={onManageTriggers} className="font-semibold hover:underline">
                          Finish setup
                        </button>
                      )}
                    </p>
                  )}
                  {personalSpace && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Bạn đang ở Space cá nhân nên không có công ty/phòng ban để publish tới - Chuyển sang một Space doanh nghiệp để mở "Công ty / phòng ban".
                    </p>
                  )}
                  {!personalSpace && !canPublishToOrg && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Space này chưa được kết nối với Org nào - Liên hệ Super Admin để kết nối trước khi publish tới "Công ty / phòng ban".
                    </p>
                  )}
                  <div className="space-y-2">
                    <AudienceRadioRow
                      icon={UserIcon}
                      title="Chỉ mình tôi"
                      description="Chỉ bạn dùng được Nhân sự số này. Nhân sự số được thêm ngay vào Nhân sự số trong Workspace."
                      review="instant"
                      selected={audience === "me"}
                      liveNow={current.placement !== null && currentAudience === "me"}
                      liveLabel="Đang live"
                      onClick={() => setAudience("me")}
                    />
                    {/* Personal Space owns no company/department — showing this option there used to be
                        selectable and silently meaningless (the bug PM reported). Enterprise Space,
                        AND connected to an Org by a Super Admin (§10) — otherwise there's no Org to
                        pick from either. */}
                    {canPublishToOrg && (
                      <AudienceRadioRow
                        icon={Building02Icon}
                        title="Công ty / phòng ban"
                        description="Chia sẻ cho cả công ty, phòng ban hoặc từng người - Tìm theo tên, email."
                        review={selfApprove ? "instant" : "required"}
                        selected={audience === "org"}
                        liveNow={current.placement !== null && currentAudience === "org"}
                        liveLabel="Đang live"
                        onClick={() => setAudience("org")}
                      >
                        {audience === "org" && (
                          <div className="mt-2 pl-11">
                            <OrgSharePicker tree={orgTree} selection={orgSelection} onToggleUnit={toggleOrgUnit} onToggleMember={toggleOrgMember} />
                            <OrgReachNotice count={orgReachCount} summary={orgReachSummary} reviewers={orgReviewers} selfApprove={selfApprove} />
                          </div>
                        )}
                      </AudienceRadioRow>
                    )}
                    {/* No inline reach warning here (unlike Company/department below) — the
                        description line above already states the full reach ("every FPT AI
                        Agent user, including people outside your company"); repeating it as a
                        second line was flagged as redundant during review. */}
                    <AudienceRadioRow
                      icon={Globe02Icon}
                      title="Cộng đồng FPT AI EOS"
                      description="Mọi người dùng FPT AI EOS, kể cả người ngoài công ty bạn."
                      review={selfApprove ? "instant" : "required"}
                      selected={audience === "community"}
                      liveNow={current.placement !== null && currentAudience === "community"}
                      liveLabel="Đang live"
                      onClick={() => setAudience("community")}
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Kênh ngoài</p>
                  <p className="text-xs text-muted-foreground mb-2">Bản mới giữ nguyên các kênh đang live. Bật kênh mới ở tab Channels - Cần một yêu cầu duyệt riêng.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {CHANNEL_CATALOG.map(ch => (
                      <PublishChannelStatusRow key={ch.id} ch={ch} live={current.placement !== null && current.channels.includes(ch.id)} />
                    ))}
                  </div>
                  <div className="text-right mt-2">
                    <button type="button" onClick={onManageChannels} className="text-sm font-semibold text-primary hover:underline flex items-center gap-0.5 ml-auto">
                      Quản lý <HugeiconsIcon icon={ChevronRightIcon} size={12} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
        </div>
        </div>

        {/* Evaluate gate tạm ẩn cùng mục "Điều kiện publish" (ngoài phạm vi TOVA-7522) - publish không bị chặn bởi kết quả test. */}
        {SHOW_PUBLISH_EVAL_GATE && !external && (
          <div className="mx-6 mt-3 shrink-0">
            <PublishEvalCheck agentId={agentId} onStatus={setEvalStatus} onOpenEvaluate={() => { onClose(); navigateToEval(); }} />
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 shrink-0">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-border bg-white hover:bg-surface-muted text-sm font-medium transition-base">Hủy</button>
          <button
            className="h-9 px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-glow text-sm font-medium flex items-center gap-2 transition-base disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
            onClick={doPublish}
            disabled={
              evalStatus === "running" || evalStatus === "blocked" ||
              (publishToOpen && effectiveAudience === "org" && orgSelection.size === 0) ||
              (publishToOpen && audience === "quick_share" && quickShareSelection.size === 0) ||
              (effectiveAudience === "group" && !groupSelectionValid)
            }
          >
            <HugeiconsIcon icon={Rocket01Icon} size={14} />
            {requiresReview && !selfApprove ? `Gửi yêu cầu duyệt ${versionName}` : `Publish ${versionName}`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Shared member checkbox picker — used by both "Chia sẻ nhanh" (capped) and "Nhóm cộng tác"
 * (uncapped, when creating a new group). Flat list of every person in the org tree, since
 * neither of these picks by unit — that's what OrgSharePicker (Company / department) is for. */
function MemberMultiSelect({ tree, selection, onToggle, cap }: {
  tree: OrgUnit; selection: Set<string>; onToggle: (id: string) => void; cap?: number;
}) {
  const [search, setSearch] = useState("");
  const allMembers = collectMembers(tree);
  const query = search.trim().toLowerCase();
  const filtered = allMembers.filter(m => !query || m.name.toLowerCase().includes(query) || (m.email ?? "").toLowerCase().includes(query));
  const atCap = !!cap && selection.size >= cap;
  return (
    <div>
      <div className="relative mb-1.5">
        <HugeiconsIcon icon={Search01Icon} size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm người..."
          className="w-full h-8 pl-7 pr-2 rounded-lg border border-border bg-white text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="max-h-36 overflow-y-auto rounded-lg border border-border divide-y divide-border/60 bg-white">
        {filtered.slice(0, 80).map(m => {
          const checked = selection.has(m.id);
          const disabled = !checked && atCap;
          return (
            <label key={m.id} className={`flex items-center gap-2 px-2.5 py-1.5 text-sm ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-surface-muted"}`}>
              <input type="checkbox" checked={checked} disabled={disabled} onChange={() => onToggle(m.id)} className="w-3.5 h-3.5 rounded accent-primary shrink-0" />
              <span className="truncate flex-1">{m.name}</span>
              <span className="text-xs text-muted-foreground truncate shrink-0 max-w-[110px]">{m.role}</span>
            </label>
          );
        })}
        {filtered.length === 0 && <p className="px-2.5 py-2 text-xs text-muted-foreground">Không tìm thấy.</p>}
      </div>
      <p className={`text-xs mt-1.5 ${atCap ? "text-warning font-medium" : "text-muted-foreground"}`}>
        {selection.size}{cap ? `/${cap}` : ""} người đã chọn{atCap ? " - Đã đạt giới hạn Chia sẻ nhanh" : ""}.
      </p>
    </div>
  );
}

/** Who will review this Nhóm cộng tác publish — see collabGroupStore.groupReviewers. */
function GroupReviewersNotice({ reviewers }: { reviewers: GroupReviewers }) {
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      <span className="font-medium text-foreground">Người duyệt: </span>
      {void reviewers}<b className="text-foreground">Space Admin</b>
    </p>
  );
}

// The agent-scoped Guardrails config (WS_GUARDRAILS, GuardrailDetailModal, GuardrailCreateModal,
// GuardrailEditSheet, and the old local Name/Rule/Kind/Scope/Example Guardrail type) has been
// retired — there is now exactly one guardrail data model and one creation form product-wide
// (see guardrailConsoleStore.ts / agentGuardrailStore.ts / CreateGuardrailModal.tsx), used by
// both /guardrails and GuardrailsAgentTab/GuardrailsInner below.

/* ============ Skills Inner ============ */
// WS_SKILLS / ConnectWorkspaceSkillModal (a hardcoded catalog of Anthropic-style skills,
// disconnected from the real Console skill store) has been retired — "Connect workspace
// skill" now uses AttachConsoleSkillModal, backed by skillStore.ts (the same skills shown on
// /tools), filtered to what the current user can access.

function ConnectorsInner({ agentId, onRegisterAdd, onChange }: { agentId: string; onRegisterAdd?: (fn: (pos:{top:number;left:number}) => void) => void; onChange?: () => void }) {
  const [showMenu, setShowMenu] = useState(false);
  const [menuPos, setMenuPos] = useState<{top:number;left:number}>({top:0,left:0});
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<ConnectorScope>("shared");
  // The Shared scope runs its own connect wizard (pick one connector -> choose/authorise the
  // workspace account -> set per-action governance). Per-user keeps the multi-select picker,
  // since each end user authorises their own account at run time — there's nothing to choose here.
  const [showSharedConnect, setShowSharedConnect] = useState(false);
  const [tick, setTick] = useState(0);
  void tick;
  // Real product: attached connectors are shown split into two tabs ("Shared" / "Per-user"),
  // not one flat list with a per-row scope badge — this tab is which scope's connectors are
  // currently displayed, independent of pickerMode (which scope a NEW connector is added to).
  const [activeScope, setActiveScope] = useState<ConnectorScope>("shared");
  // Row-level "Chia sẻ" target — lets a user share a Custom Connector they attached via quick-add
  // (which no longer asks about sharing up front) right from this list, without leaving the agent.
  const [shareTarget, setShareTarget] = useState<CustomConnector | null>(null);
  const [shareApiTool, setShareApiTool] = useState<CustomApiTool | null>(null);
  // "Gỡ liên kết" on a row always asks first (same as every other resource in the Agent).
  const [detachConnTarget, setDetachConnTarget] = useState<{ id: string; name: string } | null>(null);
  // Clicking a Custom Connector row shows its details in a popup, without leaving the Agent.
  const [detailTarget, setDetailTarget] = useState<AgentResourceRef | null>(null);
  const connected = agentConnectorStore.list(agentId).map(c => ({ id: c.connectorId, mode: c.scope, accountId: c.accountId }));

  // Custom Connectors ("Custom MCP") this user can see — same ownership-aware filtering as the
  // Console Connectors page's "Custom Connectors" tab.
  const accessibleCustomConnectors = customConnectorStore.list().filter(c => isCustomConnectorAccessibleTo(c.sharing, c.ownerId, KB_CURRENT_USER.id));
  const accessibleApiTools = customApiToolStore.listAccessible(KB_CURRENT_USER.id);
  const resolveMeta = (connectorId: string): { name: string; logo: string } | undefined => {
    const builtin = SUB_AGENT_CONNECTORS.find(x => x.id === connectorId);
    if (builtin) return { name: builtin.name, logo: builtin.logo };
    if (connectorId.startsWith(API_TOOL_PREFIX)) {
      const tool = customApiToolStore.get(connectorId.slice(API_TOOL_PREFIX.length));
      if (tool) return { name: tool.name, logo: "🌐" };
    }
    if (connectorId.startsWith(CUSTOM_CONNECTOR_PREFIX)) {
      const custom = customConnectorStore.get(connectorId.slice(CUSTOM_CONNECTOR_PREFIX.length));
      if (custom) return { name: custom.name, logo: "🔌" };
    }
    return undefined;
  };

  useEffect(() => {
    onRegisterAdd?.((pos: {top:number;left:number}) => { setMenuPos(pos); setShowMenu(true); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showMenu) return;
    const h = () => setShowMenu(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showMenu]);

  // hasTriggers() counts ANY trigger — schedule, webhook, or external app, regardless of
  // status — so this doesn't distinguish trigger types, matching the business rule that an
  // agent can never mix a per-user connection with unattended trigger runs.
  const hasTrigger = hasTriggers(agentId);
  const menuItems = [
    { icon: Building02Icon, label: "Dùng chung", sub: "Một tài khoản cho cả workspace", mode: "shared" as const, disabled: false },
    { icon: UserIcon, label: "Riêng người", sub: "Mỗi người dùng tự kết nối tài khoản của mình", mode: "personal" as const, disabled: hasTrigger },
  ];

  const connectedIds = connected.map(c => c.id);
  const toggleConnector = (id: string) => {
    const isCustom = id.startsWith(CUSTOM_CONNECTOR_PREFIX);
    const isApiTool = id.startsWith(API_TOOL_PREFIX);
    if (agentConnectorStore.list(agentId).some(c => c.connectorId === id)) {
      agentConnectorStore.remove(agentId, id);
      // Drop the per-action Auto/Ask/Block overrides too — re-adding the connector later should
      // start from the defaults rather than silently inheriting decisions no longer on screen.
      connectorActionStore.clear(agentId, id);
      if (isCustom) customConnectorStore.removeAttachingAgent(id.slice(CUSTOM_CONNECTOR_PREFIX.length), agentId);
      if (isApiTool) customApiToolStore.removeAttachingAgent(id.slice(API_TOOL_PREFIX.length), agentId);
    } else {
      const ok = agentConnectorStore.add(agentId, id, pickerMode);
      if (!ok) {
        toast.error(CONNECTOR_BLOCKED_BY_TRIGGER_REASON());
        return;
      }
      if (isCustom) customConnectorStore.addAttachingAgent(id.slice(CUSTOM_CONNECTOR_PREFIX.length), agentId);
      if (isApiTool) customApiToolStore.addAttachingAgent(id.slice(API_TOOL_PREFIX.length), agentId);
    }
    setTick(t => t + 1);
    onChange?.();
  };

  const sharedList = connected.filter(c => c.mode === "shared");
  const personalList = connected.filter(c => c.mode === "personal");
  const activeList = activeScope === "shared" ? sharedList : personalList;
  const scopeTabs: { key: ConnectorScope; label: string }[] = [
    { key: "shared", label: "Dùng chung" },
    { key: "personal", label: "Riêng người" },
  ];

  const renderConnectorRow = (c: { id: string; mode: ConnectorScope; accountId?: string }) => {
    // Fall back to the raw id instead of silently dropping the row — a connector
    // whose metadata can't be found would otherwise vanish from the list while still
    // sitting in the store, which reads to the Builder as "my connector disappeared".
    const meta = resolveMeta(c.id);
    // Custom Connectors can be shared after the fact — surface that action here (owner-only)
    // since the quick-add modal itself no longer asks about sharing up front.
    const customConnector = c.id.startsWith(CUSTOM_CONNECTOR_PREFIX)
      ? customConnectorStore.get(c.id.slice(CUSTOM_CONNECTOR_PREFIX.length))
      : undefined;
    const apiTool = c.id.startsWith(API_TOOL_PREFIX)
      ? customApiToolStore.get(c.id.slice(API_TOOL_PREFIX.length))
      : undefined;
    const canShare = (!!customConnector && customConnector.ownerId === KB_CURRENT_USER.id)
      || (!!apiTool && apiTool.ownerId === KB_CURRENT_USER.id);
    const detailRef: AgentResourceRef | undefined = customConnector
      ? { kind: "connector", id: customConnector.id }
      : apiTool ? { kind: "apiTool", id: apiTool.id } : undefined;
    const rowName = meta?.name ?? c.id;
    // Which workspace account a Shared connector runs as is part of what the connection IS, so
    // it sits on the row itself rather than behind a click.
    const account = c.accountId ? sharedConnectorAccountStore.get(c.accountId) : undefined;
    const restricted = connectorActionStore.restrictedCount(agentId, c.id);
    const revokedRes = customConnector && isResourceRevoked(agentId, "connector", customConnector.id) ? { ownerName: customConnector.ownerName, type: "connector" as const, deletedBy: customConnector.deletedFromSpace?.byName, id: customConnector.id }
      : apiTool && isResourceRevoked(agentId, "apiTool", apiTool.id) ? { ownerName: apiTool.ownerName, type: "apiTool" as const, deletedBy: apiTool.deletedFromSpace?.byName, id: apiTool.id } : undefined;
    return (
      <div
        key={c.id}
        role={detailRef ? "button" : undefined}
        tabIndex={detailRef ? 0 : undefined}
        aria-label={detailRef ? `Xem chi tiết ${rowName}` : undefined}
        onClick={detailRef ? () => setDetailTarget(detailRef) : undefined}
        onKeyDown={detailRef ? (e => { if (e.target === e.currentTarget && e.key === "Enter") setDetailTarget(detailRef); }) : undefined}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${revokedRes ? REVOKED_ROW_CLASS : "border-border bg-surface hover:bg-surface-muted"} transition-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${detailRef ? "cursor-pointer" : ""}`}
      >
        <span className="w-6 h-6 rounded bg-surface-muted border border-border flex items-center justify-center text-[9px] font-bold shrink-0">{meta?.logo ?? "?"}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-xs font-medium truncate">{meta?.name ?? c.id}</span>
          {account && (
            <span className="block text-[11px] text-muted-foreground truncate">Connected as {account.email}</span>
          )}
          {c.mode === "shared" && !c.accountId && !revokedRes && (
            <span className="block text-[11px] text-destructive truncate">Chưa kết nối tài khoản</span>
          )}
          {restricted > 0 && (
            <span className="block text-[11px] text-muted-foreground truncate">{restricted} action bị giới hạn</span>
          )}
          {revokedRes && <span className="block mt-1" onClick={e => e.stopPropagation()}><RevokedChip ownerName={revokedRes.ownerName} type={revokedRes.type} deletedBy={revokedRes.deletedBy} id={revokedRes.id} /></span>}
          {revokedRes && <RevokedReason type={revokedRes.type} id={revokedRes.id} className="mt-1" />}
        </span>
        {/* Same "…" menu as every other resource row in the Agent: Xem chi tiết / Chia sẻ (owner)
          * / Gỡ liên kết (with a confirm). Detaching routes through toggleConnector so the
          * resource's attachedByAgentIds stays in sync. */}
        <div className="shrink-0" onClick={e => e.stopPropagation()}>
          <ActionMenu
            triggerLabel={`Thao tác với ${rowName}`}
            items={[
              ...(c.mode === "shared" && !c.accountId && !revokedRes ? [{ label: "Kết nối tài khoản", icon: Plug01Icon, onSelect: () => setShowSharedConnect(true) }] : []),
              ...(detailRef ? [{ label: "Xem chi tiết", icon: EyeIcon, onSelect: () => setDetailTarget(detailRef) }] : []),
              ...(canShare && !revokedRes ? [{ label: ACCESS_COPY.menu, icon: UserMultipleIcon, onSelect: () => { if (customConnector) setShareTarget(customConnector); else if (apiTool) setShareApiTool(apiTool); } }] : []),
              { label: "Gỡ liên kết", icon: Delete01Icon, onSelect: () => setDetachConnTarget({ id: c.id, name: rowName }), destructive: true },
            ]}
          />
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Shared / Per-user tabs — matches the real product: connectors already attached to
          this agent are shown split by scope, not as one flat list with a per-row badge. */}
      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-muted w-fit mb-2">
        {scopeTabs.map(t => {
          const count = t.key === "shared" ? sharedList.length : personalList.length;
          const active = activeScope === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveScope(t.key)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-base ${
                active ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label} <span className={active ? "text-muted-foreground" : "text-muted-foreground/70"}>{count}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground leading-relaxed mb-2">
        {activeScope === "shared"
          ? "Nhân sự số luôn dùng cùng một tài khoản của workspace, bất kể ai hỏi."
          : "Mỗi người tự kết nối và sử dụng tài khoản riêng của mình."}
      </p>
      {activeList.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 py-5 px-4 text-center">
          <HugeiconsIcon icon={ConnectIcon} size={20} className="text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground">
            {activeScope === "shared" ? "Chưa có kết nối dùng chung nào." : "Chưa có kết nối cá nhân nào."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {activeList.map(renderConnectorRow)}
        </div>
      )}

      {hasTrigger && (
        <div className="mt-2 flex items-start gap-2 px-3 py-2.5 rounded-lg border border-blue-200 bg-blue-50">
          <HugeiconsIcon icon={InformationCircleIcon} size={14} className="text-blue-600 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-800 leading-relaxed">
            Nhân sự số này có Trigger nên chạy bằng tài khoản Dùng chung. Trigger được setup ở Workspace.
          </p>
        </div>
      )}

      {/* Dùng chung / Riêng người dropdown */}
      {showMenu && createPortal(
        <div
          className="fixed z-[9999]"
          style={{ top: menuPos.top, right: window.innerWidth - menuPos.left }}
          onMouseDown={e => e.stopPropagation()}
        >
          <div className="bg-white rounded-2xl border border-border shadow-elev p-1.5 w-72 animate-fade-up">
            {menuItems.map((item, i) => (
              <div key={i}>
                {i > 0 && <div className="h-px bg-border mx-2.5 my-1" />}
                <button
                  type="button"
                  aria-disabled={item.disabled}
                  className={`w-full flex items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-base ${
                    item.disabled ? "opacity-[0.45] cursor-not-allowed" : "hover:bg-surface-muted cursor-pointer"
                  }`}
                  onClick={() => {
                    if (item.disabled) return;
                    setShowMenu(false);
                    setPickerMode(item.mode);
                    if (item.mode === "shared") setShowSharedConnect(true);
                    else setShowPicker(true);
                  }}
                >
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    item.disabled ? "bg-surface-muted text-muted-foreground" : "bg-primary-soft text-primary"
                  }`}>
                    <HugeiconsIcon icon={item.icon} size={16} />
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block text-sm font-semibold text-foreground">{item.label}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground mt-0.5">{item.sub}</span>
                  </span>
                </button>
              </div>
            ))}
            {menuItems.some(m => m.disabled) && (
              <div className="mt-1 flex items-start gap-2 px-3 py-2.5 rounded-xl border border-warning/25 bg-[hsl(var(--warning-soft))]">
                <HugeiconsIcon icon={Alert01Icon} size={13} className="shrink-0 mt-0.5 text-warning" />
                <p className="text-[11px] text-warning leading-relaxed">
                  Nhân sự số đang có Trigger nên chỉ dùng được kết nối Dùng chung.
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {showSharedConnect && (
        <ConnectSharedConnectorModal
          connectors={[
            ...SUB_AGENT_CONNECTORS.map(c => ({ id: c.id, name: c.name, logo: c.logo, category: c.category })),
            ...accessibleCustomConnectors.map(c => ({ id: `${CUSTOM_CONNECTOR_PREFIX}${c.id}`, name: c.name, logo: "🔌", category: "Khác" })),
            ...accessibleApiTools.map(a => ({ id: `${API_TOOL_PREFIX}${a.id}`, name: a.name, logo: "🌐", category: "Khác" })),
          ]}
          alreadyConnectedIds={connected.filter(c => !(c.mode === "shared" && !c.accountId)).map(c => c.id)}
          agentId={agentId}
          currentUserName={KB_CURRENT_USER.name}
          onClose={() => { setShowSharedConnect(false); setTick(t => t + 1); onChange?.(); }}
          onSwitchScope={() => { setShowSharedConnect(false); setShowMenu(true); }}
          onConnected={(connectorId, accountId) => {
            agentConnectorStore.add(agentId, connectorId, "shared", accountId);
            if (connectorId.startsWith(CUSTOM_CONNECTOR_PREFIX)) {
              customConnectorStore.addAttachingAgent(connectorId.slice(CUSTOM_CONNECTOR_PREFIX.length), agentId);
            }
            if (connectorId.startsWith(API_TOOL_PREFIX)) {
              customApiToolStore.addAttachingAgent(connectorId.slice(API_TOOL_PREFIX.length), agentId);
            }
            setActiveScope("shared");
            setTick(t => t + 1);
            onChange?.();
          }}
        />
      )}

      {showPicker && (
        <ConnectorPickerModal
          connectors={SUB_AGENT_CONNECTORS}
          customConnectors={accessibleCustomConnectors}
          apiTools={accessibleApiTools}
          added={connectedIds}
          onToggle={toggleConnector}
          onClose={() => setShowPicker(false)}
          mode={pickerMode}
          onChangeMode={() => { setShowPicker(false); setShowMenu(true); }}
          onCreatedCustom={connector => { customConnectorStore.setOriginAgent(connector.id, agentId); toggleConnector(`${CUSTOM_CONNECTOR_PREFIX}${connector.id}`); }}
          onCreatedApiTool={tool => { customApiToolStore.setOriginAgent(tool.id, agentId); toggleConnector(`${API_TOOL_PREFIX}${tool.id}`); }}
        />
      )}

      {shareApiTool && (
        <CustomConnectorShareModal
          open
          noun="API Tool"
          name={shareApiTool.name}
          ownerName={shareApiTool.ownerName}
          sharing={shareApiTool.sharing}
          resourceOwnerId={shareApiTool.ownerId}
          attachedAgentIds={shareApiTool.attachedByAgentIds}
          agentOnlyFor={agentOnlyForIn(shareApiTool, agentId)}
          onSave={sharing => { saveSharingInAgent("apiTool", shareApiTool, agentId, sharing, s => customApiToolStore.updateSharing(shareApiTool.id, s)); setTick(t => t + 1); onChange?.(); }}
          onClose={() => setShareApiTool(null)}
        />
      )}

      <AlertDialog open={!!detachConnTarget} onOpenChange={v => !v && setDetachConnTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ liên kết "{detachConnTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ không còn dùng kết nối này. Kết nối vẫn được giữ nguyên trong thư viện Connectors.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachConnTarget) toggleConnector(detachConnTarget.id); setDetachConnTarget(null); }}
            >
              Gỡ liên kết
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {shareTarget && (
        <CustomConnectorShareModal
          open
          name={shareTarget.name}
          ownerName={shareTarget.ownerName}
          sharing={shareTarget.sharing}
          resourceOwnerId={shareTarget.ownerId}
          attachedAgentIds={shareTarget.attachedByAgentIds}
          agentOnlyFor={agentOnlyForIn(shareTarget, agentId)}
          onSave={sharing => { saveSharingInAgent("connector", shareTarget, agentId, sharing, s => customConnectorStore.updateSharing(shareTarget.id, s)); setTick(t => t + 1); onChange?.(); }}
          onClose={() => setShareTarget(null)}
        />
      )}
      {detailTarget && (
        <AgentResourceDetailModal
          agentId={agentId}
          target={detailTarget}
          onClose={() => setDetailTarget(null)}
          onChanged={() => { setTick(t => t + 1); onChange?.(); }}
        />
      )}
    </>
  );
}

/** "..." menu on a skill card. Which items appear is driven purely by which handlers are
 * passed: an Agent-only skill gets Edit / Share / Delete, a connected workspace skill
 * only gets Open and Disconnect, and both get Activate/Deactivate — the card shows status but
 * no toggle, so this menu is where that switch lives. */
function SkillCardMenu({ onOpen, onEdit, onShare, onRemove, removeLabel }: {
  onOpen?: () => void; onEdit?: () => void; onShare?: () => void; onRemove: () => void; removeLabel: string;
}) {
  // No "Tắt/Bật" here any more — resources attached to an Agent aren't switched on/off from
  // this menu. The destructive item is "Xóa" for the Agent's own skill, "Gỡ liên kết" for a
  // linked one (unlinking never deletes the shared skill).
  const items: ActionMenuItem[] = [
    ...(onOpen ? [{ label: "Xem chi tiết", icon: ExternalLinkIcon, onSelect: onOpen }] : []),
    ...(onEdit ? [{ label: "Chỉnh sửa", icon: PencilEdit01Icon, onSelect: onEdit }] : []),
    ...(onShare ? [{ label: ACCESS_COPY.menu, icon: UserMultipleIcon, onSelect: onShare }] : []),
    { label: removeLabel, icon: Delete01Icon, onSelect: onRemove, destructive: true },
  ];
  return <ActionMenu items={items} triggerLabel="Thao tác với skill" />;
}

/** Sharing for a resource created inside an Agent: not shared, only that Agent uses it. */
/** "Chia sẻ" target in an Agent: `own` = the Agent's own (private) skill, otherwise a Space
 * skill this user owns that the Agent links. */
type SkillShareTarget = { skill: Skill; own: boolean };

/** Applies a new sharing value from inside an Agent. Sharing an Agent-only skill moves it into
 * the Space library (still linked to this Agent); turning sharing off on a Space skill keeps it
 * in the Space, unshared. */
function applySkillSharing(agentId: string, target: SkillShareTarget, sharing: SkillSharing) {
  if (target.own) {
    if (sharing.mode === "private") agentSkillStore.updateSharing(agentId, target.skill.id, sharing);
    else agentSkillStore.promoteToConsole(agentId, target.skill.id, sharing);
  } else {
    // Created in this Agent: turning sharing off takes it back here ("Chỉ Agent này"). Otherwise
    // it stays in the Space, unshared; other people's Agents linking it show "Không khả dụng".
    saveSharingInAgent("skill", target.skill, agentId, sharing, s => skillStore.updateSharing(target.skill.id, s));
  }
}

function SkillsInner({ agentId, onRegisterAdd }: { agentId: string; onRegisterAdd?: (fn: (pos:{top:number;left:number}) => void) => void }) {
  const [showMenu, setShowMenu] = useState(false);
  const [menuPos, setMenuPos] = useState<{top:number;left:number}>({top:0,left:0});
  const [showAttach, setShowAttach] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [editTarget, setEditTarget] = useState<Skill | null>(null);
  const [shareTarget, setShareTarget] = useState<SkillShareTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [detachTarget, setDetachTarget] = useState<{ id: string; name: string } | null>(null);
  const [detailTarget, setDetailTarget] = useState<AgentResourceRef | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  void tick;

  const { tree } = useOrg();
  const members = useMemo(() => collectMembers(tree), [tree]);
  const accessUserId = useGroupAccess("skills").userId;
  const currentUser = useMemo(() => {
    const me = members.find(m => m.id === accessUserId);
    return { id: accessUserId, name: me?.name ?? "Tran Nam", email: me?.email ?? "tran.nam@fpt.com" };
  }, [members, accessUserId]);

  useEffect(() => {
    onRegisterAdd?.((pos: {top:number;left:number}) => { setMenuPos(pos); setShowMenu(true); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showMenu) return;
    const h = () => setShowMenu(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showMenu]);

  const items = agentSkillStore.list(agentId);
  const attachedSkills = agentSkillStore.listAttachedConsoleSkillIds(agentId)
    .map(id => skillStore.get(id))
    .filter((s): s is Skill => !!s);

  const menuItems = [
    { icon: LayerAddIcon, label: "Liên kết skill có sẵn", onClick: () => setShowAttach(true) },
    { icon: Add01Icon,    label: "Viết hướng dẫn kỹ năng", onClick: () => setShowCreate(true) },
    { icon: Upload01Icon, label: "Tải lên kỹ năng", onClick: () => setShowUpload(true) },
  ];

  const total = attachedSkills.length + items.length;

  return (
    <>
      {total === 0 ? (
        <EmptyStateBox
          icon={PuzzleIcon}
          description="Năng lực Nhân sự số dùng lại được khi làm việc."
          addLabel="Thêm kỹ năng"
          onAdd={e => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenuPos({ top: r.bottom + 4, left: r.right });
            setShowMenu(true);
          }}
        />
      ) : (
        <div className="space-y-3">
          {attachedSkills.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Skills đã liên kết</div>
              <div className="flex flex-col gap-1.5">
                {[...attachedSkills].sort((a, b) => Number(isResourceRevoked(agentId, "skill", b.id)) - Number(isResourceRevoked(agentId, "skill", a.id))).map(s => (
                  <KnowledgeSourceRow
                    key={s.id}
                    icon={PuzzleIcon}
                    name={s.name}
                    revoked={isResourceRevoked(agentId, "skill", s.id) ? { ownerName: s.ownerName, type: "skill", deletedBy: s.deletedFromSpace?.byName, id: s.id } : undefined}
                    chip={<div className="flex items-center gap-1 shrink-0"><SkillOwnershipTag skill={s} userId={currentUser.id} /></div>}
                    onOpen={() => setDetailTarget({ kind: "skill", id: s.id })}
                    onRemove={() => setDetachTarget({ id: s.id, name: s.name })}
                    onShare={s.ownerId === currentUser.id ? () => setShareTarget({ skill: s, own: false }) : undefined}
                    openLabel="Xem chi tiết"
                    removeLabel="Gỡ liên kết"
                    twoLine
                  />
                ))}
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Skills riêng của Nhân sự số</div>
              <div className="flex flex-col gap-1.5">
                {items.map(s => (
                  <div
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Xem chi tiết ${s.name}`}
                    onClick={() => setDetailTarget({ kind: "agentSkill", id: s.id })}
                    onKeyDown={e => { if (e.target === e.currentTarget && e.key === "Enter") setDetailTarget({ kind: "agentSkill", id: s.id }); }}
                    className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-muted transition-base cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <HugeiconsIcon icon={PuzzleIcon} size={13} className="text-muted-foreground shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium truncate">{s.name}</div>
                      <div className="flex items-center gap-1 mt-1"><SkillOwnershipTag skill={s} userId={currentUser.id} /></div>
                    </div>
                    <SkillCardMenu
                      onEdit={() => setEditTarget(s)}
                      onShare={() => setShareTarget({ skill: s, own: true })}
                      onRemove={() => setDeleteTarget({ id: s.id, name: s.name })}
                      removeLabel="Xóa"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dropdown menu */}
      {showMenu && createPortal(
        <div
          className="fixed z-[9999]"
          style={{ top: menuPos.top, right: window.innerWidth - menuPos.left }}
          onMouseDown={e => e.stopPropagation()}
        >
          <div className="bg-white rounded-xl border border-border shadow-elev py-1 min-w-[200px] animate-fade-up">
            {menuItems.map((item, i) => (
              <button
                key={i}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-foreground hover:bg-surface-muted transition-base text-left"
                onClick={() => { setShowMenu(false); item.onClick?.(); }}
              >
                <HugeiconsIcon icon={item.icon} size={15} className="text-muted-foreground shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}

      {showAttach && <AttachConsoleSkillModal agentId={agentId} userId={currentUser.id} onClose={() => { setShowAttach(false); refresh(); }} />}
      {showCreate && (
        <CreateSkillModal
          onClose={() => setShowCreate(false)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.create(agentId, { ...data, ownerId: currentUser.id, ownerName: currentUser.name }); refresh(); }}
          currentUser={currentUser}
          agentOnly
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}

      {showUpload && (
        <UploadSkillModal
          onClose={() => setShowUpload(false)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.create(agentId, { ...data, ownerId: currentUser.id, ownerName: currentUser.name }); refresh(); }}
          currentUser={currentUser}
          agentOnly
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}
      {editTarget && (
        <CreateSkillModal
          onClose={() => setEditTarget(null)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.update(agentId, editTarget.id, data); setEditTarget(null); refresh(); }}
          initialData={editTarget}
          currentUser={currentUser}
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.id !== editTarget.id && s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}
      {shareTarget && (
        <SkillShareModal
          open
          name={shareTarget.skill.name}
          ownerName={shareTarget.skill.ownerName}
          sharing={shareTarget.skill.sharing ?? { mode: "private", people: [] }}
          agentOnlyFor={shareTarget.own ? agentId : agentOnlyForIn(shareTarget.skill, agentId)}
          resourceOwnerId={shareTarget.skill.ownerId}
          attachedAgentIds={shareTarget.own ? [] : shareTarget.skill.attachedByAgentIds}
          onSave={sharing => { applySkillSharing(agentId, shareTarget, sharing); refresh(); }}
          onClose={() => setShareTarget(null)}
        />
      )}
      {detailTarget && (
        <AgentResourceDetailModal agentId={agentId} target={detailTarget} onClose={() => setDetailTarget(null)} onChanged={refresh} />
      )}

      <AlertDialog open={!!detachTarget} onOpenChange={v => !v && setDetachTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ liên kết skill?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ không còn dùng được skill này. Skill vẫn được giữ nguyên trên Space.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachTarget) agentSkillStore.detachConsoleSkill(agentId, detachTarget.id); setDetachTarget(null); refresh(); }}
            >
              Gỡ liên kết
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa skill này?</AlertDialogTitle>
            <AlertDialogDescription>Skill sẽ bị xóa vĩnh viễn khỏi Nhân sự số. Hành động này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) agentSkillStore.remove(agentId, deleteTarget.id); setDeleteTarget(null); refresh(); }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ============ Knowledge sidebar summary (S15) ============ */
function KnowledgeInner({ agentId, onRegisterAdd }: { agentId: string; onRegisterAdd?: (fn: (pos:{top:number;left:number}) => void) => void }) {
  const [params, setParams] = useSearchParams();
  // Same as clicking the card on the Knowledge section: the knowledge base opens in place there
  // (Production) - not in a popup, not in a new tab.
  const openKbInSection = (kbId: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", "build"); next.set("section", "knowledge"); next.set("kb", kbId); next.delete("file");
    setParams(next, { state: { drill: "kb" } });
  };
  // Phương án B (TOVA-7156, 08/12): a knowledge base row expands in place like a Kết nối row, and a
  // document opens in a preview drawer over Instructions. The drawer lives in the URL (kbPeek +
  // docPeek, pushed) so browser Back closes it and leaves the builder on Instructions.
  const navigate = useNavigate();
  const [expandedKbs, setExpandedKbs] = useState<Set<string>>(new Set());
  const toggleKb = (kbId: string) => setExpandedKbs(prev => {
    const next = new Set(prev);
    if (next.has(kbId)) next.delete(kbId); else next.add(kbId);
    return next;
  });
  const peekKbId = params.get("kbPeek");
  const peekDocId = params.get("docPeek");
  const openDocPeek = (kbId: string, docId: string) => {
    const next = new URLSearchParams(params);
    next.set("kbPeek", kbId); next.set("docPeek", docId);
    setParams(next, { state: { peek: true } });
  };
  const closeDocPeek = useCallback(() => {
    if ((window.history.state?.usr as { peek?: boolean } | undefined)?.peek) { navigate(-1); return; }
    const next = new URLSearchParams(params);
    next.delete("kbPeek"); next.delete("docPeek");
    setParams(next, { replace: true });
  }, [params, setParams, navigate]);
  const kbAccess = useGroupAccess("knowledge");
  const kbCanSeeAll = kbAccess.canSeeAll;
  const canBuildAgent = useCanBuildAgent(agentId);
  const agentLevelForKb = useAgentAccessLevel(agentId);
  const kbCollaborator = useIsAgentCollaborator(agentId);
  const [tick, setTick] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [menuPos, setMenuPos] = useState<{top:number;left:number}>({top:0,left:0});
  const [showAttach, setShowAttach] = useState(false);
  const [scopeKbId, setScopeKbId] = useState<string | null>(null);
  const [detachTarget, setDetachTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [detailTarget, setDetailTarget] = useState<AgentResourceRef | null>(null);
  // Knowledge that exists only in this Agent is shared with the same "Chia sẻ" popup as the
  // Agent's Knowledge screen.
  const [shareItems, setShareItems] = useState<{ items: KnowledgeItem[]; section: "access" | "retrieval" } | null>(null);
  const refresh = () => setTick(t => t + 1);
  void tick;

  useEffect(() => {
    onRegisterAdd?.((pos: {top:number;left:number}) => { setMenuPos(pos); setShowMenu(true); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showMenu) return;
    const h = () => setShowMenu(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showMenu]);

  // "Tạo mới" (Round 6 Prompt L) never opens a modal from the sidebar — it navigates to the full
  // "Tri thức của Agent" screen (section=knowledge) with that screen's own create menu already
  // open, so the builder creates the document/website/FAQ there using its own tabs and actions.
  const [showCreateKb, setShowCreateKb] = useState(false);
  const goCreateNew = () => setShowCreateKb(true);

  const items = knowledgeStore.list(agentId);
  const attachedKbs = knowledgeStore.listAttachedConsoleKbIds(agentId)
    .map(id => knowledgeBaseStore.get(id))
    .filter((kb): kb is NonNullable<typeof kb> => !!kb);
  const detachIsOwn = !!detachTarget && knowledgeBaseStore.get(detachTarget.id)?.agentOnlyFor === agentId;

  type Row = { key: string; name: string; icon: any; revoked?: { ownerName: string; type: RevocableType; deletedBy?: string; id?: string }; open: () => void; remove: () => void; removeLabel?: string; removeBlocked?: string; share?: () => void; retrieval?: () => void; changeScope?: () => void; chip: React.ReactNode; disabled?: boolean; disabledReason?: string; href?: string; scope?: { label: string; empty: boolean }; own?: boolean; kbId?: string; openFull?: () => void };
  const rows: Row[] = [
    ...attachedKbs.map(kb => ({
      key: `kb-${kb.id}`,
      name: kb.name,
      revoked: isResourceRevoked(agentId, "knowledge", kb.id) ? { ownerName: kb.ownerName, type: "knowledge" as const, deletedBy: kb.deletedFromSpace?.byName, id: kb.id } : undefined,
      // Only a partial link shows its scope here; "Toàn bộ kho" is the normal case.
      scope: knowledgeStore.getLinkScope(agentId, kb.id).mode === "partial" ? scopeLabel(kb.id, knowledgeStore.getLinkScope(agentId, kb.id)) : undefined,
      changeScope: kb.type === "internal" && PARTIAL_LINK_ENABLED ? () => setScopeKbId(kb.id) : undefined,
      own: kb.agentOnlyFor === agentId,
      open: () => toggleKb(kb.id),
      kbId: kb.id,
      openFull: () => openKbInSection(kb.id),
      remove: () => setDetachTarget({ id: kb.id, name: kb.name }),
      // Own knowledge base: removing deletes it (owner + Delete). Linked: unlinking (Agent build).
      removeLabel: kb.agentOnlyFor === agentId ? "Xóa kho tri thức" : "Gỡ khỏi Nhân sự số",
      removeBlocked: kb.agentOnlyFor === agentId ? kbActionBlocks(kb, kbAccess, agentLevelForKb).del : !canBuildAgent ? NO_AGENT_BUILD : undefined,
      // Plain "Của tôi"/"Được chia sẻ" caption — no more granular Riêng tư/Chia sẻ · N/Dùng
      // chung pill, matching every other Knowledge screen in the product.
      // Same Của tôi / Được chia sẻ pills as the Kho tri thức library (+ creator for someone
      // else's KB); a KB the viewer only reaches through this Agent keeps its own wording.
      icon: kb.agentOnlyFor === agentId ? BookOpen01Icon : ConnectIcon,
      chip: kb.agentOnlyFor === agentId ? null : kb.ownerId !== KB_CURRENT_USER.id && !kbCanSeeAll && !isKbAccessibleTo(kb, KB_CURRENT_USER.id) ? (
        <span className="chip chip-muted">{kbAccess.hasPermission("manage") && !kbCollaborator ? "Sửa được qua Nhân sự số này" : "Chỉ xem trong Nhân sự số"} · {kb.ownerName}</span>
      ) : (() => {
        const tags = ownershipTags({ ownerId: kb.ownerId, sharing: kb.sharing, userId: KB_CURRENT_USER.id });
        return (
          <span className="flex items-center gap-1.5 min-w-0">
            <OwnershipTagList tags={tags} labels={{ shared: "Được chia sẻ" }} className="shrink-0 flex-nowrap" />
            {!isCreatorRedundant(tags) && <span className="text-xs text-muted-foreground truncate">{kb.ownerName}</span>}
          </span>
        );
      })(),
    })),
    ...items.map(item => {
      const itemStatus = item.status ?? "done";
      const stillProcessing = itemStatus === "pending" || itemStatus === "processing";
      return {
        key: `item-${item.id}`,
        name: item.name,
        icon: NoteIcon,
        open: () => setDetailTarget({ kind: "knowledgeItem", id: item.id }),
        remove: () => setDeleteTarget({ id: item.id, name: item.name }),
        share: () => setShareItems({ items: [item], section: "access" }),
        retrieval: () => setShareItems({ items: [item], section: "retrieval" }),
        chip: (
          <div className="flex items-center gap-1.5 shrink-0">
            {itemStatus !== "done" && <KnowledgeStatusPill status={itemStatus} compact />}
            <OwnershipTagList tags={isShared(item.sharing) ? ["mine", "shared"] : ["mine"]} className="flex-nowrap" />
          </div>
        ),
        disabled: stillProcessing,
        disabledReason: "Nguồn tri thức đang được xử lý.",
      };
    }),
  ];

  const menuItems = [
    {
      label: "Liên kết kho tri thức có sẵn",
      description: "Dùng chung một kho tri thức đã có với Nhân sự số khác",
      onClick: () => setShowAttach(true),
    },
    {
      label: "Tạo kho tri thức",
      description: "Kho tri thức riêng cho Nhân sự số này",
      onClick: goCreateNew,
    },
  ];

  return (
    <>
      {rows.length === 0 ? (
        <EmptyStateBox
          icon={BookOpen01Icon}
          description="Nguồn tri thức Nhân sự số tra cứu khi trả lời."
          addLabel="Thêm tri thức"
          onAdd={e => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenuPos({ top: r.bottom + 4, left: r.right });
            setShowMenu(true);
          }}
        />
      ) : (
        // No 4-item cap / "Xem tất cả" (Round 4 Prompt G) — the whole connected-knowledge list
        // renders here, scrolling internally when long instead of pushing the rest of the
        // Configuration sidebar down.
        // No inner scroll cap: an expanded knowledge base (phương án B) needs its full height, and
        // the Configuration panel already scrolls as a whole.
        <div className="flex flex-col gap-1.5">
          {[...rows.filter(r => r.own), ...rows.filter(r => !r.own)].map((row, i, all) => (
            <Fragment key={row.key}>
            {(i === 0 || !!all[i - 1].own !== !!row.own) && (row.own || all.some(r => r.own)) && (
              <p className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
                {row.own ? "Tri thức riêng của Nhân sự số" : "Kho tri thức đã liên kết"}
              </p>
            )}
            <KnowledgeSourceRow
              key={row.key}
              icon={row.icon}
              name={row.name}
              revoked={row.revoked}
              chip={row.scope ? <span className="flex items-center gap-1.5 min-w-0 flex-wrap">{row.chip}<span className={`chip shrink-0 ${row.scope.empty ? "chip-warning" : "chip-muted"}`} title={row.scope.empty ? "Các mục đã chọn không còn trong kho. Chọn lại phạm vi để Nhân sự số tiếp tục tra cứu." : undefined}>{row.scope.label}</span></span> : row.chip}
              onOpen={row.open}
              onRemove={row.remove}
              onShare={row.share}
              onRetrieval={row.retrieval}
              onScope={row.changeScope}
              openLabel="Xem chi tiết"
              removeLabel={row.removeLabel ?? (row.href ? "Gỡ liên kết" : "Xóa")}
              removeBlocked={row.removeBlocked}
              disabled={row.disabled}
              disabledReason={row.disabledReason}
              twoLine={!row.own || !!row.kbId}
              expanded={row.kbId && !row.revoked ? expandedKbs.has(row.kbId) : undefined}
              openFull={row.openFull}
              summary={row.kbId && !row.revoked ? kbDocSummary(row.kbId).text : undefined}
            />
            {row.kbId && !row.revoked && expandedKbs.has(row.kbId) && (
              <KbInlinePeek kbId={row.kbId} onOpenDoc={docId => openDocPeek(row.kbId!, docId)} onOpenFull={row.openFull!} />
            )}
            </Fragment>
          ))}
        </div>
      )}

      <KbDocPreviewDrawer
        kbId={peekKbId}
        kbName={(peekKbId && knowledgeBaseStore.get(peekKbId)?.name) || ""}
        docId={peekDocId}
        onClose={closeDocPeek}
        onOpenFull={() => { if (peekKbId) openKbInSection(peekKbId); }}
      />

      {showMenu && createPortal(
        <div className="fixed z-[9999]" style={{ top: menuPos.top, right: window.innerWidth - menuPos.left }} onMouseDown={e => e.stopPropagation()}>
          <div className="bg-white rounded-xl border border-border shadow-elev py-1 min-w-[240px] animate-fade-up">
            {menuItems.map(item => (
              <button
                key={item.label}
                aria-disabled={!canBuildAgent}
                title={!canBuildAgent ? NO_AGENT_BUILD : undefined}
                className={`w-full flex flex-col items-start gap-0.5 px-3.5 py-2.5 text-sm text-foreground transition-base text-left ${canBuildAgent ? "hover:bg-surface-muted" : "opacity-50 cursor-not-allowed"}`}
                onClick={() => { if (!canBuildAgent) return; setShowMenu(false); item.onClick(); }}
              >
                <span className="font-medium">{item.label}</span>
                <span className="text-xs text-muted-foreground">{!canBuildAgent ? NO_AGENT_BUILD : item.description}</span>
              </button>
            ))}
          </div>
        </div>,
        document.body,
      )}

      {(showAttach || scopeKbId) && (
        <AttachConsoleKnowledgeBaseModal
          agentId={agentId}
          userId={KB_CURRENT_USER.id}
          initialFocusKbId={scopeKbId ?? undefined}
          onClose={() => { setShowAttach(false); setScopeKbId(null); refresh(); }}
        />
      )}
      {shareItems && shareItems.items.length > 0 && (
        <ShareAgentItemModal agentId={agentId} items={shareItems.items} section={shareItems.section} onClose={() => { setShareItems(null); refresh(); }} />
      )}
      {detailTarget && (
        <AgentResourceDetailModal
          agentId={agentId}
          target={detailTarget}
          onClose={() => setDetailTarget(null)}
          onChanged={refresh}
          onOpenKnowledge={() => setParams({ tab: "build", section: "knowledge", view: "own" })}
        />
      )}

      <AlertDialog open={!!detachTarget} onOpenChange={v => !v && setDetachTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{detachIsOwn ? "Xóa kho tri thức?" : "Gỡ kho tri thức khỏi Nhân sự số?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {detachIsOwn
                ? `Kho "${detachTarget?.name}" cùng toàn bộ thư mục và tài liệu bên trong sẽ bị xóa vĩnh viễn. Hành động này không thể hoàn tác.`
                : "Nhân sự số sẽ không còn tra cứu được nội dung trong kho này. Kho tri thức vẫn được giữ nguyên."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (detachTarget) {
                  // An Agent's own knowledge base exists only here, so removing it deletes it.
                  if (detachIsOwn) knowledgeStore.deleteOwnKb(agentId, detachTarget.id);
                  else knowledgeStore.detachConsoleKb(agentId, detachTarget.id);
                }
                setDetachTarget(null); refresh();
              }}
            >
              {detachIsOwn ? "Xóa kho tri thức" : "Gỡ khỏi Nhân sự số"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showCreateKb && (
        <CreateKnowledgeBaseModal
          open={showCreateKb}
          agentOnlyFor={agentId}
          onClose={() => setShowCreateKb(false)}
          onCreated={kb => { knowledgeStore.attachConsoleKb(agentId, kb.id); refresh(); }}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa nguồn tri thức này?</AlertDialogTitle>
            <AlertDialogDescription>Nội dung cùng các đoạn đã xử lý sẽ bị xóa vĩnh viễn khỏi Nhân sự số. Hành động này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) knowledgeStore.remove(agentId, deleteTarget.id); setDeleteTarget(null); refresh(); }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ============ Sub-Agents ============ */
const CONNECTOR_CATEGORIES = ["Tất cả tích hợp", "Giao tiếp", "Năng suất", "Nhà phát triển", "Dữ liệu", "Nghiên cứu", "Khác"];

/** Namespaces a Custom Connector's id when it's attached via agentConnectorStore, so it never
 * collides with SUB_AGENT_CONNECTORS' plain ids ("gmail", "slack", ...). Shared by
 * ConnectorsInner (the Instructions-embedded "Kết nối" widget — the only place Custom
 * Connectors are managed at the Agent level, now that the standalone "Connections" nav tab
 * is gone) and ConnectorPickerModal. */
const CUSTOM_CONNECTOR_PREFIX = "custom:";
/** API Tools (a single REST endpoint, customApiToolStore) attach to an Agent the same way as
 * Custom Connectors, under their own id prefix. */
const API_TOOL_PREFIX = "apitool:";

const SUB_AGENT_CONNECTORS = [
  { id: "drive",    name: "Google Drive", logo: "D",  category: "Năng suất",       connected: true  },
  { id: "sheets",   name: "Sheets",       logo: "Sh", category: "Năng suất",       connected: false },
  { id: "gmail",    name: "Gmail",        logo: "G",  category: "Giao tiếp",       connected: true  },
  { id: "slack",    name: "Slack",        logo: "S",  category: "Giao tiếp",       connected: true  },
  { id: "notion",   name: "Notion",       logo: "N",  category: "Năng suất",       connected: false },
  { id: "hubspot",  name: "HubSpot",      logo: "H",  category: "Dữ liệu",         connected: false },
  { id: "github",   name: "GitHub",       logo: "Gh", category: "Nhà phát triển",  connected: false },
  { id: "exa",      name: "Exa",          logo: "Ex", category: "Nghiên cứu",      connected: false },
];

interface SubAgent {
  id: number;
  name: string;
  description: string;
  model: string;
  instructions: string;
  skillIds: number[];
  connectorIds: string[];
  /** Paused sub-agents keep their full config but must be excluded from delegation/orchestration
   * at runtime — that routing check lives outside this UI (see note left where it's wired up). */
  status: "active" | "paused";
}

const SUB_AGENT_NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validateSubAgentName(raw: string, existingNames: string[]): string | undefined {
  const v = raw.trim();
  if (!v) return "Name is required.";
  if (v.length < 3 || v.length > 50) return "Name must be 3–50 characters.";
  if (!SUB_AGENT_NAME_PATTERN.test(v)) return "Use lowercase letters, numbers, and hyphens only, e.g. candidate-email-sender.";
  if (existingNames.includes(v.toLowerCase())) return "Đã có Nhân sự số con trùng tên.";
  return undefined;
}

function validateSubAgentDescription(raw: string): string | undefined {
  const v = raw.trim();
  if (!v) return undefined;
  if (v.length < 10 || v.length > 200) return "Description must be 10–200 characters if provided.";
  return undefined;
}

function InstructionsEditorModal({ value, onClose, onDone }: {
  value: string;
  onClose: () => void;
  onDone: (v: string) => void;
}) {
  const [text, setText] = useState(value);
  const [viewMode, setViewMode] = useState<"preview" | "source">("source");
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const wrapSelection = (before: string, after: string = before) => {
    const el = editorRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const next = text.slice(0, s) + before + text.slice(s, e) + after + text.slice(e);
    setText(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, e + before.length); });
  };

  const prependLine = (prefix: string) => {
    const el = editorRef.current;
    if (!el) return;
    const s = el.selectionStart;
    const lineStart = text.lastIndexOf("\n", s - 1) + 1;
    const next = text.slice(0, lineStart) + prefix + text.slice(lineStart);
    setText(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + prefix.length, s + prefix.length); });
  };

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-border flex flex-col animate-fade-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 shrink-0">
          <h2 className="text-base font-semibold">Instructions</h2>
          <button
            onClick={() => { onDone(text); onClose(); }}
            className="h-8 px-3 rounded-lg text-sm font-medium hover:bg-surface-muted transition-base"
          >
            Done
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-0.5 px-3 py-2 border-y border-border bg-surface-muted/60 shrink-0">
          <button onClick={() => wrapSelection("**")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Bold"><HugeiconsIcon icon={TextBoldIcon} size={14} /></button>
          <button onClick={() => wrapSelection("*")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Italic"><HugeiconsIcon icon={TextItalicIcon} size={14} /></button>
          <button onClick={() => wrapSelection("~~")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Strikethrough"><HugeiconsIcon icon={TextStrikethroughIcon} size={14} /></button>
          <div className="w-px h-4 bg-border mx-1" />
          <button onClick={() => prependLine("# ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Heading 1"><HugeiconsIcon icon={Heading01Icon} size={14} /></button>
          <button onClick={() => prependLine("## ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Heading 2"><HugeiconsIcon icon={Heading02Icon} size={14} /></button>
          <div className="w-px h-4 bg-border mx-1" />
          <button onClick={() => prependLine("- ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Bullet list"><HugeiconsIcon icon={LeftToRightListBulletIcon} size={14} /></button>
          <button onClick={() => prependLine("1. ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Numbered list"><HugeiconsIcon icon={LeftToRightListNumberIcon} size={14} /></button>
          <div className="w-px h-4 bg-border mx-1" />
          <button onClick={() => wrapSelection("`")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Inline code"><HugeiconsIcon icon={CodeIcon} size={14} /></button>
          <button onClick={() => wrapSelection("```\n", "\n```")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Code block"><HugeiconsIcon icon={SourceCodeIcon} size={14} /></button>

          <div className="flex-1" />

          <button onClick={() => navigator.clipboard?.writeText(text)} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Copy"><HugeiconsIcon icon={Copy01Icon} size={14} /></button>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-surface border border-border ml-1.5">
            <button
              onClick={() => setViewMode("preview")}
              className={`flex items-center gap-1.5 h-6 px-2.5 rounded-md text-xs font-medium transition-base ${viewMode === "preview" ? "bg-surface-muted text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <HugeiconsIcon icon={EyeIcon} size={12} /> Preview
            </button>
            <button
              onClick={() => setViewMode("source")}
              className={`flex items-center gap-1.5 h-6 px-2.5 rounded-md text-xs font-medium transition-base ${viewMode === "source" ? "bg-surface-muted text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <HugeiconsIcon icon={SourceCodeIcon} size={12} /> Source
            </button>
          </div>
        </div>

        {/* Content — fixed height, scrolls when overflowing */}
        <div className="overflow-y-auto px-5 py-4" style={{ height: "360px" }}>
          {viewMode === "preview" ? (
            <div className="text-sm">{renderMarkdown(text || "*Nothing to preview yet.*")}</div>
          ) : (
            <textarea
              ref={editorRef}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={"# Sub-agent instructions\n\nDescribe what this sub-agent does, its tone, and its limits…"}
              className="w-full h-full resize-none bg-transparent outline-none text-sm font-mono leading-relaxed text-foreground"
              spellCheck={false}
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function AddCustomMcpModal({ onClose, onCreated }: { onClose: () => void; onCreated: (connector: CustomConnector) => void }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [authType, setAuthType] = useState<ConnectorAuthType>("none");
  const [headers, setHeaders] = useState<ConnectorHeader[]>([{ key: "", value: "" }]);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const authOptions: { id: ConnectorAuthType | "oauth-auto" | "oauth-manual"; label: string; disabled: boolean }[] = [
    { id: "none",           label: "Không xác thực",        disabled: false },
    { id: "static_headers", label: "Static Headers",        disabled: false },
    { id: "oauth-auto",     label: "OAuth 2.1 (Tự động)",   disabled: true },
    { id: "oauth-manual",   label: "OAuth 2.1 (Thủ công)",  disabled: true },
  ];
  const duplicateName = name.trim() !== "" && customConnectorStore.isDuplicateName(name);
  const canSubmit = !!name.trim() && !!url.trim() && !duplicateName;

  const setHeaderField = (i: number, field: "key" | "value", v: string) =>
    setHeaders(hs => hs.map((h, idx) => (idx === i ? { ...h, [field]: v } : h)));
  const removeHeader = (i: number) => setHeaders(hs => hs.filter((_, idx) => idx !== i));
  const toggleReveal = (i: number) =>
    setRevealed(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });

  const submit = () => {
    if (!canSubmit) return;
    // Quick-add from inside the Agent Builder doesn't ask about sharing.
    // Created inside an Agent: not shared until the owner uses "Chia sẻ" ("Chỉ Agent này").
    const sharing: CustomConnectorSharingShape = { mode: "private", people: [] };
    const connector = customConnectorStore.create({
      name: name.trim(), url: url.trim(), authType,
      headers: headers.filter(h => h.key.trim()), sharing,
    });
    onCreated(connector);
  };

  return createPortal(
    <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col max-h-[88vh] animate-fade-up">
        <div className="flex items-start justify-between px-6 pt-6 pb-2 shrink-0">
          <div>
            <h2 className="text-lg font-semibold">Thêm MCP tuỳ chỉnh</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Kết nối một MCP server để cấp công cụ cho Nhân sự số.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold mb-1.5">Tên</p>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="my-mcp-server"
              className="ds-input w-full"
            />
            {duplicateName && <p className="text-xs text-destructive mt-1.5">Đã có custom connector với tên này.</p>}
          </div>

          <div>
            <p className="text-sm font-semibold mb-1.5">URL</p>
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://api.example.com/mcp"
              className="ds-input w-full"
            />
          </div>

          <div>
            <p className="text-sm font-semibold mb-2">Xác thực</p>
            <div className="flex flex-col gap-2.5">
              {authOptions.map(opt => (
                <div key={opt.id}>
                  <label className={`flex items-center gap-2.5 ${opt.disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
                    <input
                      type="radio"
                      name="mcp-auth"
                      disabled={opt.disabled}
                      checked={authType === opt.id}
                      onChange={() => !opt.disabled && setAuthType(opt.id as ConnectorAuthType)}
                      className="w-4 h-4 accent-primary"
                    />
                    <span className={`text-sm ${opt.disabled ? "text-muted-foreground" : "text-foreground"}`}>
                      {opt.label}
                      {opt.disabled && <span className="text-muted-foreground"> · Sắp có</span>}
                    </span>
                  </label>
                  {authType === opt.id && opt.id === "static_headers" && (
                    <div className="mt-2 pl-6 space-y-2">
                      {headers.map((h, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <input
                            value={h.key}
                            onChange={e => setHeaderField(i, "key", e.target.value)}
                            placeholder="Authorization"
                            className="ds-input flex-1 h-9"
                          />
                          <div className="relative flex-1">
                            <input
                              type={revealed.has(i) ? "text" : "password"}
                              value={h.value}
                              onChange={e => setHeaderField(i, "value", e.target.value)}
                              placeholder="Bearer ..."
                              className="ds-input w-full h-9 pr-10"
                            />
                            <button type="button" onClick={() => toggleReveal(i)} className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground hover:text-foreground">
                              {revealed.has(i) ? "Ẩn" : "Hiện"}
                            </button>
                          </div>
                          <button type="button" onClick={() => removeHeader(i)} className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-destructive transition-base">
                            <HugeiconsIcon icon={Delete01Icon} size={13} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setHeaders(hs => [...hs, { key: "", value: "" }])}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <HugeiconsIcon icon={Add01Icon} size={12} /> Thêm header
                      </button>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Key dùng chung tuỳ chọn cho cả workspace. Để trống để mỗi người tự kết nối riêng ở Workspace.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2.5 leading-relaxed">Dùng static headers (ví dụ API key) để xác thực. OAuth 2.1 sắp ra mắt.</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 shrink-0">
          <button onClick={onClose} className="btn-secondary">Huỷ</button>
          <button
            disabled={!canSubmit}
            onClick={submit}
            className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Lưu server
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function ConnectorPickerModal({ connectors, customConnectors, apiTools, added, onToggle, onClose, mode, onChangeMode, onCreatedCustom, onCreatedApiTool }: {
  connectors: { id: string; name: string; logo: string; category: string; connected: boolean }[];
  /** Console Custom Connectors this user can see — merged into the grid below so a builder can
   * attach one without leaving this picker, same list the Console Connectors page's "Custom
   * Connectors" tab shows. Omitted by callers that don't offer Custom Connectors yet (e.g. the
   * Sub-Agents picker). */
  customConnectors?: CustomConnector[];
  /** API Tools this user can see (own + shared) — merged into the grid like Custom Connectors. */
  apiTools?: CustomApiTool[];
  added: string[];
  onToggle: (id: string) => void;
  onClose: () => void;
  /** Scope the row was opened under (Dùng chung / Riêng người) — omitted for callers that
   * don't have the concept of connector scope (e.g. the Sub-Agents picker). */
  mode?: ConnectorScope;
  onChangeMode?: () => void;
  /** Fired after "Thêm MCP tuỳ chỉnh" actually creates a Console Custom Connector — the caller
   * decides whether/how to attach it (e.g. toggling it on for this agent). */
  onCreatedCustom?: (connector: CustomConnector) => void;
  /** Fired after "Thêm API Tool" creates a tool here (starts "Chỉ Agent này"). Omit to hide the button. */
  onCreatedApiTool?: (tool: CustomApiTool) => void;
}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Tất cả tích hợp");
  const [catOpen, setCatOpen] = useState(false);
  const [showCustomMcp, setShowCustomMcp] = useState(false);
  const [showApiTool, setShowApiTool] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const allConnectors = useMemo(() => [
    ...connectors,
    ...(customConnectors ?? []).map(c => ({ id: `${CUSTOM_CONNECTOR_PREFIX}${c.id}`, name: c.name, logo: "🔌", category: "Khác", connected: false })),
    ...(apiTools ?? []).map(a => ({ id: `${API_TOOL_PREFIX}${a.id}`, name: a.name, logo: "🌐", category: "Khác", connected: false })),
  ], [connectors, customConnectors, apiTools]);
  const allSelected = allConnectors.length > 0 && allConnectors.every(c => added.includes(c.id));
  const toggleAll = () => {
    if (allSelected) { allConnectors.forEach(c => { if (added.includes(c.id)) onToggle(c.id); }); }
    else { allConnectors.forEach(c => { if (!added.includes(c.id)) onToggle(c.id); }); }
  };
  const filtered = allConnectors.filter(c =>
    (!search || c.name.toLowerCase().includes(search.toLowerCase())) &&
    (activeCategory === "Tất cả tích hợp" || c.category === activeCategory)
  );

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-border flex flex-col max-h-[85vh] animate-fade-up">
        <div className="flex items-start justify-between px-6 pt-6 pb-2 shrink-0">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold">Thêm kết nối</h2>
              {mode && (
                <span
                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 whitespace-nowrap"
                  style={mode === "shared" ? { background: "#EEF2FF", color: "#4338CA", border: "0.5px solid #C7D2FE" } : { background: "#ECFDF5", color: "#047857", border: "0.5px solid #A7F3D0" }}
                >
                  {mode === "shared" ? "Dùng chung" : "Riêng người"}
                </span>
              )}
              {onChangeMode && (
                <button type="button" onClick={onChangeMode} className="text-xs font-semibold text-primary hover:underline shrink-0">
                  Đổi
                </button>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">Những gì Nhân sự số này có thể làm.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="px-6 pb-4 pt-3 shrink-0 flex items-center gap-2">
          <div className="relative flex-1">
            <HugeiconsIcon icon={Search01Icon} size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm connector..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-primary/50 bg-white text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-base"
            />
          </div>

          <div ref={catRef} className="relative shrink-0" style={{ width: "168px" }}>
            <button
              type="button"
              onClick={() => setCatOpen(o => !o)}
              className="w-full h-9 pl-3 pr-2.5 rounded-lg border border-border bg-white text-sm font-medium flex items-center gap-1.5 hover:bg-surface-muted transition-base"
            >
              <span className="flex-1 min-w-0 truncate text-left">{activeCategory}</span>
              <HugeiconsIcon icon={ChevronDownIcon} size={13} className={`text-muted-foreground shrink-0 transition-transform ${catOpen ? "rotate-180" : ""}`} />
            </button>
            {catOpen && (
              <div className="absolute z-50 top-full right-0 mt-1 w-[180px] bg-white border border-border rounded-xl shadow-lg overflow-hidden py-1">
                {CONNECTOR_CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => { setActiveCategory(cat); setCatOpen(false); }}
                    className={`w-full flex items-center justify-between text-left text-sm px-3.5 py-2 transition-base ${
                      activeCategory === cat ? "text-primary font-medium bg-primary-soft/40" : "text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {cat}
                    {activeCategory === cat && <HugeiconsIcon icon={CheckmarkCircle01Icon} size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 pb-2 flex items-center justify-between shrink-0">
          <span className="text-xs text-muted-foreground">{filtered.length} connector</span>
          <button
            type="button"
            onClick={toggleAll}
            className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline shrink-0"
          >
            <HugeiconsIcon icon={CheckmarkCircle01Icon} size={16} />
            {allSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
          </button>
        </div>

        {/* Connector grid */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          <div className="grid grid-cols-3 gap-3">
            {filtered.map(c => {
              const active = added.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onToggle(c.id)}
                  className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-left transition-base ${
                    active ? "border-primary/30 bg-primary-soft" : "border-border hover:bg-surface-muted"
                  }`}
                >
                  <span className="w-9 h-9 rounded-lg bg-white border border-border flex items-center justify-center text-xs font-bold shrink-0">{c.logo}</span>
                  <span className="flex-1 min-w-0 text-sm font-semibold truncate">{c.name}</span>
                  {active && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ background: "#DCFCE7", color: "#15803D" }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#22C55E" }} /> Đã thêm
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={() => setShowCustomMcp(true)}
            className="flex items-center gap-1.5 h-9 px-4 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-surface-muted transition-base"
          >
            <HugeiconsIcon icon={Add01Icon} size={14} /> Thêm MCP tuỳ chỉnh
          </button>
          {onCreatedApiTool && (
            <button
              type="button"
              onClick={() => setShowApiTool(true)}
              className="flex items-center gap-1.5 h-9 px-4 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-surface-muted transition-base mr-auto"
            >
              <HugeiconsIcon icon={Add01Icon} size={14} /> Thêm API Tool
            </button>
          )}
          <button onClick={onClose} className="btn-primary">Xong</button>
        </div>
      </div>

      {showCustomMcp && (
        <AddCustomMcpModal
          onClose={() => setShowCustomMcp(false)}
          onCreated={connector => { setShowCustomMcp(false); onCreatedCustom?.(connector); }}
        />
      )}
      {showApiTool && (
        <AddCustomApiToolModal
          sharing={{ mode: "private", people: [] }}
          onClose={() => setShowApiTool(false)}
          onCreated={tool => { setShowApiTool(false); onCreatedApiTool?.(tool); }}
        />
      )}
    </div>,
    document.body
  );
}

function CreateSubAgentModal({ onClose, onSave, initial, existingNames }: {
  onClose: () => void;
  onSave: (agent: Omit<SubAgent, "id" | "status">) => void;
  /** Present when editing an existing sub-agent — pre-fills every field and saves in place
   * instead of creating a new one. */
  initial?: SubAgent;
  /** Lowercased names of every OTHER sub-agent on this agent, for the uniqueness check —
   * excludes `initial`'s own name so editing without renaming doesn't collide with itself. */
  existingNames: string[];
}) {
  const editing = !!initial;
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [model, setModel] = useState(initial?.model ?? "deepseek-v4-flash");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [editingInstructions, setEditingInstructions] = useState(false);
  const [editorViewMode, setEditorViewMode] = useState<"preview" | "source">("source");
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [connectorIds, setConnectorIds] = useState<string[]>(initial?.connectorIds ?? []);
  const [showConnectorPicker, setShowConnectorPicker] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);

  const toggleConnector = (id: string) => setConnectorIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const validateField = (field: "name" | "description"): string | undefined =>
    field === "name" ? validateSubAgentName(name, existingNames) : validateSubAgentDescription(description);

  const clearError = (field: "name" | "description") => {
    if (errors[field]) setErrors(er => ({ ...er, [field]: undefined }));
  };

  const canSave = !validateSubAgentName(name, existingNames) && !validateSubAgentDescription(description);

  const handleSave = () => {
    if (!canSave) return;
    onSave({ name: name.trim(), description: description.trim(), model, instructions, skillIds: initial?.skillIds ?? [], connectorIds });
    onClose();
  };

  const wrapSelection = (before: string, after: string = before) => {
    const el = editorRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const next = instructions.slice(0, s) + before + instructions.slice(s, e) + after + instructions.slice(e);
    setInstructions(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, e + before.length); });
  };

  const prependLine = (prefix: string) => {
    const el = editorRef.current;
    if (!el) return;
    const s = el.selectionStart;
    const lineStart = instructions.lastIndexOf("\n", s - 1) + 1;
    const next = instructions.slice(0, lineStart) + prefix + instructions.slice(lineStart);
    setInstructions(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + prefix.length, s + prefix.length); });
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-lg border border-border flex flex-col max-h-[88vh] animate-fade-up overflow-hidden">
        {editingInstructions ? (
          <>
            {/* Instructions editor — shown inline in the same dialog */}
            <div className="flex items-center justify-between px-6 py-4 shrink-0 border-b border-border">
              <h2 className="text-lg font-semibold">Instructions</h2>
              <button
                onClick={() => setEditingInstructions(false)}
                className="h-8 px-3 rounded-lg text-sm font-medium hover:bg-surface-muted transition-base"
              >
                Done
              </button>
            </div>

            <div className="flex items-center gap-0.5 px-3 py-2 border-b border-border bg-surface-muted/60 shrink-0">
              <button onClick={() => wrapSelection("**")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Bold"><HugeiconsIcon icon={TextBoldIcon} size={14} /></button>
              <button onClick={() => wrapSelection("*")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Italic"><HugeiconsIcon icon={TextItalicIcon} size={14} /></button>
              <button onClick={() => wrapSelection("~~")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Strikethrough"><HugeiconsIcon icon={TextStrikethroughIcon} size={14} /></button>
              <div className="w-px h-4 bg-border mx-1" />
              <button onClick={() => prependLine("# ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Heading 1"><HugeiconsIcon icon={Heading01Icon} size={14} /></button>
              <button onClick={() => prependLine("## ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Heading 2"><HugeiconsIcon icon={Heading02Icon} size={14} /></button>
              <div className="w-px h-4 bg-border mx-1" />
              <button onClick={() => prependLine("- ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Bullet list"><HugeiconsIcon icon={LeftToRightListBulletIcon} size={14} /></button>
              <button onClick={() => prependLine("1. ")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Numbered list"><HugeiconsIcon icon={LeftToRightListNumberIcon} size={14} /></button>
              <div className="w-px h-4 bg-border mx-1" />
              <button onClick={() => wrapSelection("`")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Inline code"><HugeiconsIcon icon={CodeIcon} size={14} /></button>
              <button onClick={() => wrapSelection("```\n", "\n```")} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Code block"><HugeiconsIcon icon={SourceCodeIcon} size={14} /></button>

              <div className="flex-1" />

              <button onClick={() => navigator.clipboard?.writeText(instructions)} className="w-7 h-7 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground transition-base" title="Copy"><HugeiconsIcon icon={Copy01Icon} size={14} /></button>
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-surface border border-border ml-1.5">
                <button
                  onClick={() => setEditorViewMode("preview")}
                  className={`flex items-center gap-1.5 h-6 px-2.5 rounded-md text-xs font-medium transition-base ${editorViewMode === "preview" ? "bg-surface-muted text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <HugeiconsIcon icon={EyeIcon} size={12} /> Preview
                </button>
                <button
                  onClick={() => setEditorViewMode("source")}
                  className={`flex items-center gap-1.5 h-6 px-2.5 rounded-md text-xs font-medium transition-base ${editorViewMode === "source" ? "bg-surface-muted text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <HugeiconsIcon icon={SourceCodeIcon} size={12} /> Source
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4" style={{ minHeight: "360px" }}>
              {editorViewMode === "preview" ? (
                <div className="text-sm">{renderMarkdown(instructions || "*Nothing to preview yet.*")}</div>
              ) : (
                <textarea
                  ref={editorRef}
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  placeholder={"# Sub-agent instructions\n\nDescribe what this sub-agent does, its tone, and its limits…"}
                  className="w-full h-full resize-none bg-transparent outline-none text-sm font-mono leading-relaxed text-foreground"
                  style={{ minHeight: "340px" }}
                  spellCheck={false}
                  autoFocus
                />
              )}
            </div>
          </>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-6 pb-4 shrink-0 border-b border-border">
              <div>
                <h2 className="text-lg font-semibold">{editing ? "Sửa Nhân sự số con" : "Tạo Nhân sự số con"}</h2>
                <p className="text-sm text-muted-foreground mt-0.5">Nhân sự số chuyên trách mà Nhân sự số này giao việc được.</p>
              </div>
              <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
                <HugeiconsIcon icon={Cancel01Icon} size={16} />
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1.5 block">Name</label>
                <input
                  autoFocus
                  ref={nameRef}
                  value={name}
                  onChange={e => { setName(e.target.value); clearError("name"); }}
                  onBlur={() => setErrors(er => ({ ...er, name: validateField("name") }))}
                  placeholder="e.g. candidate-email-sender"
                  className={`ds-input w-full ${errors.name ? "border-destructive" : ""}`}
                />
                {errors.name && <p className="mt-1 text-[11px] text-destructive">{errors.name}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1.5 block">Description</label>
                <input
                  value={description}
                  onChange={e => { setDescription(e.target.value); clearError("description"); }}
                  onBlur={() => setErrors(er => ({ ...er, description: validateField("description") }))}
                  placeholder="Use when sending recruiting emails…"
                  className={`ds-input w-full ${errors.description ? "border-destructive" : ""}`}
                />
                {errors.description && <p className="mt-1 text-[11px] text-destructive">{errors.description}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1.5 block">Model</label>
                <ModelDropdown value={model} onChange={setModel} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-foreground">Hướng dẫn (agent.md)</label>
                  <button
                    type="button"
                    onClick={() => setEditingInstructions(true)}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <HugeiconsIcon icon={Edit01Icon} size={12} /> Edit
                  </button>
                </div>
                <textarea
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  onClick={() => setEditingInstructions(true)}
                  readOnly
                  placeholder={"# Sub-agent instructions\n\nDescribe what this sub-agent does, its tone, and its limits…"}
                  className="ds-textarea w-full resize-none font-mono text-xs leading-relaxed cursor-pointer bg-surface-muted/40"
                  style={{ height: "128px" }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-foreground">Connectors</label>
                  <button
                    type="button"
                    onClick={() => setShowConnectorPicker(true)}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <HugeiconsIcon icon={Add01Icon} size={12} /> Add connector
                  </button>
                </div>
                {connectorIds.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowConnectorPicker(true)}
                    className="w-full rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 py-5 text-center hover:bg-surface-muted transition-base"
                  >
                    <HugeiconsIcon icon={ConnectIcon} size={18} className="text-muted-foreground/50" />
                    <span className="text-xs text-muted-foreground">Tài khoản và hệ thống bên ngoài Nhân sự số con này được dùng.</span>
                  </button>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {SUB_AGENT_CONNECTORS.filter(c => connectorIds.includes(c.id)).map(c => (
                      <div
                        key={c.id}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-muted/60"
                      >
                        <span className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center text-[10px] font-bold shrink-0">{c.logo}</span>
                        <div className="flex-1 min-w-0 flex items-center gap-1.5 text-xs">
                          <span className="font-semibold text-foreground truncate">{c.name}</span>
                          {!c.connected && (
                            <>
                              <span className="text-muted-foreground">·</span>
                              <span className="font-medium" style={{ color: "#C2410C" }}>Not connected</span>
                            </>
                          )}
                        </div>
                        <HugeiconsIcon icon={ChevronDownIcon} size={14} className="text-muted-foreground shrink-0" />
                        <button
                          type="button"
                          onClick={() => toggleConnector(c.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-base shrink-0"
                        >
                          <HugeiconsIcon icon={Delete01Icon} size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {showConnectorPicker && (
              <ConnectorPickerModal
                connectors={SUB_AGENT_CONNECTORS}
                added={connectorIds}
                onToggle={toggleConnector}
                onClose={() => setShowConnectorPicker(false)}
              />
            )}

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 shrink-0">
              <button onClick={onClose} className="h-9 px-4 rounded-xl border border-border text-sm font-medium hover:bg-surface-muted transition-base">Cancel</button>
              <button
                disabled={!canSave}
                onClick={handleSave}
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-base"
              >
                {editing ? "Save changes" : "Tạo Nhân sự số con"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

/** Delete confirmation for a sub-agent — mirrors DeleteExternalAgentDialog's AlertDialog
 * skeleton. Offers "Deactivate it instead" as a reversible alternative when deactivating is
 * available and the sub-agent isn't already inactive. */
function DeleteSubAgentDialog({ name, open, onOpenChange, onConfirm, onPauseInstead }: {
  name: string; open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void;
  onPauseInstead?: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xóa Nhân sự số con?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete "{name}" and its configuration. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {onPauseInstead && (
          <button type="button" onClick={onPauseInstead} className="-mt-2 text-left text-xs font-semibold text-primary hover:underline">
            Deactivate it instead
          </button>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const SUB_AGENT_ROW_MENU_WIDTH = 144; // w-36
const SUB_AGENT_ROW_MENU_HEIGHT_ESTIMATE = 130; // Edit + Activate/Deactivate + divider + Delete

/** Kebab row-action menu for a sub-agent — same createPortal/flip-up/outside-click skeleton as
 * TriggerRowMenu above, with Viewer-role items disabled behind the same Tooltip explanation
 * pattern used there instead of a plain disabled button (which wouldn't fire hover/focus). */
function SubAgentRowMenu({ paused, canManage, canPause, canDelete, onEdit, onTogglePause, onDelete }: {
  paused: boolean; canManage: boolean; canPause: boolean; canDelete: boolean;
  onEdit: () => void; onTogglePause: () => void; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      const openUpward = window.innerHeight - r.bottom < SUB_AGENT_ROW_MENU_HEIGHT_ESTIMATE && r.top > SUB_AGENT_ROW_MENU_HEIGHT_ESTIMATE;
      const left = Math.min(Math.max(r.right - SUB_AGENT_ROW_MENU_WIDTH, 8), window.innerWidth - SUB_AGENT_ROW_MENU_WIDTH - 8);
      setPos(openUpward ? { bottom: window.innerHeight - r.top + 4, left } : { top: r.bottom + 4, left });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const item = (label: string, onClick: () => void, allowed: boolean, reason: string, danger?: boolean) =>
    allowed ? (
      <button
        type="button"
        onClick={() => { onClick(); setOpen(false); }}
        className={`w-full text-left px-3 py-1.5 text-xs transition-base ${danger ? "text-destructive hover:bg-[hsl(var(--destructive-soft))]" : "hover:bg-surface-muted"}`}
      >
        {label}
      </button>
    ) : (
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="block w-full text-left px-3 py-1.5 text-xs text-muted-foreground/60 cursor-not-allowed outline-none">
            {label}
          </span>
        </TooltipTrigger>
        <TooltipContent side="left" sideOffset={8} align="center">{reason}</TooltipContent>
      </Tooltip>
    );

  return (
    <div className="relative shrink-0" onClick={e => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-base shrink-0"
        aria-label="Thao tác với Nhân sự số con"
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={13} />
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[9999] w-36 rounded-lg border border-border bg-white shadow-elev py-1"
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left }}
          onMouseDown={e => e.stopPropagation()}
        >
          {item("Edit", onEdit, canManage, "Bạn không có quyền sửa Nhân sự số con.")}
          {item(paused ? "Activate" : "Deactivate", onTogglePause, canPause, `You don't have permission to ${paused ? "activate" : "deactivate"} sub-agents.`)}
          <div className="h-px bg-border my-1" />
          {item("Delete", onDelete, canDelete, "Bạn không có quyền xóa Nhân sự số con.", true)}
        </div>,
        document.body
      )}
    </div>
  );
}

function SubAgentsInner({ onRegisterAdd }: { onRegisterAdd?: (fn: () => void) => void } = {}) {
  const { can } = useMyPermissions();
  const canManage = can("agents.manage");
  const canPause = can("agents.pause");
  const canDelete = can("agents.delete");

  const [subAgents, setSubAgents] = useState<SubAgent[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<SubAgent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubAgent | null>(null);

  useEffect(() => {
    onRegisterAdd?.(() => setShowCreate(true));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Paused sub-agents keep this full config but must be skipped when the parent agent resolves
  // which sub-agent to delegate to at runtime. That routing lookup lives in the orchestration
  // layer, not this Configuration UI — flagging here since it's outside this task's scope.
  const togglePause = (id: number) => {
    setSubAgents(prev => prev.map(x => {
      if (x.id !== id) return x;
      const next = x.status === "paused" ? "active" : "paused";
      toast.success(next === "paused" ? "Đã tắt Nhân sự số con" : "Đã bật Nhân sự số con");
      return { ...x, status: next };
    }));
  };

  const closeModal = () => { setShowCreate(false); setEditTarget(null); };

  return (
    <>
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="flex items-center gap-2 px-3.5 py-3">
          <HugeiconsIcon icon={UserMultipleIcon} size={16} className="text-foreground shrink-0" />
          <span className="text-sm font-semibold">Subagents</span>
          <span className="text-sm text-muted-foreground">{subAgents.length}</span>
        </div>

        {subAgents.length > 0 && (
          <div className="space-y-1.5 px-3.5 pt-3">
            {subAgents.map(a => {
              const paused = a.status === "paused";
              return (
                <div key={a.id} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface ${paused ? "opacity-60" : ""}`}>
                  <button onClick={() => setEditTarget(a)} className="text-[13px] font-medium flex-1 truncate min-w-0 text-left">{a.name}</button>
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 whitespace-nowrap"
                    style={paused ? { background: "#FFF7ED", color: "#9A3412", border: "0.5px solid #FED7AA" } : { background: "#ECFDF5", color: "#065F46", border: "0.5px solid #A7F3D0" }}
                  >
                    {paused ? "Inactive" : "Active"}
                  </span>
                  <SubAgentRowMenu
                    paused={paused}
                    canManage={canManage}
                    canPause={canPause}
                    canDelete={canDelete}
                    onEdit={() => setEditTarget(a)}
                    onTogglePause={() => togglePause(a.id)}
                    onDelete={() => setDeleteTarget(a)}
                  />
                </div>
              );
            })}
          </div>
        )}

        <div className="p-2.5">
          <button
            onClick={() => canManage && setShowCreate(true)}
            disabled={!canManage}
            title={!canManage ? "Bạn không có quyền thêm Nhân sự số con." : undefined}
            className="w-full h-9 rounded-lg border-2 border-dashed border-border flex items-center justify-center gap-1.5 text-sm font-medium text-primary hover:bg-surface-muted transition-base disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <HugeiconsIcon icon={Add01Icon} size={14} /> Add subagent
          </button>
        </div>
      </div>

      {(showCreate || editTarget) && (
        <CreateSubAgentModal
          initial={editTarget ?? undefined}
          existingNames={subAgents.filter(x => x.id !== editTarget?.id).map(x => x.name.toLowerCase())}
          onClose={closeModal}
          onSave={data => {
            if (editTarget) {
              setSubAgents(prev => prev.map(x => x.id === editTarget.id ? { ...x, ...data } : x));
            } else {
              setSubAgents(prev => [...prev, { ...data, id: Date.now(), status: "active" }]);
            }
          }}
        />
      )}

      {deleteTarget && (
        <DeleteSubAgentDialog
          name={deleteTarget.name}
          open={!!deleteTarget}
          onOpenChange={v => { if (!v) setDeleteTarget(null); }}
          onConfirm={() => {
            setSubAgents(prev => prev.filter(x => x.id !== deleteTarget.id));
            setDeleteTarget(null);
          }}
          onPauseInstead={canPause && deleteTarget.status !== "paused" ? () => {
            togglePause(deleteTarget.id);
            setDeleteTarget(null);
          } : undefined}
        />
      )}
    </>
  );
}

/* ============ Starter Prompts ============ */
interface StarterPrompt {
  id: number;
  title: string;
  prompt: string;
}

/** Lightweight mock generator: when an agent is created from the "describe your agent" prompt
 * box (Home / My agents), seed a few plausible starter prompts from that same description so the
 * Advanced settings panel isn't empty on first load. There's no real model call behind this in
 * the mockup — it's just template text derived from the source prompt. */
function generateStarterPrompts(sourcePrompt: string): StarterPrompt[] {
  const trimmed = sourcePrompt.trim();
  if (!trimmed) return [];
  const brief = trimmed.length > 80 ? trimmed.slice(0, 77).trimEnd() + "…" : trimmed;
  return [
    { id: 1, title: "What can you help with?", prompt: `Hi! Can you introduce yourself and list what you can help me with?` },
    { id: 2, title: "Walk me through an example", prompt: `Can you walk me through a typical example of how you'd help with: ${brief}?` },
    { id: 3, title: "Get started", prompt: `I'd like to get started - Based on what you do, what's the first thing you need from me?` },
  ];
}

function StarterPromptModal({ initial, onClose, onSave, onDelete }: {
  initial?: StarterPrompt;
  onClose: () => void;
  onSave: (data: { title: string; prompt: string }) => void;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const canSave = title.trim().length > 0 && prompt.trim().length > 0;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col max-h-[88vh] animate-fade-up">
        <div className="flex items-start justify-between px-6 pt-6 pb-2 shrink-0">
          <div>
            <h2 className="text-lg font-semibold">{initial ? "Edit Starter Prompt" : "Add Starter Prompt"}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Hiện ra để giúp mọi người bắt đầu trò chuyện với Nhân sự số này.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold mb-1.5">Title</p>
            <input
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Check my order status"
              className="ds-input w-full"
            />
          </div>
          <div>
            <p className="text-sm font-semibold mb-1.5">Prompt</p>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="The message that gets sent when someone taps this starter…"
              rows={4}
              className="ds-textarea w-full resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 shrink-0">
          {onDelete
            ? <button onClick={onDelete} className="text-sm font-medium text-destructive hover:underline">Delete</button>
            : <span />}
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button
              disabled={!canSave}
              onClick={() => onSave({ title: title.trim(), prompt: prompt.trim() })}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

const MAX_STARTER_PROMPTS = 3;

function StarterPromptDetailModal({ prompt, onClose, onEdit }: {
  prompt: StarterPrompt;
  onClose: () => void;
  onEdit: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-lg border border-border flex flex-col max-h-[88vh] animate-fade-up">
        <div className="flex items-start justify-between px-6 pt-6 pb-2 shrink-0">
          <h2 className="text-lg font-semibold">Starter prompt detail</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-muted flex items-center justify-center text-muted-foreground transition-base shrink-0 mt-0.5">
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold mb-1">Title</p>
            <p className="text-sm text-foreground">{prompt.title}</p>
          </div>
          <div>
            <p className="text-sm font-semibold mb-1">Prompt</p>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{prompt.prompt}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4">
          <button onClick={onClose} className="btn-secondary">Close</button>
          <button onClick={onEdit} className="btn-primary">Edit</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function DeleteStarterPromptDialog({ title, open, onOpenChange, onConfirm }: {
  title: string; open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete starter prompt?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete "{title}". This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function StarterPromptsInner({ onRegisterAdd }: { onRegisterAdd?: (fn: () => void) => void } = {}) {
  const [params] = useSearchParams();
  const [prompts, setPrompts] = useState<StarterPrompt[]>(() => generateStarterPrompts(params.get("agentPrompt") || ""));
  const [editTarget, setEditTarget] = useState<StarterPrompt | "new" | null>(null);
  const [viewTarget, setViewTarget] = useState<StarterPrompt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StarterPrompt | null>(null);
  const atLimit = prompts.length >= MAX_STARTER_PROMPTS;

  useEffect(() => {
    onRegisterAdd?.(() => { if (!atLimit) setEditTarget("new"); });
  }, [atLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeModal = () => setEditTarget(null);

  return (
    <>
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="flex items-center gap-2 px-3.5 py-3">
          <HugeiconsIcon icon={Chat01Icon} size={16} className="text-foreground shrink-0" />
          <span className="text-sm font-semibold">Starter Prompts</span>
          <span className="text-sm text-muted-foreground">{prompts.length}/{MAX_STARTER_PROMPTS}</span>
        </div>

        {prompts.length > 0 && (
          <div className={`space-y-1 px-3.5 pt-1 ${atLimit ? "pb-3.5" : ""}`}>
            {prompts.map(p => (
              <div
                key={p.id}
                onClick={() => setViewTarget(p)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface cursor-pointer hover:bg-surface-muted transition-base"
              >
                <HugeiconsIcon icon={Chat01Icon} size={13} className="text-muted-foreground shrink-0" />
                <span className="text-[13px] font-medium flex-1 truncate min-w-0">{p.title}</span>
                <button
                  onClick={e => { e.stopPropagation(); setDeleteTarget(p); }}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-surface-muted transition-base shrink-0"
                  title="Remove"
                >
                  <HugeiconsIcon icon={Delete01Icon} size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {!atLimit && (
          <div className="p-2.5">
            <button
              onClick={() => setEditTarget("new")}
              className="w-full h-9 rounded-lg border-2 border-dashed border-border flex items-center justify-center gap-1.5 text-sm font-medium text-primary hover:bg-surface-muted transition-base"
            >
              <HugeiconsIcon icon={Add01Icon} size={14} /> Add starter prompt
            </button>
          </div>
        )}
      </div>

      {editTarget && (
        <StarterPromptModal
          initial={editTarget === "new" ? undefined : editTarget}
          onClose={closeModal}
          onSave={data => {
            if (editTarget !== "new") {
              const id = editTarget.id;
              setPrompts(prev => prev.map(x => x.id === id ? { ...x, ...data } : x));
            } else {
              setPrompts(prev => prev.length >= MAX_STARTER_PROMPTS ? prev : [...prev, { ...data, id: Date.now() }]);
            }
            closeModal();
          }}
          onDelete={editTarget !== "new" ? () => {
            setDeleteTarget(editTarget);
            closeModal();
          } : undefined}
        />
      )}

      {viewTarget && (
        <StarterPromptDetailModal
          prompt={viewTarget}
          onClose={() => setViewTarget(null)}
          onEdit={() => { setEditTarget(viewTarget); setViewTarget(null); }}
        />
      )}

      <DeleteStarterPromptDialog
        title={deleteTarget?.title ?? ""}
        open={!!deleteTarget}
        onOpenChange={v => { if (!v) setDeleteTarget(null); }}
        onConfirm={() => {
          if (deleteTarget) setPrompts(prev => prev.filter(x => x.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </>
  );
}

/** Card "..." menu for both AGENT-ONLY and FROM WORKSPACE guardrail cards — View details always
 * available, Edit only for guardrails this Agent owns directly (linked Console guardrails are
 * edited from Console instead), Pause/Resume mirrors the card's own toggle so it's reachable
 * from the menu too, and the destructive action reads "Delete" for an owned guardrail or
 * "Detach" for a linked one since unlinking never destroys the shared Console record. */
function GuardrailAgentItemRowMenu({ onView, onEdit, onShare, onDelete, deleteLabel = "Xóa" }: {
  onView: () => void; onEdit?: () => void; onShare?: () => void; onDelete: () => void; deleteLabel?: string;
}) {
  const items: ActionMenuItem[] = [
    { label: "Xem chi tiết", icon: EyeIcon, onSelect: onView },
    ...(onEdit ? [{ label: "Chỉnh sửa", icon: PencilEdit01Icon, onSelect: onEdit }] : []),
    ...(onShare ? [{ label: ACCESS_COPY.menu, icon: UserMultipleIcon, onSelect: onShare }] : []),
    { label: deleteLabel, icon: Delete01Icon, onSelect: onDelete, destructive: true },
  ];
  return <ActionMenu items={items} triggerLabel="Thao tác với guardrail" />;
}

/** "Chia sẻ" target in an Agent for a guardrail — see SkillShareTarget. */
type GuardrailShareTarget = { g: Guardrail; own: boolean };

/** Same moves as applySkillSharing, for guardrails. */
function applyGuardrailSharing(agentId: string, target: GuardrailShareTarget, sharing: GuardrailSharing) {
  if (target.own) {
    if (sharing.mode === "private") agentGuardrailStore.updateSharing(agentId, target.g.id, sharing);
    else agentGuardrailStore.promoteToConsole(agentId, target.g.id, sharing);
  } else {
    saveSharingInAgent("guardrail", target.g, agentId, sharing, s => guardrailConsoleStore.updateSharing(target.g.id, s));
  }
}

/** One share modal for both guardrail views in an Agent. */
function AgentGuardrailShareModal({ agentId, target, fallbackOwnerName, onClose, onSaved }: {
  agentId: string; target: GuardrailShareTarget; fallbackOwnerName: string; onClose: () => void; onSaved: () => void;
}) {
  return (
    <GuardrailShareModal
      open
      name={target.g.name}
      ownerName={target.g.ownerName ?? fallbackOwnerName}
      sharing={target.g.sharing ?? { mode: "private", people: [] }}
      agentOnlyFor={target.own ? agentId : agentOnlyForIn(target.g, agentId)}
      resourceOwnerId={target.g.ownerId}
      attachedAgentIds={target.own ? [] : target.g.attachedByAgentIds}
      onSave={sharing => { applyGuardrailSharing(agentId, target, sharing); onSaved(); }}
      onClose={onClose}
    />
  );
}

function GuardrailsAgentTab({ agentId }: { agentId: string }) {
  // Ticking "Áp dụng cho mọi Agent" creates the guardrail in the Space library, so only a Role
  // with "Create" on Guardrails gets that option (Builder creates Agent-only guardrails).
  const { can } = useMyPermissions();
  const canCreateInSpace = can("guardrails.create");
  const { tree } = useOrg();
  const members = useMemo(() => collectMembers(tree), [tree]);
  const accessUserId = useGroupAccess("guardrails").userId;
  const currentUser = useMemo(() => {
    const me = members.find(m => m.id === accessUserId);
    return { id: accessUserId, name: me?.name ?? "Tran Nam", email: me?.email ?? "tran.nam@fpt.com" };
  }, [members, accessUserId]);

  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  void tick;
  const [showAttach, setShowAttach] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Guardrail | null>(null);
  const [viewTarget, setViewTarget] = useState<{ g: Guardrail; editable: boolean } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [detachTarget, setDetachTarget] = useState<{ id: string; name: string } | null>(null);
  const [shareGuardrail, setShareGuardrail] = useState<GuardrailShareTarget | null>(null);

  const items = agentGuardrailStore.list(agentId);
  const attachedGuardrails = agentGuardrailStore.listAttachedConsoleGuardrailIds(agentId)
    .map(id => guardrailConsoleStore.get(id))
    .filter((g): g is Guardrail => !!g && !g.mandatory && !g.allAgents)
    .sort((a, b) => Number(isResourceRevoked(agentId, "guardrail", b.id)) - Number(isResourceRevoked(agentId, "guardrail", a.id)));
  const revokedGuardrailCount = attachedGuardrails.filter(g => isResourceRevoked(agentId, "guardrail", g.id)).length;
  // Guardrails applied to every Agent from Console. They always run on this Agent, so the
  // Builder sees them here read-only (regardless of "Chia sẻ tới") — no toggle, no unlink.
  const appliedAllGuardrails = guardrailConsoleStore.list().filter(g => g.mandatory || g.allAgents);

  /** One card, shared by both sections — only the destructive action (Delete vs Detach) and
   * whether Edit is offered differ, since a linked Console guardrail is edited from Console. */
  const renderCard = (g: Guardrail, opts: { onEdit?: () => void; onShare?: () => void; onDelete: () => void; deleteLabel: string; linked?: boolean }) => {
    const openView = () => setViewTarget({ g, editable: !!opts.onEdit });
    const revoked = !!opts.linked && isResourceRevoked(agentId, "guardrail", g.id);
    return (
      <div
        key={g.id}
        role="button"
        tabIndex={0}
        onClick={openView}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openView(); } }}
        className={`flex flex-col gap-3 p-4 rounded-xl border ${revoked ? REVOKED_ROW_CLASS : "border-border bg-white hover:border-primary/30"} cursor-pointer hover:shadow-soft transition-base`}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
            <HugeiconsIcon icon={BlockedIcon} size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate">{g.name}</div>
            <span className="chip chip-muted mt-1.5 inline-flex w-fit">{actionLabelVi(g.action)}</span>
          </div>
        </div>
        {revoked ? <RevokedReason type="guardrail" id={g.id} className="flex-1" /> : <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 flex-1">{g.desc}</p>}
        <div className="flex items-center justify-end gap-2 mt-1">
          {revoked && <span className="mr-auto" onClick={e => e.stopPropagation()}><RevokedChip ownerName={g.ownerName ?? "Chủ sở hữu"} type="guardrail" deletedBy={g.deletedFromSpace?.byName} id={g.id} /></span>}
          <GuardrailAgentItemRowMenu
            onView={openView}
            onEdit={opts.onEdit}
            onShare={revoked ? undefined : opts.onShare}
            onDelete={opts.onDelete}
            deleteLabel={opts.deleteLabel}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="p-8 w-full space-y-8 animate-fade-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-xl font-semibold">Guardrail của Nhân sự số</h2>
          <p className="text-sm text-muted-foreground mt-0.5 max-w-2xl">Giới hạn những điều Nhân sự số không được làm - Chặn chủ đề nhạy cảm, bảo vệ dữ liệu và giữ lại các hành động rủi ro để duyệt trước.</p>
          {revokedGuardrailCount > 0 && <div className="mt-3 max-w-2xl"><RevokedBanner count={revokedGuardrailCount} /></div>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => setShowAttach(true)} className="h-9 px-4 rounded-lg border border-border bg-white hover:bg-surface-muted text-sm font-medium flex items-center gap-1.5 transition-base">
            <HugeiconsIcon icon={ConnectIcon} size={14} /> Liên kết guardrail có sẵn
          </button>
          <button onClick={() => setShowCreate(true)} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary-glow text-sm font-medium flex items-center gap-1.5 transition-base">
            <HugeiconsIcon icon={Add01Icon} size={14} /> Tạo guardrail mới
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-foreground">Áp dụng cho mọi Nhân sự số</span>
          <span className="min-w-[20px] h-5 px-1 rounded-full bg-surface-muted text-muted-foreground text-xs font-semibold flex items-center justify-center">{appliedAllGuardrails.length}</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        <p className="text-xs text-muted-foreground -mt-1 mb-3">Được áp dụng cho tất cả Nhân sự số trong Space. Các guardrail này luôn chạy trên Nhân sự số, bạn chỉ xem được, không tắt hay gỡ được.</p>
        {appliedAllGuardrails.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium mb-1">Chưa có guardrail nào áp dụng cho mọi Nhân sự số</p>
            <p className="text-xs text-muted-foreground">Khi một guardrail được áp dụng cho mọi Nhân sự số trong Space, guardrail đó sẽ hiện ở đây.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {appliedAllGuardrails.map(g => {
              const openView = () => setViewTarget({ g, editable: false });
              return (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  onClick={openView}
                  onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openView(); } }}
                  className={`flex flex-col gap-3 p-4 rounded-xl border border-border bg-white cursor-pointer hover:border-primary/30 hover:shadow-soft transition-base ${g.enabled ? "" : "opacity-60"}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                      <HugeiconsIcon icon={BlockedIcon} size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{g.name}</div>
                      <span className="chip chip-muted mt-1.5 inline-flex w-fit">{actionLabelVi(g.action)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 flex-1">{g.desc}</p>
                  <div className="flex items-center justify-between mt-1 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-primary">
                      <HugeiconsIcon icon={SquareLock01Icon} size={12} /> Áp dụng cho mọi Nhân sự số
                    </span>
                    {!g.enabled && <span className="text-muted-foreground">Đang tạm dừng</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-foreground">Guardrail riêng của Nhân sự số</span>
          <span className="min-w-[20px] h-5 px-1 rounded-full bg-surface-muted text-muted-foreground text-xs font-semibold flex items-center justify-center">{items.length}</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium mb-1">Nhân sự số này chưa có guardrail riêng nào</p>
            <p className="text-xs text-muted-foreground">Tạo một guardrail để giới hạn những gì Nhân sự số được phép trả lời.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {items.map(g => renderCard(g, {
              onEdit: () => setEditTarget(g),
              // The Agent's own guardrail is shared with the same "Chia sẻ" action as everywhere
              // else — owner only.
              onShare: g.ownerId === currentUser.id ? () => setShareGuardrail({ g, own: true }) : undefined,
              onDelete: () => setDeleteTarget({ id: g.id, name: g.name }),
              deleteLabel: "Xóa",
            }))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-foreground">Guardrails đã liên kết</span>
          <span className="min-w-[20px] h-5 px-1 rounded-full bg-surface-muted text-muted-foreground text-xs font-semibold flex items-center justify-center">{attachedGuardrails.length}</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        {attachedGuardrails.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium mb-1">Chưa có guardrail nào được liên kết</p>
            <p className="text-xs text-muted-foreground">Liên kết một guardrail có sẵn trong workspace để dùng lại ở đây.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {attachedGuardrails.map(g => renderCard(g, {
              // A Space guardrail this user owns can be re-shared here, incl. "Chỉ Agent này".
              onShare: g.ownerId === currentUser.id ? () => setShareGuardrail({ g, own: false }) : undefined,
              onDelete: () => setDetachTarget({ id: g.id, name: g.name }),
              deleteLabel: "Gỡ liên kết",
              linked: true,
            }))}
          </div>
        )}
      </div>

      {showAttach && <AttachConsoleGuardrailModal agentId={agentId} userId={currentUser.id} onClose={() => { setShowAttach(false); refresh(); }} />}
      {shareGuardrail && (
        <AgentGuardrailShareModal agentId={agentId} target={shareGuardrail} fallbackOwnerName={currentUser.name} onClose={() => setShareGuardrail(null)} onSaved={refresh} />
      )}
      {showCreate && (
        <CreateGuardrailModal
          onClose={() => setShowCreate(false)}
          onSubmit={g => {
            // "Áp dụng cho mọi Agent" makes it a Space-wide guardrail, so it's created in the
            // Console library (not as this Agent's private one) and shows up read-only in every
            // Agent's "Áp dụng cho mọi Agent" section, this one included.
            if (g.allAgents) { guardrailConsoleStore.create(g); toast.success("Đã tạo guardrail và áp dụng cho mọi Nhân sự số."); }
            else agentGuardrailStore.create(agentId, g);
            refresh();
          }}
          currentUser={currentUser}
          allowApplyAll={canCreateInSpace}
          agentOnly
        />
      )}
      {editTarget && (
        <CreateGuardrailModal
          onClose={() => setEditTarget(null)}
          onSubmit={g => { agentGuardrailStore.update(agentId, editTarget.id, { ...g, sharing: editTarget.sharing }); setEditTarget(null); refresh(); }}
          initialData={editTarget}
          currentUser={currentUser}
          allowApplyAll={false}
        />
      )}
      {viewTarget && (
        <GuardrailDetailModal
          guardrail={viewTarget.g}
          onClose={() => setViewTarget(null)}
          onEdit={viewTarget.editable ? () => { const g = viewTarget.g; setViewTarget(null); setEditTarget(g); } : undefined}
        />
      )}

      <AlertDialog open={!!detachTarget} onOpenChange={v => !v && setDetachTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ liên kết "{detachTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số này sẽ ngừng áp dụng guardrail này. Guardrail vẫn được giữ nguyên trong workspace.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachTarget) agentGuardrailStore.detachConsoleGuardrail(agentId, detachTarget.id); setDetachTarget(null); refresh(); }}
            >
              Gỡ liên kết
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Guardrail này sẽ bị xóa vĩnh viễn khỏi Nhân sự số. Không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) agentGuardrailStore.remove(agentId, deleteTarget.id); setDeleteTarget(null); refresh(); }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** "Skills" — the Agent Details Skills screen. Three sections in increasing distance from the
 * Agent: the skills it owns outright, the workspace skills it has connected, and last the
 * built-ins every Agent ships with. Card grid rather than rows, matching the Guardrails screen. */
function SkillsAgentTab({ agentId }: { agentId: string }) {
  const { tree } = useOrg();
  const members = useMemo(() => collectMembers(tree), [tree]);
  const skillsAccess = useGroupAccess("skills");
  const skillCollaborator = useIsAgentCollaborator(agentId);
  const accessUserId = skillsAccess.userId;
  const currentUser = useMemo(() => {
    const me = members.find(m => m.id === accessUserId);
    return { id: accessUserId, name: me?.name ?? "Tran Nam", email: me?.email ?? "tran.nam@fpt.com" };
  }, [members, accessUserId]);

  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  void tick;
  const [showAttach, setShowAttach] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showChoice, setShowChoice] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [editTarget, setEditTarget] = useState<Skill | null>(null);
  const [shareTarget, setShareTarget] = useState<SkillShareTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [detachTarget, setDetachTarget] = useState<{ id: string; name: string } | null>(null);
  // Built-in skills: turning one OFF asks first (it silently changes what the Agent can do),
  // turning one back ON is harmless and applies straight away.
  const [builtinOffTarget, setBuiltinOffTarget] = useState<BuiltinSkill | null>(null);
  const [showRestoreBuiltins, setShowRestoreBuiltins] = useState(false);

  const builtinSkills = builtinSkillStore.list();
  const builtinsAtDefault = builtinSkillStore.isAtDefault(agentId);
  const builtinsOffCount = builtinSkillStore.offCount(agentId);

  const setBuiltinOn = (skill: BuiltinSkill, on: boolean) => {
    builtinSkillStore.setOn(agentId, skill.id, on);
    toast.success(`Đã ${on ? "bật" : "tắt"} ${skill.name}.`);
    refresh();
  };

  const items = agentSkillStore.list(agentId);
  const attachedSkills = agentSkillStore.listAttachedConsoleSkillIds(agentId)
    .map(id => skillStore.get(id))
    .filter((s): s is Skill => !!s);

  attachedSkills.sort((a, b) => Number(isResourceRevoked(agentId, "skill", b.id)) - Number(isResourceRevoked(agentId, "skill", a.id)));
  const revokedSkillCount = attachedSkills.filter(s => isResourceRevoked(agentId, "skill", s.id)).length;

  /** One skill card (Agent-only or connected workspace skill). */
  const renderSkillCard = (s: Skill, menu: React.ReactNode, linked = false) => {
    const revoked = linked && isResourceRevoked(agentId, "skill", s.id);
    return (
      <div
        key={s.id}
        className={`flex flex-col gap-3 p-4 rounded-xl border ${revoked ? REVOKED_ROW_CLASS : "border-border bg-white"} transition-base`}
      >
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0" style={{ background: s.iconBg }}>{s.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{s.name}</div>
          {revoked ? <RevokedReason type="skill" id={s.id} className="mt-1" /> : <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mt-1">{s.description}</p>}
          {/* Attached to this Agent but not shared with the viewer: they see it read-only here
            * only (see agentContextAccess.tsx) — say so, and whose it is. */}
          {!revoked && s.ownerId && s.sharing && s.ownerId !== accessUserId && !skillsAccess.canSeeAll && !isSkillAccessibleTo(s.sharing, s.ownerId, accessUserId) && (
            <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              <HugeiconsIcon icon={EyeIcon} size={12} className="shrink-0" /> {skillsAccess.hasPermission("manage") && !skillCollaborator ? "Sửa được qua Nhân sự số này" : "Chỉ xem trong Nhân sự số"} · {s.ownerName}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          {/* No on/off state and no "N Agent" usage count in lists — the footer shows ownership/sharing tags only. */}
          <span className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-sm min-w-0">
            {revoked ? <RevokedChip ownerName={s.ownerName} type="skill" deletedBy={s.deletedFromSpace?.byName} id={s.id} /> : <SkillOwnershipTag skill={s} userId={accessUserId} />}
          </span>
          {menu}
        </div>
      </div>
    );
  };

  const emptyBox = (title: string, hint: string) => (
    <div className="rounded-lg border border-dashed border-border p-8 text-center">
      <p className="text-sm font-medium mb-1">{title}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );

  const sectionHeader = (label: string, count: number, action?: React.ReactNode) => (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-xs font-bold uppercase tracking-wide text-foreground">{label}</span>
      <span className="min-w-[20px] h-5 px-1 rounded-full bg-surface-muted text-muted-foreground text-xs font-semibold flex items-center justify-center">{count}</span>
      <div className="flex-1 h-px bg-border" />
      {action}
    </div>
  );

  const GRID = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4";

  return (
    <div className="p-8 w-full space-y-8 animate-fade-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-xl font-semibold">Kỹ năng của Nhân sự số</h2>
          <p className="text-sm text-muted-foreground mt-0.5 max-w-2xl">Tập hợp hướng dẫn, tài nguyên và mã thực thi mà Nhân sự số tải khi cần.</p>
          {revokedSkillCount > 0 && <div className="mt-3 max-w-2xl"><RevokedBanner count={revokedSkillCount} /></div>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => setShowAttach(true)} className="h-9 px-4 rounded-lg border border-border bg-white hover:bg-surface-muted text-sm font-medium flex items-center gap-1.5 transition-base">
            <HugeiconsIcon icon={ConnectIcon} size={14} /> Liên kết skill có sẵn
          </button>
          <button onClick={() => setShowChoice(true)} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary-glow text-sm font-medium flex items-center gap-1.5 transition-base">
            <HugeiconsIcon icon={Add01Icon} size={14} /> Tạo kỹ năng
          </button>
        </div>
      </div>

      {/* Agent-only — created here, owned here, editable here. */}
      <div>
        {sectionHeader("Kỹ năng riêng của Nhân sự số", items.length)}
        {items.length === 0 ? (
          emptyBox("Nhân sự số này chưa có kỹ năng riêng nào", "Tạo một kỹ năng để trang bị thêm năng lực cho Nhân sự số này.")
        ) : (
          <div className={GRID}>
            {items.map(s => renderSkillCard(s, (
              <SkillCardMenu
                onEdit={() => setEditTarget(s)}
                onShare={() => setShareTarget({ skill: s, own: true })}
                onRemove={() => setDeleteTarget({ id: s.id, name: s.name })}
                removeLabel="Xóa"
              />
            )))}
          </div>
        )}
      </div>

      {/* Connected workspace skills — the Console record stays the source of truth, so this
        * Agent can only open, activate or disconnect them, never edit or delete. */}
      <div>
        {sectionHeader("Skills đã liên kết", attachedSkills.length)}
        {attachedSkills.length === 0 ? (
          emptyBox("Chưa có skill nào được liên kết", "Liên kết một skill có sẵn trong workspace để dùng lại ở đây.")
        ) : (
          <div className={GRID}>
            {attachedSkills.map(s => renderSkillCard(s, (
              <SkillCardMenu
                onOpen={() => window.open(`/tools/${s.id}?viaAgent=${agentId}`, "_blank", "noopener")}
                onShare={s.ownerId === accessUserId && !isResourceRevoked(agentId, "skill", s.id) ? () => setShareTarget({ skill: s, own: false }) : undefined}
                onRemove={() => setDetachTarget({ id: s.id, name: s.name })}
                removeLabel="Gỡ liên kết"
              />
            ), true))}
          </div>
        )}
      </div>

      {/* Built-in skills — the ones the platform ships with every Agent. Listed after the
        * Agent's own and linked skills because they're the platform baseline rather than
        * anything the user assembled, and kept in their own section since they can only be
        * switched on and off, never edited, shared or deleted. The Core built-ins
        * (self-configuration) never appear here. */}
      <div>
        {sectionHeader("Kỹ năng tích hợp sẵn", builtinSkills.length, (
          <button
            onClick={() => setShowRestoreBuiltins(true)}
            disabled={builtinsAtDefault}
            title={builtinsAtDefault ? "Every built-in skill is already on." : undefined}
            className="h-8 px-3 rounded-lg border border-border bg-white hover:bg-surface-muted text-sm font-medium flex items-center gap-1.5 transition-base shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <HugeiconsIcon icon={CircleArrowReload01Icon} size={14} /> Khôi phục mặc định
          </button>
        ))}
        <p className="text-sm text-muted-foreground -mt-1 mb-3">
          Kỹ năng mà mọi Nhân sự số đều có sẵn. Tắt một kỹ năng thì Nhân sự số sẽ ngừng dùng kỹ năng đó.
          {builtinsOffCount > 0 && ` Đã tắt ${builtinsOffCount}/${builtinSkills.length}.`}
        </p>
        <div className={GRID}>
          {builtinSkills.map(s => {
            const on = builtinSkillStore.isOn(agentId, s.id);
            return (
              <div
                key={s.id}
                className={`flex flex-col gap-3 p-4 rounded-xl border border-border bg-white transition-base ${on ? "" : "opacity-60"}`}
              >
                <div className="w-10 h-10 rounded-xl bg-primary-soft flex items-center justify-center text-lg shrink-0">{s.icon}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{s.name}</div>
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mt-1">{s.description}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${on ? "bg-success" : "bg-muted-foreground"}`} />
                    <span className={on ? "text-success" : "text-muted-foreground"}>{on ? "Đang bật" : "Đã tắt"}</span>
                  </span>
                  <Switch
                    checked={on}
                    onCheckedChange={v => { if (v) setBuiltinOn(s, true); else setBuiltinOffTarget(s); }}
                    aria-label={`Turn ${s.name} ${on ? "off" : "on"}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showAttach && <AttachConsoleSkillModal agentId={agentId} userId={currentUser.id} onClose={() => { setShowAttach(false); refresh(); }} />}
      {showChoice && (
        <CreateSkillChoiceModal
          onClose={() => setShowChoice(false)}
          onChooseManual={() => { setShowChoice(false); setShowCreate(true); }}
          onChooseUpload={() => { setShowChoice(false); setShowUpload(true); }}
        />
      )}
      {showCreate && (
        <CreateSkillModal
          onClose={() => setShowCreate(false)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.create(agentId, { ...data, ownerId: currentUser.id, ownerName: currentUser.name }); refresh(); }}
          currentUser={currentUser}
          agentOnly
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}

      {showUpload && (
        <UploadSkillModal
          onClose={() => setShowUpload(false)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.create(agentId, { ...data, ownerId: currentUser.id, ownerName: currentUser.name }); refresh(); }}
          currentUser={currentUser}
          agentOnly
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}
      {editTarget && (
        <CreateSkillModal
          onClose={() => setEditTarget(null)}
          onSubmit={(data: SkillFormData) => { agentSkillStore.update(agentId, editTarget.id, data); setEditTarget(null); refresh(); }}
          initialData={editTarget}
          currentUser={currentUser}
          isDuplicateName={name => agentSkillStore.list(agentId).some(s => s.id !== editTarget.id && s.name.trim().toLowerCase() === name.trim().toLowerCase())}
        />
      )}
      {shareTarget && (
        <SkillShareModal
          open
          name={shareTarget.skill.name}
          ownerName={shareTarget.skill.ownerName}
          sharing={shareTarget.skill.sharing ?? { mode: "private", people: [] }}
          agentOnlyFor={shareTarget.own ? agentId : agentOnlyForIn(shareTarget.skill, agentId)}
          resourceOwnerId={shareTarget.skill.ownerId}
          attachedAgentIds={shareTarget.own ? [] : shareTarget.skill.attachedByAgentIds}
          onSave={sharing => { applySkillSharing(agentId, shareTarget, sharing); refresh(); }}
          onClose={() => setShareTarget(null)}
        />
      )}

      <AlertDialog open={!!builtinOffTarget} onOpenChange={v => !v && setBuiltinOffTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tắt {builtinOffTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ ngừng dùng kỹ năng này cho đến khi bạn bật lại.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (builtinOffTarget) setBuiltinOn(builtinOffTarget, false); setBuiltinOffTarget(null); }}
            >
              Tắt
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showRestoreBuiltins} onOpenChange={v => !v && setShowRestoreBuiltins(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Khôi phục kỹ năng mặc định?</AlertDialogTitle>
            <AlertDialogDescription>
              Mọi kỹ năng tích hợp sẵn sẽ được bật lại cho Nhân sự số này. Kỹ năng riêng và kỹ năng đã liên kết của bạn không bị ảnh hưởng.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border border-border text-foreground hover:bg-surface-muted">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => {
                builtinSkillStore.restoreDefaults(agentId);
                setShowRestoreBuiltins(false);
                toast.success("Đã khôi phục kỹ năng tích hợp sẵn về mặc định.");
                refresh();
              }}
            >
              Khôi phục
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!detachTarget} onOpenChange={v => !v && setDetachTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ liên kết "{detachTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số này sẽ ngừng dùng skill này. Skill vẫn được giữ nguyên trong workspace.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border border-border text-foreground hover:bg-surface-muted">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachTarget) agentSkillStore.detachConsoleSkill(agentId, detachTarget.id); setDetachTarget(null); refresh(); }}
            >
              Gỡ liên kết
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>Skill này sẽ bị xóa vĩnh viễn khỏi Nhân sự số. Không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border border-border text-foreground hover:bg-surface-muted">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) agentSkillStore.remove(agentId, deleteTarget.id); setDeleteTarget(null); refresh(); }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function GuardrailsInner({ agentId, onRegisterAdd }: { agentId: string; onRegisterAdd?: (fn: (pos:{top:number;left:number}) => void) => void }) {
  // Ticking "Áp dụng cho mọi Agent" creates the guardrail in the Space library, so only a Role
  // with "Create" on Guardrails gets that option (Builder creates Agent-only guardrails).
  const { can } = useMyPermissions();
  const canCreateInSpace = can("guardrails.create");
  const [, setParams] = useSearchParams();
  const [tick, setTick] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [menuPos, setMenuPos] = useState<{top:number;left:number}>({top:0,left:0});
  const [showAttach, setShowAttach] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [detailTarget, setDetailTarget] = useState<AgentResourceRef | null>(null);
  const [detachTarget, setDetachTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [shareTarget, setShareTarget] = useState<GuardrailShareTarget | null>(null);
  const refresh = () => setTick(t => t + 1);
  void tick;

  const { tree } = useOrg();
  const members = useMemo(() => collectMembers(tree), [tree]);
  const accessUserId = useGroupAccess("guardrails").userId;
  const currentUser = useMemo(() => {
    const me = members.find(m => m.id === accessUserId);
    return { id: accessUserId, name: me?.name ?? "Tran Nam", email: me?.email ?? "tran.nam@fpt.com" };
  }, [members, accessUserId]);

  useEffect(() => {
    onRegisterAdd?.((pos: {top:number;left:number}) => { setMenuPos(pos); setShowMenu(true); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showMenu) return;
    const h = () => setShowMenu(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showMenu]);

  const items = agentGuardrailStore.list(agentId);
  const attachedGuardrails = agentGuardrailStore.listAttachedConsoleGuardrailIds(agentId)
    .map(id => guardrailConsoleStore.get(id))
    .filter((g): g is Guardrail => !!g);

  type Row = { key: string; name: string; icon: any; revoked?: { ownerName: string; type: RevocableType; deletedBy?: string; id?: string }; open: () => void; remove: () => void; share?: () => void; chip: React.ReactNode; href?: string };
  const rows: Row[] = [
    ...attachedGuardrails.map(g => ({
      key: `g-${g.id}`,
      name: g.name,
      icon: Shield01Icon,
      revoked: isResourceRevoked(agentId, "guardrail", g.id) ? { ownerName: g.ownerName ?? "Chủ sở hữu", type: "guardrail" as const, deletedBy: g.deletedFromSpace?.byName, id: g.id } : undefined,
      open: () => setDetailTarget({ kind: "guardrail", id: g.id }),
      remove: () => setDetachTarget({ id: g.id, name: g.name }),
      share: g.ownerId === currentUser.id && !g.allAgents && !g.mandatory ? () => setShareTarget({ g, own: false }) : undefined,
      chip: <GuardrailOwnershipTag g={g} userId={currentUser.id} />,
    })),
    ...items.map(item => ({
      key: `item-${item.id}`,
      name: item.name,
      icon: Shield01Icon,
      open: () => setDetailTarget({ kind: "agentGuardrail", id: item.id }),
      remove: () => setDeleteTarget({ id: item.id, name: item.name }),
      share: item.ownerId === currentUser.id ? () => setShareTarget({ g: item, own: true }) : undefined,
      chip: <GuardrailOwnershipTag g={item} userId={currentUser.id} />,
    })),
  ];
  // Revoked links first, so they're never hidden behind "Xem tất cả".
  rows.sort((a, b) => Number(!!b.revoked) - Number(!!a.revoked));
  const shown = rows.slice(0, 4);

  const menuItems = [
    { label: "Liên kết guardrail có sẵn", onClick: () => setShowAttach(true) },
    { label: "Tạo mới", onClick: () => setShowCreate(true) },
  ];

  return (
    <>
      {rows.length === 0 ? (
        <EmptyStateBox
          icon={Shield01Icon}
          description="Giới hạn giúp Nhân sự số trả lời an toàn."
          addLabel="Thêm guardrail"
          onAdd={e => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenuPos({ top: r.bottom + 4, left: r.right });
            setShowMenu(true);
          }}
        />
      ) : (
        <div className="flex flex-col gap-1.5">
          {shown.map(row => (
            <KnowledgeSourceRow key={row.key} icon={row.icon} name={row.name} revoked={row.revoked} chip={row.chip} onOpen={row.open} onRemove={row.remove} onShare={row.share} openLabel="Xem chi tiết" removeLabel="Gỡ guardrail" twoLine />
          ))}
          {rows.length > 4 && (
            <button onClick={() => setParams({ tab: "build", section: "guardrails" })} className="text-xs text-primary hover:underline text-left mt-0.5">
              Xem tất cả ({rows.length})
            </button>
          )}
        </div>
      )}

      {showMenu && createPortal(
        <div className="fixed z-[9999]" style={{ top: menuPos.top, right: window.innerWidth - menuPos.left }} onMouseDown={e => e.stopPropagation()}>
          <div className="bg-white rounded-xl border border-border shadow-elev py-1 min-w-[200px] animate-fade-up">
            {menuItems.map(item => (
              <button
                key={item.label}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-foreground hover:bg-surface-muted transition-base text-left"
                onClick={() => { setShowMenu(false); item.onClick(); }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>,
        document.body,
      )}

      {showAttach && <AttachConsoleGuardrailModal agentId={agentId} userId={currentUser.id} onClose={() => { setShowAttach(false); refresh(); }} />}
      {shareTarget && (
        <AgentGuardrailShareModal agentId={agentId} target={shareTarget} fallbackOwnerName={currentUser.name} onClose={() => setShareTarget(null)} onSaved={refresh} />
      )}
      {showCreate && (
        <CreateGuardrailModal
          onClose={() => setShowCreate(false)}
          onSubmit={g => {
            // "Áp dụng cho mọi Agent" makes it a Space-wide guardrail, so it's created in the
            // Console library (not as this Agent's private one) and shows up read-only in every
            // Agent's "Áp dụng cho mọi Agent" section, this one included.
            if (g.allAgents) { guardrailConsoleStore.create(g); toast.success("Đã tạo guardrail và áp dụng cho mọi Nhân sự số."); }
            else agentGuardrailStore.create(agentId, g);
            refresh();
          }}
          currentUser={currentUser}
          allowApplyAll={canCreateInSpace}
          agentOnly
        />
      )}
      {detailTarget && (
        <AgentResourceDetailModal agentId={agentId} target={detailTarget} onClose={() => setDetailTarget(null)} onChanged={refresh} />
      )}

      <AlertDialog open={!!detachTarget} onOpenChange={v => !v && setDetachTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gỡ liên kết guardrail?</AlertDialogTitle>
            <AlertDialogDescription>Nhân sự số sẽ không còn áp dụng guardrail này. Guardrail vẫn được giữ nguyên trên Space.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (detachTarget) agentGuardrailStore.detachConsoleGuardrail(agentId, detachTarget.id); setDetachTarget(null); refresh(); }}
            >
              Gỡ liên kết
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa guardrail này?</AlertDialogTitle>
            <AlertDialogDescription>Guardrail sẽ bị xóa vĩnh viễn khỏi Nhân sự số. Hành động này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-primary text-primary-foreground hover:bg-primary/90">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) agentGuardrailStore.remove(agentId, deleteTarget.id); setDeleteTarget(null); refresh(); }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function TriggersInner({ agentId, onRegisterAdd, onConnectionsChange }: { agentId: string; onRegisterAdd?: (fn: () => void) => void; onConnectionsChange?: () => void }) {
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TriggerRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TriggerRecord | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const personalConnectorBlocked = perUserConnector(agentId) !== null;

  // Reads perUserConnector(agentId) fresh on every call rather than closing over the
  // render-time `personalConnectorBlocked` above — this function is captured once by the
  // registration effect below and invoked much later from the accordion header's "+"
  // button, so a stale boolean here would silently let a since-added personal connector
  // through. The header "+" is itself disabled+inert whenever this is true, so reaching
  // here with a blocked agent shouldn't happen — this is just a defensive no-op backstop.
  const openCreate = () => {
    if (perUserConnector(agentId) !== null) return;
    setCreateOpen(true);
  };

  useEffect(() => {
    onRegisterAdd?.(openCreate);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  void tick;
  const triggers = triggerStore.list(agentId);
  const limitReached = triggers.length >= TRIGGER_LIMIT;

  const duplicateTrigger = (t: TriggerRecord) => {
    if (limitReached) return;
    if (perUserConnector(agentId) !== null) return;
    let name = `${t.name} (copy)`;
    let n = 2;
    while (triggerStore.isDuplicateName(agentId, name)) {
      name = `${t.name} (copy ${n})`;
      n++;
    }
    const rec = triggerStore.create(agentId, { name, type: t.type, enabled: t.enabled, description: t.description, config: t.config });
    if (!rec) return;
    toast.success(`Đã tạo trigger "${name}".`);
    refresh();
  };

  const renameTrigger = (t: TriggerRecord, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === t.name) { setRenamingId(null); return; }
    if (triggerStore.isDuplicateName(agentId, trimmed, t.id)) {
      toast.error("Nhân sự số này đã có trigger dùng tên này. Hãy chọn tên khác.");
      return;
    }
    triggerStore.update(agentId, t.id, { name: trimmed });
    setRenamingId(null);
    refresh();
  };

  return (
    <>
      {triggers.length === 0 ? (
        <EmptyStateBox
          icon={TimeScheduleIcon}
          description="Nhân sự số tự động chạy theo lịch, webhook hoặc sự kiện từ ứng dụng."
          addLabel="Thêm Trigger"
          onAdd={openCreate}
          disabled={personalConnectorBlocked}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {triggers.map(t => {
            const meta = TYPE_META[t.type];
            const Icon = meta.icon;
            const isRenaming = renamingId === t.id;
            const summary = summarizeConfig(t);
            const needsSetup = triggerNeedsSetup(t);
            return (
              <div
                key={t.id}
                role={isRenaming ? undefined : "button"}
                tabIndex={isRenaming ? undefined : 0}
                onClick={isRenaming ? undefined : () => setEditTarget(t)}
                onKeyDown={isRenaming ? undefined : (e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setEditTarget(t); } })}
                className={`rounded-xl px-3 py-2.5 transition-base ${
                  t.enabled && !needsSetup
                    ? "border border-transparent hover:bg-surface-muted"
                    : "border border-amber-300 bg-amber-50/50 hover:bg-amber-50"
                } ${isRenaming ? "" : "cursor-pointer"}`}
              >
                <div className="flex items-center gap-2">
                  {t.type === "external" && t.config.external
                    ? <AppLogo app={t.config.external.app} size={20} />
                    : <Icon size={16} className="text-muted-foreground shrink-0" />
                  }
                  {isRenaming ? (
                    <input
                      autoFocus
                      defaultValue={t.name}
                      onClick={e => e.stopPropagation()}
                      onBlur={e => renameTrigger(t, e.target.value)}
                      onKeyDown={e => {
                        e.stopPropagation();
                        if (e.key === "Enter") { e.preventDefault(); renameTrigger(t, (e.target as HTMLInputElement).value); }
                        if (e.key === "Escape") { e.preventDefault(); setRenamingId(null); }
                      }}
                      className="flex-1 min-w-0 text-[13px] font-semibold bg-surface border border-primary rounded px-1.5 py-0.5 outline-none"
                    />
                  ) : (
                    <span className="text-[13px] font-semibold flex-1 truncate min-w-0">{t.name}</span>
                  )}
                  {needsSetup ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 whitespace-nowrap bg-amber-100 text-amber-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Cần cấu hình
                    </span>
                  ) : !t.enabled && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 whitespace-nowrap bg-amber-100 text-amber-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Tạm dừng
                    </span>
                  )}
                  <TriggerRowMenu
                    enabled={t.enabled}
                    needsSetup={needsSetup}
                    duplicateBlocked={limitReached}
                    enableBlocked={personalConnectorBlocked}
                    onToggle={() => { triggerStore.toggle(agentId, t.id); refresh(); }}
                    onEdit={() => setEditTarget(t)}
                    onRename={() => setRenamingId(t.id)}
                    onDuplicate={() => duplicateTrigger(t)}
                    onDelete={() => setDeleteTarget(t)}
                  />
                </div>
                {summary && (
                  <p className="text-xs text-muted-foreground mt-1 pl-7 truncate">{summary}</p>
                )}
                {needsSetup ? (
                  <div className="flex items-center gap-1.5 mt-1.5 pl-7 text-xs text-amber-700">
                    <HugeiconsIcon icon={InformationCircleIcon} size={12} className="shrink-0" />
                    <span>Hoàn tất cấu hình trigger trước khi bật.</span>
                  </div>
                ) : !t.enabled && (
                  <div className="flex items-center gap-1.5 mt-1.5 pl-7 text-xs text-amber-700">
                    <HugeiconsIcon icon={InformationCircleIcon} size={12} className="shrink-0" />
                    <span>Trigger này đang tạm dừng.</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {personalConnectorBlocked && (
        <div className="mt-2">
          <TriggerBlockedByConnectorNotice agentId={agentId} onSwitched={() => { refresh(); onConnectionsChange?.(); }} />
        </div>
      )}

      <TriggerFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
        agentId={agentId}
        onSubmitted={refresh}
      />
      <TriggerFormDialog
        open={!!editTarget}
        onOpenChange={v => !v && setEditTarget(null)}
        mode="edit"
        agentId={agentId}
        trigger={editTarget ?? undefined}
        onSubmitted={refresh}
      />
      <DeleteTriggerDialog
        agentId={agentId}
        target={deleteTarget}
        onOpenChange={v => !v && setDeleteTarget(null)}
        onDeleted={refresh}
      />
    </>
  );
}

const TRIGGER_ROW_MENU_WIDTH = 144; // w-36
const TRIGGER_ROW_MENU_HEIGHT_ESTIMATE = 176; // ~5 rows worst case, for the flip-up decision

function TriggerRowMenu({ enabled, needsSetup, duplicateBlocked, enableBlocked, onToggle, onEdit, onRename, onDuplicate, onDelete }: {
  enabled: boolean; needsSetup: boolean; duplicateBlocked?: boolean; enableBlocked?: boolean;
  onToggle: () => void; onEdit: () => void; onRename: () => void; onDuplicate: () => void; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      // Flip upward when there isn't room below for the menu, so it's never clipped by the
      // panel's own overflow — clamp horizontally so it never spills past the viewport edge.
      const openUpward = window.innerHeight - r.bottom < TRIGGER_ROW_MENU_HEIGHT_ESTIMATE && r.top > TRIGGER_ROW_MENU_HEIGHT_ESTIMATE;
      const left = Math.min(Math.max(r.right - TRIGGER_ROW_MENU_WIDTH, 8), window.innerWidth - TRIGGER_ROW_MENU_WIDTH - 8);
      setPos(openUpward ? { bottom: window.innerHeight - r.top + 4, left } : { top: r.bottom + 4, left });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div className="relative shrink-0" onClick={e => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="w-6 h-6 rounded-md flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-surface-muted transition-base"
        aria-label="Trigger actions"
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={13} />
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[9999] w-36 rounded-lg border border-border bg-white shadow-elev py-1"
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left }}
          onMouseDown={e => e.stopPropagation()}
        >
          {!enabled && needsSetup ? (
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="block w-full text-left px-3 py-1.5 text-xs text-muted-foreground/60 cursor-not-allowed outline-none">
                  Bật trigger
                </span>
              </TooltipTrigger>
              <TooltipContent side="left" sideOffset={8} align="center">Hoàn tất cấu hình trigger trước khi bật.</TooltipContent>
            </Tooltip>
          ) : !enabled && enableBlocked ? (
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="block w-full text-left px-3 py-1.5 text-xs text-muted-foreground/60 cursor-not-allowed outline-none">
                  Bật trigger
                </span>
              </TooltipTrigger>
              <TooltipContent side="left" sideOffset={8} align="center">Nhân sự số đang dùng kết nối riêng - Xử lý việc này trước khi bật trigger.</TooltipContent>
            </Tooltip>
          ) : (
            <button type="button" onClick={() => { onToggle(); setOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-muted transition-base">
              {enabled ? "Tạm dừng trigger" : "Bật trigger"}
            </button>
          )}
          <button type="button" onClick={() => { onEdit(); setOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-muted transition-base">
            Chỉnh sửa trigger
          </button>
          <button type="button" onClick={() => { onRename(); setOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-muted transition-base">
            Đổi tên
          </button>
          <button type="button" onClick={() => { onDelete(); setOpen(false); }} className="w-full text-left px-3 py-1.5 text-xs text-destructive hover:bg-[hsl(var(--destructive-soft))] transition-base">
            Xoá trigger
          </button>
          <button
            type="button"
            disabled={duplicateBlocked}
            onClick={() => { onDuplicate(); setOpen(false); }}
            className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-muted transition-base disabled:text-muted-foreground/50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          >
            Nhân bản
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
