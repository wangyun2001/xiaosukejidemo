import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  agentGraphCanvas,
  agentGraphNodeGutter,
  agentGraphZoom,
  areAgentGraphNodeBoxesEqual,
  buildAgentGraphEdgePath,
  centerAgentGraphTransform,
  clampAgentGraphNodePosition,
  clampAgentGraphZoom,
  createAgentGraphNodeBox,
  doAgentGraphNodeBoxesOverlap,
  fitAgentGraphTransform,
  fallbackAgentGraphNodeBox,
  inflateAgentGraphNodeBox,
  roundAgentGraphCoordinate,
  zoomAgentGraphTransform,
  type AgentGraphNodeBox,
  type AgentGraphTransform,
} from './agent-graph-layout'
import {
  agentCompositionModeOptions,
  agentStatusOptions,
  applyOpportunityFilters,
  buildAgentArchitecture,
  buildAgentDraft,
  buildAgentStats,
  buildAgentTeam,
  buildDefaultEmailDraft,
  buildEmailChecks,
  buildLeadImportSummary,
  buildOpportunityStats,
  dashboardTabs,
  defaultOpportunityFilters,
  demoAttachmentLibrary,
  demoAgentModels,
  demoImportMembers,
  emailStatusOptions,
  findDepartmentName,
  flattenDepartments,
  getAssignableMembers,
  splitLeadImportLinks,
  maskPhone,
  opportunityGradeOptions,
  opportunityStatusOptions,
  reassignMemberOpportunities,
  teamRoleOptions,
  teamStatusOptions,
  validateAgentDraft,
  validateTeamMemberDraft,
  type AgentDefinition,
  type AgentDraft,
  type AgentExpert,
  type AgentGraphNode,
  type AgentMcpServer,
  type AgentModelProfile,
  type AgentResource,
  type AgentSkill,
  type AgentSquad,
  type AgentWorkflow,
  type DataSource,
  type Department,
  type EmailDraft,
  type EmailTemplate,
  type LeadImportDraft,
  type LeadImportSummary,
  type MonitoringTask,
  type MonitoringTaskStatus,
  type Opportunity,
  type OpportunityFilters,
  type SavedFilterPreset,
  type TeamMember,
  type TeamMemberDraft,
  type TeamRole,
  type TeamStatus,
  type WorkbenchTab,
  buildPipelineStats,
  buildTeamPerformance,
  buildFunnelStats,
  buildSourceQuality,
  type PipelineStats,
  type TeamPerformance,
  type FunnelStage,
  type SourceQuality,
} from './workbench-model'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts'

type Notice = { type: 'success' | 'error' | 'info'; text: string } | null
type ToastType = Exclude<Notice, null>['type']
type MonitoringTaskView = { page: MonitoringTaskSection; taskId: string | null }
type MonitoringTaskSection = 'list' | 'detail' | 'plan' | 'sources' | 'agents' | 'history' | 'opportunities'
type AgentPageView = 'list' | 'detail' | 'basic' | 'model' | 'workflow' | 'resources' | 'mcps' | 'skills' | 'plan' | 'architecture' | 'test'
type AgentPlanView = 'single' | 'council' | 'multi'
type AgentTestReport = {
  agentId: string
  executedAt: string
  checks: Array<{ label: string; passed: boolean; detail: string }>
}
type AgentDebugMessage = {
  id: number
  role: 'assistant' | 'user'
  text: string
}
type ModelPricing = { input: number; output: number; currency: 'CNY' }
type AgentMcpRuntimeConfig = {
  endpoint: string
  authMode: 'API Key' | 'OAuth' | '内部凭证' | '无需鉴权'
  timeoutMs: number
  retryCount: number
  callPolicy: '自动调用' | '需人工确认' | '仅测试'
  enabledTools: string[]
}
type AgentSkillRuntimeConfig = {
  triggerMode: '自动触发' | '规则命中' | '人工触发'
  applyStage: string
  confidenceThreshold: number
  requireHumanReview: boolean
  outputFormat: '结构化 JSON' | '自然语言摘要' | '证据矩阵'
  guardrail: string
}

type CaseSummary = {
  id: string
  name: string
  buyer: string
  area: string
  fit: number
  qualification: 'PASS' | 'FAIL' | 'MISSING_EVIDENCE' | 'MANUAL_REVIEW'
  tier: string
}

type WorkbenchProps = {
  activeTab: WorkbenchTab
  onChangeTab: (tab: WorkbenchTab) => void
  onTemplate: () => void
  onResume: () => void
  onRun: (summary?: LeadImportSummary) => void
  pipeline: 'idle' | 'running' | 'done'
  onOpenCase: (caseItem: CaseSummary) => void
  crmTasks: string[]
  notice: Notice
  onToast: (text: string, type?: ToastType) => void
  showRestore: boolean
  onRestore: () => void
  onDiscardRestore: () => void
  configSummary: {
    planName: string
    sourceCount: number
    agentCount: number
    companyName: string
  }
  importSummary: LeadImportSummary | null
  departments: Department[]
  onDepartmentsChange: (departments: Department[]) => void
  teamMembers: TeamMember[]
  onTeamMembersChange: (members: TeamMember[]) => void
  opportunities: Opportunity[]
  onOpportunitiesChange: (opportunities: Opportunity[]) => void
  emailTemplates: EmailTemplate[]
  onEmailTemplatesChange: (templates: EmailTemplate[]) => void
  monitoringTasks: MonitoringTask[]
  onMonitoringTasksChange: (tasks: MonitoringTask[]) => void
  agents: AgentDefinition[]
  onAgentsChange: (agents: AgentDefinition[]) => void
  agentResources: AgentResource[]
  agentWorkflows: AgentWorkflow[]
  agentMcps: AgentMcpServer[]
  agentModels: AgentModelProfile[]
  onAgentModelsChange: (models: AgentModelProfile[]) => void
  agentSkills: AgentSkill[]
  agentExperts: AgentExpert[]
  agentSquads: AgentSquad[]
}

const companyCapabilityText = '智能诊断、远程诊修、汽车售后数字化平台'

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ')

const toneMap = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-slate-50 text-slate-600 border-slate-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-200',
}

function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: keyof typeof toneMap }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', toneMap[tone])}>{children}</span>
}

function Button({ children, variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; className?: string }) {
  const variants = {
    primary: 'bg-[#0d3b87] text-white hover:bg-[#0a306e] shadow-sm',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return <button className={cx('inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45', variants[variant], className)} {...props}>{children}</button>
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label?: string }) {
  return <button type="button" onClick={() => onChange(!checked)} aria-label={label} className={cx('relative inline-flex h-6 w-11 items-center rounded-full transition', checked ? 'bg-[#0d3b87]' : 'bg-slate-300')}><span className={cx('inline-block h-4 w-4 rounded-full bg-white shadow transition', checked ? 'translate-x-6' : 'translate-x-1')} /></button>
}

function Modal({ title, children, onClose, width = 'max-w-xl' }: { title: string; children: React.ReactNode; onClose: () => void; width?: string }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-5"><div className={cx('animate-enter w-full rounded-2xl bg-white shadow-2xl', width)}><div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><h3 className="text-base font-bold text-slate-900">{title}</h3><button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button></div>{children}</div></div>
}

function Toast({ notice }: { notice: Exclude<Notice, null> }) {
  const style = notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : notice.type === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-blue-200 bg-blue-50 text-blue-800'
  return <div className={cx('fixed right-6 top-5 z-[70] animate-enter rounded-xl border px-4 py-3 text-sm font-medium shadow-lg', style)}>{notice.type === 'success' ? '✓ ' : notice.type === 'error' ? '⚠ ' : 'i '}{notice.text}</div>
}

function EmptyState({ title, description, primary, secondary }: { title: string; description: string; primary?: React.ReactNode; secondary?: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-xl text-slate-500">○</div><h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">{description}</p><div className="mt-6 flex items-center justify-center gap-3">{primary}{secondary}</div></div>
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return <label className="mb-1.5 block text-sm font-semibold text-slate-700">{required && <span className="mr-1 text-red-500">*</span>}{label}</label>
}

function textInputClass(error?: string) {
  return cx('w-full rounded-lg border px-3 py-2.5 text-sm', error ? 'border-red-300 bg-red-50/50' : 'border-slate-300')
}

function departmentIdsOf(node: Department): string[] {
  return [node.id, ...(node.children ?? []).flatMap(departmentIdsOf)]
}

function removeDepartmentById(departments: Department[], id: string): { next: Department[]; removed: Department | null } {
  let removed: Department | null = null
  const next = departments
    .map(item => {
      if (item.id === id) {
        removed = item
        return null
      }
      const childResult = removeDepartmentById(item.children ?? [], id)
      if (childResult.removed) {
        removed = childResult.removed
        return { ...item, children: childResult.next }
      }
      return item
    })
    .filter(Boolean) as Department[]

  return { next, removed }
}

function insertDepartmentNode(departments: Department[], parentId: string, node: Department): Department[] {
  if (parentId === 'root') return [...departments, node]
  return departments.map(item =>
    item.id === parentId
      ? { ...item, children: [...(item.children ?? []), node] }
      : { ...item, children: insertDepartmentNode(item.children ?? [], parentId, node) },
  )
}

function updateDepartmentName(departments: Department[], id: string, name: string): Department[] {
  return departments.map(item =>
    item.id === id
      ? { ...item, name }
      : { ...item, children: item.children ? updateDepartmentName(item.children, id, name) : item.children },
  )
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map(row => row.map(value => `"${String(value).split('"').join('""')}"`).join(',')).join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function buildMemberDraft(departments: Department[], member?: TeamMember): TeamMemberDraft {
  const defaultDepartmentId = member?.departmentId ?? departments[0]?.id ?? ''
  return {
    name: member?.name ?? '',
    departmentId: defaultDepartmentId,
    department: member?.department ?? (findDepartmentName(departments, defaultDepartmentId) || ''),
    position: member?.position ?? '',
    role: member?.role ?? '销售人员',
    phone: member?.phone ?? '',
    email: member?.email ?? '',
    regions: member?.regions ? [...member.regions] : [],
    industries: member?.industries ? [...member.industries] : [],
    emailEnabled: member?.emailEnabled ?? true,
    status: member?.status ?? '在职',
  }
}

function renderQualificationTone(status: CaseSummary['qualification']) {
  return status === 'PASS' ? 'green' : status === 'MANUAL_REVIEW' ? 'amber' : status === 'MISSING_EVIDENCE' ? 'purple' : 'red'
}

function renderTierTone(tier: string) {
  return tier.startsWith('P0') ? 'green' : tier.startsWith('P1') ? 'amber' : tier.startsWith('P2') ? 'purple' : 'slate'
}

function renderGradeTone(grade: Opportunity['grade']) {
  return grade === 'A' ? 'green' : grade === 'B' ? 'amber' : 'slate'
}

function renderMonitoringStatusTone(status: MonitoringTaskStatus): keyof typeof toneMap {
  return status === '运行中' ? 'green' : status === '已暂停' ? 'amber' : status === '待配置' ? 'purple' : 'slate'
}

function renderSourceStatusTone(status: DataSource['status']): keyof typeof toneMap {
  return status === '已连接' ? 'green' : status === '待授权' ? 'amber' : status === '配置异常' ? 'red' : 'slate'
}

const sourceStatusOptions: DataSource['status'][] = ['已连接', '待授权', '未配置', '配置异常', '暂停监测']
const sourceFrequencyOptions = ['实时', '每小时', '每日', '每周', '每月', '自定义']
const filterFieldOptions = ['是否属于汽车行业', '项目状态', '项目预算', '项目地区', '业务标签', '是否要求 ISO27001', '是否属于主机厂', '是否包含远程诊断', '数据可信度']
const filterOperatorOptions = ['等于', '不等于', '包含', '不包含', '大于等于', '小于等于']

function cloneMonitoringPlan(plan: MonitoringTask['plan']): MonitoringTask['plan'] {
  return {
    ...plan,
    customers: [...plan.customers],
    industries: [...plan.industries],
    services: [...plan.services],
    regions: [...plan.regions],
    agentIds: [...plan.agentIds],
    filterRules: plan.filterRules.map(rule => ({ ...rule })),
    weights: { ...plan.weights },
  }
}

function cloneDataSources(sources: DataSource[]): DataSource[] {
  return sources.map(source => ({
    ...source,
    syncKeywords: source.syncKeywords ? [...source.syncKeywords] : undefined,
  }))
}

function listToText(items: string[]): string {
  return items.join('\n')
}

function textToList(value: string): string[] {
  return value
    .split(/[\n,，、]/)
    .map(item => item.trim())
    .filter(Boolean)
}

function sumWeights(weights: Record<string, number>): number {
  return Object.values(weights).reduce((sum, value) => sum + Number(value), 0)
}

const fallbackModelPricing: ModelPricing = {
  input: 10,
  output: 40,
  currency: 'CNY',
}

function cloneModelProfile(model: AgentModelProfile): AgentModelProfile {
  return { ...model, strengths: [...model.strengths] }
}

function resolveModelPricing(model: AgentModelProfile | null | undefined): ModelPricing {
  if (!model) return fallbackModelPricing
  return {
    input: model.inputPrice,
    output: model.outputPrice,
    currency: model.currency,
  }
}

function findDefaultModelProfile(modelId: string): AgentModelProfile | null {
  return demoAgentModels.find(model => model.id === modelId) ?? null
}

function estimateAgentModelCost(agent: AgentDefinition, pricing: ModelPricing) {
  const inputTokens = Math.max(1000, Math.round(agent.maxTokens * 0.45))
  const outputTokens = Math.max(800, Math.round(agent.maxTokens * 0.3))
  const runsPerDay = Math.max(agent.dailyRuns, agent.enabled ? 20 : 5)
  const costPerRun = (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output
  const dailyCost = costPerRun * runsPerDay
  const monthlyCost = dailyCost * 30

  return { inputTokens, outputTokens, runsPerDay, costPerRun, dailyCost, monthlyCost }
}

function createDefaultMcpRuntimeConfig(server: AgentMcpServer): AgentMcpRuntimeConfig {
  return {
    endpoint: `https://mcp.local/${server.id}`,
    authMode: server.status === '已连接' ? '内部凭证' : 'API Key',
    timeoutMs: 12000,
    retryCount: 2,
    callPolicy: server.status === '已连接' ? '自动调用' : '仅测试',
    enabledTools: [...server.tools],
  }
}

function createDefaultSkillRuntimeConfig(skill: AgentSkill): AgentSkillRuntimeConfig {
  return {
    triggerMode: skill.level === '核心' ? '自动触发' : '规则命中',
    applyStage: skill.category,
    confidenceThreshold: skill.level === '核心' ? 85 : 70,
    requireHumanReview: skill.level !== '核心',
    outputFormat: skill.category === '资质' ? '证据矩阵' : skill.category === '编排' ? '结构化 JSON' : '自然语言摘要',
    guardrail: '仅基于已绑定资源、MCP 返回结果和当前任务上下文输出，不补全无法验证的事实。',
  }
}

function WorkbenchShell({
  activeTab,
  onChangeTab,
  onTemplate,
  onResume,
  onRun,
  pipeline,
  onOpenCase,
  crmTasks,
  notice,
  onToast,
  showRestore,
  onRestore,
  onDiscardRestore,
  configSummary,
  importSummary,
  departments,
  onDepartmentsChange,
  teamMembers,
  onTeamMembersChange,
  opportunities,
  onOpportunitiesChange,
  emailTemplates,
  onEmailTemplatesChange,
  monitoringTasks,
  onMonitoringTasksChange,
  agents,
  onAgentsChange,
  agentResources,
  agentWorkflows,
  agentMcps,
  agentModels,
  onAgentModelsChange,
  agentSkills,
  agentExperts,
  agentSquads,
}: WorkbenchProps) {
  const currentNav = dashboardTabs.find(item => item.id === activeTab) ?? dashboardTabs[0]
  const contentShellClassName = 'px-5 py-5'
  const [monitoringView, setMonitoringView] = useState<MonitoringTaskView>({ page: 'list', taskId: null })

  const openMonitoringPage = (page: MonitoringTaskSection, taskId: string | null = monitoringTasks[0]?.id ?? null) => {
    setMonitoringView({ page, taskId })
    onChangeTab('tasks')
  }

  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
    {notice && <Toast notice={notice} />}
    <aside className="fixed inset-y-0 left-0 w-60 border-r border-slate-800 bg-[#102a57] p-5 text-slate-200">
      <div className="mb-10 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-lg font-black text-[#0d3b87]">智</span>
        <div><b className="block text-white">智能商机线索Agent</b><span className="text-xs text-blue-200">企业级线索工作台</span></div>
      </div>
      <nav className="space-y-1">
        {dashboardTabs.map(item => <button key={item.id} type="button" onClick={() => item.id === 'tasks' ? openMonitoringPage('list', null) : onChangeTab(item.id)} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition', currentNav.id === item.id ? 'bg-white/15 font-semibold text-white' : 'text-blue-100 hover:bg-white/10')}><span className="w-5 text-center">{item.icon}</span>{item.label}</button>)}
      </nav>
    </aside>
    <main className="ml-60 min-h-screen">
      <header className="flex h-[74px] items-center justify-between border-b border-slate-200 bg-white px-5">
        <div><b className="text-lg text-slate-900">{currentNav.label}</b><p className="mt-0.5 text-xs text-slate-500">智能商机线索Agent</p></div>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">AC</span>
      </header>
      <div className={contentShellClassName}>
        {showRestore && <div className="mb-5 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span>检测到本地未完成草稿。恢复后将返回您上次编辑的位置。</span><span className="flex gap-2"><Button className="!px-3 !py-1.5" variant="secondary" onClick={onDiscardRestore}>放弃草稿</Button><Button className="!px-3 !py-1.5" onClick={onRestore}>恢复草稿</Button></span></div>}
        {activeTab === 'dashboard' && <DashboardPage onRun={onRun} pipeline={pipeline} onOpenCase={onOpenCase} crmTasks={crmTasks} onChangeTab={onChangeTab} onOpenMonitoringList={() => openMonitoringPage('list', null)} onConfigureTask={() => openMonitoringPage('plan')} onTemplate={onTemplate} configSummary={configSummary} importSummary={importSummary} onToast={onToast} opportunities={opportunities} teamMembers={teamMembers} />}
        {activeTab === 'company' && <TeamManagementPage departments={departments} onDepartmentsChange={onDepartmentsChange} members={teamMembers} onMembersChange={onTeamMembersChange} opportunities={opportunities} onOpportunitiesChange={onOpportunitiesChange} onToast={onToast} onChangeTab={onChangeTab} onOpenOpportunityPage={() => openMonitoringPage('opportunities')} />}
        {activeTab === 'tasks' && <MonitoringPage tasks={monitoringTasks} onTasksChange={onMonitoringTasksChange} opportunities={opportunities} onOpportunitiesChange={onOpportunitiesChange} members={teamMembers} emailTemplates={emailTemplates} onEmailTemplatesChange={onEmailTemplatesChange} configSummary={configSummary} onToast={onToast} onChangeTab={onChangeTab} onResume={onResume} onTemplate={onTemplate} agents={agents} resources={agentResources} mcps={agentMcps} models={agentModels} experts={agentExperts} squads={agentSquads} view={monitoringView} onViewChange={setMonitoringView} />}
        {activeTab === 'agents' && <AgentManagementPage agents={agents} onAgentsChange={onAgentsChange} resources={agentResources} workflows={agentWorkflows} mcps={agentMcps} models={agentModels} onModelsChange={onAgentModelsChange} skills={agentSkills} experts={agentExperts} squads={agentSquads} onToast={onToast} />}
        {activeTab === 'templates' && <TemplateCenterPage templates={emailTemplates} onEmailTemplatesChange={onEmailTemplatesChange} onToast={onToast} onOpenMonitoringOpportunities={() => openMonitoringPage('opportunities')} />}
        {activeTab === 'settings' && <SettingsPage onToast={onToast} models={agentModels} onModelsChange={onAgentModelsChange} />}
      </div>
    </main>
  </div>
}

function DashboardPage({
  onRun,
  pipeline,
  onOpenCase,
  crmTasks,
  onChangeTab,
  onOpenMonitoringList,
  onConfigureTask,
  onTemplate,
  configSummary,
  importSummary,
  onToast,
  opportunities,
  teamMembers,
}: {
  onRun: (summary?: LeadImportSummary) => void
  pipeline: 'idle' | 'running' | 'done'
  onOpenCase: (caseItem: CaseSummary) => void
  crmTasks: string[]
  onChangeTab: (tab: WorkbenchTab) => void
  onOpenMonitoringList: () => void
  onConfigureTask: () => void
  onTemplate: () => void
  configSummary: { planName: string; sourceCount: number; agentCount: number }
  importSummary: LeadImportSummary | null
  onToast: (text: string, type?: ToastType) => void
  opportunities: Opportunity[]
  teamMembers: TeamMember[]
}) {
  const cases: CaseSummary[] = [
    { id: 'main', name: '小米汽车智能网联售后服务平台建设项目', buyer: '小米汽车科技有限公司', area: '北京', fit: 96, qualification: 'FAIL', tier: 'P2 · 资格缺口' },
    { id: 'pass', name: '吉利汽车远程诊断与维修知识库项目', buyer: '吉利汽车集团有限公司', area: '浙江', fit: 91, qualification: 'PASS', tier: 'P0 · 建议立项' },
    { id: 'blocked', name: '一汽解放重卡车联网平台运维项目', buyer: '一汽解放汽车有限公司', area: '长春', fit: 22, qualification: 'FAIL', tier: 'P3 · 自动过滤' },
    { id: 'review', name: '广汽埃安新能源售后系统采购项目', buyer: '广汽埃安新能源汽车有限公司', area: '广州', fit: 54, qualification: 'MANUAL_REVIEW', tier: 'P1 · 待核验' },
  ]
  const pipelineStats = useMemo(() => buildPipelineStats(opportunities), [opportunities])
  const teamPerformance = useMemo(() => buildTeamPerformance(opportunities, teamMembers), [opportunities, teamMembers])
  const [showImportModal, setShowImportModal] = useState(false)
  const headlineStats = importSummary
    ? [
        [String(importSummary.totalClues), '已导入线索'],
        [String(importSummary.estimatedRelevant), '业务相关项目'],
        [String(importSummary.estimatedKey), '重点演示案例'],
        [String(importSummary.estimatedBranches), '不同处置分支'],
      ]
    : [['60', '本地公开线索'], ['10', '业务相关项目'], ['4', '重点演示案例'], ['3', '不同处置分支']]
  const importButtonLabel = pipeline === 'running'
    ? '正在导入与预审…'
    : pipeline === 'done' && importSummary
      ? `✓ 已导入 ${importSummary.totalClues} 条线索`
      : '导入线索'

  return <>
    <div className="rounded-2xl bg-gradient-to-r from-[#0d3b87] via-[#1f5ba8] to-[#477fbd] p-5 text-white shadow-lg">
      <div className="flex items-end justify-between gap-5">
        <div><Badge tone="blue">资格先行 · 证据驱动 · 人工审批</Badge><h1 className="mt-3 text-2xl font-bold">从多源公开线索池，智能筛选高价值的招投标商机线索</h1><p className="mt-2 whitespace-nowrap text-sm leading-6 text-blue-100">先做业务相关性过滤，再解析招标条款并逐条匹配公司证据；资格结论与商机优先级分层，最终实现商用线索智能闭环管理。</p></div>
        <div className="flex shrink-0 gap-3">
          <Button className="bg-white !text-[#0d3b87] hover:!bg-blue-50" onClick={() => setShowImportModal(true)} disabled={pipeline === 'running'}>{importButtonLabel}</Button>
          <Button className="bg-white/10 text-white hover:bg-white/20" onClick={onOpenMonitoringList}>查看监测任务</Button>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-5">{headlineStats.map(([n, l]) => <div key={l} className="rounded-xl border border-white/15 bg-white/10 p-4"><b className="text-xl">{n}</b><span className="ml-2 text-xs text-blue-100">{l}</span></div>)}</div>
    </div>
    {/* Block 2: Stat Cards Row */}
    <div className="mt-5 grid grid-cols-4 gap-5">
      <KPICard title="运行中的方案" value="2" subtitle={configSummary.planName} tone="blue" />
      <KPICard title="管道总价值" value={`${(pipelineStats.totalValue / 10000).toFixed(0)}万`} subtitle={`A级 ${pipelineStats.byGrade.A} · B级 ${pipelineStats.byGrade.B} · C级 ${pipelineStats.byGrade.C}`} tone="green" />
      <KPICard title="待人工核验" value="1" subtitle="时间信息异常 / 回源核验" tone="amber" />
      <KPICard title="分配率" value={`${pipelineStats.assignmentRate}%`} subtitle={`待执行 CRM 任务 ${crmTasks.length} 条`} tone="blue" />
    </div>

    {/* Block 3: Charts Grid */}
    <div className="mt-7 grid grid-cols-2 gap-6">
      <GradeDistributionChart byGrade={pipelineStats.byGrade} />
      <StatusFlowChart byStatus={pipelineStats.byStatus} />
    </div>

    {/* Block 4: Deadline Timeline + Coverage */}
    <div className="mt-7 grid grid-cols-[1fr_320px] gap-6">
      <DeadlineTimeline closingSoonList={pipelineStats.closingSoonList} />
      <div className="space-y-6">
        <AssignmentCoverageCard assignmentRate={pipelineStats.assignmentRate} />
        <RegionChart byLocation={pipelineStats.byLocation} />
      </div>
    </div>

    {/* Block 5: Enhanced Opportunity Table */}
    <div className="mt-7 grid grid-cols-[minmax(0,1.35fr)_340px] gap-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">重点商机与资格预审结果</h2><p className="mt-1 text-sm text-slate-500">点击项目可查看要求抽取、证据矩阵、资格结论、审批与任务写入。</p></div><Badge tone="blue">实时 Mock</Badge></div>
        <div className="mt-5 overflow-auto rounded-xl border border-slate-200 pb-2" style={{ scrollbarGutter: 'stable both-edges' }}>
          <table className="min-w-[1360px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500"><tr><th className="min-w-[420px] px-4 py-3">项目</th><th className="min-w-[120px] py-3">业务匹配</th><th className="min-w-[150px] py-3">资格结论</th><th className="min-w-[180px] py-3">推荐层级</th><th className="min-w-[140px] pr-4 py-3">操作</th></tr></thead>
            <tbody>{cases.map(item => <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50"><td className="px-4 py-4 align-top"><button type="button" onClick={() => onOpenCase(item)} className="block max-w-[380px] text-left"><b className="block truncate text-slate-800">{item.name}</b><span className="mt-1 block text-xs text-slate-500">{item.buyer} · {item.area}</span></button></td><td className="py-4 align-top whitespace-nowrap"><span className="font-semibold text-[#0d3b87]">{item.fit}%</span></td><td className="py-4 align-top whitespace-nowrap"><Badge tone={renderQualificationTone(item.qualification)}>{item.qualification}</Badge></td><td className="py-4 align-top whitespace-nowrap"><Badge tone={renderTierTone(item.tier)}>{item.tier}</Badge></td><td className="pr-4 py-4 align-top whitespace-nowrap"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => onOpenCase(item)}>查看预审</Button></td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">配置方案</h2><Button variant="ghost" onClick={onTemplate}>复制方案</Button></div>
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-start justify-between"><div><b className="text-sm text-slate-800">{configSummary.planName}</b><p className="mt-1 text-xs text-slate-500">已完成 · {configSummary.sourceCount} 个数据源 · {configSummary.agentCount} 个 Agent</p></div><Badge tone="green">运行中</Badge></div><div className="mt-4 flex gap-2"><Button variant="secondary" onClick={onConfigureTask}>继续配置</Button><Button variant="ghost" onClick={onOpenMonitoringList}>查看任务</Button></div></div>
        </div>
      </section>
    </div>

    {/* Block 6: Advanced Analysis Section */}
    <div className="mt-7 grid grid-cols-2 gap-6">
      <TeamWorkloadChart teamPerformance={teamPerformance} />
    </div>

    {showImportModal && <LeadImportModal pipeline={pipeline} onToast={onToast} onClose={() => setShowImportModal(false)} onConfirm={summary => { setShowImportModal(false); onRun(summary) }} />}
  </>
}

function LeadImportModal({
  pipeline,
  onToast,
  onClose,
  onConfirm,
}: {
  pipeline: 'idle' | 'running' | 'done'
  onToast: (text: string, type?: ToastType) => void
  onClose: () => void
  onConfirm: (summary: LeadImportSummary) => void
}) {
  const [activeTab, setActiveTab] = useState<'batch' | 'single' | 'csv'>('batch')
  const [draft, setDraft] = useState<LeadImportDraft>({
    batchFileNames: [],
    batchLinksText: '',
    singleLink: '',
    singleFileName: '',
    csvFileNames: [],
    csvUrl: '',
    linkFileNames: [],
  })
  const summary = useMemo(() => buildLeadImportSummary(draft), [draft])
  const batchLinkCount = useMemo(() => splitLeadImportLinks(draft.batchLinksText).length, [draft.batchLinksText])

  const mergeFileNames = (field: 'batchFileNames' | 'csvFileNames' | 'linkFileNames', files: FileList | null) => {
    const names = Array.from(files ?? []).map(file => file.name)
    if (!names.length) return

    setDraft(current => ({
      ...current,
      [field]: [...new Set([...current[field], ...names])],
    }))
  }

  const setSingleFile = (files: FileList | null) => {
    setDraft(current => ({ ...current, singleFileName: files?.[0]?.name ?? '' }))
  }

  const removeFileName = (field: 'batchFileNames' | 'csvFileNames' | 'linkFileNames', target: string) => {
    setDraft(current => ({
      ...current,
      [field]: current[field].filter(name => name !== target),
    }))
  }

  const isValidUrl = (value: string) => /^https?:\/\/\S+$/i.test(value.trim())

  const submitImport = () => {
    if (draft.singleLink.trim() && !isValidUrl(draft.singleLink)) {
      onToast('单一线索链接格式不正确', 'error')
      return
    }

    if (draft.csvUrl.trim() && !isValidUrl(draft.csvUrl)) {
      onToast('CSV 链接地址格式不正确', 'error')
      return
    }

    if (draft.batchLinksText.trim() && batchLinkCount === 0) {
      onToast('批量链接中没有可识别的 http(s) 地址', 'error')
      return
    }

    if (summary.totalClues === 0) {
      onToast('请至少添加一个导入文件或链接', 'error')
      return
    }

    onConfirm(summary)
  }

  const renderFileList = (
    field: 'batchFileNames' | 'csvFileNames' | 'linkFileNames',
    emptyText: string,
  ) => {
    if (!draft[field].length) return <p className="text-sm text-slate-400">{emptyText}</p>

    return <div className="flex flex-wrap gap-2">
      {draft[field].map(name => <button key={name} type="button" onClick={() => removeFileName(field, name)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 hover:border-slate-300 hover:bg-slate-100"><span>{name}</span><span>✕</span></button>)}
    </div>
  }

  return <Modal title="导入线索" onClose={onClose} width="max-w-6xl">
    <div className="space-y-5 p-6">
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
        <div className="flex items-start justify-between gap-5">
          <div>
            <h4 className="text-base font-bold text-slate-900">导入方式</h4>
            <p className="mt-1 text-sm leading-6 text-slate-600">支持批量文件导入、单一线索文件或链接导入，以及 CSV / 链接地址文件导入。确认后自动进入本地预审批处理。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="blue">批量导入</Badge>
            <Badge tone="purple">单一线索</Badge>
            <Badge tone="green">CSV / 链接文件</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-5">
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'batch', label: '批量导入', desc: '多文件与批量链接' },
              { id: 'single', label: '单一线索', desc: '单条文件或公告链接' },
              { id: 'csv', label: 'CSV / 链接文件', desc: 'CSV 地址与链接清单' },
            ].map(item => <button key={item.id} type="button" onClick={() => setActiveTab(item.id as 'batch' | 'single' | 'csv')} className={cx('rounded-2xl border p-4 text-left transition', activeTab === item.id ? 'border-blue-300 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300')}><div className="text-sm font-bold text-slate-900">{item.label}</div><div className="mt-1 text-xs leading-5 text-slate-500">{item.desc}</div></button>)}
          </div>

          {activeTab === 'batch' && <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-6 text-center">
              <div className="text-3xl text-[#0d3b87]">⇪</div>
              <p className="mt-3 font-semibold text-slate-800">上传批量线索文件</p>
              <p className="mt-1 text-sm text-slate-500">支持 PDF / DOC / DOCX / CSV / XLSX / ZIP / TXT / Markdown，多文件一起进入导入队列。</p>
              <label className="mt-5 inline-flex cursor-pointer items-center rounded-lg bg-[#0d3b87] px-4 py-2 text-sm font-semibold text-white">选择文件<input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.csv,.xlsx,.xls,.zip,.txt,.md" onChange={event => mergeFileNames('batchFileNames', event.target.files)} /></label>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between"><h5 className="font-semibold text-slate-800">已选批量文件</h5><span className="text-xs text-slate-400">{draft.batchFileNames.length} 个文件</span></div>
              {renderFileList('batchFileNames', '尚未添加批量导入文件')}
            </div>
            <div>
              <FieldLabel label="批量链接粘贴" />
              <textarea value={draft.batchLinksText} onChange={event => setDraft(current => ({ ...current, batchLinksText: event.target.value }))} className="min-h-[120px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" placeholder="每行一个公告链接，支持逗号或换行分隔" />
              <p className="mt-2 text-xs text-slate-500">当前识别到 {batchLinkCount} 条可导入链接。</p>
            </div>
          </div>}

          {activeTab === 'single' && <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <FieldLabel label="单一线索链接" />
              <input value={draft.singleLink} onChange={event => setDraft(current => ({ ...current, singleLink: event.target.value }))} className={textInputClass()} placeholder="https://example.com/tender/notice" />
              <p className="mt-2 text-xs text-slate-500">可直接粘贴公告 URL；如同时上传文件，将合并识别为同一条线索。</p>
            </div>
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <div className="text-3xl text-slate-500">⊕</div>
              <p className="mt-3 font-semibold text-slate-800">上传单条线索文件</p>
              <p className="mt-1 text-sm text-slate-500">支持 PDF / DOC / DOCX / TXT，适合单个公告、附件或截图转录文件。</p>
              <label className="mt-5 inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">选择文件<input type="file" className="hidden" accept=".pdf,.doc,.docx,.txt,.md" onChange={event => setSingleFile(event.target.files)} /></label>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <h5 className="font-semibold text-slate-800">单一线索材料</h5>
              <p className="mt-2 text-sm text-slate-600">{draft.singleFileName || '尚未上传文件'}</p>
            </div>
          </div>}

          {activeTab === 'csv' && <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <FieldLabel label="CSV 链接地址" />
              <input value={draft.csvUrl} onChange={event => setDraft(current => ({ ...current, csvUrl: event.target.value }))} className={textInputClass()} placeholder="https://example.com/export/leads.csv" />
              <p className="mt-2 text-xs text-slate-500">适合远程导出结果、共享表下载地址或供应商门户导出的 CSV 地址。</p>
            </div>
            <div className="grid grid-cols-2 gap-5">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between"><h5 className="font-semibold text-slate-800">CSV / Excel 文件</h5><label className="cursor-pointer text-sm font-semibold text-[#0d3b87]">上传<input type="file" className="hidden" multiple accept=".csv,.xlsx,.xls" onChange={event => mergeFileNames('csvFileNames', event.target.files)} /></label></div>
                <div className="mt-3">{renderFileList('csvFileNames', '尚未上传 CSV / Excel 文件')}</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between"><h5 className="font-semibold text-slate-800">链接地址文件</h5><label className="cursor-pointer text-sm font-semibold text-[#0d3b87]">上传<input type="file" className="hidden" multiple accept=".txt,.md,.csv,.json" onChange={event => mergeFileNames('linkFileNames', event.target.files)} /></label></div>
                <div className="mt-3">{renderFileList('linkFileNames', '尚未上传链接地址文件')}</div>
              </div>
            </div>
          </div>}

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between"><h4 className="font-bold text-slate-900">导入预览</h4><Badge tone="slate">{summary.totalClues || 0} 条待导入</Badge></div>
            {summary.sourceBreakdown.length
              ? <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">来源</th><th className="py-3">说明</th><th className="pr-4 py-3 text-right">估算线索数</th></tr></thead>
                  <tbody>{summary.sourceBreakdown.map(item => <tr key={item.id} className="border-t border-slate-100"><td className="px-4 py-3 font-medium text-slate-800">{item.label}</td><td className="py-3 text-slate-500">{item.detail}</td><td className="pr-4 py-3 text-right font-semibold text-[#0d3b87]">{item.count}</td></tr>)}</tbody>
                </table>
              </div>
              : <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-400">导入预览为空，先添加文件或链接。</div>}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="font-bold text-slate-900">导入汇总</h4>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">总线索</div><div className="mt-2 text-2xl font-bold text-slate-900">{summary.totalClues}</div></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">批量导入</div><div className="mt-2 text-2xl font-bold text-slate-900">{summary.batchClues}</div></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">单一线索</div><div className="mt-2 text-2xl font-bold text-slate-900">{summary.singleClues}</div></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">CSV / 链接文件</div><div className="mt-2 text-2xl font-bold text-slate-900">{summary.csvClues}</div></div>
            </div>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <h4 className="font-bold text-slate-900">预审估算</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between"><span>业务相关项目</span><b className="text-slate-900">{summary.estimatedRelevant}</b></div>
              <div className="flex items-center justify-between"><span>重点演示案例</span><b className="text-slate-900">{summary.estimatedKey}</b></div>
              <div className="flex items-center justify-between"><span>处置分支</span><b className="text-slate-900">{summary.estimatedBranches}</b></div>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">确认导入后，系统会基于当前 Demo 规则自动执行业务相关性过滤、资格预审和重点案例分层。</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="font-bold text-slate-900">文件口径</h4>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
              <li>CSV / Excel 文件按文件名中的“条数”或默认批量口径估算。</li>
              <li>单一线索的文件和链接会合并为 1 条线索。</li>
              <li>链接地址文件支持 `.txt`、`.md`、`.csv`、`.json`。</li>
            </ul>
          </div>
        </aside>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>取消</Button>
        <Button onClick={submitImport} disabled={pipeline === 'running'}>{pipeline === 'running' ? '正在处理…' : summary.totalClues ? `确认导入 ${summary.totalClues} 条线索` : '确认导入'}</Button>
      </div>
    </div>
  </Modal>
}

function TeamManagementPage({ departments, onDepartmentsChange, members, onMembersChange, opportunities, onOpportunitiesChange, onToast, onChangeTab, onOpenOpportunityPage }: { departments: Department[]; onDepartmentsChange: (departments: Department[]) => void; members: TeamMember[]; onMembersChange: (members: TeamMember[]) => void; opportunities: Opportunity[]; onOpportunitiesChange: (opportunities: Opportunity[]) => void; onToast: (text: string, type?: ToastType) => void; onChangeTab: (tab: WorkbenchTab) => void; onOpenOpportunityPage: () => void }) {
  const departmentOptions = useMemo(() => flattenDepartments(departments), [departments])
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'全部' | TeamStatus>('全部')
  const [roleFilter, setRoleFilter] = useState<'全部' | TeamRole>('全部')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [memberDraft, setMemberDraft] = useState<TeamMemberDraft>(() => buildMemberDraft(departments))
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [memberErrors, setMemberErrors] = useState<Partial<Record<'name' | 'phone' | 'email', string>>>({})
  const [departmentModal, setDepartmentModal] = useState<{ mode: 'add' | 'edit'; targetId?: string } | null>(null)
  const [departmentName, setDepartmentName] = useState('')
  const [departmentParentId, setDepartmentParentId] = useState('root')
  const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null)
  const [transferTargetId, setTransferTargetId] = useState('')
  const [draggingMemberId, setDraggingMemberId] = useState<string | null>(null)
  const [showImport, setShowImport] = useState(false)
  const [assignmentTarget, setAssignmentTarget] = useState<{ memberId: string; opportunityId: string }>({ memberId: '', opportunityId: '' })

  const filteredMembers = useMemo(() => members.filter(member => {
    if (selectedDepartmentId !== 'all' && member.departmentId !== selectedDepartmentId) return false
    if (statusFilter !== '全部' && member.status !== statusFilter) return false
    if (roleFilter !== '全部' && member.role !== roleFilter) return false
    const query = search.trim().toLowerCase()
    if (query && ![member.name, member.position, member.email, member.department].some(text => text.toLowerCase().includes(query))) return false
    return true
  }), [members, roleFilter, search, selectedDepartmentId, statusFilter])

  const selectedMember = members.find(member => member.id === selectedMemberId) ?? null
  const replacementOptions = members.filter(member => member.id !== deleteMemberId && member.status === '在职')
  const activeOpportunityList = opportunities.filter(item => item.status !== '已关闭')

  const openMemberModal = (member?: TeamMember) => {
    setEditingMemberId(member?.id ?? null)
    setMemberDraft(buildMemberDraft(departments, member))
    setMemberErrors({})
    setShowMemberModal(true)
  }

  const saveMember = () => {
    const errors = validateTeamMemberDraft(memberDraft)
    setMemberErrors(errors)
    if (Object.keys(errors).length) return

    if (editingMemberId) {
      onMembersChange(members.map(member => member.id === editingMemberId ? { ...member, ...memberDraft } : member))
      onToast('人员信息已更新')
    } else {
      const nextMember: TeamMember = {
        id: `member-${Date.now()}`,
        ...memberDraft,
        currentCustomers: [],
        opportunityCount: 0,
      }
      onMembersChange([nextMember, ...members])
      setSelectedMemberId(nextMember.id)
      onToast('已新增人员')
    }

    setEditingMemberId(null)
    setShowMemberModal(false)
  }

  const openDepartmentDialog = (mode: 'add' | 'edit', targetId?: string) => {
    setDepartmentModal({ mode, targetId })
    if (mode === 'edit' && targetId) {
      setDepartmentName(findDepartmentName(departments, targetId))
      const extracted = removeDepartmentById(departments, targetId).removed
      const descendantIds = extracted ? departmentIdsOf(extracted) : []
      const fallbackParent = departmentOptions.find(option => !descendantIds.includes(option.id))?.id ?? 'root'
      setDepartmentParentId(fallbackParent)
    } else {
      setDepartmentName('')
      setDepartmentParentId('root')
    }
  }

  const saveDepartment = () => {
    if (!departmentName.trim()) {
      onToast('部门名称不能为空', 'error')
      return
    }
    if (!departmentModal) return

    if (departmentModal.mode === 'add') {
      const next: Department = { id: `dept-${Date.now()}`, name: departmentName.trim() }
      onDepartmentsChange(insertDepartmentNode(departments, departmentParentId, next))
      onToast('已新增部门')
      setDepartmentModal(null)
      return
    }

    const targetId = departmentModal.targetId
    if (!targetId) return
    const extracted = removeDepartmentById(departments, targetId)
    if (!extracted.removed) return
    const invalidParents = departmentIdsOf(extracted.removed)
    if (invalidParents.includes(departmentParentId)) {
      onToast('不能将部门移动到自身或下级部门', 'error')
      return
    }
    const renamed = { ...extracted.removed, name: departmentName.trim() }
    onDepartmentsChange(insertDepartmentNode(extracted.next, departmentParentId, renamed))
    onMembersChange(members.map(member => member.departmentId === targetId ? { ...member, department: departmentName.trim() } : member))
    onToast('部门已更新')
    setDepartmentModal(null)
  }

  const deleteDepartment = (departmentId: string) => {
    const target = removeDepartmentById(departments, departmentId).removed
    if (!target) return
    const ids = departmentIdsOf(target)
    if (target.children?.length) {
      onToast('请先处理子部门后再删除', 'error')
      return
    }
    if (members.some(member => ids.includes(member.departmentId))) {
      onToast('该部门仍存在人员，请先转移人员', 'error')
      return
    }
    onDepartmentsChange(removeDepartmentById(departments, departmentId).next)
    onToast('部门已删除')
  }

  const handleDropMember = (memberId: string, departmentId: string) => {
    const departmentNameText = findDepartmentName(departments, departmentId)
    if (!departmentNameText) return
    onMembersChange(members.map(member => member.id === memberId ? { ...member, departmentId, department: departmentNameText } : member))
    onToast(`已将人员移动至 ${departmentNameText}`)
  }

  const confirmDeleteMember = () => {
    if (!deleteMemberId) return
    const pending = opportunities.filter(item => item.assignedTo === deleteMemberId && item.status !== '已关闭')
    if (pending.length && !transferTargetId) {
      onToast('请先选择商机转移负责人', 'error')
      return
    }
    if (pending.length) onOpportunitiesChange(reassignMemberOpportunities(opportunities, deleteMemberId, transferTargetId))
    onMembersChange(members.filter(member => member.id !== deleteMemberId))
    if (selectedMemberId === deleteMemberId) setSelectedMemberId(null)
    setDeleteMemberId(null)
    setTransferTargetId('')
    onToast(pending.length ? '人员已删除，未处理商机已转移' : '人员已删除')
  }

  const importMembers = () => {
    const existingIds = new Set(members.map(member => member.id))
    onMembersChange([...members, ...demoImportMembers.filter(member => !existingIds.has(member.id))])
    setShowImport(false)
    onToast('已完成模拟导入，共新增 2 名人员')
  }

  const saveAssignment = () => {
    if (!assignmentTarget.memberId || !assignmentTarget.opportunityId) return
    onOpportunitiesChange(opportunities.map(opportunity => opportunity.id === assignmentTarget.opportunityId ? { ...opportunity, assignedTo: assignmentTarget.memberId } : opportunity))
    setAssignmentTarget({ memberId: '', opportunityId: '' })
    onToast('商机负责人已更新')
  }

  return <div className="grid items-start gap-5 xl:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">组织架构</h2><p className="mt-1 text-xs leading-5 text-slate-500">支持新增部门、调整层级和拖拽人员。</p></div><Button className="!px-2 !py-1.5" variant="secondary" onClick={() => openDepartmentDialog('add')} title="新增部门">+</Button></div>
      <div className="mt-4 max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
        <button type="button" onClick={() => setSelectedDepartmentId('all')} className={cx('w-full rounded-xl px-3 py-2 text-left text-sm', selectedDepartmentId === 'all' ? 'bg-blue-50 text-[#0d3b87]' : 'hover:bg-slate-50')}>全部部门</button>
        {renderDepartmentTree({
          departments,
          selectedDepartmentId,
          onSelect: setSelectedDepartmentId,
          onEdit: id => openDepartmentDialog('edit', id),
          onDelete: deleteDepartment,
          onDropMember: memberId => draggingMemberId ? handleDropMember(draggingMemberId, memberId) : undefined,
          draggingMemberId,
          members,
        })}
      </div>
      <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>拖拽说明</b><br />可从右侧列表拖拽人员到左侧部门节点，完成负责人调配。</div>
    </aside>
    <section className="min-w-0 space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">公司人员管理</h1><p className="mt-2 text-sm leading-6 text-slate-500">展示公司组织架构、销售人员及联系方式，用于商机分配、邮件发送和跟进管理。</p></div><div className="flex gap-2"><Button variant="secondary" onClick={() => setShowImport(true)}>导入人员</Button><Button onClick={() => openMemberModal()}>+ 新增人员</Button></div></div>
        <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1.3fr)_240px_240px] 2xl:grid-cols-[minmax(0,1.35fr)_280px_280px]">
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索姓名、职位、邮箱" className={textInputClass()} />
          <select value={roleFilter} onChange={event => setRoleFilter(event.target.value as '全部' | TeamRole)} className={textInputClass()}><option value="全部">全部角色</option>{teamRoleOptions.map(role => <option key={role} value={role}>{role}</option>)}</select>
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as '全部' | TeamStatus)} className={textInputClass()}><option value="全部">全部状态</option>{teamStatusOptions.map(status => <option key={status} value={status}>{status}</option>)}</select>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="max-h-[calc(100vh-280px)] overflow-auto pb-2" style={{ scrollbarGutter: 'stable both-edges' }}>
        <table className="min-w-[1420px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500"><tr><th className="min-w-[150px] px-4 py-3">姓名</th><th className="min-w-[100px] py-3">部门</th><th className="min-w-[120px] py-3">职位</th><th className="min-w-[130px] py-3">手机号</th><th className="min-w-[220px] py-3">邮箱</th><th className="min-w-[80px] py-3">负责客户</th><th className="min-w-[96px] py-3">进行中商机</th><th className="min-w-[96px] py-3">状态</th><th className="min-w-[420px] pr-4 py-3">操作</th></tr></thead>
          <tbody>{filteredMembers.map(member => {
            const activeOpportunityCount = opportunities.filter(item => item.assignedTo === member.id && item.status !== '已关闭').length
            return <tr key={member.id} className="border-t border-slate-100 hover:bg-slate-50" draggable onDragStart={() => setDraggingMemberId(member.id)} onDragEnd={() => setDraggingMemberId(null)}>
              <td className="px-4 py-4 align-top"><button type="button" onClick={() => setSelectedMemberId(member.id)} className="text-left"><b className="text-slate-800">{member.name}</b><div className="mt-1 text-xs text-slate-500">{member.role}</div></button></td>
              <td className="py-4 align-top">{member.department}</td>
              <td className="py-4 align-top">{member.position}</td>
              <td className="py-4 align-top whitespace-nowrap">{maskPhone(member.phone)}</td>
              <td className="py-4 align-top whitespace-nowrap">{member.email}</td>
              <td className="py-4 align-top">{member.currentCustomers.length}</td>
              <td className="py-4 align-top">{activeOpportunityCount}</td>
              <td className="py-4 align-top"><Badge tone={member.status === '在职' ? 'green' : member.status === '暂停分配' ? 'amber' : 'slate'}>{member.status}</Badge></td>
              <td className="pr-4 py-4 align-top"><div className="flex flex-nowrap gap-2 whitespace-nowrap"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => setSelectedMemberId(member.id)}>查看详情</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => openMemberModal(member)}>编辑</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => setAssignmentTarget({ memberId: member.id, opportunityId: activeOpportunityList[0]?.id ?? '' })}>分配商机</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => onToast(`已向 ${member.name} 发送测试邮件`, 'info')}>发送测试邮件</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => onMembersChange(members.map(item => item.id === member.id ? { ...item, status: item.status === '在职' ? '暂停分配' : '在职' } : item))}>{member.status === '在职' ? '停用' : '启用'}</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => setDeleteMemberId(member.id)}>删除</Button></div></td>
            </tr>
          })}</tbody>
        </table>
        </div>
        {!filteredMembers.length && <div className="p-8"><EmptyState title="暂无人员记录" description="当前筛选条件下未找到人员，可重置筛选或直接新增人员。" primary={<Button onClick={() => { setSearch(''); setRoleFilter('全部'); setStatusFilter('全部'); setSelectedDepartmentId('all') }}>重置筛选</Button>} secondary={<Button variant="secondary" onClick={() => openMemberModal()}>新增人员</Button>} /></div>}
      </div>
    </section>
    {selectedMember && <MemberDrawer member={selectedMember} opportunities={opportunities.filter(item => item.assignedTo === selectedMember.id)} onClose={() => setSelectedMemberId(null)} onOpenOpportunityPage={onOpenOpportunityPage} />}
    {showMemberModal && <Modal title={editingMemberId ? '编辑人员' : '新增人员'} onClose={() => { setEditingMemberId(null); setShowMemberModal(false); setMemberDraft(buildMemberDraft(departments)) }} width="max-w-3xl"><div className="grid grid-cols-2 gap-4 p-6">
      <div><FieldLabel label="姓名" required /><input value={memberDraft.name} onChange={event => setMemberDraft({ ...memberDraft, name: event.target.value })} className={textInputClass(memberErrors.name)} />{memberErrors.name && <p className="mt-1 text-xs text-red-600">{memberErrors.name}</p>}</div>
      <div><FieldLabel label="所属部门" required /><select value={memberDraft.departmentId} onChange={event => setMemberDraft({ ...memberDraft, departmentId: event.target.value, department: findDepartmentName(departments, event.target.value) })} className={textInputClass()}>{departmentOptions.map(option => <option key={option.id} value={option.id}>{`${'　'.repeat(option.level)}${option.name}`}</option>)}</select></div>
      <div><FieldLabel label="职位" required /><input value={memberDraft.position} onChange={event => setMemberDraft({ ...memberDraft, position: event.target.value })} className={textInputClass()} /></div>
      <div><FieldLabel label="人员角色" required /><select value={memberDraft.role} onChange={event => setMemberDraft({ ...memberDraft, role: event.target.value as TeamRole })} className={textInputClass()}>{teamRoleOptions.map(role => <option key={role} value={role}>{role}</option>)}</select></div>
      <div><FieldLabel label="手机号" required /><input value={memberDraft.phone} onChange={event => setMemberDraft({ ...memberDraft, phone: event.target.value })} className={textInputClass(memberErrors.phone)} />{memberErrors.phone && <p className="mt-1 text-xs text-red-600">{memberErrors.phone}</p>}</div>
      <div><FieldLabel label="邮箱" required /><input value={memberDraft.email} onChange={event => setMemberDraft({ ...memberDraft, email: event.target.value })} className={textInputClass(memberErrors.email)} />{memberErrors.email && <p className="mt-1 text-xs text-red-600">{memberErrors.email}</p>}</div>
      <div><FieldLabel label="负责区域" /><input value={memberDraft.regions.join('、')} onChange={event => setMemberDraft({ ...memberDraft, regions: event.target.value.split(/[、,，]/).map(item => item.trim()).filter(Boolean) })} className={textInputClass()} placeholder="例如：华东、上海" /></div>
      <div><FieldLabel label="负责行业" /><input value={memberDraft.industries.join('、')} onChange={event => setMemberDraft({ ...memberDraft, industries: event.target.value.split(/[、,，]/).map(item => item.trim()).filter(Boolean) })} className={textInputClass()} placeholder="例如：汽车、新能源汽车" /></div>
      <div><FieldLabel label="状态" /><select value={memberDraft.status} onChange={event => setMemberDraft({ ...memberDraft, status: event.target.value as TeamStatus })} className={textInputClass()}>{teamStatusOptions.map(status => <option key={status} value={status}>{status}</option>)}</select></div>
      <div className="flex items-end justify-between rounded-xl border border-slate-200 px-4 py-3"><div><FieldLabel label="可接收邮件任务" /><p className="text-xs text-slate-500">用于商机邮件触达与测试邮件</p></div><Toggle checked={memberDraft.emailEnabled} onChange={checked => setMemberDraft({ ...memberDraft, emailEnabled: checked })} /></div>
      <div className="col-span-2 flex justify-end gap-3"><Button variant="secondary" onClick={() => { setEditingMemberId(null); setShowMemberModal(false); setMemberDraft(buildMemberDraft(departments)) }}>取消</Button><Button onClick={saveMember}>保存人员</Button></div>
    </div></Modal>}
    {departmentModal && <Modal title={departmentModal.mode === 'add' ? '新增部门' : '编辑部门'} onClose={() => setDepartmentModal(null)}><div className="space-y-4 p-6"><div><FieldLabel label="部门名称" required /><input value={departmentName} onChange={event => setDepartmentName(event.target.value)} className={textInputClass()} /></div><div><FieldLabel label="上级部门" /><select value={departmentParentId} onChange={event => setDepartmentParentId(event.target.value)} className={textInputClass()}><option value="root">顶级部门</option>{departmentOptions.filter(option => option.id !== departmentModal.targetId).map(option => <option key={option.id} value={option.id}>{`${'　'.repeat(option.level)}${option.name}`}</option>)}</select></div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setDepartmentModal(null)}>取消</Button><Button onClick={saveDepartment}>保存</Button></div></div></Modal>}
    {deleteMemberId && <Modal title="确认删除人员" onClose={() => { setDeleteMemberId(null); setTransferTargetId('') }}><div className="space-y-4 p-6"><p className="text-sm leading-6 text-slate-600">删除人员后，其联系方式与当前分配关系将一并移除。</p>{opportunities.some(item => item.assignedTo === deleteMemberId && item.status !== '已关闭') && <div><FieldLabel label="该人员仍有未处理商机，请先转移负责人" required /><select value={transferTargetId} onChange={event => setTransferTargetId(event.target.value)} className={textInputClass()}><option value="">请选择转移对象</option>{replacementOptions.map(member => <option key={member.id} value={member.id}>{member.name} · {member.position}</option>)}</select></div>}<div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => { setDeleteMemberId(null); setTransferTargetId('') }}>取消</Button><Button variant="danger" onClick={confirmDeleteMember}>确认删除</Button></div></div></Modal>}
    {showImport && <Modal title="导入人员" onClose={() => setShowImport(false)} width="max-w-3xl"><div className="space-y-5 p-6"><div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-8 text-center"><div className="text-3xl">⇪</div><p className="mt-3 font-semibold text-slate-800">Excel 导入入口（Demo 使用模拟结果）</p><p className="mt-1 text-sm text-slate-500">支持姓名、部门、职位、手机号、邮箱、负责区域、负责行业等字段。</p></div><div className="rounded-xl border border-slate-200"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">姓名</th><th>部门</th><th>职位</th><th>手机号</th><th className="pr-4">邮箱</th></tr></thead><tbody>{demoImportMembers.map(member => <tr key={member.id} className="border-t border-slate-100"><td className="px-4 py-3 font-medium text-slate-800">{member.name}</td><td>{member.department}</td><td>{member.position}</td><td>{maskPhone(member.phone)}</td><td className="pr-4">{member.email}</td></tr>)}</tbody></table></div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowImport(false)}>取消</Button><Button onClick={importMembers}>确认导入模拟结果</Button></div></div></Modal>}
    {assignmentTarget.memberId && <Modal title="分配商机" onClose={() => setAssignmentTarget({ memberId: '', opportunityId: '' })}><div className="space-y-4 p-6"><div><FieldLabel label="目标商机" required /><select value={assignmentTarget.opportunityId} onChange={event => setAssignmentTarget({ ...assignmentTarget, opportunityId: event.target.value })} className={textInputClass()}>{activeOpportunityList.map(opportunity => <option key={opportunity.id} value={opportunity.id}>{opportunity.name}</option>)}</select></div><div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">分配后，该商机会出现在该人员的详情抽屉与商机列表负责人字段中。</div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setAssignmentTarget({ memberId: '', opportunityId: '' })}>取消</Button><Button onClick={saveAssignment}>确认分配</Button></div></div></Modal>}
  </div>
}

function renderDepartmentTree({ departments, selectedDepartmentId, onSelect, onEdit, onDelete, onDropMember, draggingMemberId, members, level = 0 }: { departments: Department[]; selectedDepartmentId: string; onSelect: (id: string) => void; onEdit: (id: string) => void; onDelete: (id: string) => void; onDropMember: (departmentId: string) => void; draggingMemberId: string | null; members: TeamMember[]; level?: number }): React.ReactNode {
  return departments.map(department => <div key={department.id} className="space-y-2">
    <div onDragOver={event => { if (draggingMemberId) event.preventDefault() }} onDrop={() => onDropMember(department.id)} className={cx('rounded-xl border px-3 py-2.5', selectedDepartmentId === department.id ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50')}>
      <button type="button" onClick={() => onSelect(department.id)} className="flex w-full items-center justify-between gap-3 text-left">
        <span className="min-w-0 text-sm font-medium text-slate-700">{`${'　'.repeat(level)}${department.name}`}</span>
        <span className="text-xs text-slate-400">{members.filter(member => member.departmentId === department.id).length} 人</span>
      </button>
      <div className="mt-2 flex gap-2 text-xs"><button type="button" onClick={() => onEdit(department.id)} className="text-[#0d3b87]">编辑</button><button type="button" onClick={() => onDelete(department.id)} className="text-red-600">删除</button></div>
    </div>
    {department.children?.length ? <div className="pl-3">{renderDepartmentTree({ departments: department.children, selectedDepartmentId, onSelect, onEdit, onDelete, onDropMember, draggingMemberId, members, level: level + 1 })}</div> : null}
  </div>)
}

function MemberDrawer({ member, opportunities, onClose, onOpenOpportunityPage }: { member: TeamMember; opportunities: Opportunity[]; onClose: () => void; onOpenOpportunityPage: () => void }) {
  return <div className="fixed inset-y-0 right-0 z-40 w-[420px] border-l border-slate-200 bg-white shadow-2xl"><div className="flex h-full flex-col"><div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><div><h3 className="text-lg font-bold text-slate-900">{member.name}</h3><p className="mt-1 text-xs text-slate-500">{member.position} · {member.department}</p></div><button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button></div><div className="flex-1 space-y-5 overflow-y-auto px-6 py-5"><div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600"><div><span className="text-slate-400">手机号</span><div className="font-semibold text-slate-800">{maskPhone(member.phone)}</div></div><div className="mt-3"><span className="text-slate-400">邮箱</span><div className="font-semibold text-slate-800">{member.email}</div></div><div className="mt-3"><span className="text-slate-400">负责区域</span><div>{member.regions.join('、') || '未设置'}</div></div><div className="mt-3"><span className="text-slate-400">负责行业</span><div>{member.industries.join('、') || '未设置'}</div></div><div className="mt-3"><span className="text-slate-400">当前负责客户</span><div>{member.currentCustomers.join('、') || '暂无'}</div></div></div><div><div className="flex items-center justify-between"><h4 className="font-bold text-slate-900">当前商机</h4><Button variant="ghost" onClick={onOpenOpportunityPage}>前往关联商机</Button></div><div className="mt-3 space-y-3">{opportunities.length ? opportunities.map(opportunity => <div key={opportunity.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div><b className="line-clamp-2 text-sm text-slate-800">{opportunity.name}</b><p className="mt-1 text-xs text-slate-500">{opportunity.location} · {opportunity.deadline}</p></div><Badge tone={renderGradeTone(opportunity.grade)}>{opportunity.grade} 级</Badge></div><div className="mt-3 flex items-center justify-between"><Badge tone={opportunity.emailStatus === '已发送' ? 'green' : opportunity.emailStatus === '草稿' ? 'amber' : opportunity.emailStatus === '发送失败' ? 'red' : 'slate'}>{opportunity.emailStatus}</Badge><span className="text-xs font-semibold text-[#0d3b87]">{opportunity.fitScore} 分</span></div></div>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-400">暂无进行中的商机</p>}</div></div></div></div></div>
}

function MonitoringPage({
  tasks,
  onTasksChange,
  opportunities,
  onOpportunitiesChange,
  members,
  emailTemplates,
  onEmailTemplatesChange,
  configSummary,
  onToast,
  onChangeTab,
  onResume,
  onTemplate,
  agents,
  resources,
  mcps,
  models,
  experts,
  squads,
  view,
  onViewChange,
}: {
  tasks: MonitoringTask[]
  onTasksChange: (tasks: MonitoringTask[]) => void
  opportunities: Opportunity[]
  onOpportunitiesChange: (opportunities: Opportunity[]) => void
  members: TeamMember[]
  emailTemplates: EmailTemplate[]
  onEmailTemplatesChange: (templates: EmailTemplate[]) => void
  configSummary: { planName: string; sourceCount: number; companyName: string }
  onToast: (text: string, type?: ToastType) => void
  onChangeTab: (tab: WorkbenchTab) => void
  onResume: () => void
  onTemplate: () => void
  agents: AgentDefinition[]
  resources: AgentResource[]
  mcps: AgentMcpServer[]
  models: AgentModelProfile[]
  experts: AgentExpert[]
  squads: AgentSquad[]
  view: MonitoringTaskView
  onViewChange: (view: MonitoringTaskView) => void
}) {
  const taskStats = useMemo(() => ({
    total: tasks.length,
    running: tasks.filter(task => task.status === '运行中').length,
    pending: tasks.filter(task => task.status === '待配置').length,
    connectedSources: tasks.reduce((sum, task) => sum + task.sources.filter(source => source.enabled).length, 0),
    totalOpportunities: tasks.reduce((sum, task) => sum + task.opportunityCount, 0),
  }), [tasks])

  const selectedTask = useMemo(() => {
    if (!tasks.length) return null
    return tasks.find(task => task.id === view.taskId) ?? tasks[0]
  }, [tasks, view.taskId])

  const selectTaskPage = (page: MonitoringTaskSection, taskId: string | null) => {
    onViewChange({ page, taskId })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const fallbackAgentIds: Record<string, string> = {
    discovery: 'industry-scout',
    verify: 'qualification-specialist',
    qualification: 'qualification-specialist',
    matching: 'solution-strategist',
    scoring: 'lead-orchestrator',
    action: 'crm-executor-agent',
  }

  const resolveTaskAgentsFromIds = (ids: string[]) => {
    const visited = new Set<string>()
    return ids
      .map(id => agents.find(agent => agent.id === id) ?? agents.find(agent => agent.id === fallbackAgentIds[id]) ?? null)
      .filter((agent): agent is AgentDefinition => {
        if (!agent || visited.has(agent.id)) return false
        visited.add(agent.id)
        return true
      })
  }

  const [planDraft, setPlanDraft] = useState<MonitoringTask['plan'] | null>(selectedTask ? cloneMonitoringPlan(selectedTask.plan) : null)
  const [sourcesDraft, setSourcesDraft] = useState<DataSource[]>(selectedTask ? cloneDataSources(selectedTask.sources) : [])
  const [agentIdsDraft, setAgentIdsDraft] = useState<string[]>(selectedTask ? resolveTaskAgentsFromIds(selectedTask.plan.agentIds).map(agent => agent.id) : [])

  useEffect(() => {
    if (!selectedTask) {
      setPlanDraft(null)
      setSourcesDraft([])
      setAgentIdsDraft([])
      return
    }
    setPlanDraft(cloneMonitoringPlan(selectedTask.plan))
    setSourcesDraft(cloneDataSources(selectedTask.sources))
    setAgentIdsDraft(resolveTaskAgentsFromIds(selectedTask.plan.agentIds).map(agent => agent.id))
  }, [selectedTask?.id, agents])

  const selectedTaskAgents = useMemo(() => {
    if (!selectedTask) return []
    const resolved = resolveTaskAgentsFromIds(selectedTask.plan.agentIds)
    return resolved.length ? resolved : agents.filter(agent => agent.enabled).slice(0, 4)
  }, [agents, selectedTask])

  const selectedLeadAgent = selectedTaskAgents[0] ?? null
  const selectedTeam = useMemo(() => selectedLeadAgent ? buildAgentTeam(selectedLeadAgent, agents, experts, squads) : null, [agents, experts, selectedLeadAgent, squads])
  const selectedArchitecture = useMemo(() => selectedLeadAgent ? buildAgentArchitecture(selectedLeadAgent, agents, resources, mcps, experts, squads) : { nodes: [], edges: [] }, [agents, experts, mcps, resources, selectedLeadAgent, squads])
  const draftAgents = useMemo(() => resolveTaskAgentsFromIds(agentIdsDraft), [agentIdsDraft, agents])
  const draftLeadAgent = draftAgents[0] ? { ...draftAgents[0], collaboratorIds: draftAgents.slice(1).map(agent => agent.id) } : null
  const draftTeam = useMemo(() => draftLeadAgent ? buildAgentTeam(draftLeadAgent, agents, experts, squads) : null, [agents, draftLeadAgent, experts, squads])
  const draftArchitecture = useMemo(() => draftLeadAgent ? buildAgentArchitecture(draftLeadAgent, agents, resources, mcps, experts, squads) : { nodes: [], edges: [] }, [agents, draftLeadAgent, experts, mcps, resources, squads])

  const toggleMonitoringStatus = () => {
    if (!selectedTask) return
    const nextStatus: MonitoringTaskStatus = selectedTask.status === '运行中' ? '已暂停' : '运行中'
    onTasksChange(tasks.map(task => task.id === selectedTask.id ? { ...task, status: nextStatus } : task))
    onToast(nextStatus === '运行中' ? `已恢复任务：${selectedTask.name}` : `已暂停任务：${selectedTask.name}`)
  }

  const savePlanDraft = () => {
    if (!selectedTask || !planDraft) return
    const weightTotal = sumWeights(planDraft.weights)
    if (weightTotal !== 100) {
      onToast(`评分权重当前合计 ${weightTotal}%，请调整为 100% 后保存`, 'error')
      return
    }
    const nextPlan = cloneMonitoringPlan(planDraft)
    onTasksChange(tasks.map(task => task.id === selectedTask.id ? { ...task, plan: nextPlan, status: task.status === '待配置' ? '运行中' : task.status } : task))
    onToast('监测方案已保存')
  }

  const resetPlanDraft = () => {
    if (!selectedTask) return
    setPlanDraft(cloneMonitoringPlan(selectedTask.plan))
    onToast('已恢复为当前任务已保存的监测方案', 'info')
  }

  const addFilterRule = () => {
    setPlanDraft(current => current ? ({
      ...current,
      filterRules: [...current.filterRules, { field: '业务标签', operator: '包含', value: '智能诊修', logic: '且' }],
    }) : current)
  }

  const updateFilterRule = (index: number, patch: Partial<MonitoringTask['plan']['filterRules'][number]>) => {
    setPlanDraft(current => current ? ({
      ...current,
      filterRules: current.filterRules.map((rule, ruleIndex) => ruleIndex === index ? { ...rule, ...patch } : rule),
    }) : current)
  }

  const removeFilterRule = (index: number) => {
    setPlanDraft(current => current ? ({ ...current, filterRules: current.filterRules.filter((_, ruleIndex) => ruleIndex !== index) }) : current)
  }

  const saveSourcesDraft = () => {
    if (!selectedTask) return
    const nextSources = cloneDataSources(sourcesDraft)
    onTasksChange(tasks.map(task => task.id === selectedTask.id ? { ...task, sources: nextSources, status: task.status === '待配置' && nextSources.some(source => source.enabled) ? '运行中' : task.status } : task))
    onToast('数据源配置已保存')
  }

  const resetSourcesDraft = () => {
    if (!selectedTask) return
    setSourcesDraft(cloneDataSources(selectedTask.sources))
    onToast('已恢复为当前任务已保存的数据源配置', 'info')
  }

  const updateSourceDraft = (sourceId: string, patch: Partial<DataSource>) => {
    setSourcesDraft(current => current.map(source => source.id === sourceId ? { ...source, ...patch } : source))
  }

  const saveAgentDraft = () => {
    if (!selectedTask) return
    if (!agentIdsDraft.length) {
      onToast('至少需要选择 1 个 Agent 作为当前任务主控', 'error')
      return
    }
    onTasksChange(tasks.map(task => task.id === selectedTask.id ? { ...task, plan: { ...task.plan, agentIds: [...agentIdsDraft] }, status: task.status === '待配置' ? '运行中' : task.status } : task))
    onToast('Agent 编排已保存')
  }

  const resetAgentDraft = () => {
    if (!selectedTask) return
    setAgentIdsDraft(resolveTaskAgentsFromIds(selectedTask.plan.agentIds).map(agent => agent.id))
    onToast('已恢复为当前任务已保存的 Agent 编排', 'info')
  }

  const toggleAgentDraft = (agentId: string) => {
    setAgentIdsDraft(current => current.includes(agentId) ? current.filter(id => id !== agentId) : [...current, agentId])
  }

  const promoteDraftAgent = (agentId: string) => {
    setAgentIdsDraft(current => [agentId, ...current.filter(id => id !== agentId)])
  }

  const connectedSources = selectedTask?.sources.filter(source => source.enabled) ?? []
  const sourceIssues = selectedTask?.sources.filter(source => source.status !== '已连接') ?? []
  const pageMeta: Record<Exclude<MonitoringTaskSection, 'list'>, { title: string; description: string }> = {
    detail: { title: '任务概览', description: '查看监测方案当前状态、负责人、线索规模和二级入口。' },
    plan: { title: '监测方案', description: '编辑客户、行业、业务范围、筛选规则和评分权重。' },
    sources: { title: '数据源配置', description: '编辑该任务的数据源启用状态、授权状态、覆盖范围和同步策略。' },
    agents: { title: 'Agent 编排', description: '编辑该任务调用的主控 Agent、协作 Agent 和组合预览。' },
    history: { title: '同步记录', description: '查看最近同步、异常待办和任务执行时间线。' },
    opportunities: { title: '关联商机池', description: '进入当前任务的商机跟进与邮件触达二级页面。' },
  }

  const renderSubpageHeader = (page: Exclude<MonitoringTaskSection, 'list'>) => {
    if (!selectedTask) return null
    const nextConfigPage: MonitoringTaskSection = page === 'plan' ? 'sources' : page === 'sources' ? 'agents' : 'plan'
    const nextConfigLabel = page === 'plan' ? '配置数据源' : page === 'sources' ? '配置 Agent' : '继续配置'

    return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => selectTaskPage('list', null)}>← 返回监测任务</Button>
            <Badge tone={renderMonitoringStatusTone(selectedTask.status)}>{selectedTask.status}</Badge>
            <Badge tone="blue">{pageMeta[page].title}</Badge>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{selectedTask.name}</h1>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-500">{pageMeta[page].description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="slate">方案：{selectedTask.plan.name}</Badge>
            <Badge tone="slate">负责人：{selectedTask.assignedTo || '待指定'}</Badge>
            <Badge tone="slate">最近同步：{selectedTask.lastSyncAt}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => selectTaskPage(nextConfigPage, selectedTask.id)}>{nextConfigLabel}</Button>
          <Button variant="ghost" onClick={onTemplate}>复制方案</Button>
          <Button onClick={toggleMonitoringStatus}>{selectedTask.status === '运行中' ? '暂停监测' : '恢复监测'}</Button>
        </div>
      </div>
    </div>
  }

  if (!tasks.length) {
    return <EmptyState title="暂无监测任务" description="请先完成一个商机监测方案配置，再进入监测任务页查看运行结果和二级详情。" primary={<Button onClick={onResume}>去创建监测任务</Button>} />
  }

  if (view.page === 'list') {
    return <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-[#0d3b87] via-[#1f5ba8] to-[#477fbd] p-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-5">
          <div>
            <Badge tone="blue">任务总览 · 二级页面导航</Badge>
            <h1 className="mt-3 text-2xl font-bold">监测任务</h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-blue-100">所有入口统一进入二级新页面处理，包括任务概览、监测方案、数据源配置、Agent 编排、同步记录和关联商机池。</p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Button className="bg-white !text-[#0d3b87] hover:!bg-blue-50" onClick={onResume}>+ 新建监测任务</Button>
            <Button className="bg-white/10 text-white hover:bg-white/20" onClick={onTemplate}>从模板复制</Button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-5 gap-3">
          {[['任务总数', String(taskStats.total)], ['运行中', String(taskStats.running)], ['待配置', String(taskStats.pending)], ['已接数据源', String(taskStats.connectedSources)], ['关联商机', String(taskStats.totalOpportunities)]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/15 bg-white/10 p-4"><span className="text-xs text-blue-100">{label}</span><b className="mt-2 block text-2xl">{value}</b></div>)}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">任务列表</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">点击任何入口均进入对应二级页面，处理后可返回当前列表。</p>
          </div>
          <Badge tone="blue">当前默认公司：{configSummary.companyName}</Badge>
        </div>
        <div className="mt-5 overflow-auto rounded-2xl border border-slate-200 pb-2" style={{ scrollbarGutter: 'stable both-edges' }}>
          <table className="min-w-[1560px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500">
              <tr>
                <th className="min-w-[260px] px-4 py-3">任务名称</th>
                <th className="min-w-[120px] py-3">状态</th>
                <th className="min-w-[120px] py-3">负责人</th>
                <th className="min-w-[100px] py-3">数据源</th>
                <th className="min-w-[100px] py-3">线索数</th>
                <th className="min-w-[140px] py-3">最近同步</th>
                <th className="min-w-[640px] pr-4 py-3">二级入口</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => {
                const enabledSourceCount = task.sources.filter(source => source.enabled).length
                return <tr key={task.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-4 align-top">
                    <button type="button" onClick={() => selectTaskPage('detail', task.id)} className="max-w-[340px] text-left">
                      <b className="block truncate text-slate-900">{task.name}</b>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{task.description}</span>
                    </button>
                  </td>
                  <td className="py-4 align-top"><Badge tone={renderMonitoringStatusTone(task.status)}>{task.status}</Badge></td>
                  <td className="py-4 align-top">{task.assignedTo || '待指定'}</td>
                  <td className="py-4 align-top">{enabledSourceCount} / {task.sources.length}</td>
                  <td className="py-4 align-top">{task.opportunityCount}</td>
                  <td className="py-4 align-top whitespace-nowrap">{task.lastSyncAt}</td>
                  <td className="pr-4 py-4 align-top">
                    <div className="flex flex-nowrap gap-2 whitespace-nowrap">
                      <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => selectTaskPage('detail', task.id)}>任务概览</Button>
                      <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => selectTaskPage('plan', task.id)}>监测方案</Button>
                      <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => selectTaskPage('sources', task.id)}>数据源配置</Button>
                      <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => selectTaskPage('agents', task.id)}>Agent 编排</Button>
                      <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => selectTaskPage('opportunities', task.id)}>关联商机池</Button>
                      <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => selectTaskPage('history', task.id)}>同步记录</Button>
                    </div>
                  </td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  }

  if (!selectedTask) {
    return <EmptyState title="未找到监测任务" description="当前任务可能已被删除，请返回列表重新选择。" primary={<Button onClick={() => selectTaskPage('list', null)}>返回监测任务</Button>} />
  }

  if (view.page === 'detail') {
    return <div className="space-y-5">
      {renderSubpageHeader('detail')}
      <div className="grid grid-cols-[minmax(0,1.2fr)_360px] gap-5">
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-4xl">
                <h2 className="text-lg font-bold text-slate-900">任务说明</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">{selectedTask.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="blue">{selectedTask.plan.name}</Badge>
                  <Badge tone="slate">创建于 {selectedTask.createdAt}</Badge>
                  <Badge tone="slate">最近同步 {selectedTask.lastSyncAt}</Badge>
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50 px-5 py-4 text-center">
                <span className="text-xs text-blue-600">当前线索规模</span>
                <b className="mt-2 block text-3xl text-[#0d3b87]">{selectedTask.opportunityCount}</b>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-4 gap-5">
              {[['运行状态', selectedTask.status], ['已接入数据源', `${connectedSources.length} 个`], ['Agent 数量', `${selectedTaskAgents.length} 个`], ['待处理异常', `${sourceIssues.length} 项`]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><span className="text-xs text-slate-500">{label}</span><b className="mt-2 block text-lg text-slate-900">{value}</b></div>)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div><h3 className="text-lg font-bold text-slate-900">独立配置项</h3><p className="mt-1 text-sm text-slate-500">每个配置项进入单独页面维护，保存后回到当前监测任务继续处理。</p></div>
              <Badge tone="blue">任务内配置页</Badge>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {[
                ['plan', '业务定位与筛选规则', '编辑客户、行业、业务范围、目标区域、筛选规则和评分权重。'],
                ['sources', '招标数据源', '编辑数据源启用状态、授权状态、覆盖范围和同步关键词。'],
                ['agents', 'Agent 编排', '编辑主控 Agent、协作 Agent 和当前任务的执行架构。'],
              ].map(([page, title, description]) => <button key={page} type="button" onClick={() => selectTaskPage(page as MonitoringTaskSection, selectedTask.id)} className="rounded-2xl border border-slate-200 p-5 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                <div className="flex items-center justify-between gap-3"><b className="text-base text-slate-900">{title}</b><span className="text-sm text-[#0d3b87]">配置 →</span></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
              </button>)}
              <button type="button" onClick={() => onChangeTab('company')} className="rounded-2xl border border-slate-200 p-5 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                <div className="flex items-center justify-between gap-3"><b className="text-base text-slate-900">公司信息与资质</b><span className="text-sm text-[#0d3b87]">配置 →</span></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">进入公司档案页，维护资质、人员、客户与当前方案默认公司信息。</p>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div><h3 className="text-lg font-bold text-slate-900">运行页面</h3><p className="mt-1 text-sm text-slate-500">配置完成后在独立页面查看商机池、同步记录和执行结果。</p></div>
              <Badge tone="slate">任务运营</Badge>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {[
                ['opportunities', '关联商机池', '进入商机列表、邮件触达和负责人分配。'],
                ['history', '同步记录', '查看最近同步、异常与执行里程碑。'],
              ].map(([page, title, description]) => <button key={page} type="button" onClick={() => selectTaskPage(page as MonitoringTaskSection, selectedTask.id)} className="rounded-2xl border border-slate-200 p-5 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                <div className="flex items-center justify-between gap-3"><b className="text-base text-slate-900">{title}</b><span className="text-sm text-[#0d3b87]">进入 →</span></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
              </button>)}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">数据源状态</h3>
            <div className="mt-4 space-y-3">
              {selectedTask.sources.map(source => <div key={source.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{source.name}</b><Badge tone={renderSourceStatusTone(source.status)}>{source.status}</Badge></div><p className="mt-2 text-xs leading-5 text-slate-500">{source.coverage} · {source.frequency}</p></div>
                  <span className={cx('mt-1 inline-flex h-2.5 w-2.5 rounded-full', source.enabled ? 'bg-emerald-500' : 'bg-slate-300')} />
                </div>
              </div>)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">当前 Agent 团队</h3>
            <div className="mt-4 space-y-3">
              {selectedTaskAgents.map((agent, index) => {
                const model = models.find(item => item.id === agent.modelId)
                return <div key={agent.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{agent.name}</b><Badge tone={index === 0 ? 'green' : 'amber'}>{index === 0 ? '主控' : '协作'}</Badge></div>
                  <p className="mt-2 text-xs text-slate-500">{agent.stage} · {model?.name ?? '未选模型'}</p>
                </div>
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  }

  if (view.page === 'plan') {
    const draft = planDraft ?? selectedTask.plan
    const weightTotal = sumWeights(draft.weights)

    return <div className="space-y-5">
      {renderSubpageHeader('plan')}
      <div className="grid grid-cols-[minmax(0,1.05fr)_380px] gap-5">
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">业务范围与目标客群</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">这些字段决定采集关键词、行业边界和后续 Agent 评分上下文。</p>
              </div>
              <Badge tone="blue">单一编辑页</Badge>
            </div>
            <div className="mt-5">
              <FieldLabel label="方案名称" required />
              <input value={draft.name} onChange={event => setPlanDraft(current => current ? { ...current, name: event.target.value } : current)} className={textInputClass()} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {[
                ['主要客户', 'customers', '小米汽车\n吉利汽车\n长安汽车\n广汽集团'],
                ['目标区域', 'regions', '北京\n上海\n浙江\n广东\n重庆'],
                ['目标行业', 'industries', '新能源汽车\n智能汽车\n车联网\n商用车'],
                ['业务能力', 'services', '智能诊修\n远程诊断\nOTA升级\n车联网数据分析'],
              ].map(([label, key, placeholder]) => {
                const listKey = key as 'customers' | 'regions' | 'industries' | 'services'
                return <div key={key}>
                  <FieldLabel label={label} />
                  <textarea value={listToText(draft[listKey])} onChange={event => setPlanDraft(current => current ? { ...current, [listKey]: textToList(event.target.value) } : current)} placeholder={placeholder} className="min-h-[116px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" />
                  <p className="mt-1.5 text-xs text-slate-400">支持换行、逗号或顿号分隔。</p>
                </div>
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><div><h3 className="text-lg font-bold text-slate-900">筛选规则</h3><p className="mt-1 text-sm text-slate-500">进入资格预审前的业务筛选门槛，可直接在当前页增删规则。</p></div><Button variant="secondary" onClick={addFilterRule}>+ 新增规则</Button></div>
            <div className="mt-5 space-y-3">
              {draft.filterRules.map((rule, index) => <div key={`${rule.field}-${index}`} className="grid grid-cols-[96px_1fr_130px_1fr_42px] items-center gap-3 rounded-xl border border-slate-200 p-3">
                <select value={rule.logic} onChange={event => updateFilterRule(index, { logic: event.target.value as '且' | '或' })} className={textInputClass()}>
                  <option>且</option>
                  <option>或</option>
                </select>
                <select value={rule.field} onChange={event => updateFilterRule(index, { field: event.target.value })} className={textInputClass()}>
                  {filterFieldOptions.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
                <select value={rule.operator} onChange={event => updateFilterRule(index, { operator: event.target.value })} className={textInputClass()}>
                  {filterOperatorOptions.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
                <input value={rule.value} onChange={event => updateFilterRule(index, { value: event.target.value })} className={textInputClass()} placeholder="规则值" />
                <button type="button" onClick={() => removeFilterRule(index)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="删除规则">✕</button>
              </div>)}
              {!draft.filterRules.length && <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">当前任务尚未配置筛选规则，可新增行业、地区、预算或业务标签条件。</div>}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-slate-900">评分权重</h3><Badge tone={weightTotal === 100 ? 'green' : 'red'}>合计 {weightTotal}%</Badge></div>
            <div className="mt-4 space-y-4">{Object.entries(draft.weights).map(([label, value]) => <div key={label}>
              <div className="mb-2 flex items-center justify-between text-sm text-slate-600"><span>{label}</span><span className="font-semibold text-[#0d3b87]">{value}%</span></div>
              <input type="range" min="0" max="60" value={value} onChange={event => setPlanDraft(current => current ? { ...current, weights: { ...current.weights, [label]: Number(event.target.value) } } : current)} className="w-full accent-[#0d3b87]" />
            </div>)}</div>
            <p className={cx('mt-4 rounded-xl p-3 text-sm leading-6', weightTotal === 100 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}>{weightTotal === 100 ? '权重合计正确，可保存为正式评分配置。' : '权重合计必须为 100%，否则会影响商机等级判断。'}</p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-6 text-blue-900 shadow-sm">
            <b>当前编辑方案</b><br />{draft.name || '未命名方案'}<br /><br />
            <b>默认公司档案</b><br />{configSummary.companyName}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">页面操作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={savePlanDraft}>保存监测方案</Button>
              <Button className="w-full" variant="secondary" onClick={resetPlanDraft}>撤销本页修改</Button>
              <Button className="w-full" variant="ghost" onClick={() => selectTaskPage('detail', selectedTask.id)}>返回任务概览</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  }

  if (view.page === 'sources') {
    const draftIssues = sourcesDraft.filter(source => source.status !== '已连接' || !source.configured)
    const enabledDraftSources = sourcesDraft.filter(source => source.enabled)

    return <div className="space-y-5">
      {renderSubpageHeader('sources')}
      <div className="grid grid-cols-[minmax(0,1.1fr)_360px] gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">任务数据源编辑</h2><p className="mt-1 text-sm text-slate-500">直接维护当前监测任务的数据源启用、授权、覆盖范围、同步频率和关键词。</p></div><Badge tone="blue">{enabledDraftSources.length} / {sourcesDraft.length} 已启用</Badge></div>
          <div className="mt-5 grid grid-cols-2 gap-5">
            {sourcesDraft.map(source => <div key={source.id} className={cx('rounded-2xl border p-5 transition', source.enabled ? 'border-blue-200 bg-blue-50/25' : 'border-slate-200 bg-white')}>
              <div className="flex items-start justify-between gap-3">
                <div><div className="flex flex-wrap items-center gap-2"><b className="text-base text-slate-900">{source.icon} {source.name}</b><Badge tone={renderSourceStatusTone(source.status)}>{source.status}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{source.type}</p></div>
                <Toggle checked={source.enabled} onChange={checked => updateSourceDraft(source.id, { enabled: checked, status: checked && source.status === '暂停监测' ? '已连接' : source.status })} label={`${source.name}启用状态`} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div><FieldLabel label="授权状态" /><div className={cx(textInputClass(), 'flex items-center bg-slate-50 text-slate-800')}>{source.status}</div></div>
                <div><FieldLabel label="同步频率" /><select value={sourceFrequencyOptions.includes(source.frequency) ? source.frequency : '自定义'} onChange={event => updateSourceDraft(source.id, { frequency: event.target.value })} className={textInputClass()}>{sourceFrequencyOptions.map(option => <option key={option} value={option}>{option}</option>)}</select></div>
                <div><FieldLabel label="数据类型" /><input value={source.type} onChange={event => updateSourceDraft(source.id, { type: event.target.value })} className={textInputClass()} /></div>
                <div><FieldLabel label="覆盖范围" /><input value={source.coverage} onChange={event => updateSourceDraft(source.id, { coverage: event.target.value })} className={textInputClass()} /></div>
              </div>
              <div className="mt-4"><FieldLabel label="同步关键词" /><textarea value={listToText(source.syncKeywords ?? [])} onChange={event => updateSourceDraft(source.id, { syncKeywords: textToList(event.target.value) })} placeholder="智能诊修\n远程诊断\n主机厂" className="min-h-[82px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" /></div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                <div><b className="text-sm text-slate-800">字段映射已完成</b><p className="mt-1 text-xs text-slate-500">覆盖项目名称、招标单位、时间、地区和原文链接。</p></div>
                <Toggle checked={source.configured} onChange={checked => updateSourceDraft(source.id, { configured: checked })} label={`${source.name}字段映射`} />
              </div>
            </div>)}
          </div>
        </section>
        <aside className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">已启用</span><b className="mt-2 block text-2xl text-slate-900">{enabledDraftSources.length}</b></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">待处理</span><b className="mt-2 block text-2xl text-slate-900">{draftIssues.length}</b></div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">待处理项</h3>
            <div className="mt-4 space-y-3">
              {draftIssues.length ? draftIssues.map(source => <div key={source.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">{source.name}</b><Badge tone={renderSourceStatusTone(source.status)}>{source.configured ? source.status : '未完成映射'}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{source.status === '待授权' ? '需要完成账号授权后才能进入正式监测。' : !source.configured ? '尚未完成字段映射与范围配置。' : source.status === '未配置' ? '尚未完成连接参数配置。' : '当前同步存在异常，建议重新检查配置。'}</p></div>) : <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">当前所有数据源均处于正常状态。</p>}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">页面操作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={saveSourcesDraft}>保存数据源配置</Button>
              <Button className="w-full" variant="secondary" onClick={resetSourcesDraft}>撤销本页修改</Button>
              <Button className="w-full" onClick={() => onToast('已按当前任务刷新数据源状态', 'info')}>刷新当前状态</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  }

  if (view.page === 'agents') {
    const runningAgents = agents.filter(agent => agent.status === '运行中')

    return <div className="space-y-5">
      {renderSubpageHeader('agents')}
      <div className="grid grid-cols-[minmax(0,1.05fr)_380px] gap-5">
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">任务 Agent 编排编辑</h2><p className="mt-1 text-sm text-slate-500">选择当前监测任务调用的 Agent。排序第一位为主控，其余为协作 Agent。</p></div><Badge tone="blue">{draftAgents.length} 个已选择</Badge></div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {agents.map(agent => {
                const selected = agentIdsDraft.includes(agent.id)
                const order = agentIdsDraft.indexOf(agent.id)
                const model = models.find(item => item.id === agent.modelId)
                return <div key={agent.id} className={cx('rounded-2xl border p-5 transition', selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><b className="text-base text-slate-900">{agent.name}</b>{selected && <Badge tone={order === 0 ? 'green' : 'amber'}>{order === 0 ? '主控' : `协作 ${order}`}</Badge>}<Badge tone={renderAgentStatusTone(agent.status)}>{agent.status}</Badge></div>
                      <p className="mt-2 text-sm text-slate-500">{agent.stage} · {model?.name ?? '未选模型'}</p>
                    </div>
                    <Toggle checked={selected} onChange={() => toggleAgentDraft(agent.id)} label={`${agent.name}是否加入编排`} />
                  </div>
                  <p className="mt-3 min-h-[48px] text-sm leading-6 text-slate-500">{agent.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {agent.resourceIds.slice(0, 2).map(resourceId => <Badge key={resourceId} tone="slate">{resources.find(resource => resource.id === resourceId)?.name ?? resourceId}</Badge>)}
                    {agent.mcpIds.slice(0, 1).map(mcpId => <Badge key={mcpId} tone="purple">{mcps.find(mcp => mcp.id === mcpId)?.name ?? mcpId}</Badge>)}
                  </div>
                  <div className="mt-4 flex justify-between gap-2">
                    <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => onChangeTab('agents')}>详情</Button>
                    {selected && order !== 0 && <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => promoteDraftAgent(agent.id)}>设为主控</Button>}
                  </div>
                </div>
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">当前编排顺序</h3><p className="mt-1 text-sm text-slate-500">保存后将写入当前监测任务的 Agent 调用列表。</p></div><Button variant="secondary" onClick={() => setAgentIdsDraft(runningAgents.map(agent => agent.id))}>使用运行中 Agent</Button></div>
            <div className="mt-5 space-y-3">
              {draftAgents.map((agent, index) => {
                const model = models.find(item => item.id === agent.modelId)
                return <div key={agent.id} className="grid grid-cols-[42px_1fr_120px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className={cx('grid h-9 w-9 place-items-center rounded-lg text-sm font-bold', index === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>{index + 1}</span>
                  <div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{agent.name}</b><Badge tone={index === 0 ? 'green' : 'amber'}>{index === 0 ? '主控' : '协作'}</Badge></div><p className="mt-1 text-xs text-slate-500">{agent.stage} · {model?.name ?? '未选模型'}</p></div>
                  <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => toggleAgentDraft(agent.id)}>移除</Button>
                </div>
              })}
              {!draftAgents.length && <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">请选择至少一个 Agent 作为当前任务主控。</div>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><div><h3 className="text-lg font-bold text-slate-900">组合架构图</h3><p className="mt-1 text-sm text-slate-500">根据当前编辑中的主控 Agent 与协作 Agent 实时预览。</p></div><Button variant="secondary" onClick={() => onToast('已根据当前编辑内容刷新架构图', 'info')}>刷新架构图</Button></div>
            <div className="mt-5">{draftLeadAgent ? <AgentArchitectureGraph nodes={draftArchitecture.nodes} edges={draftArchitecture.edges} /> : <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">选择主控 Agent 后显示组合架构图。</div>}</div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">可用 Agent</span><b className="mt-2 block text-2xl text-slate-900">{agents.length}</b></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">运行中</span><b className="mt-2 block text-2xl text-slate-900">{runningAgents.length}</b></div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">主控 Agent</h3>
            {draftLeadAgent ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"><b>{draftLeadAgent.name}</b><br />{draftLeadAgent.objective}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">尚未选择主控 Agent。</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">专家团</h3>
            {draftTeam?.squad ? <>
              <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>{draftTeam.squad.name}</b> · {draftTeam.squad.style}<br />{draftTeam.squad.summary}</div>
              <div className="mt-4 flex flex-wrap gap-2">{draftTeam.squad.focus.map(item => <Badge key={item} tone="blue">{item}</Badge>)}</div>
              <div className="mt-4 space-y-3">{draftTeam.experts.map(expert => <div key={expert.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{expert.name}</b><Badge tone="slate">{expert.role}</Badge></div><p className="mt-2 text-sm text-slate-500">{expert.specialty}</p></div>)}</div>
            </> : <p className="mt-4 text-sm text-slate-400">当前主控 Agent 尚未绑定专家团模板。</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">页面操作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={saveAgentDraft}>保存 Agent 编排</Button>
              <Button className="w-full" variant="secondary" onClick={resetAgentDraft}>撤销本页修改</Button>
              <Button className="w-full" variant="ghost" onClick={() => onChangeTab('agents')}>前往 Agent 管理</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  }

  if (view.page === 'history') {
    const historyItems: Array<{ id: string; title: string; time: string; detail: string; tone: keyof typeof toneMap }> = [
      { id: 'sync', title: '完成最近一次同步', time: selectedTask.lastSyncAt, detail: `本次任务共启用 ${connectedSources.length} 个数据源，当前累计识别 ${selectedTask.opportunityCount} 条可跟进线索。`, tone: 'green' as const },
      { id: 'created', title: '发布监测任务', time: selectedTask.createdAt, detail: `任务基于方案“${selectedTask.plan.name}”创建，并进入 ${selectedTask.status} 状态。`, tone: 'blue' as const },
      ...selectedTask.sources.filter(source => source.status !== '已连接').map(source => ({
        id: `${source.id}-${source.status}`,
        title: `${source.name} 状态待处理`,
        time: selectedTask.lastSyncAt,
        detail: source.status === '待授权' ? '等待完成授权后纳入正式抓取。' : source.status === '未配置' ? '尚未完成映射与抓取范围定义。' : '请检查当前连接与字段解析状态。',
        tone: renderSourceStatusTone(source.status),
      })),
    ]

    return <div className="space-y-5">
      {renderSubpageHeader('history')}
      <div className="grid grid-cols-[minmax(0,1.05fr)_360px] gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">同步时间线</h2><p className="mt-1 text-sm text-slate-500">所有记录都保留在状态中，用于演示二级页面返回流程。</p></div><Badge tone="blue">{historyItems.length} 条记录</Badge></div>
          <ol className="mt-5 space-y-4">{historyItems.map((item, index) => <li key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">{index + 1}</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{item.title}</b><Badge tone={item.tone}>{item.time}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{item.detail}</p></div></li>)}</ol>
        </section>
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">任务摘要</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="rounded-xl bg-slate-50 p-4"><span className="text-xs text-slate-400">当前状态</span><div className="mt-1"><Badge tone={renderMonitoringStatusTone(selectedTask.status)}>{selectedTask.status}</Badge></div></div>
              <div className="rounded-xl bg-slate-50 p-4"><span className="text-xs text-slate-400">负责人</span><div className="mt-1 font-semibold text-slate-900">{selectedTask.assignedTo || '待指定'}</div></div>
              <div className="rounded-xl bg-slate-50 p-4"><span className="text-xs text-slate-400">当前线索</span><div className="mt-1 font-semibold text-slate-900">{selectedTask.opportunityCount}</div></div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Button className="w-full" onClick={() => onToast('已导出当前任务的模拟同步记录', 'info')}>导出同步记录</Button>
          </div>
        </aside>
      </div>
    </div>
  }

  return <div className="space-y-5">
    {renderSubpageHeader('opportunities')}
    <OpportunitiesPage opportunities={opportunities} onOpportunitiesChange={onOpportunitiesChange} members={members} emailTemplates={emailTemplates} onEmailTemplatesChange={onEmailTemplatesChange} configSummary={{ sourceCount: connectedSources.length, companyName: configSummary.companyName }} onToast={onToast} onChangeTab={onChangeTab} onOpenSources={() => selectTaskPage('sources', selectedTask.id)} />
  </div>
}

function OpportunitiesPage({ opportunities, onOpportunitiesChange, members, emailTemplates, onEmailTemplatesChange, configSummary, onToast, onChangeTab, onOpenSources }: { opportunities: Opportunity[]; onOpportunitiesChange: (opportunities: Opportunity[]) => void; members: TeamMember[]; emailTemplates: EmailTemplate[]; onEmailTemplatesChange: (templates: EmailTemplate[]) => void; configSummary: { sourceCount: number; companyName: string }; onToast: (text: string, type?: ToastType) => void; onChangeTab: (tab: WorkbenchTab) => void; onOpenSources: () => void }) {
  const assignableMembers = getAssignableMembers(members)
  const ownerMap = useMemo(() => new Map(members.map(member => [member.id, member])), [members])
  const [filters, setFilters] = useState<OpportunityFilters>(() => defaultOpportunityFilters())
  const [savedPresets, setSavedPresets] = useState<SavedFilterPreset[]>([])
  const [presetName, setPresetName] = useState('')
  const [showSavePreset, setShowSavePreset] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [detailId, setDetailId] = useState<string | null>(null)
  const [assignIds, setAssignIds] = useState<string[]>([])
  const [assignOwnerId, setAssignOwnerId] = useState('')
  const [emailTargetIds, setEmailTargetIds] = useState<string[]>([])
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null)
  const [showTemplateEditor, setShowTemplateEditor] = useState(false)
  const [templateDraft, setTemplateDraft] = useState<EmailTemplate | null>(null)
  const [showTemplatePreview, setShowTemplatePreview] = useState(false)
  const [sendConfirmMode, setSendConfirmMode] = useState<'send' | 'draft' | 'schedule' | null>(null)

  const filteredOpportunities = useMemo(() => applyOpportunityFilters(opportunities, filters), [filters, opportunities])
  const stats = useMemo(() => buildOpportunityStats(opportunities), [opportunities])
  const sources = ['全部', ...Array.from(new Set(opportunities.map(item => item.source)))]
  const locations = ['全部', ...Array.from(new Set(opportunities.map(item => item.location)))]
  const industries = ['全部', ...Array.from(new Set(opportunities.map(item => item.industry)))]
  const selectedOpportunities = emailTargetIds.map(id => opportunities.find(item => item.id === id)).filter(Boolean) as Opportunity[]
  const primaryOpportunity = selectedOpportunities[0]

  const openEmailModal = (targetIds: string[]) => {
    if (!assignableMembers.length) {
      onToast('暂无可分配销售人员，请先前往人员管理页面添加人员。', 'error')
      onChangeTab('company')
      return
    }
    const target = opportunities.find(item => item.id === targetIds[0])
    if (!target) return
    const sender = ownerMap.get(target.assignedTo ?? '') ?? assignableMembers[0]
    const defaultTemplate = emailTemplates.find(template => template.isDefault) ?? emailTemplates[0]
    if (!defaultTemplate || !sender) return
    const draft = buildDefaultEmailDraft({
      opportunity: target,
      template: defaultTemplate,
      sender,
      companyName: configSummary.companyName,
      companyCapability: companyCapabilityText,
    })
    if (targetIds.length > 1) {
      draft.subject = `【批量项目跟进】${target.name} 等 ${targetIds.length} 个项目`
      draft.to = Array.from(new Set(targetIds.map(id => opportunities.find(item => item.id === id)?.buyerEmail).filter(Boolean) as string[]))
      draft.body = `本次将批量发送 ${targetIds.length} 个项目的邮件触达。\n\n${draft.body}`
    }
    setEmailTargetIds(targetIds)
    setEmailDraft(draft)
    setShowTemplatePreview(false)
  }

  const applyTemplate = (templateId: string) => {
    if (!emailDraft || !primaryOpportunity) return
    const template = emailTemplates.find(item => item.id === templateId)
    const sender = ownerMap.get(emailDraft.senderId) ?? assignableMembers[0]
    if (!template || !sender) return
    const next = buildDefaultEmailDraft({
      opportunity: primaryOpportunity,
      template,
      sender,
      companyName: configSummary.companyName,
      companyCapability: companyCapabilityText,
    })
    setEmailDraft({ ...emailDraft, templateId, subject: next.subject, body: next.body })
  }

  const exportList = () => {
    const rows = [['项目名称', '招标单位', '数据来源', '项目所在地', '项目预算', '截止时间', '投标契合度', '商机等级', '当前负责人', '项目状态', '邮件状态']]
    filteredOpportunities.forEach(item => rows.push([item.name, item.buyer, item.source, item.location, item.budget, item.deadline, String(item.fitScore), item.grade, ownerMap.get(item.assignedTo ?? '')?.name ?? '未分配', item.status, item.emailStatus]))
    downloadCsv('商机列表.csv', rows)
    onToast('已导出当前筛选结果')
  }

  const savePreset = () => {
    if (!presetName.trim()) {
      onToast('请填写筛选方案名称', 'error')
      return
    }
    setSavedPresets([{ id: `preset-${Date.now()}`, name: presetName.trim(), filters: JSON.parse(JSON.stringify(filters)) as OpportunityFilters }, ...savedPresets])
    setShowSavePreset(false)
    setPresetName('')
    onToast('筛选条件已保存')
  }

  const applyStatFilter = (mode: 'all' | 'A' | 'B' | 'C' | 'today' | 'pending' | 'sent' | 'closing-soon') => {
    const next = defaultOpportunityFilters()
    if (mode === 'A' || mode === 'B' || mode === 'C') next.grades = [mode]
    if (mode === 'today') next.datePreset = 'today'
    if (mode === 'pending') next.statuses = ['待跟进', '分析中']
    if (mode === 'sent') next.emailStatuses = ['已发送']
    if (mode === 'closing-soon') next.datePreset = 'closing-soon'
    setFilters(next)
  }

  const toggleSelected = (id: string) => setSelectedIds(selectedIds.includes(id) ? selectedIds.filter(item => item !== id) : [...selectedIds, id])
  const toggleAttachment = (attachmentId: string) => {
    if (!emailDraft) return
    const available = [...demoAttachmentLibrary, ...(primaryOpportunity?.attachments ?? []), ...emailDraft.attachments].reduce<Opportunity['attachments']>((list, item) => list.some(existing => existing.id === item.id) ? list : [...list, item], [])
    const target = available.find(item => item.id === attachmentId)
    if (!target) return
    setEmailDraft(emailDraft.attachments.some(item => item.id === attachmentId) ? { ...emailDraft, attachments: emailDraft.attachments.filter(item => item.id !== attachmentId) } : { ...emailDraft, attachments: [...emailDraft.attachments, target] })
  }

  const saveAssignment = () => {
    if (!assignIds.length || !assignOwnerId) return
    onOpportunitiesChange(opportunities.map(item => assignIds.includes(item.id) ? { ...item, assignedTo: assignOwnerId } : item))
    setAssignIds([])
    setAssignOwnerId('')
    onToast(`已为 ${assignIds.length} 个商机分配负责人`)
  }

  const applyEmailResult = () => {
    if (!sendConfirmMode || !emailTargetIds.length) return
    const now = new Date().toLocaleString('zh-CN')
    onOpportunitiesChange(opportunities.map(item => emailTargetIds.includes(item.id) ? {
      ...item,
      emailStatus: sendConfirmMode === 'send' ? '已发送' : '草稿',
      sentAt: sendConfirmMode === 'send' ? now : item.sentAt,
    } : item))
    onToast(sendConfirmMode === 'send' ? '邮件发送成功' : sendConfirmMode === 'schedule' ? '邮件已保存并设置为定时发送' : '邮件已保存为草稿')
    setSendConfirmMode(null)
    setEmailTargetIds([])
    setEmailDraft(null)
  }

  const checks = emailDraft && primaryOpportunity ? buildEmailChecks(emailDraft, primaryOpportunity) : []

  return <div className="space-y-5">
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4"><div><h1 className="text-2xl font-bold text-slate-900">商机列表与邮件触达</h1><p className="mt-2 text-sm leading-6 text-slate-500">展示采集到的商机，支持筛选、查看分析结果、分配销售人员、配置模板、发送邮件及携带附件。</p></div><div className="flex gap-2"><Button variant="secondary" onClick={() => setFilters(defaultOpportunityFilters())}>重置筛选</Button><Button onClick={() => openEmailModal(selectedIds)}>批量发送邮件</Button></div></div>
      <div className="mt-5 grid grid-cols-4 gap-5">{[
        ['商机总数', String(stats.total), 'all'],
        ['A 级商机', String(stats.byGrade.A), 'A'],
        ['B 级商机', String(stats.byGrade.B), 'B'],
        ['C 级商机', String(stats.byGrade.C), 'C'],
        ['今日新增商机', String(stats.todayNew), 'today'],
        ['待跟进商机', String(stats.pendingFollowUp), 'pending'],
        ['已发送邮件', String(stats.sentCount), 'sent'],
        ['即将截止项目', String(stats.closingSoon), 'closing-soon'],
      ].map(([label, value, mode]) => <button key={label} type="button" onClick={() => applyStatFilter(mode as Parameters<typeof applyStatFilter>[0])} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"><span className="text-sm text-slate-500">{label}</span><b className="mt-2 block text-3xl text-slate-900">{value}</b></button>)}</div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid grid-cols-[1.3fr_.8fr_.8fr_.8fr] gap-5">
        <input value={filters.search} onChange={event => setFilters({ ...filters, search: event.target.value })} placeholder="搜索项目名称 / 招标单位 / 地区" className={textInputClass()} />
        <select value={filters.source} onChange={event => setFilters({ ...filters, source: event.target.value })} className={textInputClass()}>{sources.map(option => <option key={option} value={option}>{option}</option>)}</select>
        <select value={filters.location} onChange={event => setFilters({ ...filters, location: event.target.value })} className={textInputClass()}>{locations.map(option => <option key={option} value={option}>{option}</option>)}</select>
        <select value={filters.industry} onChange={event => setFilters({ ...filters, industry: event.target.value })} className={textInputClass()}>{industries.map(option => <option key={option} value={option}>{option}</option>)}</select>
      </div>
      <div className="mt-5 grid grid-cols-[.8fr_.8fr_.8fr_.8fr_1fr] gap-5">
        <select value={filters.assigned} onChange={event => setFilters({ ...filters, assigned: event.target.value as OpportunityFilters['assigned'] })} className={textInputClass()}><option>全部</option><option>已分配</option><option>未分配</option></select>
        <select value={filters.ownerId} onChange={event => setFilters({ ...filters, ownerId: event.target.value })} className={textInputClass()}><option value="all">全部负责人</option>{assignableMembers.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select>
        <select value={filters.datePreset} onChange={event => setFilters({ ...filters, datePreset: event.target.value as OpportunityFilters['datePreset'] })} className={textInputClass()}><option value="all">全部时间</option><option value="today">今日发布</option><option value="closing-soon">即将截止</option></select>
        <div className="rounded-lg border border-slate-300 px-3 py-2"><div className="flex items-center justify-between text-xs text-slate-400"><span>契合度</span><span>{filters.fitScoreMin}-{filters.fitScoreMax}</span></div><div className="mt-2 flex gap-2"><input type="number" min="0" max="100" value={filters.fitScoreMin} onChange={event => setFilters({ ...filters, fitScoreMin: Number(event.target.value || 0) })} className="w-full rounded border border-slate-200 px-2 py-1 text-sm" /><input type="number" min="0" max="100" value={filters.fitScoreMax} onChange={event => setFilters({ ...filters, fitScoreMax: Number(event.target.value || 100) })} className="w-full rounded border border-slate-200 px-2 py-1 text-sm" /></div></div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setShowSavePreset(true)}>保存筛选</Button><Button variant="secondary" onClick={exportList}>导出列表</Button><Button variant="ghost" onClick={() => onToast('已触发本地模拟采集', 'info')}>重新执行采集</Button></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{opportunityGradeOptions.map(grade => <button key={grade} type="button" onClick={() => setFilters({ ...filters, grades: filters.grades.includes(grade) ? filters.grades.filter(item => item !== grade) : [...filters.grades, grade] })} className={cx('rounded-full border px-3 py-1.5 text-sm transition', filters.grades.includes(grade) ? grade === 'A' ? 'border-emerald-600 bg-emerald-600 text-white' : grade === 'B' ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-500 bg-slate-500 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50')}>{grade} 级</button>)}{opportunityStatusOptions.map(status => <button key={status} type="button" onClick={() => setFilters({ ...filters, statuses: filters.statuses.includes(status) ? filters.statuses.filter(item => item !== status) : [...filters.statuses, status] })} className={cx('rounded-full border px-3 py-1.5 text-sm transition', filters.statuses.includes(status) ? 'border-[#0d3b87] bg-[#0d3b87] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50')}>{status}</button>)}</div>
      {savedPresets.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{savedPresets.map(preset => <button key={preset.id} type="button" onClick={() => setFilters(JSON.parse(JSON.stringify(preset.filters)) as OpportunityFilters)} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-600 hover:border-blue-300 hover:bg-blue-50">{preset.name}</button>)}</div>}
    </div>
    {configSummary.sourceCount === 0 ? <EmptyState title="当前数据源尚未完成授权，无法执行正式采集。" description="请先完成数据源授权，再进入商机筛选与邮件触达流程。" primary={<Button onClick={onOpenSources}>去授权</Button>} secondary={<Button variant="secondary" onClick={() => onToast('授权说明已展开', 'info')}>查看授权说明</Button>} /> : !filteredOpportunities.length ? <EmptyState title="暂未发现符合条件的商机" description="可以调整筛选规则、检查数据源授权，或重新执行一次模拟采集。" primary={<Button onClick={() => setFilters(defaultOpportunityFilters())}>调整筛选规则</Button>} secondary={<Button variant="secondary" onClick={onOpenSources}>检查数据源授权</Button>} /> : <>
      {selectedIds.length > 0 && <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"><div className="flex items-center justify-between"><span>已选择 {selectedIds.length} 个商机，可执行批量分配、批量发送邮件和重点关注。</span><div className="flex gap-2"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => { setAssignIds(selectedIds); setAssignOwnerId(assignableMembers[0]?.id ?? '') }}>批量分配负责人</Button><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openEmailModal(selectedIds)}>批量发送邮件</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => { onOpportunitiesChange(opportunities.map(item => selectedIds.includes(item.id) ? { ...item, isKey: true } : item)); onToast('已加入重点关注') }}>加入重点关注</Button></div></div></div>}
      <div className="overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm pb-2" style={{ scrollbarGutter: 'stable both-edges' }}>
        <table className="min-w-[1680px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500"><tr><th className="px-4 py-3"><input type="checkbox" checked={filteredOpportunities.length > 0 && selectedIds.length === filteredOpportunities.length} onChange={event => setSelectedIds(event.target.checked ? filteredOpportunities.map(item => item.id) : [])} /></th><th className="min-w-[260px] py-3">项目名称</th><th className="min-w-[180px] py-3">招标单位</th><th className="min-w-[130px] py-3">数据来源</th><th className="min-w-[110px] py-3">项目所在地</th><th className="min-w-[120px] py-3">项目预算</th><th className="min-w-[120px] py-3">截止时间</th><th className="min-w-[110px] py-3">投标契合度</th><th className="min-w-[110px] py-3">商机等级</th><th className="min-w-[120px] py-3">当前负责人</th><th className="min-w-[120px] py-3">项目状态</th><th className="min-w-[120px] py-3">邮件状态</th><th className="min-w-[320px] pr-4 py-3">操作</th></tr></thead>
          <tbody>{filteredOpportunities.map(item => {
            const owner = item.assignedTo ? ownerMap.get(item.assignedTo) : null
            const deadlineSoon = new Date(`${item.deadline}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0) <= 7 * 24 * 60 * 60 * 1000
            return <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-4 align-top"><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} /></td>
              <td className="py-4 align-top"><button type="button" onClick={() => setDetailId(item.id)} className="block max-w-[240px] truncate font-semibold text-[#0d3b87]">{item.name}</button></td>
              <td className="py-4 align-top">{item.buyer}</td>
              <td className="py-4 align-top whitespace-nowrap">{item.source}</td>
              <td className="py-4 align-top whitespace-nowrap">{item.location}</td>
              <td className="py-4 align-top whitespace-nowrap">{item.budget || '待确认'}</td>
              <td className={cx('py-4 align-top whitespace-nowrap', deadlineSoon && 'font-semibold text-red-600')}>{item.deadline}</td>
              <td className="py-4 align-top whitespace-nowrap">{item.fitScore}</td>
              <td className="py-4 align-top whitespace-nowrap"><Badge tone={renderGradeTone(item.grade)}>{item.grade} 级</Badge></td>
              <td className="py-4 align-top whitespace-nowrap">{owner?.name ?? '未分配'}</td>
              <td className="py-4 align-top whitespace-nowrap"><Badge tone={item.status === '已关闭' ? 'slate' : item.status === '已报名' ? 'green' : item.status === '已联系' ? 'blue' : item.status === '分析中' ? 'amber' : 'purple'}>{item.status}</Badge></td>
              <td className="py-4 align-top whitespace-nowrap"><Badge tone={item.emailStatus === '已发送' ? 'green' : item.emailStatus === '草稿' ? 'amber' : item.emailStatus === '发送失败' ? 'red' : 'slate'}>{item.emailStatus}</Badge></td>
              <td className="pr-4 py-4 align-top"><div className="flex flex-nowrap gap-2 whitespace-nowrap"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => setDetailId(item.id)}>查看</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => { setAssignIds([item.id]); setAssignOwnerId(owner?.id ?? assignableMembers[0]?.id ?? '') }}>分配</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => openEmailModal([item.id])}>{item.emailStatus === '发送失败' ? '重新发送' : '发邮件'}</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => { onOpportunitiesChange(opportunities.map(opportunity => opportunity.id === item.id ? { ...opportunity, isKey: !opportunity.isKey } : opportunity)); onToast(item.isKey ? '已取消重点关注' : '已加入重点关注') }}>{item.isKey ? '取消关注' : '加入重点关注'}</Button></div></td>
            </tr>
          })}</tbody>
        </table>
      </div>
    </>}
    {detailId && <OpportunityDrawer opportunity={opportunities.find(item => item.id === detailId)!} owner={ownerMap.get(opportunities.find(item => item.id === detailId)?.assignedTo ?? '') ?? null} onClose={() => setDetailId(null)} onSendMail={() => openEmailModal([detailId])} onAssign={() => { setAssignIds([detailId]); setAssignOwnerId(ownerMap.get(opportunities.find(item => item.id === detailId)?.assignedTo ?? '')?.id ?? assignableMembers[0]?.id ?? '') }} />}
    {assignIds.length > 0 && <Modal title="分配负责人" onClose={() => { setAssignIds([]); setAssignOwnerId('') }}><div className="space-y-4 p-6">{assignableMembers.length ? <><div><FieldLabel label="负责人" required /><select value={assignOwnerId} onChange={event => setAssignOwnerId(event.target.value)} className={textInputClass()}>{assignableMembers.map(member => <option key={member.id} value={member.id}>{member.name} · {member.position}</option>)}</select></div><div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">将更新 {assignIds.length} 个商机的当前负责人。负责人来源于人员管理页面中的在职销售与售前人员。</div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => { setAssignIds([]); setAssignOwnerId('') }}>取消</Button><Button onClick={saveAssignment}>确认分配</Button></div></> : <EmptyState title="暂无可分配销售人员，请先前往人员管理页面添加人员。" description="销售人员列表来自“公司档案”页。添加后即可回到当前页面继续分配。" primary={<Button onClick={() => onChangeTab('company')}>前往人员管理</Button>} />}</div></Modal>}
    {showSavePreset && <Modal title="保存筛选条件" onClose={() => setShowSavePreset(false)}><div className="space-y-4 p-6"><div><FieldLabel label="方案名称" required /><input value={presetName} onChange={event => setPresetName(event.target.value)} className={textInputClass()} placeholder="例如：华东 A 级未发送" /></div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowSavePreset(false)}>取消</Button><Button onClick={savePreset}>保存</Button></div></div></Modal>}
    {emailDraft && primaryOpportunity && <Modal title={emailTargetIds.length > 1 ? '批量发送邮件' : '发送项目邮件'} onClose={() => { setEmailDraft(null); setEmailTargetIds([]); setShowTemplatePreview(false) }} width="max-w-5xl"><div className="grid grid-cols-[1.15fr_.85fr] gap-0"><div className="space-y-5 border-r border-slate-200 p-6"><div><div className="flex items-center justify-between"><FieldLabel label="邮件模板" required /><div className="flex gap-2"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => { setTemplateDraft({ id: `tpl-${Date.now()}`, name: '', subject: '', body: '', isDefault: false }); setShowTemplateEditor(true) }}>新建模板</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => { const target = emailTemplates.find(item => item.id === emailDraft.templateId); if (!target) return; setTemplateDraft({ ...target }); setShowTemplateEditor(true) }}>编辑模板</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => { onEmailTemplatesChange(emailTemplates.map(item => ({ ...item, isDefault: item.id === emailDraft.templateId }))); onToast('已设为默认模板') }}>设为默认</Button><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => setShowTemplatePreview(!showTemplatePreview)}>预览模板</Button></div></div><select value={emailDraft.templateId} onChange={event => applyTemplate(event.target.value)} className={textInputClass()}>{emailTemplates.map(template => <option key={template.id} value={template.id}>{template.name}{template.isDefault ? '（默认）' : ''}</option>)}</select></div><div><FieldLabel label="邮件主题" required /><input value={emailDraft.subject} onChange={event => setEmailDraft({ ...emailDraft, subject: event.target.value })} className={textInputClass()} /></div><div><FieldLabel label="邮件正文" required /><textarea value={emailDraft.body} onChange={event => setEmailDraft({ ...emailDraft, body: event.target.value })} className="min-h-[240px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" /></div><div className="grid grid-cols-2 gap-4"><div><FieldLabel label="收件人" required /><input value={emailDraft.to.join('、')} onChange={event => setEmailDraft({ ...emailDraft, to: event.target.value.split(/[、,，]/).map(item => item.trim()).filter(Boolean) })} className={textInputClass()} /></div><div><FieldLabel label="发送销售人员" required /><select value={emailDraft.senderId} onChange={event => setEmailDraft({ ...emailDraft, senderId: event.target.value })} className={textInputClass()}>{assignableMembers.map(member => <option key={member.id} value={member.id}>{member.name} · {member.position}</option>)}</select></div><div><FieldLabel label="抄送人" /><input value={emailDraft.cc.join('、')} onChange={event => setEmailDraft({ ...emailDraft, cc: event.target.value.split(/[、,，]/).map(item => item.trim()).filter(Boolean) })} className={textInputClass()} placeholder="可填写多个邮箱" /></div><div><FieldLabel label="密送人" /><input value={emailDraft.bcc.join('、')} onChange={event => setEmailDraft({ ...emailDraft, bcc: event.target.value.split(/[、,，]/).map(item => item.trim()).filter(Boolean) })} className={textInputClass()} placeholder="可填写多个邮箱" /></div></div><div><div className="flex items-center justify-between"><FieldLabel label="附件选择" /><label className="cursor-pointer text-sm font-semibold text-[#0d3b87]">上传自定义附件<input type="file" className="hidden" multiple onChange={event => { const files = Array.from(event.target.files ?? []).map((file, index) => ({ id: `custom-${Date.now()}-${index}`, name: file.name, type: file.name.split('.').pop()?.toUpperCase() || 'FILE', size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, source: '自定义上传' })); setEmailDraft({ ...emailDraft, attachments: [...emailDraft.attachments, ...files] }) }} /></label></div><div className="mt-3 grid grid-cols-2 gap-3">{[...demoAttachmentLibrary, ...primaryOpportunity.attachments].map(attachment => <label key={attachment.id} className={cx('rounded-xl border p-3 text-sm', emailDraft.attachments.some(item => item.id === attachment.id) ? 'border-blue-300 bg-blue-50' : 'border-slate-200')}><div className="flex items-start gap-2"><input type="checkbox" checked={emailDraft.attachments.some(item => item.id === attachment.id)} onChange={() => toggleAttachment(attachment.id)} className="mt-1" /><div><b className="text-slate-800">{attachment.name}</b><p className="mt-1 text-xs text-slate-500">{attachment.type} · {attachment.size} · {attachment.source}</p></div></div></label>)}</div></div></div><div className="space-y-5 p-6"><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h4 className="font-bold text-slate-900">发送前检查</h4><div className="mt-3 space-y-2">{checks.map(item => <div key={item.label} className={cx('flex items-center justify-between rounded-lg px-3 py-2 text-sm', item.passed ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}><span>{item.label}</span><span>{item.passed ? '✓' : '✕'}</span></div>)}</div></div><div className="rounded-2xl border border-slate-200 p-4"><h4 className="font-bold text-slate-900">当前商机</h4><p className="mt-2 text-sm leading-6 text-slate-600">{primaryOpportunity.name}</p><div className="mt-3 flex items-center gap-2"><Badge tone={renderGradeTone(primaryOpportunity.grade)}>{primaryOpportunity.grade} 级</Badge><Badge tone="blue">契合度 {primaryOpportunity.analysis.totalScore} 分</Badge></div><p className="mt-3 text-xs leading-6 text-slate-500">{primaryOpportunity.analysis.recommendedAction}</p></div>{showTemplatePreview && <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><h4 className="font-bold text-slate-900">模板预览</h4><pre className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-700">{emailDraft.body}</pre></div>}<div className="rounded-2xl border border-slate-200 p-4"><h4 className="font-bold text-slate-900">发送动作</h4><div className="mt-3 space-y-3"><Button className="w-full" variant="secondary" onClick={() => setSendConfirmMode('draft')}>保存为草稿</Button><div className="space-y-2"><input type="datetime-local" value={emailDraft.scheduleAt ?? ''} onChange={event => setEmailDraft({ ...emailDraft, scheduleAt: event.target.value })} className={textInputClass()} /><Button className="w-full" variant="secondary" onClick={() => setSendConfirmMode('schedule')}>定时发送</Button></div><Button className="w-full" onClick={() => setSendConfirmMode('send')}>发送邮件</Button></div></div></div></div></Modal>}
    {showTemplateEditor && templateDraft && <Modal title={emailTemplates.some(item => item.id === templateDraft.id) ? '编辑模板' : '新建模板'} onClose={() => setShowTemplateEditor(false)} width="max-w-3xl"><div className="space-y-4 p-6"><div><FieldLabel label="模板名称" required /><input value={templateDraft.name} onChange={event => setTemplateDraft({ ...templateDraft, name: event.target.value })} className={textInputClass()} /></div><div><FieldLabel label="邮件主题" required /><input value={templateDraft.subject} onChange={event => setTemplateDraft({ ...templateDraft, subject: event.target.value })} className={textInputClass()} /></div><div><FieldLabel label="邮件正文" required /><textarea value={templateDraft.body} onChange={event => setTemplateDraft({ ...templateDraft, body: event.target.value })} className="min-h-[220px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" /></div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowTemplateEditor(false)}>取消</Button><Button variant="ghost" onClick={() => { if (emailTemplates.some(item => item.id === templateDraft.id)) { onEmailTemplatesChange(emailTemplates.filter(item => item.id !== templateDraft.id)); setShowTemplateEditor(false); onToast('模板已删除') } }}>删除模板</Button><Button onClick={() => { const exists = emailTemplates.some(item => item.id === templateDraft.id); onEmailTemplatesChange(exists ? emailTemplates.map(item => item.id === templateDraft.id ? templateDraft : item) : [templateDraft, ...emailTemplates]); setShowTemplateEditor(false); onToast(exists ? '模板已更新' : '模板已新增') }}>保存模板</Button></div></div></Modal>}
    {sendConfirmMode && emailDraft && <Modal title="确认发送" onClose={() => setSendConfirmMode(null)}><div className="space-y-4 p-6"><p className="text-sm leading-6 text-slate-600">确认以【{ownerMap.get(emailDraft.senderId)?.name ?? '当前销售人员'}】身份向【{emailDraft.to.join('、') || '未填写收件人'}】发送项目邮件吗？</p><div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">{sendConfirmMode === 'send' ? '发送成功后，列表中的邮件状态与发送时间会同步更新。' : sendConfirmMode === 'schedule' ? 'Demo 中会模拟为“已保存为草稿并设置定时发送”。' : 'Demo 中会仅更新为草稿状态，不触发真实发送。'}</div><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setSendConfirmMode(null)}>取消</Button><Button onClick={applyEmailResult}>{sendConfirmMode === 'send' ? '确认发送' : sendConfirmMode === 'schedule' ? '确认定时发送' : '确认保存草稿'}</Button></div></div></Modal>}
  </div>
}

function OpportunityDrawer({ opportunity, owner, onClose, onSendMail, onAssign }: { opportunity: Opportunity; owner: TeamMember | null; onClose: () => void; onSendMail: () => void; onAssign: () => void }) {
  return <div className="fixed inset-y-0 right-0 z-40 w-[560px] border-l border-slate-200 bg-white shadow-2xl"><div className="flex h-full flex-col"><div className="flex items-start justify-between border-b border-slate-200 px-6 py-5"><div><div className="flex items-center gap-2"><Badge tone={renderGradeTone(opportunity.grade)}>{opportunity.grade} 级</Badge><Badge tone="blue">投标契合度 {opportunity.analysis.totalScore}</Badge></div><h3 className="mt-3 text-xl font-bold text-slate-900">{opportunity.name}</h3><p className="mt-2 text-sm text-slate-500">{opportunity.buyer} · {opportunity.location} · {opportunity.projectNo}</p></div><button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button></div><div className="flex-1 space-y-5 overflow-y-auto px-6 py-5"><section className="rounded-2xl border border-slate-200 p-5"><h4 className="font-bold text-slate-900">基础信息</h4><div className="mt-4 grid grid-cols-2 gap-4 text-sm leading-6 text-slate-600"><div><span className="text-slate-400">招标单位</span><div className="font-semibold text-slate-800">{opportunity.buyer}</div></div><div><span className="text-slate-400">项目预算</span><div className="font-semibold text-slate-800">{opportunity.budget || '待确认'}</div></div><div><span className="text-slate-400">发布时间</span><div>{opportunity.publishDate}</div></div><div><span className="text-slate-400">截止时间</span><div>{opportunity.deadline}</div></div><div><span className="text-slate-400">项目地点</span><div>{opportunity.location}</div></div><div><span className="text-slate-400">数据来源</span><div>{opportunity.source}</div></div><div className="col-span-2"><span className="text-slate-400">原始公告链接</span><div className="truncate font-semibold text-[#0d3b87]">{opportunity.originalLink}</div></div><div className="col-span-2"><span className="text-slate-400">附件文件</span><div className="mt-2 flex flex-wrap gap-2">{opportunity.attachments.map(item => <Badge key={item.id} tone="slate">{item.name}</Badge>)}</div></div></div></section><section className="rounded-2xl border border-slate-200 p-5"><h4 className="font-bold text-slate-900">项目内容与要求</h4><div className="mt-4 space-y-3 text-sm leading-7 text-slate-600"><div><b className="text-slate-800">项目内容</b><p>{opportunity.content}</p></div><div><b className="text-slate-800">招标需求摘要</b><p>{opportunity.summary}</p></div><div><b className="text-slate-800">技术要求</b><p>{opportunity.techRequirements}</p></div><div><b className="text-slate-800">服务范围</b><p>{opportunity.serviceScope}</p></div><div><b className="text-slate-800">资格要求</b><p>{opportunity.qualificationRequirements}</p></div><div><b className="text-slate-800">关键时间节点</b><ul className="mt-2 list-disc space-y-1 pl-5">{opportunity.milestones.map(item => <li key={item}>{item}</li>)}</ul></div></div></section><section className="rounded-2xl border border-slate-200 p-5"><h4 className="font-bold text-slate-900">Agent 分析结果</h4><div className="mt-4 grid grid-cols-2 gap-3">{opportunity.analysis.dimensions.map(item => <div key={item.name} className="rounded-xl border border-slate-200 p-3"><span className="text-xs text-slate-400">{item.name}</span><b className="mt-2 block text-lg text-[#0d3b87]">{item.score}</b></div>)}</div><div className="mt-4 space-y-3 text-sm leading-7 text-slate-600"><div><b className="text-slate-800">匹配原因</b><p>{opportunity.analysis.matchReasons.join('；')}</p></div><div><b className="text-slate-800">不匹配原因</b><p>{opportunity.analysis.mismatchReasons.join('；') || '暂无明显不匹配项'}</p></div><div><b className="text-slate-800">资质缺口</b><p>{opportunity.analysis.qualificationGaps.join('；') || '暂无'}</p></div><div><b className="text-slate-800">风险提示</b><p>{opportunity.analysis.riskWarnings.join('；') || '暂无'}</p></div><div><b className="text-slate-800">推荐行动</b><p>{opportunity.analysis.recommendedAction}</p></div><div><b className="text-slate-800">推荐负责人</b><p>{owner?.name ?? '待分配'}</p></div><div><b className="text-slate-800">建议投标</b><p>{opportunity.analysis.shouldBid ? '建议跟进与报名' : '建议暂不投入主要资源'}</p></div><div><b className="text-slate-800">商机等级解释</b><p>{opportunity.analysis.gradeExplanation}</p></div></div></section></div><div className="border-t border-slate-200 px-6 py-4"><div className="flex items-center justify-between"><div><div className="text-xs text-slate-400">当前负责人</div><div className="text-sm font-semibold text-slate-800">{owner?.name ?? '未分配'}</div></div><div className="flex gap-2"><Button variant="secondary" onClick={onAssign}>分配负责人</Button><Button onClick={onSendMail}>生成邮件</Button></div></div></div></div></div>
}

function renderAgentStatusTone(status: AgentDefinition['status']) {
  return status === '运行中' ? 'green' : status === '待发布' ? 'amber' : status === '草稿' ? 'purple' : 'slate'
}

function renderAgentAvatarClass(status: AgentDefinition['status']) {
  return status === '运行中'
    ? 'bg-[#0d3b87] text-white shadow-sm'
    : status === '待发布'
      ? 'bg-amber-100 text-amber-700'
      : status === '草稿'
        ? 'bg-violet-100 text-violet-700'
        : 'bg-slate-200 text-slate-600'
}

function renderAgentRuntimeText(status: AgentDefinition['status']) {
  return status === '运行中' ? '当前运行中' : status === '待发布' ? '等待发布' : status === '草稿' ? '草稿未运行' : '已停用'
}

function renderAgentRuntimeDotClass(status: AgentDefinition['status']) {
  return status === '运行中' ? 'bg-emerald-500' : status === '待发布' ? 'bg-amber-500' : status === '草稿' ? 'bg-violet-500' : 'bg-slate-400'
}

function createAgentDebugIntro(agent: AgentDefinition, modelName?: string | null, workflowName?: string | null) {
  return `你好，我是 ${agent.name}。当前角色是 ${agent.roleLabel || '智能体角色'}，默认使用 ${modelName || '未设置模型'}，按 ${workflowName || '未设置 Workflow'} 处理你的测试消息。`
}

function buildAgentDebugReply({
  agent,
  message,
  modelName,
  workflowName,
  knowledgeNames,
  mcpNames,
  skillNames,
  sendMode,
}: {
  agent: AgentDefinition
  message: string
  modelName?: string | null
  workflowName?: string | null
  knowledgeNames: string[]
  mcpNames: string[]
  skillNames: string[]
  sendMode: 'debug' | 'message'
}) {
  const memoryMode = agent.memoryMode || '会话记忆'
  const knowledgeText = knowledgeNames.length ? knowledgeNames.join('、') : '当前未绑定知识库'
  const mcpText = mcpNames.length ? mcpNames.join('、') : '当前未绑定 MCP'
  const skillText = skillNames.length ? skillNames.join('、') : '当前未绑定 Skill'

  if (sendMode === 'message') {
    return `已执行消息发送测试。${agent.name} 会基于 ${workflowName || '当前默认工作流'} 组织消息内容，优先调用 ${mcpText}，并结合 ${knowledgeText} 生成触达说明。记忆策略为 ${memoryMode}，会保留这次测试的发送记录。`
  }

  return `已收到测试消息：“${message}”。我会以 ${agent.roleLabel || '智能体角色'} 身份，使用 ${modelName || '未设置模型'} 按 ${workflowName || '默认工作流'} 处理。当前可用知识上下文：${knowledgeText}；可调用工具：${mcpText}；核心能力：${skillText}；记忆模式：${memoryMode}。`
}

function renderLatencyTone(latency: AgentModelProfile['latency']) {
  return latency === '低' ? 'green' : latency === '中' ? 'blue' : 'amber'
}

function renderModelAccessTone(status: AgentModelProfile['accessStatus']) {
  return status === '已接入' ? 'green' : status === '测试中' ? 'amber' : 'slate'
}

function resolveAgentPlanView(agent: AgentDefinition | null): AgentPlanView {
  if (!agent) return 'single'
  if (agent.compositionMode === '专家团') return 'council'
  if (agent.collaboratorIds.length > 0 || agent.compositionMode === '并行会诊' || agent.compositionMode === '审批闭环') return 'multi'
  return 'single'
}

function AgentManagementPage({
  agents,
  onAgentsChange,
  resources,
  workflows,
  mcps,
  models,
  onModelsChange,
  skills,
  experts,
  squads,
  onToast,
}: {
  agents: AgentDefinition[]
  onAgentsChange: (agents: AgentDefinition[]) => void
  resources: AgentResource[]
  workflows: AgentWorkflow[]
  mcps: AgentMcpServer[]
  models: AgentModelProfile[]
  onModelsChange: (models: AgentModelProfile[]) => void
  skills: AgentSkill[]
  experts: AgentExpert[]
  squads: AgentSquad[]
  onToast: (text: string, type?: ToastType) => void
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'全部' | AgentDefinition['status']>('全部')
  const [pageView, setPageView] = useState<AgentPageView>('list')
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(agents[0]?.id ?? null)
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null)
  const [deleteAgentId, setDeleteAgentId] = useState<string | null>(null)
  const [showAgentModal, setShowAgentModal] = useState(false)
  const [planView, setPlanView] = useState<AgentPlanView>(resolveAgentPlanView(agents[0] ?? null))
  const [leaderboardMetric, setLeaderboardMetric] = useState<'dailyRuns' | 'successRate'>('dailyRuns')
  const [detailSideTab, setDetailSideTab] = useState<'preview' | 'toolbox' | 'log'>('preview')
  const [testMessageDraft, setTestMessageDraft] = useState('')
  const [testMessages, setTestMessages] = useState<AgentDebugMessage[]>([])
  const [testRunLogs, setTestRunLogs] = useState<string[]>([])
  const [agentDraft, setAgentDraft] = useState<AgentDraft>(() => buildAgentDraft({
    modelId: models[0]?.id ?? '',
    workflowId: workflows[0]?.id ?? '',
    teamTemplateId: squads[0]?.id ?? '',
    temperature: models[0]?.defaultTemperature ?? 0.3,
    maxTokens: models[0]?.defaultMaxTokens ?? 4000,
  }))
  const [agentErrors, setAgentErrors] = useState<Partial<Record<'name' | 'objective' | 'modelId' | 'workflowId' | 'collaboratorIds', string>>>({})
  const [testReport, setTestReport] = useState<AgentTestReport | null>(null)
  const [monthlyBudget, setMonthlyBudget] = useState(300)
  const [selectedMcpId, setSelectedMcpId] = useState<string>(mcps[0]?.id ?? '')
  const [selectedSkillId, setSelectedSkillId] = useState<string>(skills[0]?.id ?? '')
  const [mcpRuntimeConfig, setMcpRuntimeConfig] = useState<Record<string, AgentMcpRuntimeConfig>>(() => Object.fromEntries(mcps.map(server => [server.id, createDefaultMcpRuntimeConfig(server)])))
  const [skillRuntimeConfig, setSkillRuntimeConfig] = useState<Record<string, AgentSkillRuntimeConfig>>(() => Object.fromEntries(skills.map(skill => [skill.id, createDefaultSkillRuntimeConfig(skill)])))

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase()
    return agents.filter(agent => {
      if (statusFilter !== '全部' && agent.status !== statusFilter) return false
      if (query && ![agent.name, agent.stage, agent.owner, agent.description].some(text => text.toLowerCase().includes(query))) return false
      return true
    })
  }, [agents, search, statusFilter])

  const selectedAgent = agents.find(agent => agent.id === selectedAgentId) ?? filteredAgents[0] ?? agents[0] ?? null
  const summary = useMemo(() => buildAgentStats(agents), [agents])
  const filteredSummary = useMemo(() => ({
    total: filteredAgents.length,
    running: filteredAgents.filter(agent => agent.status === '运行中').length,
    enabled: filteredAgents.filter(agent => agent.enabled).length,
  }), [filteredAgents])
  const modelNameById = useMemo<Record<string, string>>(() => Object.fromEntries(models.map(model => [model.id, model.name])), [models])
  const workflowNameById = useMemo<Record<string, string>>(() => Object.fromEntries(workflows.map(workflow => [workflow.id, workflow.name])), [workflows])
  const leaderboardAgents = useMemo(() => [...filteredAgents]
    .sort((left, right) => {
      if (leaderboardMetric === 'successRate') return right.successRate - left.successRate || right.dailyRuns - left.dailyRuns
      return right.dailyRuns - left.dailyRuns || right.successRate - left.successRate
    })
    .slice(0, 8), [filteredAgents, leaderboardMetric])
  const selectedModel = selectedAgent ? models.find(item => item.id === selectedAgent.modelId) ?? null : null
  const selectedWorkflow = selectedAgent ? workflows.find(item => item.id === selectedAgent.workflowId) ?? null : null
  const selectedRoleLabel = selectedAgent?.roleLabel ?? '智能体角色'
  const selectedSystemPrompt = selectedAgent?.systemPrompt ?? ''
  const selectedMemoryMode = selectedAgent?.memoryMode ?? '会话记忆'
  const selectedMemoryTopics = selectedAgent?.memoryTopics ?? []
  const selectedPricing = resolveModelPricing(selectedModel)
  const selectedCost = selectedAgent ? estimateAgentModelCost(selectedAgent, selectedPricing) : null
  const activePlanView = selectedAgent ? planView : 'single'
  const detailAgent = useMemo(() => {
    if (!selectedAgent) return null
    if (activePlanView === 'single') return { ...selectedAgent, collaboratorIds: [], compositionMode: '串行流' as const, teamTemplateId: '' }
    if (activePlanView === 'council') return { ...selectedAgent, collaboratorIds: [], compositionMode: '专家团' as const }
    return {
      ...selectedAgent,
      compositionMode: selectedAgent.compositionMode === '审批闭环' ? '审批闭环' as const : '并行会诊' as const,
    }
  }, [activePlanView, selectedAgent])
  const detailTeam = useMemo(() => detailAgent ? buildAgentTeam(detailAgent, agents, experts, squads) : null, [detailAgent, agents, experts, squads])
  const detailArchitecture = useMemo(() => detailAgent ? buildAgentArchitecture(detailAgent, agents, resources, mcps, experts, squads) : { nodes: [], edges: [] }, [detailAgent, agents, resources, mcps, experts, squads])

  const updateAgentById = (agentId: string, updater: (agent: AgentDefinition) => AgentDefinition, toastText?: string) => {
    onAgentsChange(agents.map(agent => agent.id === agentId ? updater(agent) : agent))
    if (toastText) onToast(toastText)
  }

  const updateSelectedAgent = (updater: (agent: AgentDefinition) => AgentDefinition, toastText?: string) => {
    if (!selectedAgent) return
    updateAgentById(selectedAgent.id, updater, toastText)
  }

  const updateModelById = (modelId: string, updater: (model: AgentModelProfile) => AgentModelProfile) => {
    onModelsChange(models.map(model => model.id === modelId ? updater(model) : model))
  }

  const toggleArrayValue = (values: string[], value: string) => (values.includes(value) ? values.filter(item => item !== value) : [...values, value])

  const openAgentDetail = (agentId: string) => {
    const target = agents.find(agent => agent.id === agentId) ?? null
    setSelectedAgentId(agentId)
    setPlanView(resolveAgentPlanView(target))
    setPageView('detail')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openAgentPage = (page: AgentPageView, agentId = selectedAgent?.id ?? agents[0]?.id ?? null) => {
    if (agentId) {
      const target = agents.find(agent => agent.id === agentId) ?? null
      setSelectedAgentId(agentId)
      if (target) setPlanView(resolveAgentPlanView(target))
    }
    setPageView(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openAgentModal = (agent?: AgentDefinition) => {
    setEditingAgentId(agent?.id ?? null)
    setAgentDraft(buildAgentDraft(agent ?? {
      modelId: models[0]?.id ?? '',
      workflowId: workflows[0]?.id ?? '',
      teamTemplateId: squads[0]?.id ?? '',
      temperature: models[0]?.defaultTemperature ?? 0.3,
      maxTokens: models[0]?.defaultMaxTokens ?? 4000,
    }))
    setAgentErrors({})
    setShowAgentModal(true)
  }

  const saveAgent = () => {
    const errors = validateAgentDraft(agentDraft, editingAgentId ?? undefined)
    setAgentErrors(errors)
    if (Object.keys(errors).length) return

    if (editingAgentId) {
      const updatedAgent = agents.find(agent => agent.id === editingAgentId)
      const nextAgent = updatedAgent ? { ...updatedAgent, ...agentDraft } : null
      onAgentsChange(agents.map(agent => agent.id === editingAgentId ? { ...agent, ...agentDraft } : agent))
      if (nextAgent && selectedAgentId === editingAgentId) setPlanView(resolveAgentPlanView(nextAgent))
      onToast('Agent 基础信息已更新')
    } else {
      const nextAgent: AgentDefinition = {
        id: `agent-${Date.now()}`,
        dailyRuns: 0,
        successRate: 0,
        ...agentDraft,
      }
      onAgentsChange([nextAgent, ...agents])
      setSelectedAgentId(nextAgent.id)
      setPlanView(resolveAgentPlanView(nextAgent))
      setPageView('detail')
      onToast('已新增 Agent')
    }

    setEditingAgentId(null)
    setShowAgentModal(false)
  }

  const duplicateAgent = () => {
    if (!selectedAgent) return
    const duplicated: AgentDefinition = {
      ...selectedAgent,
      id: `agent-copy-${Date.now()}`,
      name: `${selectedAgent.name} 副本`,
      status: '草稿',
      enabled: false,
      dailyRuns: 0,
      successRate: 0,
      collaboratorIds: [...selectedAgent.collaboratorIds],
      resourceIds: [...selectedAgent.resourceIds],
      mcpIds: [...selectedAgent.mcpIds],
      skillIds: [...selectedAgent.skillIds],
    }
    onAgentsChange([duplicated, ...agents])
    setSelectedAgentId(duplicated.id)
    setPlanView(resolveAgentPlanView(duplicated))
    setPageView('detail')
    onToast('已复制当前 Agent')
  }

  const togglePublishState = () => {
    if (!selectedAgent) return
    if (selectedAgent.status === '运行中') {
      updateSelectedAgent(agent => ({ ...agent, status: '停用', enabled: false }), '已停用当前 Agent')
      return
    }
    updateSelectedAgent(agent => ({ ...agent, status: '运行中', enabled: true }), 'Agent 已发布并进入运行中状态')
  }

  const confirmDeleteAgent = () => {
    if (!deleteAgentId) return
    const nextAgents = agents.filter(agent => agent.id !== deleteAgentId)
    onAgentsChange(nextAgents)
    if (selectedAgentId === deleteAgentId) {
      setSelectedAgentId(nextAgents[0]?.id ?? null)
      setPlanView(resolveAgentPlanView(nextAgents[0] ?? null))
      setPageView('list')
    }
    setDeleteAgentId(null)
    setTestReport(report => report?.agentId === deleteAgentId ? null : report)
    onToast('Agent 已删除')
  }

  const applyPlanView = (targetView: AgentPlanView) => {
    if (!selectedAgent) return
    const availableCollaborators = agents.filter(agent => agent.id !== selectedAgent.id)

    if (targetView === 'single') {
      updateSelectedAgent(agent => ({ ...agent, compositionMode: '串行流', collaboratorIds: [] }), '已切换为单一 Agent 方案')
      setPlanView('single')
      return
    }

    if (targetView === 'council') {
      updateSelectedAgent(agent => ({
        ...agent,
        compositionMode: '专家团',
        collaboratorIds: [],
        teamTemplateId: agent.teamTemplateId || squads[0]?.id || '',
      }), '已切换为专家团方案')
      setPlanView('council')
      return
    }

    if (!availableCollaborators.length) {
      onToast('至少需要两个 Agent 才能构建多 Agent 方案', 'error')
      return
    }

    updateSelectedAgent(agent => ({
      ...agent,
      compositionMode: agent.compositionMode === '审批闭环' ? '审批闭环' : '并行会诊',
      collaboratorIds: agent.collaboratorIds.length ? agent.collaboratorIds : availableCollaborators.slice(0, 2).map(item => item.id),
    }), '已切换为多 Agent 构建方案')
    setPlanView('multi')
  }

  const runConfigurationTest = () => {
    if (!selectedAgent) return
    const checks = [
      { label: '基础信息', passed: Boolean(selectedAgent.name.trim() && selectedAgent.objective.trim()), detail: selectedAgent.name.trim() && selectedAgent.objective.trim() ? '名称与目标已配置。' : '名称或目标仍为空。' },
      { label: '模型绑定', passed: Boolean(selectedModel), detail: selectedModel ? `当前模型：${selectedModel.name}` : '尚未选择推理模型。' },
      { label: 'Workflow 绑定', passed: Boolean(selectedWorkflow), detail: selectedWorkflow ? `当前工作流：${selectedWorkflow.name}` : '尚未选择工作流。' },
      { label: '资源配置', passed: selectedAgent.resourceIds.length > 0, detail: selectedAgent.resourceIds.length > 0 ? `已绑定 ${selectedAgent.resourceIds.length} 项资源。` : '未绑定业务资源。' },
      { label: 'MCP 配置', passed: selectedAgent.mcpIds.length > 0, detail: selectedAgent.mcpIds.length > 0 ? `已绑定 ${selectedAgent.mcpIds.length} 个 MCP。` : '未绑定 MCP。' },
      { label: 'Skill 配置', passed: selectedAgent.skillIds.length > 0, detail: selectedAgent.skillIds.length > 0 ? `已绑定 ${selectedAgent.skillIds.length} 个 Skill。` : '未绑定 Skill。' },
      {
        label: activePlanView === 'single' ? '单一 Agent 方案' : activePlanView === 'council' ? '专家团方案' : '多 Agent 方案',
        passed: activePlanView === 'single'
          ? true
          : activePlanView === 'council'
            ? Boolean(detailTeam?.squad && detailTeam.experts.length > 0)
            : (selectedAgent.collaboratorIds.length > 0),
        detail: activePlanView === 'single'
          ? '当前将由单一 Agent 独立完成任务。'
          : activePlanView === 'council'
            ? detailTeam?.squad ? `已绑定专家团：${detailTeam.squad.name}` : '尚未选择专家团模板。'
            : selectedAgent.collaboratorIds.length > 0 ? `已配置 ${selectedAgent.collaboratorIds.length} 个协作 Agent。` : '多 Agent 方案尚未选择协作 Agent。',
      },
    ]
    setTestReport({
      agentId: selectedAgent.id,
      executedAt: new Date().toLocaleString('zh-CN'),
      checks,
    })
    onToast(checks.every(item => item.passed) ? 'Agent 配置测试通过' : 'Agent 配置测试已完成，存在待补充项', checks.every(item => item.passed) ? 'success' : 'info')
  }

  const visibleReport = testReport?.agentId === selectedAgent?.id ? testReport : null
  const selectedResourceSet = new Set(selectedAgent?.resourceIds ?? [])
  const selectedMcpSet = new Set(selectedAgent?.mcpIds ?? [])
  const selectedSkillSet = new Set(selectedAgent?.skillIds ?? [])
  const selectedResources = resources.filter(resource => selectedResourceSet.has(resource.id))
  const knowledgeResources = selectedResources.filter(resource => resource.type === '知识库')
  const contextResources = selectedResources.filter(resource => resource.type !== '知识库')
  const selectedMcpServers = mcps.filter(server => selectedMcpSet.has(server.id))
  const selectedSkillItems = skills.filter(skill => selectedSkillSet.has(skill.id))
  const selectedMcpServer = mcps.find(server => server.id === selectedMcpId) ?? mcps[0] ?? null
  const selectedSkill = skills.find(skill => skill.id === selectedSkillId) ?? skills[0] ?? null
  const selectedMcpConfig = selectedMcpServer ? (mcpRuntimeConfig[selectedMcpServer.id] ?? createDefaultMcpRuntimeConfig(selectedMcpServer)) : null
  const selectedSkillConfig = selectedSkill ? (skillRuntimeConfig[selectedSkill.id] ?? createDefaultSkillRuntimeConfig(selectedSkill)) : null

  useEffect(() => {
    if (selectedMcpId && mcps.some(server => server.id === selectedMcpId)) return
    setSelectedMcpId(mcps[0]?.id ?? '')
  }, [mcps, selectedMcpId])

  useEffect(() => {
    if (selectedSkillId && skills.some(skill => skill.id === selectedSkillId)) return
    setSelectedSkillId(skills[0]?.id ?? '')
  }, [skills, selectedSkillId])

  useEffect(() => {
    if (!selectedAgent) {
      setTestMessages([])
      setTestRunLogs([])
      return
    }
    setDetailSideTab('preview')
    setTestMessageDraft('')
    setTestMessages([
      {
        id: Date.now(),
        role: 'assistant',
        text: createAgentDebugIntro(selectedAgent, selectedModel?.name, selectedWorkflow?.name),
      },
    ])
    setTestRunLogs([
      `已载入 ${selectedAgent.name} 调试环境`,
      `模型：${selectedModel?.name ?? '未设置'} · Workflow：${selectedWorkflow?.name ?? '未设置'}`,
      `记忆模式：${selectedMemoryMode}`,
    ])
  }, [selectedAgent?.id])

  const updateMcpRuntime = (serverId: string, patch: Partial<AgentMcpRuntimeConfig>) => {
    const server = mcps.find(item => item.id === serverId)
    if (!server) return
    setMcpRuntimeConfig(current => ({
      ...current,
      [serverId]: { ...(current[serverId] ?? createDefaultMcpRuntimeConfig(server)), ...patch },
    }))
  }

  const updateSkillRuntime = (skillId: string, patch: Partial<AgentSkillRuntimeConfig>) => {
    const skill = skills.find(item => item.id === skillId)
    if (!skill) return
    setSkillRuntimeConfig(current => ({
      ...current,
      [skillId]: { ...(current[skillId] ?? createDefaultSkillRuntimeConfig(skill)), ...patch },
    }))
  }

  const toggleMcpTool = (server: AgentMcpServer, tool: string) => {
    const config = mcpRuntimeConfig[server.id] ?? createDefaultMcpRuntimeConfig(server)
    updateMcpRuntime(server.id, { enabledTools: toggleArrayValue(config.enabledTools, tool) })
  }

  const appendTestLog = (text: string) => {
    const timestamp = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    setTestRunLogs(current => [`${timestamp} · ${text}`, ...current].slice(0, 10))
  }

  const runAgentMessageTest = (message?: string, mode: 'debug' | 'message' = 'debug') => {
    if (!selectedAgent) return
    const content = (message ?? testMessageDraft).trim()
    if (!content) {
      onToast('请输入测试消息', 'error')
      return
    }

    const reply = buildAgentDebugReply({
      agent: selectedAgent,
      message: content,
      modelName: selectedModel?.name,
      workflowName: selectedWorkflow?.name,
      knowledgeNames: knowledgeResources.map(resource => resource.name).slice(0, 3),
      mcpNames: selectedMcpServers.map(server => server.name).slice(0, 3),
      skillNames: selectedSkillItems.map(skill => skill.name).slice(0, 3),
      sendMode: mode,
    })

    setTestMessages(current => [
      ...current,
      { id: Date.now(), role: 'user', text: content },
      { id: Date.now() + 1, role: 'assistant', text: reply },
    ])
    appendTestLog(mode === 'message' ? `已执行“${content}”消息发送测试` : `已执行“${content}”调试预览`)
    setDetailSideTab('preview')
    setTestMessageDraft('')
    onToast(mode === 'message' ? '消息发送测试已完成' : 'Agent 调试预览已更新', 'success')
  }

  const renderPlanSummary = (agent: AgentDefinition) => {
    const targetView = resolveAgentPlanView(agent)
    if (targetView === 'council') {
      const squad = squads.find(item => item.id === agent.teamTemplateId)
      return squad ? `专家团 · ${squad.name}` : '专家团'
    }
    if (targetView === 'multi') return `多 Agent · ${agent.collaboratorIds.length} 协作`
    return '单一 Agent'
  }

  const openFirstFilteredAgent = () => {
    if (!filteredAgents.length) {
      onToast('当前筛选条件下没有可进入配置的 Agent', 'info')
      return
    }
    openAgentDetail(filteredAgents[0].id)
  }

  const toggleAgentRunningState = (agent: AgentDefinition) => {
    updateAgentById(
      agent.id,
      current => current.status === '运行中' ? { ...current, status: '停用', enabled: false } : { ...current, status: '运行中', enabled: true },
      agent.status === '运行中' ? `已停用 ${agent.name}` : `已启用 ${agent.name}`,
    )
  }

  const detailPreviewPrompts = [
    { label: '帮我分析招标公告', prompt: '请用当前配置分析一条汽车售后招标公告的资格与下一步动作。', mode: 'debug' as const },
    { label: '解释工具调用链路', prompt: '请说明当前会调用哪些 MCP、知识库和 Skill 来完成资格核验。', mode: 'debug' as const },
    { label: '发送跟进测试消息', prompt: '向销售负责人发送一条项目跟进测试消息。', mode: 'message' as const },
  ]
  const passedCheckCount = visibleReport?.checks.filter(item => item.passed).length ?? 0
  const totalCheckCount = visibleReport?.checks.length ?? 0

  const agentPageMeta: Record<Exclude<AgentPageView, 'list' | 'detail'>, { title: string; description: string; tone: keyof typeof toneMap }> = {
    basic: { title: '基础信息', description: '维护 Agent 名称、目标、负责人、阶段和发布状态。', tone: 'slate' },
    model: { title: '模型配置与计费', description: '选择模型、调整输出参数，并估算单次、日均和月度模型费用。', tone: 'amber' },
    workflow: { title: 'Workflow 配置', description: '绑定当前 Agent 的业务工作流、触发条件、执行节点和产出结果，不在此处定义智能体编排模式。', tone: 'purple' },
    resources: { title: '资源配置', description: '选择 Agent 可读取的数据源、知识库、公司资料和流程规则。', tone: 'blue' },
    mcps: { title: 'MCP 配置', description: '选择 Agent 可调用的 MCP 服务和工具集合。', tone: 'purple' },
    skills: { title: 'Skill 管理', description: '配置 Agent 的核心技能、推荐技能和可选能力边界。', tone: 'green' },
    plan: { title: '构建方案', description: '在单一 Agent、专家团和多 Agent 方案之间切换并配置协作方式。', tone: 'blue' },
    architecture: { title: '架构图', description: '查看资源、主控 Agent、专家团、协作 Agent 与 MCP 的关系。', tone: 'slate' },
    test: { title: '配置测试', description: '执行本地配置完整性检查，发现模型、资源、MCP 和 Skill 缺口。', tone: 'red' },
  }

  const configEntryCards: Array<{ page: AgentPageView; title: string; description: string; value: string; tone: keyof typeof toneMap }> = selectedAgent ? [
    { page: 'basic', title: '基础信息', description: '名称、目标、负责人、阶段、状态。', value: selectedAgent.status, tone: 'slate' },
    { page: 'model', title: '模型配置与计费', description: '模型选择、参数、单价、预算告警。', value: selectedModel?.name ?? '未设置', tone: 'amber' },
    { page: 'workflow', title: 'Workflow 配置', description: '业务工作流的触发条件、节点与结果。', value: selectedWorkflow?.name ?? '未设置', tone: 'purple' },
    { page: 'resources', title: '资源配置', description: '业务资源和上下文输入。', value: `${selectedAgent.resourceIds.length} 项`, tone: 'blue' },
    { page: 'mcps', title: 'MCP 配置', description: '工具服务、接口和连接状态。', value: `${selectedAgent.mcpIds.length} 个`, tone: 'purple' },
    { page: 'skills', title: 'Skill 管理', description: '核心能力与动作边界。', value: `${selectedAgent.skillIds.length} 个`, tone: 'green' },
    { page: 'plan', title: '构建方案', description: '单 Agent、专家团、多 Agent。', value: renderPlanSummary(selectedAgent), tone: 'blue' },
    { page: 'architecture', title: '架构图', description: '编排结构与调用关系。', value: `${detailArchitecture.nodes.length} 节点`, tone: 'slate' },
    { page: 'test', title: '配置测试', description: '完整性检查和发布前校验。', value: visibleReport ? '已测试' : '未测试', tone: visibleReport ? 'green' : 'red' },
  ] : []

  const renderAgentSubpageHeader = (page: Exclude<AgentPageView, 'list' | 'detail'>) => {
    if (!selectedAgent) return null
    const meta = agentPageMeta[page]
    return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => openAgentPage('detail', selectedAgent.id)}>← 返回配置入口</Button>
            <Badge tone={renderAgentStatusTone(selectedAgent.status)}>{selectedAgent.status}</Badge>
            <Badge tone={meta.tone}>{meta.title}</Badge>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{selectedAgent.name}</h1>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-500">{meta.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="slate">负责人：{selectedAgent.owner || '待指定'}</Badge>
            <Badge tone="slate">阶段：{selectedAgent.stage}</Badge>
            <Badge tone={activePlanView === 'council' ? 'blue' : activePlanView === 'multi' ? 'amber' : 'slate'}>{activePlanView === 'council' ? '专家团方案' : activePlanView === 'multi' ? '多 Agent 方案' : '单一 Agent 方案'}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => openAgentModal(selectedAgent)}>编辑基础信息</Button>
          <Button onClick={togglePublishState}>{selectedAgent.status === '运行中' ? '停用 Agent' : '发布 Agent'}</Button>
        </div>
      </div>
    </div>
  }

  return <div className="space-y-5">
    {pageView === 'list' && <>
      <div className="rounded-2xl bg-gradient-to-r from-[#0d3b87] via-[#1f5ba8] to-[#477fbd] p-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-5">
          <div>
            <Badge tone="blue">一级页面 · 状态总览 · 管理入口</Badge>
            <h1 className="mt-3 text-2xl font-bold">Agent 状态与管理</h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-blue-100">一级页面仅保留 Agent 当前状态、启停、编辑、删除和进入二级配置页的管理入口，不展开资源、MCP、Skill 与编排细节。</p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Button className="bg-white !text-[#0d3b87] hover:!bg-blue-50" onClick={() => openAgentModal()}>+ 新建 Agent</Button>
            <Button className="bg-white/10 text-white hover:bg-white/20" onClick={() => onToast('已刷新 Agent 一级页面状态', 'info')}>刷新状态</Button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-6 gap-3">
          {[
            ['Agent 总数', String(summary.total)],
            ['运行中', String(summary.running)],
            ['待发布', String(summary.pending)],
            ['草稿', String(summary.draft)],
            ['已启用', String(summary.enabled)],
            ['专家团模板', String(summary.uniqueSquadCount)],
          ].map(([label, value]) => <div key={label} className="rounded-xl border border-white/15 bg-white/10 p-4"><span className="text-xs text-blue-100">{label}</span><b className="mt-2 block text-2xl">{value}</b></div>)}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_330px] gap-6">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Agent 名录</h2>
                <p className="mt-1 text-sm text-slate-500">参考当前项目风格保留状态、入口与管理操作；搜索后按回车可直接进入首个匹配配置。</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <input
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') openFirstFilteredAgent()
                  }}
                  placeholder="搜索 Agent、负责人、阶段，回车进入配置"
                  className="w-[360px] max-w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
                <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as '全部' | AgentDefinition['status'])} className="w-[150px] rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="全部">全部状态</option>
                  {agentStatusOptions.map(status => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
              <div className="text-sm text-blue-900">
                共 <b>{filteredSummary.total}</b> 个 Agent，运行中 <b>{filteredSummary.running}</b> 个，已启用 <b>{filteredSummary.enabled}</b> 个。
              </div>
              <div className="flex gap-2">
                <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => { setSearch(''); setStatusFilter('全部') }}>重置筛选</Button>
                <Button className="!px-3 !py-1.5" onClick={openFirstFilteredAgent}>搜索并进入配置</Button>
              </div>
            </div>
          </div>

          {filteredAgents.length > 0 ? <div className="grid grid-cols-3 gap-5">
            {filteredAgents.map(agent => {
              const cardPlanView = resolveAgentPlanView(agent)
              const runtimeTone = renderAgentStatusTone(agent.status)
              const quickEntryItems: Array<{ label: string; page: Exclude<AgentPageView, 'list' | 'detail'> }> = [
                { label: '基础信息', page: 'basic' },
                { label: '模型配置', page: 'model' },
                { label: 'Workflow', page: 'workflow' },
                { label: '资源配置', page: 'resources' },
              ]

              return <div key={agent.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <button type="button" onClick={() => openAgentDetail(agent.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                    <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold', renderAgentAvatarClass(agent.status))}>{agent.name.slice(0, 1)}</span>
                    <span className="min-w-0">
                      <b className="block truncate text-base text-slate-900">{agent.name}</b>
                      <span className="mt-1 block text-xs text-slate-500">{agent.stage} · {agent.owner || '待指定负责人'}</span>
                    </span>
                  </button>
                  <div className="flex flex-col items-end gap-2">
                    <Badge tone={runtimeTone}>{agent.status}</Badge>
                    <Badge tone={agent.enabled ? 'green' : 'slate'}>{agent.enabled ? '已启用' : '未启用'}</Badge>
                  </div>
                </div>

                <p className="mt-4 min-h-[72px] text-sm leading-6 text-slate-600">{agent.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone={cardPlanView === 'council' ? 'blue' : cardPlanView === 'multi' ? 'amber' : 'slate'}>{renderPlanSummary(agent)}</Badge>
                  <Badge tone="amber">{modelNameById[agent.modelId] ?? '未设置模型'}</Badge>
                  <Badge tone="purple">{workflowNameById[agent.workflowId] ?? '未设置 Workflow'}</Badge>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {quickEntryItems.map(item => <button key={item.page} type="button" onClick={() => openAgentPage(item.page, agent.id)} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#0d3b87]">{item.label}</button>)}
                </div>

                <div className="mt-5 grid grid-cols-4 gap-3">
                  {[
                    ['日均执行', `${agent.dailyRuns}`],
                    ['成功率', `${agent.successRate}%`],
                    ['MCP', `${agent.mcpIds.length}`],
                    ['Skill', `${agent.skillIds.length}`],
                  ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                    <span className="text-[11px] text-slate-400">{label}</span>
                    <b className="mt-1.5 block text-sm text-slate-900">{value}</b>
                  </div>)}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className={cx('h-2.5 w-2.5 rounded-full', renderAgentRuntimeDotClass(agent.status))} />
                    <span>{renderAgentRuntimeText(agent.status)}</span>
                  </div>
                  <span className="text-xs text-slate-400">资源 {agent.resourceIds.length} · 协作 {agent.collaboratorIds.length}</span>
                </div>

                <div className="mt-4 space-y-2">
                  <Button className="w-full" onClick={() => openAgentDetail(agent.id)}>进入配置</Button>
                  <div className="grid grid-cols-3 gap-2">
                    <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => openAgentModal(agent)}>编辑</Button>
                    <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => toggleAgentRunningState(agent)}>{agent.status === '运行中' ? '停用' : '启用'}</Button>
                    <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => setDeleteAgentId(agent.id)}>删除</Button>
                  </div>
                </div>
              </div>
            })}
          </div> : <EmptyState title="暂无符合条件的 Agent" description="当前筛选结果为空，可以重置筛选或新增一个 Agent。" primary={<Button onClick={() => { setSearch(''); setStatusFilter('全部') }}>重置筛选</Button>} secondary={<Button variant="secondary" onClick={() => openAgentModal()}>新增 Agent</Button>} />}
        </div>

        <aside className="space-y-5">
          <div className="sticky top-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Agent 排行榜</h2>
                <p className="mt-1 text-sm text-slate-500">与图二一致保留右侧榜单结构，用于快速定位当前主力与高成功率 Agent。</p>
              </div>
              <select value={leaderboardMetric} onChange={event => setLeaderboardMetric(event.target.value as 'dailyRuns' | 'successRate')} className="w-[128px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600">
                <option value="dailyRuns">按日均执行</option>
                <option value="successRate">按成功率</option>
              </select>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              当前在线 {summary.running} 个 Agent
            </div>
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/60">
              {leaderboardAgents.map((agent, index) => <button key={agent.id} type="button" onClick={() => openAgentDetail(agent.id)} className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition hover:bg-white">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold', index < 3 ? 'bg-blue-100 text-[#0d3b87]' : 'bg-slate-200 text-slate-600')}>{index + 1}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <b className="truncate text-sm text-slate-900">{agent.name}</b>
                      <span className={cx('h-2 w-2 rounded-full', renderAgentRuntimeDotClass(agent.status))} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{agent.stage}</p>
                  </div>
                </div>
                <div className="text-right">
                  <b className="text-sm text-[#0d3b87]">{leaderboardMetric === 'dailyRuns' ? agent.dailyRuns : `${agent.successRate}%`}</b>
                  <p className="mt-1 text-[11px] text-slate-400">{leaderboardMetric === 'dailyRuns' ? '次 / 日' : '成功率'}</p>
                </div>
              </button>)}
              {!leaderboardAgents.length && <div className="px-4 py-10 text-center text-sm text-slate-400">暂无可展示的 Agent 排行数据</div>}
            </div>
            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
              <b>入口说明</b><br />
              点击卡片标题或“进入配置”可进入二级配置页，点击“基础信息 / 模型配置 / Workflow / 资源配置”可直接跳转到对应入口。
            </div>
          </div>
        </aside>
      </div>
    </>}

    {pageView !== 'list' && !selectedAgent && <EmptyState title="暂无 Agent" description="请先创建一个 Agent，再进入多层级配置页面。" primary={<Button onClick={() => openAgentModal()}>新建 Agent</Button>} secondary={<Button variant="secondary" onClick={() => setPageView('list')}>返回 Agent 列表</Button>} />}

    {pageView === 'detail' && selectedAgent && <>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-5xl">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => setPageView('list')}>← 返回 Agent 管理</Button>
              <Badge tone={renderAgentStatusTone(selectedAgent.status)}>{selectedAgent.status}</Badge>
              <Badge tone={selectedAgent.enabled ? 'green' : 'slate'}>{selectedAgent.enabled ? '已启用' : '未启用'}</Badge>
              <Badge tone="blue">{selectedAgent.stage}</Badge>
              <Badge tone="purple">{selectedRoleLabel}</Badge>
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">{selectedAgent.name}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">{selectedAgent.description}</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)]">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                <b>Agent 目标</b><br />{selectedAgent.objective}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                <b className="text-slate-900">角色提示词摘要</b><br />{selectedSystemPrompt || '尚未配置角色提示词。'}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => openAgentModal(selectedAgent)}>编辑基础信息</Button>
            <Button variant="secondary" onClick={duplicateAgent}>复制 Agent</Button>
            <Button variant="ghost" onClick={() => setDeleteAgentId(selectedAgent.id)}>删除 Agent</Button>
            <Button onClick={togglePublishState}>{selectedAgent.status === '运行中' ? '停用 Agent' : '发布 Agent'}</Button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-3">
          {[
            ['日均执行', `${selectedAgent.dailyRuns}`],
            ['成功率', `${selectedAgent.successRate}%`],
            ['模型', selectedModel?.name ?? '未设置'],
            ['记忆', selectedMemoryMode],
            ['知识库', `${knowledgeResources.length}`],
            ['MCP', `${selectedAgent.mcpIds.length}`],
            ['Skill', `${selectedAgent.skillIds.length}`],
          ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><span className="text-xs text-slate-500">{label}</span><b className="mt-2 block truncate text-lg text-slate-900">{value}</b></div>)}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_390px] gap-5">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">基础信息</h2>
                <p className="mt-1 text-sm text-slate-500">保持图二的配置工作台布局，但沿用当前项目的卡片、字号和品牌蓝色体系。</p>
              </div>
              <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openAgentPage('basic', selectedAgent.id)}>进入基础信息页</Button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              {[
                ['Agent 名称', selectedAgent.name],
                ['负责人', selectedAgent.owner || '待指定'],
                ['执行阶段', selectedAgent.stage],
                ['当前状态', selectedAgent.status],
                ['角色定位', selectedRoleLabel],
                ['编排模式', selectedAgent.compositionMode],
              ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><span className="text-xs text-slate-500">{label}</span><b className="mt-2 block text-sm text-slate-900">{value}</b></div>)}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">模型选择</h2>
                <p className="mt-1 text-sm text-slate-500">在当前详情页直接切换默认模型和输出参数，右侧调试面板会同步使用新配置。</p>
              </div>
              <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openAgentPage('model', selectedAgent.id)}>打开模型配置页</Button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <FieldLabel label="默认模型" />
                <select value={selectedAgent.modelId} onChange={event => updateSelectedAgent(agent => ({ ...agent, modelId: event.target.value, temperature: models.find(model => model.id === event.target.value)?.defaultTemperature ?? agent.temperature, maxTokens: models.find(model => model.id === event.target.value)?.defaultMaxTokens ?? agent.maxTokens }))} className={textInputClass()}>
                  {models.map(model => <option key={model.id} value={model.id}>{model.name} · {model.provider}</option>)}
                </select>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <span className="text-xs text-slate-500">模型能力</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(selectedModel?.strengths ?? ['未设置']).map(item => <Badge key={item} tone="amber">{item}</Badge>)}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700"><span>Temperature</span><span>{selectedAgent.temperature.toFixed(1)}</span></div>
                <input type="range" min="0" max="1" step="0.1" value={selectedAgent.temperature} onChange={event => updateSelectedAgent(agent => ({ ...agent, temperature: Number(event.target.value) }))} className="w-full accent-[#0d3b87]" />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700"><span>Max Tokens</span><span>{selectedAgent.maxTokens}</span></div>
                <input type="range" min="2000" max="12000" step="500" value={selectedAgent.maxTokens} onChange={event => updateSelectedAgent(agent => ({ ...agent, maxTokens: Number(event.target.value) }))} className="w-full accent-[#0d3b87]" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Agent 角色与提示词配置</h2>
                <p className="mt-1 text-sm text-slate-500">用于约束该 Agent 的身份、边界和输出格式，右侧测试时会基于这里的提示词生成响应。</p>
              </div>
              <Badge tone="purple">角色提示词</Badge>
            </div>
            <div className="mt-5 grid gap-4">
              <div>
                <FieldLabel label="角色定位" />
                <input value={selectedRoleLabel} onChange={event => updateSelectedAgent(agent => ({ ...agent, roleLabel: event.target.value }))} className={textInputClass()} placeholder="例如：资质裁决官 / 方案架构师" />
              </div>
              <div>
                <FieldLabel label="系统提示词" />
                <textarea value={selectedSystemPrompt} onChange={event => updateSelectedAgent(agent => ({ ...agent, systemPrompt: event.target.value }))} className="min-h-[150px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" placeholder="定义该 Agent 的目标、边界、输出格式和禁止事项。" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">记忆设置</h2>
                <p className="mt-1 text-sm text-slate-500">参考图二中的“记忆设置”，定义当前 Agent 的记忆范围和长期保留主题。</p>
              </div>
              <Badge tone={selectedMemoryMode === '关闭' ? 'slate' : 'green'}>{selectedMemoryMode}</Badge>
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['关闭', '会话记忆', '项目记忆', '长期记忆'] as Array<AgentDefinition['memoryMode']>).map(mode => <button key={mode} type="button" onClick={() => updateSelectedAgent(agent => ({ ...agent, memoryMode: mode }))} className={cx('rounded-full border px-3 py-1.5 text-sm transition', selectedMemoryMode === mode ? 'border-[#0d3b87] bg-[#0d3b87] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50')}>{mode}</button>)}
              </div>
              <div>
                <FieldLabel label="记忆主题" />
                <textarea value={selectedMemoryTopics.join('\n')} onChange={event => updateSelectedAgent(agent => ({ ...agent, memoryTopics: textToList(event.target.value) }))} className="min-h-[120px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" placeholder="每行一个主题，例如：历史资格缺口、竞对情报、联系人反馈" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">工具与上下文配置</h2>
                <p className="mt-1 text-sm text-slate-500">这里汇总工作流、MCP、知识库和 Skill。详细参数仍可进入独立页面深度配置。</p>
              </div>
              <Badge tone="blue">右侧同步预览</Badge>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <button type="button" onClick={() => openAgentPage('workflow', selectedAgent.id)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-violet-300 hover:bg-violet-50/60">
                <div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">工作流</b><Badge tone="purple">{selectedWorkflow?.name ?? '未设置'}</Badge></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{selectedWorkflow?.trigger ?? '请先选择工作流。'}</p>
              </button>
              <button type="button" onClick={() => openAgentPage('mcps', selectedAgent.id)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-violet-300 hover:bg-violet-50/60">
                <div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">MCP 配置</b><Badge tone="purple">{selectedMcpServers.length} 个</Badge></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{selectedMcpServers.length ? selectedMcpServers.map(server => server.name).slice(0, 2).join('、') : '当前未绑定 MCP。'}</p>
              </button>
              <button type="button" onClick={() => openAgentPage('resources', selectedAgent.id)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/60">
                <div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">知识库与资源</b><Badge tone="blue">{knowledgeResources.length} 个知识库</Badge></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{knowledgeResources.length ? knowledgeResources.map(resource => resource.name).slice(0, 2).join('、') : '当前未绑定知识库。'}{contextResources.length ? ` · 其余资源 ${contextResources.length} 项` : ''}</p>
              </button>
              <button type="button" onClick={() => openAgentPage('skills', selectedAgent.id)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/60">
                <div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">Skill 配置</b><Badge tone="green">{selectedSkillItems.length} 个</Badge></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">{selectedSkillItems.length ? selectedSkillItems.map(skill => skill.name).slice(0, 3).join('、') : '当前未绑定 Skill。'}</p>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">智能体架构图</h2>
                <p className="mt-1 text-sm text-slate-500">直接在当前配置页查看资源、主控 Agent、协作 Agent 与 MCP 的连接关系。</p>
              </div>
              <div className="flex gap-2">
                <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openAgentPage('plan', selectedAgent.id)}>打开构建方案</Button>
                <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openAgentPage('architecture', selectedAgent.id)}>全屏查看架构图</Button>
              </div>
            </div>
            <div className="mt-5"><AgentArchitectureGraph nodes={detailArchitecture.nodes} edges={detailArchitecture.edges} /></div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">配置测试</h2>
                <p className="mt-1 text-sm text-slate-500">检查模型、工作流、记忆、资源、MCP、Skill 与方案配置是否完整，右侧日志同步显示结果。</p>
              </div>
              <div className="flex gap-2">
                <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => openAgentPage('test', selectedAgent.id)}>打开测试页</Button>
                <Button className="!px-3 !py-1.5" onClick={() => { runConfigurationTest(); appendTestLog('已运行配置测试') }}>运行配置测试</Button>
              </div>
            </div>
            {visibleReport ? <div className="mt-5 grid grid-cols-2 gap-3">
              {visibleReport.checks.map(item => <div key={item.label} className={cx('rounded-xl border px-4 py-3 text-sm', item.passed ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700')}><div className="flex items-center justify-between gap-3"><b>{item.label}</b><span>{item.passed ? 'PASS' : 'FAIL'}</span></div><p className="mt-2 leading-6">{item.detail}</p></div>)}
            </div> : <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm leading-6 text-slate-500">尚未运行配置测试。建议在发布前执行一次测试，并通过右侧调试面板做消息发送验证。</div>}
          </section>
        </div>

        <aside>
          <div className="sticky top-5 overflow-hidden rounded-[28px] border border-[#17376d] bg-[#0f1f43] text-white shadow-2xl">
            <div className="border-b border-white/10 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.18em] text-blue-200/75">Agent Studio</div>
                  <h2 className="mt-1 text-lg font-bold">{selectedAgent.name} 调试台</h2>
                </div>
                <Badge tone={renderAgentStatusTone(selectedAgent.status)}>{selectedAgent.status}</Badge>
              </div>
              <div className="mt-4 flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
                {[
                  ['preview', '调试预览'],
                  ['toolbox', '工具信息'],
                  ['log', '运行日志'],
                ].map(([key, label]) => <button key={key} type="button" onClick={() => setDetailSideTab(key as 'preview' | 'toolbox' | 'log')} className={cx('flex-1 rounded-full px-3 py-2 text-sm transition', detailSideTab === key ? 'bg-[#2563eb] text-white shadow-sm' : 'text-blue-100/70 hover:bg-white/6 hover:text-white')}>{label}</button>)}
              </div>
            </div>

            {detailSideTab === 'preview' && <div className="space-y-5 p-5">
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{selectedModel?.name ?? '未设置模型'}</Badge>
                  <Badge tone="purple">{selectedWorkflow?.name ?? '未设置 Workflow'}</Badge>
                  <Badge tone={selectedMemoryMode === '关闭' ? 'slate' : 'green'}>{selectedMemoryMode}</Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-blue-50/90">右侧面板参考图二的消息预览区，用于直接测试当前 Agent 的消息处理、工具调用和记忆写入效果。</p>
              </div>

              <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                {testMessages.map(message => <div key={message.id} className={cx('flex', message.role === 'assistant' ? 'justify-start' : 'justify-end')}>
                  <div className={cx('max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm', message.role === 'assistant' ? 'bg-white/10 text-blue-50' : 'bg-[#2563eb] text-white')}>
                    {message.text}
                  </div>
                </div>)}
              </div>

              <div className="flex flex-wrap gap-2">
                {detailPreviewPrompts.map(item => <button key={item.label} type="button" onClick={() => runAgentMessageTest(item.prompt, item.mode)} className="rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-xs text-blue-50 transition hover:bg-white/12">{item.label}</button>)}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <label className="mb-1.5 block text-sm font-medium text-blue-50">测试消息</label>
                <textarea value={testMessageDraft} onChange={event => setTestMessageDraft(event.target.value)} className="min-h-[120px] w-full rounded-xl border border-white/10 bg-[#15264d] px-3 py-2.5 text-sm leading-6 text-white placeholder:text-blue-100/45" placeholder="输入一条调试消息，例如：请判断这条公告是否满足资质条件。" />
                <div className="mt-3 flex gap-2">
                  <Button className="flex-1" onClick={() => runAgentMessageTest(undefined, 'debug')}>发送调试消息</Button>
                  <Button className="flex-1" variant="secondary" onClick={() => runAgentMessageTest(testMessageDraft || '向销售负责人发送一条项目跟进测试消息。', 'message')}>消息发送测试</Button>
                </div>
              </div>
            </div>}

            {detailSideTab === 'toolbox' && <div className="space-y-4 p-5">
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-blue-200/70">角色提示词</div>
                <b className="mt-2 block text-sm text-white">{selectedRoleLabel}</b>
                <p className="mt-2 text-sm leading-6 text-blue-50/90">{selectedSystemPrompt || '尚未配置角色提示词。'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['模型', selectedModel?.name ?? '未设置'],
                  ['工作流', selectedWorkflow?.name ?? '未设置'],
                  ['记忆', selectedMemoryMode],
                  ['知识库', `${knowledgeResources.length} 项`],
                  ['MCP', `${selectedMcpServers.length} 个`],
                  ['Skill', `${selectedSkillItems.length} 个`],
                ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/6 p-4"><span className="text-xs text-blue-100/70">{label}</span><b className="mt-2 block text-sm text-white">{value}</b></div>)}
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-blue-200/70">已绑定工具与知识</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedMcpServers.map(server => <span key={server.id} className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-xs text-blue-50">{server.name}</span>)}
                  {knowledgeResources.map(resource => <span key={resource.id} className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-xs text-blue-50">{resource.name}</span>)}
                  {selectedSkillItems.map(skill => <span key={skill.id} className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-xs text-blue-50">{skill.name}</span>)}
                  {!selectedMcpServers.length && !knowledgeResources.length && !selectedSkillItems.length && <span className="text-sm text-blue-100/60">暂无已绑定工具或知识。</span>}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-blue-200/70">记忆主题</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedMemoryTopics.map(topic => <span key={topic} className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-xs text-blue-50">{topic}</span>)}
                  {!selectedMemoryTopics.length && <span className="text-sm text-blue-100/60">暂无记忆主题。</span>}
                </div>
              </div>
            </div>}

            {detailSideTab === 'log' && <div className="space-y-4 p-5">
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.16em] text-blue-200/70">配置健康度</div>
                    <b className="mt-2 block text-sm text-white">{visibleReport ? `${passedCheckCount}/${totalCheckCount} 项通过` : '尚未测试'}</b>
                  </div>
                  <Button className="!px-3 !py-1.5" onClick={() => { runConfigurationTest(); appendTestLog('已从右侧面板触发配置测试') }}>运行测试</Button>
                </div>
              </div>
              <div className="space-y-3">
                {testRunLogs.map(log => <div key={log} className="rounded-2xl border border-white/10 bg-white/6 px-4 py-3 text-sm leading-6 text-blue-50">{log}</div>)}
                {!testRunLogs.length && <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-blue-100/60">暂无运行日志。</div>}
              </div>
              {visibleReport && <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-blue-200/70">最近测试结果</div>
                <div className="mt-3 space-y-2">
                  {visibleReport.checks.map(item => <div key={item.label} className="flex items-center justify-between rounded-xl bg-white/6 px-3 py-2 text-sm"><span className="text-blue-50">{item.label}</span><span className={item.passed ? 'text-emerald-300' : 'text-red-300'}>{item.passed ? 'PASS' : 'FAIL'}</span></div>)}
                </div>
              </div>}
            </div>}
          </div>
        </aside>
      </div>
    </>}

    {pageView === 'basic' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('basic')}
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">基础信息摘要</h2>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {[
              ['Agent 名称', selectedAgent.name],
              ['负责人', selectedAgent.owner || '待指定'],
              ['执行阶段', selectedAgent.stage],
              ['发布状态', selectedAgent.status],
              ['编排模式', selectedAgent.compositionMode],
              ['默认工作流', selectedWorkflow?.name ?? '未设置'],
            ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><span className="text-xs text-slate-500">{label}</span><b className="mt-2 block text-sm text-slate-900">{value}</b></div>)}
          </div>
          <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>Agent 目标</b><br />{selectedAgent.objective}</div>
          <div className="mt-5 rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-900">描述</b><br />{selectedAgent.description}</div>
        </section>
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">操作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={() => openAgentModal(selectedAgent)}>编辑基础信息</Button>
              <Button className="w-full" variant="secondary" onClick={duplicateAgent}>复制 Agent</Button>
              <Button className="w-full" variant="ghost" onClick={() => openAgentPage('detail', selectedAgent.id)}>返回配置入口</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>}

    {pageView === 'model' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('model')}
      <div className="grid grid-cols-[minmax(0,1fr)_390px] gap-5">
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">模型选择</h2><p className="mt-1 text-sm text-slate-500">切换当前 Agent 的默认推理模型。</p></div><Badge tone={selectedModel ? renderLatencyTone(selectedModel.latency) : 'slate'}>{selectedModel ? `${selectedModel.latency} 延迟` : '未选择'}</Badge></div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              {models.map(model => {
                const selected = selectedAgent.modelId === model.id
                const pricing = resolveModelPricing(model)
                return <button key={model.id} type="button" onClick={() => updateSelectedAgent(agent => ({ ...agent, modelId: model.id, temperature: model.defaultTemperature, maxTokens: model.defaultMaxTokens }))} className={cx('rounded-2xl border p-4 text-left transition', selected ? 'border-amber-300 bg-amber-50' : 'border-slate-200 hover:bg-slate-50')}>
                  <div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{model.name}</b><Badge tone="slate">{model.provider}</Badge><Badge tone={renderLatencyTone(model.latency)}>{model.latency} 延迟</Badge><Badge tone={renderModelAccessTone(model.accessStatus)}>{model.accessStatus}</Badge></div><p className="mt-2 text-xs text-slate-500">上下文 {model.contextWindow} · 部署 {model.deployment}</p><div className="mt-3 flex flex-wrap gap-2">{model.strengths.map(item => <Badge key={item} tone="amber">{item}</Badge>)}</div><p className="mt-3 text-xs text-slate-500">输入 ¥{pricing.input}/百万 tokens · 输出 ¥{pricing.output}/百万 tokens</p></div><input type="radio" checked={selected} readOnly className="mt-1 h-4 w-4 accent-amber-600" /></div>
                </button>
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">模型参数</h2>
            <div className="mt-5 grid grid-cols-2 gap-5">
              <div><div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700"><span>Temperature</span><span>{selectedAgent.temperature.toFixed(1)}</span></div><input type="range" min="0" max="1" step="0.1" value={selectedAgent.temperature} onChange={event => updateSelectedAgent(agent => ({ ...agent, temperature: Number(event.target.value) }))} className="w-full accent-[#0d3b87]" /><p className="mt-2 text-xs text-slate-500">越低越稳定，越高越适合探索性方案。</p></div>
              <div><div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700"><span>Max Tokens</span><span>{selectedAgent.maxTokens}</span></div><input type="range" min="2000" max="12000" step="500" value={selectedAgent.maxTokens} onChange={event => updateSelectedAgent(agent => ({ ...agent, maxTokens: Number(event.target.value) }))} className="w-full accent-[#0d3b87]" /><p className="mt-2 text-xs text-slate-500">影响单次输出上限和费用估算。</p></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">计费参数</h2><p className="mt-1 text-sm text-slate-500">估算单价，可按供应商报价手动调整。</p></div><Badge tone="amber">本地估算</Badge></div>
            <div className="mt-5 grid grid-cols-3 gap-4">
              <div><FieldLabel label="输入单价（¥ / 百万 tokens）" /><input type="number" min="0" value={selectedPricing.input} onChange={event => updateModelById(selectedAgent.modelId, model => ({ ...model, inputPrice: Number(event.target.value || 0) }))} className={textInputClass()} /></div>
              <div><FieldLabel label="输出单价（¥ / 百万 tokens）" /><input type="number" min="0" value={selectedPricing.output} onChange={event => updateModelById(selectedAgent.modelId, model => ({ ...model, outputPrice: Number(event.target.value || 0) }))} className={textInputClass()} /></div>
              <div><FieldLabel label="月预算告警（¥）" /><input type="number" min="0" value={monthlyBudget} onChange={event => setMonthlyBudget(Number(event.target.value || 0))} className={textInputClass()} /></div>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">费用估算</h3>
            {selectedCost && <div className="mt-4 space-y-3">
              {[
                ['估算输入 tokens / 次', selectedCost.inputTokens.toLocaleString('zh-CN')],
                ['估算输出 tokens / 次', selectedCost.outputTokens.toLocaleString('zh-CN')],
                ['估算执行次数 / 日', selectedCost.runsPerDay.toLocaleString('zh-CN')],
                ['单次费用', `¥${selectedCost.costPerRun.toFixed(4)}`],
                ['日均费用', `¥${selectedCost.dailyCost.toFixed(2)}`],
                ['月度费用', `¥${selectedCost.monthlyCost.toFixed(2)}`],
              ].map(([label, value]) => <div key={label} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"><span className="text-slate-500">{label}</span><b className="text-slate-900">{value}</b></div>)}
              <div className={cx('rounded-xl p-4 text-sm leading-6', selectedCost.monthlyCost > monthlyBudget ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800')}>
                {selectedCost.monthlyCost > monthlyBudget ? `预计月费超过预算 ¥${monthlyBudget}，建议降低执行频率或切换低成本模型。` : `预计月费未超过预算 ¥${monthlyBudget}。`}
              </div>
            </div>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">操作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={() => onToast('模型配置与计费参数已保存', 'success')}>保存模型配置</Button>
              <Button className="w-full" variant="secondary" onClick={() => {
                const defaultModel = findDefaultModelProfile(selectedAgent.modelId)
                if (!defaultModel) return
                updateModelById(selectedAgent.modelId, model => ({ ...model, inputPrice: defaultModel.inputPrice, outputPrice: defaultModel.outputPrice }))
              }}>恢复默认单价</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>}

    {pageView === 'workflow' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('workflow')}
      <div className="grid grid-cols-[420px_1fr] gap-5">
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">选择工作流模板</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">这里配置业务工作流本身，不定义单 Agent、专家团或多 Agent 编排模式。</p>
          <div className="mt-5 space-y-3">{workflows.map(workflow => <button key={workflow.id} type="button" onClick={() => updateSelectedAgent(agent => ({ ...agent, workflowId: workflow.id }))} className={cx('w-full rounded-2xl border p-4 text-left transition', selectedAgent.workflowId === workflow.id ? 'border-violet-300 bg-violet-50' : 'border-slate-200 hover:bg-slate-50')}><b className="text-sm text-slate-900">{workflow.name}</b><p className="mt-2 text-xs leading-5 text-slate-500">{workflow.trigger}</p></button>)}</div>
        </aside>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{selectedWorkflow?.name ?? '未选择工作流'}</h2>
              <p className="mt-1 text-sm text-slate-500">工作流负责定义任务怎么触发、按什么节点推进、最后交付什么结果。</p>
            </div>
            <Button variant="secondary" onClick={() => openAgentPage('plan', selectedAgent.id)}>前往构建方案</Button>
          </div>
          {selectedWorkflow ? <><div className="mt-4 rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm leading-6 text-violet-900"><b>边界说明</b><br />本页配置的是业务流程；智能体之间如何协作、是否采用专家团或多 Agent 方案，请在“构建方案”页面设置。</div><div className="mt-4 grid grid-cols-2 gap-4"><div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-900">触发条件</b><br />{selectedWorkflow.trigger}</div><div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-900">产出结果</b><br />{selectedWorkflow.outcome}</div></div><ol className="mt-5 space-y-3">{selectedWorkflow.steps.map((step, index) => <li key={step.id} className="flex gap-4 rounded-xl border border-slate-200 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-50 text-sm font-bold text-violet-700">{index + 1}</span><div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{step.name}</b><Badge tone={step.owner === 'agent' ? 'blue' : 'amber'}>{step.owner === 'agent' ? 'Agent' : '人工'}</Badge><Badge tone="slate">{step.type}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{step.description}</p></div></li>)}</ol></> : <p className="mt-4 text-sm text-slate-500">请先选择一个 Workflow。</p>}
        </section>
      </div>
    </div>}

    {pageView === 'resources' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('resources')}
      <div className="grid grid-cols-3 gap-5">{resources.map(resource => {
        const selected = selectedResourceSet.has(resource.id)
        return <button key={resource.id} type="button" onClick={() => updateSelectedAgent(agent => ({ ...agent, resourceIds: toggleArrayValue(agent.resourceIds, resource.id) }))} className={cx('rounded-2xl border bg-white p-5 text-left shadow-sm transition', selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/40')}><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{resource.name}</b><Badge tone="slate">{resource.type}</Badge></div><p className="mt-3 text-sm leading-6 text-slate-500">{resource.description}</p></div><input type="checkbox" checked={selected} readOnly className="mt-1 h-4 w-4 accent-[#0d3b87]" /></div><div className="mt-4 flex items-center justify-between text-xs text-slate-500"><span>{resource.owner}</span><span>{resource.freshness}</span></div></button>
      })}</div>
    </div>}

    {pageView === 'mcps' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('mcps')}
      <div className="grid grid-cols-[340px_minmax(0,1fr)_360px] gap-5">
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">MCP 目录</h2><Badge tone="purple">{selectedAgent.mcpIds.length} 已绑定</Badge></div>
          <p className="mt-1 text-sm leading-6 text-slate-500">先选择服务，再配置连接、调用策略和可用工具。</p>
          <div className="mt-5 space-y-3">{mcps.map(server => {
            const bound = selectedMcpSet.has(server.id)
            const active = selectedMcpServer?.id === server.id
            return <button key={server.id} type="button" onClick={() => setSelectedMcpId(server.id)} className={cx('w-full rounded-2xl border p-4 text-left transition', active ? 'border-violet-300 bg-violet-50' : 'border-slate-200 hover:bg-slate-50')}>
              <div className="flex items-start justify-between gap-3">
                <div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{server.name}</b><Badge tone="slate">{server.category}</Badge></div><p className="mt-2 text-xs leading-5 text-slate-500">{server.description}</p></div>
                <span className={cx('mt-1 h-2.5 w-2.5 rounded-full', bound ? 'bg-violet-500' : 'bg-slate-300')} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2"><Badge tone={server.status === '已连接' ? 'green' : server.status === '待接入' ? 'amber' : 'red'}>{server.status}</Badge><Badge tone={bound ? 'purple' : 'slate'}>{bound ? '已绑定' : '未绑定'}</Badge></div>
            </button>
          })}</div>
        </aside>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {selectedMcpServer && selectedMcpConfig ? <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-900">{selectedMcpServer.name}</h2><Badge tone="slate">{selectedMcpServer.category}</Badge><Badge tone={selectedMcpServer.status === '已连接' ? 'green' : selectedMcpServer.status === '待接入' ? 'amber' : 'red'}>{selectedMcpServer.status}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{selectedMcpServer.description}</p></div>
              <Toggle checked={selectedMcpSet.has(selectedMcpServer.id)} onChange={() => updateSelectedAgent(agent => ({ ...agent, mcpIds: toggleArrayValue(agent.mcpIds, selectedMcpServer.id) }))} label="绑定 MCP" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="col-span-2"><FieldLabel label="连接地址" /><input value={selectedMcpConfig.endpoint} onChange={event => updateMcpRuntime(selectedMcpServer.id, { endpoint: event.target.value })} className={textInputClass()} /></div>
              <div><FieldLabel label="鉴权方式" /><select value={selectedMcpConfig.authMode} onChange={event => updateMcpRuntime(selectedMcpServer.id, { authMode: event.target.value as AgentMcpRuntimeConfig['authMode'] })} className={textInputClass()}><option>API Key</option><option>OAuth</option><option>内部凭证</option><option>无需鉴权</option></select></div>
              <div><FieldLabel label="调用策略" /><select value={selectedMcpConfig.callPolicy} onChange={event => updateMcpRuntime(selectedMcpServer.id, { callPolicy: event.target.value as AgentMcpRuntimeConfig['callPolicy'] })} className={textInputClass()}><option>自动调用</option><option>需人工确认</option><option>仅测试</option></select></div>
              <div><FieldLabel label="超时毫秒" /><input type="number" min="1000" step="500" value={selectedMcpConfig.timeoutMs} onChange={event => updateMcpRuntime(selectedMcpServer.id, { timeoutMs: Number(event.target.value || 0) })} className={textInputClass()} /></div>
              <div><FieldLabel label="失败重试次数" /><input type="number" min="0" max="5" value={selectedMcpConfig.retryCount} onChange={event => updateMcpRuntime(selectedMcpServer.id, { retryCount: Number(event.target.value || 0) })} className={textInputClass()} /></div>
            </div>
            <div className="mt-5 rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm leading-6 text-violet-900"><b>当前调用边界</b><br />{selectedMcpConfig.callPolicy === '自动调用' ? 'Agent 可在工作流中自动调用已启用工具。' : selectedMcpConfig.callPolicy === '需人工确认' ? 'Agent 生成调用建议，等待人工确认后执行。' : '仅用于连接测试，不进入正式任务执行。'}</div>
          </> : <EmptyState title="暂无 MCP 服务" description="当前没有可配置的 MCP 服务。" />}
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">工具范围</h3>
            {selectedMcpServer && selectedMcpConfig ? <div className="mt-4 space-y-3">{selectedMcpServer.tools.map(tool => {
              const enabled = selectedMcpConfig.enabledTools.includes(tool)
              return <button key={tool} type="button" onClick={() => toggleMcpTool(selectedMcpServer, tool)} className={cx('flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition', enabled ? 'border-violet-200 bg-violet-50 text-violet-900' : 'border-slate-200 bg-slate-50 text-slate-600')}><span className="text-sm font-medium">{tool}</span><span className={enabled ? 'text-violet-700' : 'text-slate-400'}>{enabled ? '已启用' : '未启用'}</span></button>
            })}</div> : <p className="mt-4 text-sm text-slate-500">请选择 MCP 服务。</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">配置动作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={() => onToast('MCP 配置已保存到当前 Agent', 'success')}>保存 MCP 配置</Button>
              <Button className="w-full" variant="secondary" onClick={() => selectedMcpServer && onToast(`${selectedMcpServer.name} 连接测试通过（模拟）`, 'success')}>测试连接</Button>
              <Button className="w-full" variant="ghost" onClick={() => selectedMcpServer && setMcpRuntimeConfig(current => ({ ...current, [selectedMcpServer.id]: createDefaultMcpRuntimeConfig(selectedMcpServer) }))}>恢复默认配置</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>}

    {pageView === 'skills' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('skills')}
      <div className="grid grid-cols-[340px_minmax(0,1fr)_360px] gap-5">
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Skill 目录</h2><Badge tone="green">{selectedAgent.skillIds.length} 已绑定</Badge></div>
          <p className="mt-1 text-sm leading-6 text-slate-500">按能力类别选择 Skill，再配置触发方式、阈值和输出格式。</p>
          <div className="mt-5 space-y-5">{Array.from(new Set(skills.map(skill => skill.category))).map(category => <div key={category}>
            <div className="mb-2 text-xs font-bold uppercase text-slate-400">{category}</div>
            <div className="space-y-2">{skills.filter(skill => skill.category === category).map(skill => {
              const bound = selectedSkillSet.has(skill.id)
              const active = selectedSkill?.id === skill.id
              return <button key={skill.id} type="button" onClick={() => setSelectedSkillId(skill.id)} className={cx('w-full rounded-xl border px-4 py-3 text-left transition', active ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:bg-slate-50')}>
                <div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-900">{skill.name}</b><span className={cx('h-2.5 w-2.5 rounded-full', bound ? 'bg-emerald-500' : 'bg-slate-300')} /></div>
                <div className="mt-2 flex gap-2"><Badge tone={skill.level === '核心' ? 'green' : skill.level === '推荐' ? 'blue' : 'slate'}>{skill.level}</Badge><Badge tone={bound ? 'green' : 'slate'}>{bound ? '已绑定' : '未绑定'}</Badge></div>
              </button>
            })}</div>
          </div>)}</div>
        </aside>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {selectedSkill && selectedSkillConfig ? <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-900">{selectedSkill.name}</h2><Badge tone="slate">{selectedSkill.category}</Badge><Badge tone={selectedSkill.level === '核心' ? 'green' : selectedSkill.level === '推荐' ? 'blue' : 'slate'}>{selectedSkill.level}</Badge></div><p className="mt-2 text-sm leading-6 text-slate-500">{selectedSkill.summary}</p></div>
              <Toggle checked={selectedSkillSet.has(selectedSkill.id)} onChange={() => updateSelectedAgent(agent => ({ ...agent, skillIds: toggleArrayValue(agent.skillIds, selectedSkill.id) }))} label="绑定 Skill" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div><FieldLabel label="触发方式" /><select value={selectedSkillConfig.triggerMode} onChange={event => updateSkillRuntime(selectedSkill.id, { triggerMode: event.target.value as AgentSkillRuntimeConfig['triggerMode'] })} className={textInputClass()}><option>自动触发</option><option>规则命中</option><option>人工触发</option></select></div>
              <div><FieldLabel label="适用阶段" /><input value={selectedSkillConfig.applyStage} onChange={event => updateSkillRuntime(selectedSkill.id, { applyStage: event.target.value })} className={textInputClass()} /></div>
              <div><div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700"><span>置信度阈值</span><span>{selectedSkillConfig.confidenceThreshold}%</span></div><input type="range" min="50" max="98" value={selectedSkillConfig.confidenceThreshold} onChange={event => updateSkillRuntime(selectedSkill.id, { confidenceThreshold: Number(event.target.value) })} className="w-full accent-emerald-600" /></div>
              <div><FieldLabel label="输出格式" /><select value={selectedSkillConfig.outputFormat} onChange={event => updateSkillRuntime(selectedSkill.id, { outputFormat: event.target.value as AgentSkillRuntimeConfig['outputFormat'] })} className={textInputClass()}><option>结构化 JSON</option><option>自然语言摘要</option><option>证据矩阵</option></select></div>
              <div className="col-span-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"><div><b className="text-sm text-slate-900">人工复核</b><p className="mt-1 text-xs text-slate-500">开启后，Skill 输出会进入人工确认再影响任务结论。</p></div><Toggle checked={selectedSkillConfig.requireHumanReview} onChange={checked => updateSkillRuntime(selectedSkill.id, { requireHumanReview: checked })} label="人工复核" /></div>
              <div className="col-span-2"><FieldLabel label="安全边界 / Guardrail" /><textarea value={selectedSkillConfig.guardrail} onChange={event => updateSkillRuntime(selectedSkill.id, { guardrail: event.target.value })} className="min-h-[120px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" /></div>
            </div>
          </> : <EmptyState title="暂无 Skill" description="当前没有可配置的 Skill。" />}
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">配置摘要</h3>
            {selectedSkill && selectedSkillConfig ? <div className="mt-4 space-y-3 text-sm">
              {[
                ['触发', selectedSkillConfig.triggerMode],
                ['阶段', selectedSkillConfig.applyStage],
                ['阈值', `${selectedSkillConfig.confidenceThreshold}%`],
                ['输出', selectedSkillConfig.outputFormat],
                ['复核', selectedSkillConfig.requireHumanReview ? '需要' : '不需要'],
              ].map(([label, value]) => <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"><span className="text-slate-500">{label}</span><b className="text-slate-900">{value}</b></div>)}
            </div> : <p className="mt-4 text-sm text-slate-500">请选择 Skill。</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">配置动作</h3>
            <div className="mt-4 space-y-3">
              <Button className="w-full" onClick={() => onToast('Skill 配置已保存到当前 Agent', 'success')}>保存 Skill 配置</Button>
              <Button className="w-full" variant="secondary" onClick={() => selectedSkill && onToast(`${selectedSkill.name} 已完成模拟测试`, 'success')}>测试 Skill</Button>
              <Button className="w-full" variant="ghost" onClick={() => selectedSkill && setSkillRuntimeConfig(current => ({ ...current, [selectedSkill.id]: createDefaultSkillRuntimeConfig(selectedSkill) }))}>恢复默认配置</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>}

    {pageView === 'plan' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('plan')}
      <div className="grid grid-cols-[minmax(0,1fr)_520px] gap-5">
        <section className="space-y-5">
          <div className="grid grid-cols-3 gap-5">
            {[
              ['single', '单一 Agent', '适合清晰、固定、无需会诊的任务流程。', '单节点'],
              ['council', 'Agent 编排专家团', '多专家会诊后再进入人工审批。', '专家团'],
              ['multi', '多个 Agent 方案', '为不同职责拆分多个 Agent 构成协同执行。', '多节点'],
            ].map(([target, title, description, badge]) => <button key={target} type="button" onClick={() => applyPlanView(target as AgentPlanView)} className={cx('rounded-2xl border bg-white p-5 text-left shadow-sm transition', activePlanView === target ? 'border-blue-300 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/40')}><div className="flex items-center justify-between gap-3"><b className="text-base text-slate-900">{title}</b><Badge tone={target === 'multi' ? 'amber' : target === 'council' ? 'blue' : 'slate'}>{badge}</Badge></div><p className="mt-3 text-sm leading-6 text-slate-500">{description}</p></button>)}
          </div>
          {activePlanView === 'council' && <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">专家团模板</h3><p className="mt-1 text-sm text-slate-500">选择当前 Agent 的专家团模板和会诊角色。</p></div><select value={selectedAgent.teamTemplateId} onChange={event => updateSelectedAgent(agent => ({ ...agent, teamTemplateId: event.target.value, compositionMode: '专家团' }))} className={textInputClass()}>{squads.map(squad => <option key={squad.id} value={squad.id}>{squad.name}</option>)}</select></div>{detailTeam?.squad && <><div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>{detailTeam.squad.name}</b> · {detailTeam.squad.style}<br />{detailTeam.squad.summary}</div><div className="mt-4 grid grid-cols-2 gap-3">{detailTeam.experts.map(expert => <div key={expert.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{expert.name}</b><Badge tone="slate">{expert.role}</Badge></div><p className="mt-2 text-sm text-slate-500">{expert.specialty}</p></div>)}</div></>}</div>}
          {activePlanView === 'multi' && <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">多 Agent 协作配置</h3><p className="mt-1 text-sm text-slate-500">选择协作 Agent，并定义当前方案是并行会诊还是审批闭环。</p></div><div className="flex flex-wrap gap-2">{['并行会诊', '审批闭环'].map(mode => <button key={mode} type="button" onClick={() => updateSelectedAgent(agent => ({ ...agent, compositionMode: mode as AgentDefinition['compositionMode'] }))} className={cx('rounded-full border px-3 py-1.5 text-sm transition', selectedAgent.compositionMode === mode ? 'border-[#0d3b87] bg-[#0d3b87] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50')}>{mode}</button>)}</div></div><div className="mt-5 grid grid-cols-2 gap-3">{agents.filter(agent => agent.id !== selectedAgent.id).map(agent => { const selected = selectedAgent.collaboratorIds.includes(agent.id); const model = models.find(item => item.id === agent.modelId); return <button key={agent.id} type="button" onClick={() => updateSelectedAgent(current => ({ ...current, collaboratorIds: toggleArrayValue(current.collaboratorIds, agent.id) }))} className={cx('rounded-2xl border p-4 text-left transition', selected ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50')}><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-slate-900">{agent.name}</b><Badge tone={renderAgentStatusTone(agent.status)}>{agent.status}</Badge></div><p className="mt-2 text-xs text-slate-500">{agent.stage} · {model?.name ?? '未选模型'}</p></button> })}</div></div>}
          {activePlanView === 'single' && <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600 shadow-sm"><h3 className="text-lg font-bold text-slate-900">单一 Agent 方案说明</h3><p className="mt-3">当前方案不引入协作 Agent 或专家团，由一个 Agent 结合已绑定的资源、MCP、Skill 与工作流独立完成任务。</p></div>}
        </section>
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="text-lg font-bold text-slate-900">方案架构图</h3><p className="mt-1 text-sm leading-6 text-slate-500">随当前方案切换实时更新。</p><div className="mt-5"><AgentArchitectureGraph nodes={detailArchitecture.nodes} edges={detailArchitecture.edges} /></div></aside>
      </div>
    </div>}

    {pageView === 'architecture' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('architecture')}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">方案架构图</h2><p className="mt-1 text-sm text-slate-500">左侧资源输入，中间当前 Agent，下方专家团，右侧协作 Agent 与 MCP 调用。</p></div><Badge tone="blue">{detailArchitecture.nodes.length} 节点</Badge></div><div className="mt-5"><AgentArchitectureGraph nodes={detailArchitecture.nodes} edges={detailArchitecture.edges} /></div></div>
    </div>}

    {pageView === 'test' && selectedAgent && <div className="space-y-5">
      {renderAgentSubpageHeader('test')}
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">配置测试</h2><p className="mt-1 text-sm text-slate-500">测试当前 Agent 的模型、工作流、资源、MCP、Skill 与方案配置是否完整。</p></div><Button onClick={runConfigurationTest}>运行配置测试</Button></div>
          {visibleReport ? <div className="mt-5 space-y-3">{visibleReport.checks.map(item => <div key={item.label} className={cx('rounded-xl border px-4 py-3 text-sm', item.passed ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700')}><div className="flex items-center justify-between gap-3"><b>{item.label}</b><span>{item.passed ? 'PASS' : 'FAIL'}</span></div><p className="mt-2 leading-6">{item.detail}</p></div>)}</div> : <p className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm leading-6 text-slate-500">尚未运行配置测试。建议在发布前执行一次测试。</p>}
        </section>
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="text-lg font-bold text-slate-900">测试摘要</h3><div className="mt-4 space-y-3">{[['模型', selectedModel?.name ?? '未设置'], ['Workflow', selectedWorkflow?.name ?? '未设置'], ['资源', `${selectedAgent.resourceIds.length} 项`], ['MCP', `${selectedAgent.mcpIds.length} 个`], ['Skill', `${selectedAgent.skillIds.length} 个`]].map(([label, value]) => <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm"><span className="text-slate-500">{label}</span><b className="text-slate-900">{value}</b></div>)}</div></aside>
      </div>
    </div>}

    {showAgentModal && <Modal title={editingAgentId ? '编辑 Agent 基础信息' : '新建 Agent'} onClose={() => { setEditingAgentId(null); setShowAgentModal(false); setAgentErrors({}) }} width="max-w-4xl">
      <div className="grid grid-cols-2 gap-4 p-6">
        <div><FieldLabel label="Agent 名称" required /><input value={agentDraft.name} onChange={event => setAgentDraft({ ...agentDraft, name: event.target.value })} className={textInputClass(agentErrors.name)} />{agentErrors.name && <p className="mt-1 text-xs text-red-600">{agentErrors.name}</p>}</div>
        <div><FieldLabel label="负责人" /><input value={agentDraft.owner} onChange={event => setAgentDraft({ ...agentDraft, owner: event.target.value })} className={textInputClass()} placeholder="例如：李思远" /></div>
        <div><FieldLabel label="执行阶段" required /><input value={agentDraft.stage} onChange={event => setAgentDraft({ ...agentDraft, stage: event.target.value })} className={textInputClass()} placeholder="例如：资格门控 / 售前推进" /></div>
        <div><FieldLabel label="状态" /><select value={agentDraft.status} onChange={event => setAgentDraft({ ...agentDraft, status: event.target.value as AgentDefinition['status'] })} className={textInputClass()}>{agentStatusOptions.map(status => <option key={status} value={status}>{status}</option>)}</select></div>
        <div className="col-span-2"><FieldLabel label="Agent 描述" required /><textarea value={agentDraft.description} onChange={event => setAgentDraft({ ...agentDraft, description: event.target.value })} className="min-h-[110px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" placeholder="说明这个 Agent 负责什么。" /></div>
        <div className="col-span-2"><FieldLabel label="Agent 目标" required /><textarea value={agentDraft.objective} onChange={event => setAgentDraft({ ...agentDraft, objective: event.target.value })} className={cx('min-h-[110px] w-full rounded-lg border px-3 py-2.5 text-sm leading-6', agentErrors.objective ? 'border-red-300 bg-red-50/50' : 'border-slate-300')} placeholder="例如：先完成资格判断，再决定是否进入立项。" />{agentErrors.objective && <p className="mt-1 text-xs text-red-600">{agentErrors.objective}</p>}</div>
        <div><FieldLabel label="默认模型" required /><select value={agentDraft.modelId} onChange={event => setAgentDraft({ ...agentDraft, modelId: event.target.value })} className={textInputClass(agentErrors.modelId)}>{models.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}</select>{agentErrors.modelId && <p className="mt-1 text-xs text-red-600">{agentErrors.modelId}</p>}</div>
        <div><FieldLabel label="默认工作流" required /><select value={agentDraft.workflowId} onChange={event => setAgentDraft({ ...agentDraft, workflowId: event.target.value })} className={textInputClass(agentErrors.workflowId)}>{workflows.map(workflow => <option key={workflow.id} value={workflow.id}>{workflow.name}</option>)}</select>{agentErrors.workflowId && <p className="mt-1 text-xs text-red-600">{agentErrors.workflowId}</p>}</div>
        <div><FieldLabel label="专家团模板" /><select value={agentDraft.teamTemplateId} onChange={event => setAgentDraft({ ...agentDraft, teamTemplateId: event.target.value })} className={textInputClass()}>{squads.map(squad => <option key={squad.id} value={squad.id}>{squad.name}</option>)}</select></div>
        <div><FieldLabel label="编排模式" /><select value={agentDraft.compositionMode} onChange={event => setAgentDraft({ ...agentDraft, compositionMode: event.target.value as AgentDraft['compositionMode'] })} className={textInputClass()}>{agentCompositionModeOptions.map(mode => <option key={mode} value={mode}>{mode}</option>)}</select></div>
        <div className="flex items-end justify-between rounded-xl border border-slate-200 px-4 py-3"><div><FieldLabel label="创建后立即启用" /><p className="text-xs text-slate-500">启用后会出现在运行中的 Agent 列表中。</p></div><Toggle checked={agentDraft.enabled} onChange={checked => setAgentDraft({ ...agentDraft, enabled: checked, status: checked && agentDraft.status === '草稿' ? '待发布' : agentDraft.status })} /></div>
        <div className="col-span-2 flex justify-end gap-3"><Button variant="secondary" onClick={() => { setEditingAgentId(null); setShowAgentModal(false); setAgentErrors({}) }}>取消</Button><Button onClick={saveAgent}>保存 Agent</Button></div>
      </div>
    </Modal>}
    {deleteAgentId && <Modal title="确认删除 Agent" onClose={() => setDeleteAgentId(null)}><div className="space-y-4 p-6"><p className="text-sm leading-6 text-slate-600">删除后将移除当前 Agent 及其配置。此操作不会影响其他 Agent 的资源和模型配置。</p><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setDeleteAgentId(null)}>取消</Button><Button variant="danger" onClick={confirmDeleteAgent}>确认删除</Button></div></div></Modal>}
  </div>
}

function AgentArchitectureGraph({ nodes, edges }: { nodes: AgentGraphNode[]; edges: Array<{ id: string; from: string; to: string; label: string }> }) {
  const graphWidth = agentGraphCanvas.width
  const graphHeight = agentGraphCanvas.height
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const graphRef = useRef<HTMLDivElement | null>(null)
  const nodeRefs = useRef(new Map<string, HTMLDivElement>())
  const panRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)
  const nodeDragRef = useRef<{ pointerId: number; nodeId: string; startX: number; startY: number; originX: number; originY: number; width: number; height: number } | null>(null)
  const hasCenteredInitialViewRef = useRef(false)
  const [measuredNodeBoxes, setMeasuredNodeBoxes] = useState<Record<string, AgentGraphNodeBox>>({})
  const [canvasTransform, setCanvasTransform] = useState<AgentGraphTransform>({ x: 0, y: 0, zoom: 1 })
  const [isPanning, setIsPanning] = useState(false)
  const [nodePositionOverrides, setNodePositionOverrides] = useState<Record<string, { x: number; y: number }>>({})
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null)
  const renderedNodes = useMemo(() => nodes.map(node => {
    const override = nodePositionOverrides[node.id]
    return override ? { ...node, x: override.x, y: override.y } : node
  }), [nodePositionOverrides, nodes])
  const toneStyles: Record<AgentGraphNode['tone'], string> = {
    blue: 'border-blue-200 bg-blue-50 text-blue-900 shadow-blue-100/70',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-900 shadow-emerald-100/70',
    amber: 'border-amber-200 bg-amber-50 text-amber-900 shadow-amber-100/70',
    purple: 'border-violet-200 bg-violet-50 text-violet-900 shadow-violet-100/70',
    slate: 'border-slate-200 bg-white text-slate-800 shadow-slate-100/70',
  }
  const laneLabels: Record<AgentGraphNode['lane'], string> = {
    resource: '资源',
    lead: '主控',
    collaborator: '协作',
    mcp: 'MCP',
    expert: '专家',
  }
  const nodeMap = new Map(renderedNodes.map(node => [node.id, node]))
  const laneCounts = {
    resource: renderedNodes.filter(node => node.lane === 'resource').length,
    collaborator: renderedNodes.filter(node => node.lane === 'collaborator').length,
    mcp: renderedNodes.filter(node => node.lane === 'mcp').length,
    expert: renderedNodes.filter(node => node.lane === 'expert').length,
  }
  const edgeStyle = (label: string) => {
    if (label === '输入') return { stroke: '#60a5fa', marker: 'url(#agent-graph-arrow-blue)' }
    if (label === '分派') return { stroke: '#f59e0b', marker: 'url(#agent-graph-arrow-amber)' }
    if (label === '调用') return { stroke: '#8b5cf6', marker: 'url(#agent-graph-arrow-purple)' }
    return { stroke: '#64748b', marker: 'url(#agent-graph-arrow-slate)', dash: '6 5' }
  }
  const getNodeBox = (node: AgentGraphNode) => measuredNodeBoxes[node.id] ?? fallbackAgentGraphNodeBox(node)
  const connectorLabels = [
    { visible: laneCounts.resource > 0, text: '资源输入', x: 310, y: 232, fill: '#2563eb' },
    { visible: laneCounts.collaborator > 0, text: '任务分派', x: 690, y: 154, fill: '#b45309' },
    { visible: laneCounts.mcp > 0, text: '工具调用', x: 690, y: 430, fill: '#7c3aed' },
    { visible: laneCounts.expert > 0, text: '专家会诊', x: 460, y: 424, fill: '#475569' },
  ]
  const graphTransformStyle = {
    width: graphWidth,
    height: graphHeight,
    transform: `translate3d(${canvasTransform.x}px, ${canvasTransform.y}px, 0) scale(${canvasTransform.zoom})`,
    transformOrigin: '0 0',
  }
  const gridSize = 24 * canvasTransform.zoom
  const gridStyle = {
    backgroundImage: 'radial-gradient(circle, rgba(148, 163, 184, 0.42) 1px, transparent 1px)',
    backgroundPosition: `${canvasTransform.x}px ${canvasTransform.y}px`,
    backgroundSize: `${gridSize}px ${gridSize}px`,
  }
  const zoomPercent = Math.round(canvasTransform.zoom * 100)

  useEffect(() => {
    const validNodeIds = new Set(nodes.map(node => node.id))
    setNodePositionOverrides(previous => {
      const entries = Object.entries(previous).filter(([nodeId]) => validNodeIds.has(nodeId))
      return entries.length === Object.keys(previous).length ? previous : Object.fromEntries(entries)
    })
  }, [nodes])

  useLayoutEffect(() => {
    const graphElement = graphRef.current
    if (!graphElement) return

    let frameId: number | null = null
    let disposed = false

    const measure = () => {
      if (disposed) return

      const nextBoxes: Record<string, AgentGraphNodeBox> = {}

      renderedNodes.forEach(node => {
        const nodeElement = nodeRefs.current.get(node.id)
        if (!nodeElement) return

        const left = roundAgentGraphCoordinate(nodeElement.offsetLeft - nodeElement.offsetWidth / 2)
        const right = roundAgentGraphCoordinate(nodeElement.offsetLeft + nodeElement.offsetWidth / 2)
        const top = roundAgentGraphCoordinate(nodeElement.offsetTop - nodeElement.offsetHeight / 2)
        const bottom = roundAgentGraphCoordinate(nodeElement.offsetTop + nodeElement.offsetHeight / 2)

        nextBoxes[node.id] = {
          left,
          right,
          top,
          bottom,
          centerX: roundAgentGraphCoordinate((left + right) / 2),
          centerY: roundAgentGraphCoordinate((top + bottom) / 2),
        }
      })

      setMeasuredNodeBoxes(previous => areAgentGraphNodeBoxesEqual(previous, nextBoxes) ? previous : nextBoxes)
    }

    const scheduleMeasure = () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      frameId = window.requestAnimationFrame(() => {
        frameId = null
        measure()
      })
    }

    scheduleMeasure()

    const resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(graphElement)
    renderedNodes.forEach(node => {
      const nodeElement = nodeRefs.current.get(node.id)
      if (nodeElement) resizeObserver.observe(nodeElement)
    })
    window.addEventListener('resize', scheduleMeasure)
    void document.fonts.ready.then(scheduleMeasure)

    return () => {
      disposed = true
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [graphHeight, graphWidth, renderedNodes])

  useLayoutEffect(() => {
    const viewportElement = viewportRef.current
    if (!viewportElement || hasCenteredInitialViewRef.current) return

    const viewportRect = viewportElement.getBoundingClientRect()
    setCanvasTransform(centerAgentGraphTransform(viewportRect.width, viewportRect.height))
    hasCenteredInitialViewRef.current = true
  }, [])

  const zoomAroundViewportCenter = useCallback((nextZoomValue: number) => {
    const viewportRect = viewportRef.current?.getBoundingClientRect()
    const origin = viewportRect ? { x: viewportRect.width / 2, y: viewportRect.height / 2 } : { x: graphWidth / 2, y: graphHeight / 2 }
    setCanvasTransform(transform => zoomAgentGraphTransform(transform, nextZoomValue, origin))
  }, [graphHeight, graphWidth])

  const handleZoomIn = () => zoomAroundViewportCenter(canvasTransform.zoom * agentGraphZoom.step)
  const handleZoomOut = () => zoomAroundViewportCenter(canvasTransform.zoom / agentGraphZoom.step)
  const handleResetZoom = () => {
    const viewportRect = viewportRef.current?.getBoundingClientRect()
    setCanvasTransform(viewportRect ? centerAgentGraphTransform(viewportRect.width, viewportRect.height) : { x: 0, y: 0, zoom: 1 })
  }
  const handleFitToViewport = () => {
    const viewportRect = viewportRef.current?.getBoundingClientRect()
    if (!viewportRect) return
    setCanvasTransform(fitAgentGraphTransform(viewportRect.width, viewportRect.height, 32))
  }
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    const viewportRect = event.currentTarget.getBoundingClientRect()
    const origin = { x: event.clientX - viewportRect.left, y: event.clientY - viewportRect.top }
    const zoomDelta = event.deltaY > 0 ? 1 / agentGraphZoom.step : agentGraphZoom.step
    setCanvasTransform(transform => zoomAgentGraphTransform(transform, transform.zoom * zoomDelta, origin))
  }
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    panRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: canvasTransform.x, originY: canvasTransform.y }
    setIsPanning(true)
  }
  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    setCanvasTransform(transform => ({
      ...transform,
      x: roundAgentGraphCoordinate(pan.originX + event.clientX - pan.startX),
      y: roundAgentGraphCoordinate(pan.originY + event.clientY - pan.startY),
    }))
  }
  const finishPanning = (event: React.PointerEvent<HTMLDivElement>) => {
    if (panRef.current?.pointerId === event.pointerId) {
      panRef.current = null
      setIsPanning(false)
    }
  }
  const wouldOverlapAnotherNode = (nodeId: string, nextX: number, nextY: number, width: number, height: number) => {
    const candidateBox = createAgentGraphNodeBox(nextX, nextY, width, height)
    return renderedNodes.some(otherNode => {
      if (otherNode.id === nodeId) return false
      const otherBox = measuredNodeBoxes[otherNode.id] ?? fallbackAgentGraphNodeBox(otherNode)
      return doAgentGraphNodeBoxesOverlap(candidateBox, inflateAgentGraphNodeBox(otherBox, agentGraphNodeGutter))
    })
  }
  const handleNodePointerDown = (event: React.PointerEvent<HTMLDivElement>, node: AgentGraphNode) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = getNodeBox(node)
    nodeDragRef.current = {
      pointerId: event.pointerId,
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y,
      width: roundAgentGraphCoordinate(box.right - box.left),
      height: roundAgentGraphCoordinate(box.bottom - box.top),
    }
    setDraggingNodeId(node.id)
  }
  const handleNodePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = nodeDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    event.stopPropagation()
    const nextRawX = drag.originX + (event.clientX - drag.startX) / canvasTransform.zoom
    const nextRawY = drag.originY + (event.clientY - drag.startY) / canvasTransform.zoom
    const nextPosition = clampAgentGraphNodePosition(nextRawX, nextRawY, drag.width, drag.height, agentGraphNodeGutter)

    if (wouldOverlapAnotherNode(drag.nodeId, nextPosition.x, nextPosition.y, drag.width, drag.height)) return

    setNodePositionOverrides(previous => ({
      ...previous,
      [drag.nodeId]: nextPosition,
    }))
  }
  const finishNodeDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    if (nodeDragRef.current?.pointerId === event.pointerId) {
      event.stopPropagation()
      nodeDragRef.current = null
      setDraggingNodeId(null)
    }
  }

  return <div
    ref={viewportRef}
    data-testid="agent-graph-viewport"
    className={cx('relative h-[620px] select-none touch-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-50', isPanning ? 'cursor-grabbing' : 'cursor-grab')}
    onPointerDown={handlePointerDown}
    onPointerMove={handlePointerMove}
    onPointerUp={finishPanning}
    onPointerCancel={finishPanning}
    onWheel={handleWheel}
  >
    <div aria-hidden className="absolute inset-0 bg-white" />
    <div aria-hidden className="absolute inset-0" style={gridStyle} />
    <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur">
      <button type="button" aria-label="缩小架构图" title="缩小" onClick={handleZoomOut} disabled={canvasTransform.zoom <= agentGraphZoom.min} className="grid h-8 w-8 place-items-center rounded-md text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40">−</button>
      <span data-testid="agent-graph-zoom" className="min-w-14 text-center text-xs font-bold text-slate-600">{zoomPercent}%</span>
      <button type="button" aria-label="放大架构图" title="放大" onClick={handleZoomIn} disabled={canvasTransform.zoom >= agentGraphZoom.max} className="grid h-8 w-8 place-items-center rounded-md text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40">+</button>
      <button type="button" aria-label="按窗口适配架构图" title="适配" onClick={handleFitToViewport} className="h-8 rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">适配</button>
      <button type="button" aria-label="恢复架构图为原始大小" title="原始大小" onClick={handleResetZoom} className="h-8 rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">1:1</button>
    </div>
    <div
      ref={graphRef}
      data-testid="agent-architecture-graph"
      data-zoom={canvasTransform.zoom}
      data-pan-x={canvasTransform.x}
      data-pan-y={canvasTransform.y}
      className="absolute left-0 top-0"
      style={graphTransformStyle}
    >
      <svg width={graphWidth} height={graphHeight} viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="absolute left-0 top-0">
        <defs>
          {[
            ['blue', '#60a5fa'],
            ['amber', '#f59e0b'],
            ['purple', '#8b5cf6'],
            ['slate', '#64748b'],
          ].map(([name, color]) => <marker key={name} id={`agent-graph-arrow-${name}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill={color} /></marker>)}
        </defs>
        <rect x="24" y="52" width="250" height="370" rx="18" fill="#eff6ff" stroke="#dbeafe" />
        <rect x="318" y="52" width="300" height="370" rx="18" fill="#ecfdf5" stroke="#d1fae5" />
        <rect x="144" y="440" width="612" height="168" rx="18" fill="#f8fafc" stroke="#e2e8f0" />
        <rect x="758" y="52" width="178" height="288" rx="18" fill="#fff7ed" stroke="#fed7aa" />
        <rect x="758" y="334" width="178" height="274" rx="18" fill="#f5f3ff" stroke="#ddd6fe" />
        <text x="64" y="82" fill="#2563eb" fontSize="13" fontWeight="700">资源输入</text>
        <text x="356" y="82" fill="#047857" fontSize="13" fontWeight="700">主控与会诊</text>
        <text x="850" y="82" fill="#b45309" fontSize="13" fontWeight="700" textAnchor="middle">协作 Agent</text>
        <text x="850" y="326" fill="#7c3aed" fontSize="13" fontWeight="700" textAnchor="middle">MCP 工具</text>
        {edges.map(edge => {
          const from = nodeMap.get(edge.from)
          const to = nodeMap.get(edge.to)
          if (!from || !to) return null
          const style = edgeStyle(edge.label)
          const path = buildAgentGraphEdgePath(from, to, getNodeBox(from), getNodeBox(to))
          return <g key={edge.id}>
            <path data-edge-id={edge.id} data-edge-from={edge.from} data-edge-to={edge.to} d={path} fill="none" stroke={style.stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={style.dash} markerEnd={style.marker} />
          </g>
        })}
        {connectorLabels.filter(item => item.visible).map(item => <g key={item.text}>
          <rect x={item.x - 36} y={item.y - 13} width="72" height="24" rx="12" fill="white" stroke="#e2e8f0" />
          <text x={item.x} y={item.y + 4} fill={item.fill} fontSize="11" fontWeight="700" textAnchor="middle">{item.text}</text>
        </g>)}
      </svg>
      {renderedNodes.map(node => <div key={node.id} ref={element => { if (element) nodeRefs.current.set(node.id, element); else nodeRefs.current.delete(node.id) }} data-node-id={node.id} className={cx('absolute z-10 flex min-h-[64px] w-[170px] -translate-x-1/2 -translate-y-1/2 cursor-move flex-col justify-center rounded-xl border px-3 py-1.5 text-left shadow-sm outline outline-[4px] outline-white/95 transition-[box-shadow,outline-color]', toneStyles[node.tone], draggingNodeId === node.id && 'z-30 shadow-lg outline-blue-200')} style={{ left: `${(node.x / graphWidth) * 100}%`, top: `${(node.y / graphHeight) * 100}%` }} onPointerDown={event => handleNodePointerDown(event, node)} onPointerMove={handleNodePointerMove} onPointerUp={finishNodeDragging} onPointerCancel={finishNodeDragging}>
        <div className="text-[10px] font-semibold leading-4 opacity-70">{laneLabels[node.lane]}</div>
        <b className="mt-0.5 block line-clamp-2 text-[13px] leading-4">{node.label}</b>
        <span className="mt-0.5 block text-[11px] leading-4 opacity-80">{node.meta}</span>
      </div>)}
    </div>
  </div>
}

function SettingsPage({
  onToast,
  models,
  onModelsChange,
}: {
  onToast: (text: string, type?: ToastType) => void
  models: AgentModelProfile[]
  onModelsChange: (models: AgentModelProfile[]) => void
}) {
  type SettingsSection = 'models' | 'quickstart' | 'overview' | 'extraction' | 'agent' | 'upload' | 'raw'

  const [activeSection, setActiveSection] = useState<SettingsSection>('models')
  const [activeApiId, setActiveApiId] = useState('bid-extract')
  const [pastedText, setPastedText] = useState('')
  const [rawSearch, setRawSearch] = useState('')
  const [activeModelId, setActiveModelId] = useState(models[0]?.id ?? '')
  const [modelDrafts, setModelDrafts] = useState<AgentModelProfile[]>(() => models.map(cloneModelProfile))

  useEffect(() => {
    fetch('/settings-pasted-text.txt')
      .then(response => response.ok ? response.text() : Promise.reject(new Error('load failed')))
      .then(setPastedText)
      .catch(() => setPastedText(''))
  }, [])

  useEffect(() => {
    setModelDrafts(models.map(cloneModelProfile))
  }, [models])

  useEffect(() => {
    if (activeModelId && modelDrafts.some(model => model.id === activeModelId)) return
    setActiveModelId(modelDrafts[0]?.id ?? '')
  }, [activeModelId, modelDrafts])

  const settings = [
    ['数据同步', '每日 08:00 自动拉取公开招投标线索', '已启用'],
    ['资格门控', '资格失败项目禁止进入 P0 推荐', '强制'],
    ['邮件发送', '发送前需人工确认收件人与附件', '已启用'],
    ['审计留痕', '保留 Agent 判断、人工审批与任务写入记录', '已启用'],
  ]
  const apiDocs = [
    {
      id: 'bid-extract',
      method: 'POST',
      path: '/api/v1/bid/extract',
      name: '招标文件信息抽取',
      module: '信息抽取',
      level: '基础',
      purpose: '从招标公告、标书 PDF、DOCX 或文本中抽取项目名称、招标人、资质要求、业务范围和联系方式。',
      request: ['file_path: 招标文件路径', 'model: 使用模型，默认 gpt-4o', 'extract_fields: 可选字段范围', 'include_raw_text: 是否返回原文片段'],
      response: ['元信息', '基础信息', '目标客户筛选', '业务范围筛选', '资质要求', '数据源', '联系方式'],
      curl: `curl -X POST http://localhost:8000/api/v1/bid/extract \\
  -H "Content-Type: application/json" \\
  -d '{"file_path":"data_io/sample_input/bid_sample.txt","model":"gpt-4o"}'`,
      python: `from api_requests import BidExtractionRequest

payload = BidExtractionRequest(
    file_path="data_io/sample_input/bid_sample.txt",
    model="gpt-4o"
)`,
    },
    {
      id: 'company-extract',
      method: 'POST',
      path: '/api/v1/company/extract',
      name: '公司信息抽取',
      module: '信息抽取',
      level: '基础',
      purpose: '从公司介绍、官网资料或资质包中抽取公司基础信息、业务能力和资质状态。',
      request: ['file_path: 公司资料文件路径', 'model: 使用模型', 'company_schema: 字段模板', 'strict_mode: 是否严格按字段输出'],
      response: ['元信息', 'A. 基础信息', 'B. 产品与业务能力', 'C. 公司资质筛选', 'D. 项目案例与合作经验'],
      curl: `curl -X POST http://localhost:8000/api/v1/company/extract \\
  -H "Content-Type: application/json" \\
  -d '{"file_path":"data_io/sample_input/company_sample.txt","model":"gpt-4o"}'`,
      python: `from api_requests import CompanyExtractionRequest

payload = CompanyExtractionRequest(
    file_path="data_io/sample_input/company_sample.txt",
    model="gpt-4o"
)`,
    },
    {
      id: 'upload-csv',
      method: 'POST',
      path: '/api/v1/agent/bid/upload/csv',
      name: '上传 CSV 线索数据',
      module: 'Agent 封装',
      level: '批量导入',
      purpose: '导入线索清单，字段包括线索编号、线索名称、招标人、项目名称、文件路径、文件类型和备注。',
      request: ['file: CSV 文件', 'mapping: 字段映射配置', 'task_name: 任务名称', 'dedupe: 是否去重'],
      response: ['task_id', 'uploaded_count', 'valid_count', 'invalid_rows', 'next_step'],
      curl: `curl -X POST http://localhost:8000/api/v1/agent/bid/upload/csv \\
  -F "file=@agent_config/csv_template.csv" \\
  -F "task_name=主机厂招标线索导入"`,
      python: `import requests

with open("agent_config/csv_template.csv", "rb") as file:
    response = requests.post(
        "http://localhost:8000/api/v1/agent/bid/upload/csv",
        files={"file": file},
        data={"task_name": "主机厂招标线索导入"}
    )`,
    },
    {
      id: 'upload-zip',
      method: 'POST',
      path: '/api/v1/agent/bid/upload/zip',
      name: '上传 PDF 压缩包',
      module: 'Agent 封装',
      level: '批量导入',
      purpose: '上传包含 manifest.csv 和多个 PDF/DOCX 标书文件的压缩包，系统按每条线索关联对应标书。',
      request: ['file: ZIP 压缩包', 'manifest.csv: 线索清单', 'auto_extract: 上传后是否自动抽取', 'tag_strategy: 标签策略'],
      response: ['task_id', 'package_files', 'lead_file_pairs', 'missing_files', 'processing_status'],
      curl: `curl -X POST http://localhost:8000/api/v1/agent/bid/upload/zip \\
  -F "file=@bids_package.zip" \\
  -F "auto_extract=true"`,
      python: `import requests

with open("bids_package.zip", "rb") as file:
    response = requests.post(
        "http://localhost:8000/api/v1/agent/bid/upload/zip",
        files={"file": file},
        data={"auto_extract": "true"}
    )`,
    },
    {
      id: 'task-status',
      method: 'GET',
      path: '/api/v1/agent/bid/task/{task_id}',
      name: '查询任务状态',
      module: 'Agent 封装',
      level: '任务追踪',
      purpose: '查询 CSV/ZIP 上传后的处理进度，包括解析、抽取、打标签和结论生成阶段。',
      request: ['task_id: 上传任务 ID'],
      response: ['task_id', 'status', 'progress', 'current_step', 'processed_count', 'failed_count'],
      curl: `curl http://localhost:8000/api/v1/agent/bid/task/task_20260627_001`,
      python: `import requests

response = requests.get(
    "http://localhost:8000/api/v1/agent/bid/task/task_20260627_001"
)`,
    },
    {
      id: 'task-results',
      method: 'GET',
      path: '/api/v1/agent/bid/results/{task_id}',
      name: '获取抽取结果',
      module: 'Agent 封装',
      level: '结果读取',
      purpose: '获取每条线索的抽取字段、标签、匹配分、推荐动作和 Agent 结论。',
      request: ['task_id: 任务 ID', 'include_tags: 是否包含标签', 'format: json'],
      response: ['lead_id', 'lead_name', 'status', 'tags', 'conclusion', 'match_score', 'recommendation'],
      curl: `curl http://localhost:8000/api/v1/agent/bid/results/task_20260627_001?include_tags=true`,
      python: `import requests

response = requests.get(
    "http://localhost:8000/api/v1/agent/bid/results/task_20260627_001",
    params={"include_tags": "true"}
)`,
    },
    {
      id: 'task-export',
      method: 'GET',
      path: '/api/v1/agent/bid/export/{task_id}',
      name: '导出结果',
      module: 'Agent 封装',
      level: '结果导出',
      purpose: '把任务结果导出为 JSON、CSV 或供后台展示的结构化文件。',
      request: ['task_id: 任务 ID', 'format: csv/json/xlsx', 'only_success: 是否只导出成功项'],
      response: ['download_url', 'file_name', 'file_size', 'expires_at'],
      curl: `curl -OJ "http://localhost:8000/api/v1/agent/bid/export/task_20260627_001?format=csv"`,
      python: `import requests

response = requests.get(
    "http://localhost:8000/api/v1/agent/bid/export/task_20260627_001",
    params={"format": "csv"}
)`,
    },
  ]
  const activeApi = apiDocs.find(api => api.id === activeApiId) ?? apiDocs[0]
  const activeModelDraft = modelDrafts.find(model => model.id === activeModelId) ?? modelDrafts[0] ?? null
  const enabledModelCount = modelDrafts.filter(model => model.enabled).length
  const connectedModelCount = modelDrafts.filter(model => model.accessStatus === '已接入').length
  const avgInputPrice = modelDrafts.length ? modelDrafts.reduce((sum, model) => sum + model.inputPrice, 0) / modelDrafts.length : 0
  const hasModelDraftChanges = JSON.stringify(modelDrafts) !== JSON.stringify(models)
  const rawLineCount = pastedText ? pastedText.split(/\r?\n/).length : 0
  const rawCharacterCount = pastedText.length
  const highlightedRawText = rawSearch.trim()
    ? pastedText.split(rawSearch.trim()).join(`<<${rawSearch.trim()}>>`)
    : pastedText
  const navItems: Array<{ key: SettingsSection; label: string; description: string }> = [
    { key: 'models', label: '大模型配置', description: '全局模型目录、参数、限额和计费' },
    { key: 'quickstart', label: '快速入门', description: '新手 4 步理解配置路径' },
    { key: 'overview', label: '接口总览', description: '7 个 API 的入口地图' },
    { key: 'extraction', label: '信息抽取接口', description: '招标与公司抽取配置' },
    { key: 'agent', label: 'Agent 封装接口', description: 'CSV/ZIP、任务、结果、导出' },
    { key: 'upload', label: '上传与标签', description: '线索文件、标书包、标签体系' },
    { key: 'raw', label: '粘贴原文', description: '完整展示上传粘贴文本' },
  ]

  const updateModelDraft = (patch: Partial<AgentModelProfile>) => {
    if (!activeModelDraft) return
    setModelDrafts(current => current.map(model => model.id === activeModelDraft.id ? {
      ...model,
      ...patch,
      strengths: patch.strengths ?? model.strengths,
    } : model))
  }

  const saveModelDrafts = () => {
    onModelsChange(modelDrafts.map(cloneModelProfile))
    onToast('大模型配置已保存')
  }

  const restoreActiveModelDraft = () => {
    if (!activeModelDraft) return
    const source = models.find(model => model.id === activeModelDraft.id) ?? findDefaultModelProfile(activeModelDraft.id)
    if (!source) return
    setModelDrafts(current => current.map(model => model.id === activeModelDraft.id ? cloneModelProfile(source) : model))
    onToast(`已恢复 ${activeModelDraft.name} 的保存配置`, 'info')
  }

  const addModelDraft = () => {
    const nextModel: AgentModelProfile = {
      id: `custom-model-${Date.now()}`,
      name: '自定义模型',
      provider: '自定义供应商',
      contextWindow: '128K',
      latency: '中',
      strengths: ['待补充场景'],
      enabled: true,
      accessStatus: '待配置',
      endpoint: '',
      deployment: 'custom-deployment',
      inputPrice: 10,
      outputPrice: 40,
      currency: 'CNY',
      rpm: 60,
      tpm: 200000,
      defaultTemperature: 0.2,
      defaultMaxTokens: 4000,
    }
    setModelDrafts(current => [...current, nextModel])
    setActiveModelId(nextModel.id)
    setActiveSection('models')
  }

  const duplicateModelDraft = () => {
    if (!activeModelDraft) return
    const duplicated: AgentModelProfile = {
      ...cloneModelProfile(activeModelDraft),
      id: `${activeModelDraft.id}-copy-${Date.now()}`,
      name: `${activeModelDraft.name} 副本`,
      accessStatus: '待配置',
      deployment: `${activeModelDraft.deployment}-copy`,
    }
    setModelDrafts(current => [...current, duplicated])
    setActiveModelId(duplicated.id)
    onToast('已复制当前模型配置')
  }

  const copyText = (text: string, label = '内容') => {
    if (!navigator.clipboard) {
      onToast('当前浏览器不支持复制 API', 'error')
      return
    }
    navigator.clipboard.writeText(text).then(() => onToast(`${label}已复制`)).catch(() => onToast('复制失败', 'error'))
  }

  return <div className="space-y-5">
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">系统设置</h1>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-500">集中维护系统的运行策略、全局大模型目录、7 个后端 API 接口文档、Agent 封装配置、上传规范、标签体系，以及本次上传粘贴文本的完整原文。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setActiveSection('models')}>查看模型配置</Button>
          <Button variant="secondary" onClick={() => setActiveSection('raw')}>查看粘贴原文</Button>
          <Button onClick={() => onToast('系统设置已保存（Demo 模拟）')}>保存设置</Button>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-5">
      <aside className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="px-1 text-sm font-bold text-slate-900">配置导航</h2>
          <div className="mt-3 space-y-2">
            {navItems.map(item => <button key={item.key} type="button" onClick={() => setActiveSection(item.key)} className={cx('w-full rounded-xl border px-4 py-3 text-left transition', activeSection === item.key ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:border-slate-200 hover:bg-slate-50')}>
              <b className="block text-sm text-slate-900">{item.label}</b>
              <span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span>
            </button>)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">运行策略</h2>
          <div className="mt-4 space-y-3">
            {settings.map(([title, description, status]) => <div key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-start justify-between gap-3"><b className="text-sm text-slate-900">{title}</b><Badge tone={status === '强制' ? 'blue' : 'green'}>{status}</Badge></div>
              <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
            </div>)}
          </div>
        </div>
      </aside>

      <main className="min-w-0 space-y-5">
        {activeSection === 'models' && <div className="space-y-5">
          <div className="grid grid-cols-4 gap-4">
            {[
              ['模型总数', `${modelDrafts.length}`, '已纳入系统设置统一维护'],
              ['已启用', `${enabledModelCount}`, '可被 Agent 直接选择'],
              ['已接入', `${connectedModelCount}`, '具备明确接入参数'],
              ['平均输入单价', `¥${avgInputPrice.toFixed(1)}`, '按百万 tokens 估算'],
            ].map(([label, value, detail]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="text-xs text-slate-500">{label}</span>
              <b className="mt-2 block text-2xl text-slate-900">{value}</b>
              <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
            </div>)}
          </div>

          <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-5">
            <aside className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">模型目录</h2>
                    <p className="mt-1 text-sm text-slate-500">按供应商、接入状态和成本统一管理。</p>
                  </div>
                  <Badge tone={hasModelDraftChanges ? 'amber' : 'green'}>{hasModelDraftChanges ? '未保存' : '已同步'}</Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button className="flex-1" onClick={addModelDraft}>新增模型</Button>
                  <Button className="flex-1" variant="secondary" onClick={duplicateModelDraft} disabled={!activeModelDraft}>复制当前</Button>
                </div>
                <div className="mt-5 space-y-3">
                  {modelDrafts.map(model => {
                    const selected = model.id === activeModelId
                    const pricing = resolveModelPricing(model)
                    return <button key={model.id} type="button" onClick={() => setActiveModelId(model.id)} className={cx('w-full rounded-2xl border p-4 text-left transition', selected ? 'border-blue-300 bg-blue-50' : 'border-slate-200 hover:bg-slate-50')}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <b className="text-sm text-slate-900">{model.name}</b>
                            <Badge tone="slate">{model.provider}</Badge>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">{model.contextWindow} · {model.deployment}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Badge tone={renderLatencyTone(model.latency)}>{model.latency} 延迟</Badge>
                            <Badge tone={renderModelAccessTone(model.accessStatus)}>{model.accessStatus}</Badge>
                            <Badge tone={model.enabled ? 'green' : 'slate'}>{model.enabled ? '已启用' : '已停用'}</Badge>
                          </div>
                        </div>
                        <span className={cx('mt-1 h-2.5 w-2.5 rounded-full', model.enabled ? 'bg-emerald-500' : 'bg-slate-300')} />
                      </div>
                      <p className="mt-3 text-xs text-slate-500">输入 ¥{pricing.input}/百万 · 输出 ¥{pricing.output}/百万</p>
                    </button>
                  })}
                </div>
              </div>
            </aside>

            <section className="space-y-5">
              {activeModelDraft ? <>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="blue">大模型配置管理</Badge>
                        <Badge tone={renderModelAccessTone(activeModelDraft.accessStatus)}>{activeModelDraft.accessStatus}</Badge>
                        <Badge tone={activeModelDraft.enabled ? 'green' : 'slate'}>{activeModelDraft.enabled ? '已启用' : '已停用'}</Badge>
                      </div>
                      <h2 className="mt-3 text-xl font-bold text-slate-900">{activeModelDraft.name}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-500">全局模型配置会同步影响 Agent 管理中的模型选择、默认推理参数和费用估算。</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" onClick={restoreActiveModelDraft}>恢复已保存版本</Button>
                      <Button onClick={saveModelDrafts}>保存模型配置</Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900">基础信息</h3>
                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <div><FieldLabel label="模型名称" /><input value={activeModelDraft.name} onChange={event => updateModelDraft({ name: event.target.value })} className={textInputClass()} /></div>
                      <div><FieldLabel label="供应商" /><input value={activeModelDraft.provider} onChange={event => updateModelDraft({ provider: event.target.value })} className={textInputClass()} /></div>
                      <div><FieldLabel label="上下文窗口" /><input value={activeModelDraft.contextWindow} onChange={event => updateModelDraft({ contextWindow: event.target.value })} className={textInputClass()} /></div>
                      <div><FieldLabel label="部署标识" /><input value={activeModelDraft.deployment} onChange={event => updateModelDraft({ deployment: event.target.value })} className={textInputClass()} /></div>
                      <div><FieldLabel label="接入状态" /><select value={activeModelDraft.accessStatus} onChange={event => updateModelDraft({ accessStatus: event.target.value as AgentModelProfile['accessStatus'] })} className={textInputClass()}>{['已接入', '测试中', '待配置'].map(item => <option key={item} value={item}>{item}</option>)}</select></div>
                      <div><FieldLabel label="延迟等级" /><select value={activeModelDraft.latency} onChange={event => updateModelDraft({ latency: event.target.value as AgentModelProfile['latency'] })} className={textInputClass()}>{['低', '中', '高'].map(item => <option key={item} value={item}>{item}</option>)}</select></div>
                    </div>
                    <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <div>
                        <b className="text-sm text-slate-900">是否允许 Agent 选择</b>
                        <p className="mt-1 text-xs text-slate-500">停用后保留历史配置，但不建议分配给新 Agent。</p>
                      </div>
                      <Toggle checked={activeModelDraft.enabled} onChange={checked => updateModelDraft({ enabled: checked })} label={`${activeModelDraft.name} 是否启用`} />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900">接入与限额</h3>
                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <div className="col-span-2"><FieldLabel label="API Endpoint" /><input value={activeModelDraft.endpoint} onChange={event => updateModelDraft({ endpoint: event.target.value })} placeholder="https://api.openai.com/v1/responses" className={textInputClass()} /></div>
                      <div><FieldLabel label="RPM" /><input type="number" min="0" value={activeModelDraft.rpm} onChange={event => updateModelDraft({ rpm: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                      <div><FieldLabel label="TPM" /><input type="number" min="0" value={activeModelDraft.tpm} onChange={event => updateModelDraft({ tpm: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                      <div><FieldLabel label="默认 Temperature" /><input type="number" min="0" max="1" step="0.1" value={activeModelDraft.defaultTemperature} onChange={event => updateModelDraft({ defaultTemperature: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                      <div><FieldLabel label="默认 Max Tokens" /><input type="number" min="0" step="500" value={activeModelDraft.defaultMaxTokens} onChange={event => updateModelDraft({ defaultMaxTokens: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                    </div>
                    <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                      当前模型切换到 Agent 时，会自动带入这里的默认 `Temperature` 与 `Max Tokens`。
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">计费配置</h3>
                        <p className="mt-1 text-sm text-slate-500">统一维护每个模型的输入、输出成本，供 Agent 费用估算直接引用。</p>
                      </div>
                      <Badge tone="amber">全局生效</Badge>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-4">
                      <div><FieldLabel label="输入单价（¥ / 百万 tokens）" /><input type="number" min="0" value={activeModelDraft.inputPrice} onChange={event => updateModelDraft({ inputPrice: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                      <div><FieldLabel label="输出单价（¥ / 百万 tokens）" /><input type="number" min="0" value={activeModelDraft.outputPrice} onChange={event => updateModelDraft({ outputPrice: Number(event.target.value || 0) })} className={textInputClass()} /></div>
                      <div><FieldLabel label="币种" /><input value={activeModelDraft.currency} readOnly className={textInputClass()} /></div>
                    </div>
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <FieldLabel label="适用场景 / 模型优势" />
                      <textarea value={listToText(activeModelDraft.strengths)} onChange={event => updateModelDraft({ strengths: textToList(event.target.value) })} placeholder="每行一个场景，例如：复杂规则推理" className="min-h-[132px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" />
                      <p className="mt-2 text-xs text-slate-500">支持换行、逗号或顿号分隔。</p>
                    </div>
                  </div>

                  <aside className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="text-lg font-bold text-slate-900">当前摘要</h3>
                      <div className="mt-4 space-y-3">
                        {[
                          ['供应商', activeModelDraft.provider],
                          ['Endpoint', activeModelDraft.endpoint || '待配置'],
                          ['默认参数', `T=${activeModelDraft.defaultTemperature} / Max=${activeModelDraft.defaultMaxTokens}`],
                          ['限额', `${activeModelDraft.rpm} RPM / ${activeModelDraft.tpm.toLocaleString('zh-CN')} TPM`],
                          ['单价', `输入 ¥${activeModelDraft.inputPrice} / 输出 ¥${activeModelDraft.outputPrice}`],
                        ].map(([label, value]) => <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm"><span className="text-slate-500">{label}</span><b className="text-right text-slate-900">{value}</b></div>)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm leading-6 text-amber-900 shadow-sm">
                      系统设置中的模型目录负责全局标准配置；单个 Agent 页面负责选择使用哪个模型以及是否按默认参数运行。
                    </div>
                  </aside>
                </div>
              </> : <EmptyState title="暂无可编辑模型" description="请先新增一个模型配置，再继续维护全局模型目录。" primary={<Button onClick={addModelDraft}>新增模型</Button>} />}
          </section>
          </div>
        </div>}

        {activeSection === 'quickstart' && <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">快速入门</h2><p className="mt-1 text-sm leading-6 text-slate-500">面向新入行后端开发者，把接口开发拆成 4 个可以逐步完成的步骤。</p></div><Badge tone="blue">新手路径</Badge></div>
            <div className="mt-5 grid grid-cols-4 gap-4">
              {[
                ['1', '理解接口边界', '先看 7 个 API 总览，区分信息抽取、Agent 封装、任务查询和导出。'],
                ['2', '准备输入文件', 'CSV 负责线索清单，ZIP 负责线索与标书文件绑定。'],
                ['3', '调用抽取接口', '上传招标文件后抽取字段、赋予标签并生成结论。'],
                ['4', '查询与导出结果', '通过 task_id 查询进度、读取结果并导出 CSV/JSON。'],
              ].map(([step, title, description]) => <div key={step} className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0d3b87] text-sm font-bold text-white">{step}</span><b className="mt-3 block text-sm text-slate-900">{title}</b><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p></div>)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">推荐开发顺序</h3>
            <div className="mt-4 space-y-3">
              {['先实现 /api/v1/bid/extract 和 /api/v1/company/extract，保证单文件抽取稳定。', '再实现 CSV/ZIP 上传，建立 task_id 与线索文件映射。', '最后实现任务状态、结果查询与导出，支持后台管理页面展示。'].map((item, index) => <div key={item} className="flex gap-3 rounded-xl border border-slate-200 px-4 py-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{index + 1}</span><p className="text-sm leading-6 text-slate-600">{item}</p></div>)}
            </div>
          </div>
        </div>}

        {activeSection === 'overview' && <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">7 个 API 接口总览</h2><p className="mt-1 text-sm text-slate-500">点击任意接口进入右侧详情和代码示例。</p></div><Badge tone="blue">{apiDocs.length} 个接口</Badge></div>
            <div className="mt-5 overflow-auto rounded-2xl border border-slate-200 pb-2" style={{ scrollbarGutter: 'stable both-edges' }}>
              <table className="min-w-[980px] w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">接口</th><th>方法</th><th>模块</th><th>阶段</th><th className="pr-4">用途</th></tr></thead>
                <tbody>{apiDocs.map(api => <tr key={api.id} className={cx('border-t border-slate-100 hover:bg-slate-50', activeApiId === api.id && 'bg-blue-50/60')} onClick={() => setActiveApiId(api.id)}>
                  <td className="px-4 py-4"><button type="button" className="text-left"><b className="block text-[#0d3b87]">{api.name}</b><span className="mt-1 block font-mono text-xs text-slate-500">{api.path}</span></button></td>
                  <td className="py-4"><Badge tone={api.method === 'POST' ? 'green' : 'blue'}>{api.method}</Badge></td>
                  <td className="py-4">{api.module}</td>
                  <td className="py-4">{api.level}</td>
                  <td className="pr-4 py-4 text-slate-600">{api.purpose}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </div>
          <ApiDetailPanel api={activeApi} onCopy={copyText} />
        </div>}

        {activeSection === 'extraction' && <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">{apiDocs.filter(api => api.module === '信息抽取').map(api => <button key={api.id} type="button" onClick={() => { setActiveApiId(api.id); setActiveSection('overview') }} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50/40"><div className="flex items-center justify-between"><b className="text-slate-900">{api.name}</b><Badge tone={api.method === 'POST' ? 'green' : 'blue'}>{api.method}</Badge></div><p className="mt-3 font-mono text-xs text-[#0d3b87]">{api.path}</p><p className="mt-3 text-sm leading-6 text-slate-500">{api.purpose}</p></button>)}</div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="text-lg font-bold text-slate-900">抽取结果作为 Agent 标签输入</h3><p className="mt-2 text-sm leading-6 text-slate-500">招标文件上传后，Agent 先调用抽取接口得到结构化字段，再根据行业、业务、资质、规模、紧急程度五类标签生成处理结论。资格结论失败的线索不会因为评分高而进入 P0 推荐。</p></div>
        </div>}

        {activeSection === 'agent' && <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">{apiDocs.filter(api => api.module === 'Agent 封装').map(api => <button key={api.id} type="button" onClick={() => { setActiveApiId(api.id); setActiveSection('overview') }} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50/40"><div className="flex items-center justify-between"><b className="text-slate-900">{api.name}</b><Badge tone={api.method === 'POST' ? 'green' : 'blue'}>{api.method}</Badge></div><p className="mt-3 font-mono text-xs text-[#0d3b87]">{api.path}</p><p className="mt-3 text-sm leading-6 text-slate-500">{api.purpose}</p></button>)}</div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="text-lg font-bold text-slate-900">Agent 处理链路</h3><div className="mt-4 grid grid-cols-5 gap-3">{['上传文件', '解析文件', '信息抽取', '标签赋予', '结论输出'].map((item, index) => <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center"><span className="text-xs text-slate-400">Step {index + 1}</span><b className="mt-2 block text-sm text-slate-900">{item}</b></div>)}</div></div>
        </div>}

        {activeSection === 'upload' && <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">CSV 线索模板</h2><p className="mt-2 text-sm leading-6 text-slate-500">字段：线索编号、线索名称、招标人、项目名称、文件路径、文件类型、备注。</p><pre className="mt-4 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">线索编号,线索名称,招标人,项目名称,文件路径,文件类型,备注{'\n'}BL-2026-001,东风汽车售后项目,东风汽车集团,东风汽车售后服务智能化平台建设项目,D:/uploads/bids/东风招标文件.pdf,招标文件,重点客户</pre></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">ZIP 压缩包结构</h2><p className="mt-2 text-sm leading-6 text-slate-500">压缩包必须包含 manifest.csv，每条线索在清单中绑定一个或多个标书文件。</p><pre className="mt-4 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">bids_package.zip{'\n'}├── manifest.csv{'\n'}├── 东风汽车售后项目_招标文件.pdf{'\n'}├── 上汽智能诊断项目_招标文件.docx{'\n'}└── 长安汽车知识库_SOW.docx</pre></div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">标签体系</h2><div className="mt-4 grid grid-cols-5 gap-3">{[['行业标签', '汽车 / 主机厂 / 售后服务'], ['业务标签', '智能诊修 / 远程诊断'], ['资质标签', '高资质 / 中资质 / 基础资质'], ['规模标签', '大型 / 中型 / 小型项目'], ['紧急程度', '紧急 / 常规 / 计划性']].map(([title, text]) => <div key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><b className="text-sm text-slate-900">{title}</b><p className="mt-2 text-xs leading-5 text-slate-500">{text}</p></div>)}</div></div>
        </div>}

        {activeSection === 'raw' && <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">上传粘贴文本完整原文</h2><p className="mt-1 text-sm leading-6 text-slate-500">该区域直接加载 `public/settings-pasted-text.txt`，保留原始换行、缩进和代码块，确保上传的粘贴内容完整展示。</p></div><div className="flex gap-2"><Button variant="secondary" onClick={() => copyText(pastedText, '粘贴原文')}>复制全文</Button><Button onClick={() => onToast(`已加载 ${rawLineCount} 行 / ${rawCharacterCount} 字符`, 'info')}>查看统计</Button></div></div>
            <div className="mt-4 grid grid-cols-3 gap-3">{[['原文行数', rawLineCount.toLocaleString('zh-CN')], ['字符数', rawCharacterCount.toLocaleString('zh-CN')], ['静态源', '/settings-pasted-text.txt']].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><span className="text-xs text-slate-500">{label}</span><b className="mt-2 block text-sm text-slate-900">{value}</b></div>)}</div>
            <div className="mt-4"><FieldLabel label="原文内搜索" /><input value={rawSearch} onChange={event => setRawSearch(event.target.value)} placeholder="输入关键词，例如 /api/v1/agent/bid/upload/zip" className={textInputClass()} /></div>
            <pre className="mt-4 max-h-[68vh] min-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-slate-800 bg-slate-950 p-5 font-mono text-xs leading-6 text-slate-100 shadow-inner" style={{ scrollbarGutter: 'stable both-edges' }}>{highlightedRawText || '正在加载粘贴文本...'}</pre>
          </div>
        </div>}
      </main>
    </div>
  </div>
}

function ApiDetailPanel({ api, onCopy }: { api: { id: string; method: string; path: string; name: string; module: string; level: string; purpose: string; request: string[]; response: string[]; curl: string; python: string }; onCopy: (text: string, label?: string) => void }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2"><Badge tone={api.method === 'POST' ? 'green' : 'blue'}>{api.method}</Badge><Badge tone="slate">{api.module}</Badge><Badge tone="blue">{api.level}</Badge></div>
        <h3 className="mt-3 text-xl font-bold text-slate-900">{api.name}</h3>
        <p className="mt-2 font-mono text-sm text-[#0d3b87]">{api.path}</p>
        <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-500">{api.purpose}</p>
      </div>
      <Button variant="secondary" onClick={() => onCopy(`${api.method} ${api.path}`, '接口路径')}>复制路径</Button>
    </div>
    <div className="mt-5 grid grid-cols-2 gap-5">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h4 className="font-bold text-slate-900">请求参数</h4><div className="mt-3 space-y-2">{api.request.map(item => <div key={item} className="rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-600">{item}</div>)}</div></div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h4 className="font-bold text-slate-900">响应字段</h4><div className="mt-3 flex flex-wrap gap-2">{api.response.map(item => <Badge key={item} tone="blue">{item}</Badge>)}</div></div>
    </div>
    <div className="mt-5 grid grid-cols-2 gap-5">
      <div><div className="mb-2 flex items-center justify-between"><h4 className="font-bold text-slate-900">cURL 示例</h4><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => onCopy(api.curl, 'cURL 示例')}>复制</Button></div><pre className="max-h-[320px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100">{api.curl}</pre></div>
      <div><div className="mb-2 flex items-center justify-between"><h4 className="font-bold text-slate-900">Python 示例</h4><Button className="!px-3 !py-1.5" variant="ghost" onClick={() => onCopy(api.python, 'Python 示例')}>复制</Button></div><pre className="max-h-[320px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100">{api.python}</pre></div>
    </div>
  </div>
}

function TemplateCenterPage({ templates, onEmailTemplatesChange, onToast, onOpenMonitoringOpportunities }: { templates: EmailTemplate[]; onEmailTemplatesChange: (templates: EmailTemplate[]) => void; onToast: (text: string, type?: ToastType) => void; onOpenMonitoringOpportunities: () => void }) {
  return <div className="space-y-5">
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-slate-900">模板中心</h1><p className="mt-2 text-sm leading-6 text-slate-500">统一维护邮件模板，默认模板会直接出现在监测任务的“关联商机池”二级页面发送弹窗中。</p></div><Button onClick={onOpenMonitoringOpportunities}>前往邮件发送</Button></div></div>
    <div className="grid grid-cols-2 gap-5">{templates.map(template => <div key={template.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h3 className="font-bold text-slate-900">{template.name}</h3>{template.isDefault && <Badge tone="green">默认模板</Badge>}</div><p className="mt-2 text-sm leading-6 text-slate-500">{template.subject}</p></div><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => { onEmailTemplatesChange(templates.map(item => ({ ...item, isDefault: item.id === template.id }))); onToast('默认模板已更新') }}>设为默认</Button></div><pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600">{template.body}</pre></div>)}</div>
  </div>
}

function WorkbenchPlaceholder({ title, description, primary, secondary, stats = [] }: { title: string; description: string; primary?: React.ReactNode; secondary?: React.ReactNode; stats?: string[][] }) {
  return <div className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h1 className="text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{description}</p><div className="mt-5 flex gap-3">{primary}{secondary}</div></div>{stats.length > 0 && <div className="grid grid-cols-3 gap-5">{stats.map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">{label}</span><b className="mt-2 block text-xl text-slate-900">{value}</b></div>)}</div>}</div>
}

function GradeDistributionChart({ byGrade }: { byGrade: { A: number; B: number; C: number } }) {
  const data = [
    { name: 'A 级 (优先)', value: byGrade.A, color: '#059669' },
    { name: 'B 级 (待核验)', value: byGrade.B, color: '#d97706' },
    { name: 'C 级 (低优先)', value: byGrade.C, color: '#6b7280' },
  ].filter(d => d.value > 0)

  const total = byGrade.A + byGrade.B + byGrade.C

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">商机等级分布</h3>
      <p className="mt-1 text-sm text-slate-500">按优先级划分的商机数量占比</p>
      <div className="mt-4 flex items-center justify-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip formatter={(value, name) => [`${value} 个`, name]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex justify-center gap-4">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            {d.name}: {d.value} ({total > 0 ? Math.round(d.value / total * 100) : 0}%)
          </div>
        ))}
      </div>
    </div>
  )
}

function StatusFlowChart({ byStatus }: { byStatus: Record<string, number> }) {
  const statusColors: Record<string, string> = {
    '待跟进': '#2563eb',
    '分析中': '#7c3aed',
    '已联系': '#059669',
    '已报名': '#d97706',
    '已关闭': '#6b7280',
  }

  const data = Object.entries(byStatus).map(([status, count]) => ({
    status,
    count,
    fill: statusColors[status] || '#6b7280',
  }))

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">商机状态流转</h3>
      <p className="mt-1 text-sm text-slate-500">各阶段商机数量分布</p>
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="status" tick={{ fontSize: 12 }} width={60} />
            <Tooltip formatter={(value) => [`${value} 个`, '商机数']} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function TeamWorkloadChart({ teamPerformance }: { teamPerformance: { memberName: string; activeCount: number }[] }) {
  const avgCount = teamPerformance.length > 0
    ? teamPerformance.reduce((s, m) => s + m.activeCount, 0) / teamPerformance.length
    : 0

  const data = teamPerformance.map(m => ({
    name: m.memberName,
    count: m.activeCount,
    fill: m.activeCount > avgCount * 1.5 ? '#dc2626' : m.activeCount < avgCount * 0.5 ? '#d97706' : '#0d3b87',
  }))

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">团队商机负载</h3>
      <p className="mt-1 text-sm text-slate-500">每位销售人员手持进行中商机数量</p>
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} margin={{ left: 0, right: 10 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => [`${value} 个`, '商机数']} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0d3b87]" /> 正常</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-600" /> 过载</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> 闲置</span>
      </div>
    </div>
  )
}

function DeadlineTimeline({ closingSoonList }: { closingSoonList: { id: string; name: string; deadline: string; daysLeft: number }[] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() + i)
    const dateStr = date.toISOString().split('T')[0]
    const items = closingSoonList.filter(item => item.deadline === dateStr || item.daysLeft === i)
    return { day: i, label: i === 0 ? '今天' : `+${i}`, date: dateStr, items }
  })

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">7 日内截止商机</h3>
      <p className="mt-1 text-sm text-slate-500">即将到期的商机按天排列</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {days.map(d => (
          <div key={d.day} className={`flex min-w-[100px] flex-col items-center rounded-xl border p-3 ${d.day === 0 && d.items.length > 0 ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
            <span className={`text-xs font-bold ${d.day === 0 ? 'text-red-600' : 'text-slate-500'}`}>{d.label}</span>
            <span className="mt-1 text-2xl font-bold text-slate-900">{d.items.length}</span>
            {d.items.length > 0 && (
              <div className="mt-2 space-y-1">
                {d.items.slice(0, 2).map(item => (
                  <div key={item.id} className="max-w-[90px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{item.name}</div>
                ))}
                {d.items.length > 2 && <span className="text-[10px] text-slate-400">+{d.items.length - 2} 更多</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function RegionChart({ byLocation }: { byLocation: { location: string; count: number; totalBudget: number }[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">区域分布</h3>
      <p className="mt-1 text-sm text-slate-500">各地区商机数量与预算</p>
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={byLocation} margin={{ left: 0, right: 10 }}>
            <XAxis dataKey="location" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'count') return [`${value} 个`, '商机数']
                return [`${value} 万元`, '预算']
              }}
            />
            <Bar dataKey="count" fill="#0d3b87" radius={[4, 4, 0, 0]} name="count" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function AssignmentCoverageCard({ assignmentRate }: { assignmentRate: number }) {
  const isLow = assignmentRate < 60
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-bold text-slate-900">分配覆盖率</h3>
      <p className="mt-1 text-sm text-slate-500">已分配商机占比</p>
      <div className="mt-4">
        <b className="text-4xl" style={{ color: isLow ? '#dc2626' : '#0d3b87' }}>{assignmentRate}%</b>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${assignmentRate}%`, background: isLow ? '#dc2626' : '#0d3b87' }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {isLow ? '⚠ 分配率偏低，建议尽快分配未跟进商机' : '✓ 分配情况良好'}
        </p>
      </div>
    </div>
  )
}

function KPICard({ title, value, subtitle, tone = 'blue' }: { title: string; value: string | number; subtitle?: string; tone?: 'blue' | 'green' | 'amber' | 'red' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className="text-sm text-slate-500">{title}</span>
      <b className="mt-2 block text-3xl text-slate-900">{value}</b>
      {subtitle && <p className="mt-2 text-xs leading-5 text-slate-500">{subtitle}</p>}
    </div>
  )
}

export default WorkbenchShell
