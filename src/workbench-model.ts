export type WorkbenchTab = 'dashboard' | 'tasks' | 'plans' | 'sources' | 'company' | 'agents' | 'templates' | 'settings'

export type TeamRole = '管理员' | '销售负责人' | '销售人员' | '售前顾问' | '技术支持' | '商机分析人员'
export type TeamStatus = '在职' | '离职' | '暂停分配'
export type OpportunityGrade = 'A' | 'B' | 'C'
export type OpportunityStatus = '待跟进' | '分析中' | '已联系' | '已报名' | '已关闭'
export type EmailStatus = '未发送' | '草稿' | '已发送' | '发送失败'
export type DatePreset = 'all' | 'today' | 'closing-soon'
export type LeadImportBreakdownId = 'batch-files' | 'batch-links' | 'single-clue' | 'csv-files' | 'csv-url' | 'link-files'

export type LeadImportDraft = {
  batchFileNames: string[]
  batchLinksText: string
  singleLink: string
  singleFileName: string
  csvFileNames: string[]
  csvUrl: string
  linkFileNames: string[]
}

export type LeadImportBreakdown = {
  id: LeadImportBreakdownId
  label: string
  count: number
  detail: string
}

export type LeadImportSummary = {
  totalClues: number
  batchClues: number
  singleClues: number
  csvClues: number
  estimatedRelevant: number
  estimatedKey: number
  estimatedBranches: number
  sourceBreakdown: LeadImportBreakdown[]
}

export type Department = {
  id: string
  name: string
  children?: Department[]
}

export type TeamMember = {
  id: string
  name: string
  departmentId: string
  department: string
  position: string
  role: TeamRole
  phone: string
  email: string
  regions: string[]
  industries: string[]
  currentCustomers: string[]
  opportunityCount: number
  emailEnabled: boolean
  status: TeamStatus
}

export type TeamMemberDraft = {
  name: string
  departmentId: string
  department: string
  position: string
  role: TeamRole
  phone: string
  email: string
  regions: string[]
  industries: string[]
  emailEnabled: boolean
  status: TeamStatus
}

export type OpportunityAnalysis = {
  totalScore: number
  dimensions: { name: string; score: number }[]
  matchReasons: string[]
  mismatchReasons: string[]
  qualificationGaps: string[]
  riskWarnings: string[]
  recommendedAction: string
  recommendedPersonId: string
  shouldBid: boolean
  gradeExplanation: string
}

export type AttachmentItem = {
  id: string
  name: string
  type: string
  size: string
  source: string
}

export type Opportunity = {
  id: string
  name: string
  projectNo: string
  buyer: string
  buyerContact: string
  buyerEmail: string
  source: string
  location: string
  budget: string
  publishDate: string
  deadline: string
  fitScore: number
  grade: OpportunityGrade
  status: OpportunityStatus
  assignedTo?: string
  previousOwnerId?: string
  emailStatus: EmailStatus
  sentAt?: string
  industry: string
  summary: string
  content: string
  techRequirements: string
  serviceScope: string
  qualificationRequirements: string
  milestones: string[]
  originalLink: string
  attachments: AttachmentItem[]
  isKey: boolean
  hasSensitiveRisk?: boolean
  analysis: OpportunityAnalysis
  budgetNumeric?: number       // Budget lower bound in 万元, parsed from budget string
  assignedAt?: string          // Date when opportunity was assigned (YYYY-MM-DD)
  lastStatusChangeAt?: string  // Date of last status change (YYYY-MM-DD)
  competitors?: string[]       // List of known competitors
  responseDays?: number        // Days from assignment to first email
}

export type EmailTemplate = {
  id: string
  name: string
  subject: string
  body: string
  isDefault: boolean
}

export type EmailDraft = {
  templateId: string
  subject: string
  body: string
  to: string[]
  cc: string[]
  bcc: string[]
  senderId: string
  attachments: AttachmentItem[]
  scheduleAt?: string
}

export type MonitoringTaskStatus = '运行中' | '已暂停' | '待配置' | '已完成'
export type DataSourceStatus = '已连接' | '待授权' | '未配置' | '配置异常' | '暂停监测'

export type DataSource = {
  id: string
  name: string
  icon: string
  type: string
  coverage: string
  frequency: string
  status: DataSourceStatus
  enabled: boolean
  configured: boolean
  apiKey?: string
  syncKeywords?: string[]
}

export type MonitoringPlan = {
  id: string
  name: string
  customers: string[]
  industries: string[]
  services: string[]
  regions: string[]
  agentIds: string[]
  filterRules: { field: string; operator: string; value: string; logic: '且' | '或' }[]
  weights: Record<string, number>
}

export type MonitoringTask = {
  id: string
  name: string
  description: string
  status: MonitoringTaskStatus
  plan: MonitoringPlan
  sources: DataSource[]
  opportunityCount: number
  lastSyncAt: string
  createdAt: string
  assignedTo: string
}

export type OpportunityFilters = {
  search: string
  grades: OpportunityGrade[]
  statuses: OpportunityStatus[]
  emailStatuses: EmailStatus[]
  source: string
  location: string
  industry: string
  assigned: '全部' | '已分配' | '未分配'
  ownerId: string
  datePreset: DatePreset
  fitScoreMin: number
  fitScoreMax: number
}

export type PipelineStats = {
  totalValue: number
  byGrade: { A: number; B: number; C: number }
  byStatus: Record<string, number>
  byLocation: { location: string; count: number; totalBudget: number }[]
  byIndustry: { industry: string; count: number }[]
  closingSoonList: { id: string; name: string; deadline: string; daysLeft: number }[]
  assignmentRate: number
  budgetDistribution: { range: string; count: number }[]
}

export type SavedFilterPreset = {
  id: string
  name: string
  filters: OpportunityFilters
}

export type AgentStatus = '运行中' | '待发布' | '草稿' | '停用'
export type AgentCompositionMode = '串行流' | '并行会诊' | '专家团' | '审批闭环'
export type AgentResourceType = '数据源' | '知识库' | '公司资料' | '流程规则' | '外部系统'
export type AgentMcpStatus = '已连接' | '待接入' | '受限'
export type AgentSkillLevel = '核心' | '推荐' | '可选'
export type AgentWorkflowStepType = '分析' | '判断' | '工具调用' | '人工审批' | '通知'

export type AgentResource = {
  id: string
  name: string
  type: AgentResourceType
  description: string
  owner: string
  freshness: string
}

export type AgentWorkflowStep = {
  id: string
  name: string
  type: AgentWorkflowStepType
  owner: 'agent' | 'human'
  description: string
}

export type AgentWorkflow = {
  id: string
  name: string
  trigger: string
  outcome: string
  steps: AgentWorkflowStep[]
}

export type AgentMcpServer = {
  id: string
  name: string
  category: string
  status: AgentMcpStatus
  description: string
  tools: string[]
}

export type AgentModelAccessStatus = '已接入' | '测试中' | '待配置'
export type AgentMemoryMode = '关闭' | '会话记忆' | '项目记忆' | '长期记忆'

export type AgentModelProfile = {
  id: string
  name: string
  provider: string
  contextWindow: string
  latency: '低' | '中' | '高'
  strengths: string[]
  enabled: boolean
  accessStatus: AgentModelAccessStatus
  endpoint: string
  deployment: string
  inputPrice: number
  outputPrice: number
  currency: 'CNY'
  rpm: number
  tpm: number
  defaultTemperature: number
  defaultMaxTokens: number
}

export type AgentSkill = {
  id: string
  name: string
  category: string
  summary: string
  level: AgentSkillLevel
}

export type AgentExpert = {
  id: string
  name: string
  role: string
  specialty: string
  summary: string
}

export type AgentSquad = {
  id: string
  name: string
  style: '智能体专家团' | '专项攻坚组' | '审批闭环组'
  summary: string
  focus: string[]
  expertIds: string[]
}

export type AgentDefinition = {
  id: string
  name: string
  description: string
  objective: string
  roleLabel: string
  systemPrompt: string
  memoryMode: AgentMemoryMode
  memoryTopics: string[]
  stage: string
  owner: string
  status: AgentStatus
  enabled: boolean
  modelId: string
  workflowId: string
  resourceIds: string[]
  mcpIds: string[]
  skillIds: string[]
  collaboratorIds: string[]
  teamTemplateId: string
  compositionMode: AgentCompositionMode
  temperature: number
  maxTokens: number
  dailyRuns: number
  successRate: number
}

export type AgentDraft = {
  name: string
  description: string
  objective: string
  roleLabel: string
  systemPrompt: string
  memoryMode: AgentMemoryMode
  memoryTopics: string[]
  stage: string
  owner: string
  status: AgentStatus
  enabled: boolean
  modelId: string
  workflowId: string
  resourceIds: string[]
  mcpIds: string[]
  skillIds: string[]
  collaboratorIds: string[]
  teamTemplateId: string
  compositionMode: AgentCompositionMode
  temperature: number
  maxTokens: number
}

export type AgentGraphNode = {
  id: string
  label: string
  meta: string
  lane: 'resource' | 'lead' | 'collaborator' | 'mcp' | 'expert'
  tone: 'blue' | 'green' | 'amber' | 'purple' | 'slate'
  x: number
  y: number
}

export type AgentGraphEdge = {
  id: string
  from: string
  to: string
  label: string
}

export const teamRoleOptions: TeamRole[] = ['管理员', '销售负责人', '销售人员', '售前顾问', '技术支持', '商机分析人员']
export const teamStatusOptions: TeamStatus[] = ['在职', '暂停分配', '离职']
export const opportunityGradeOptions: OpportunityGrade[] = ['A', 'B', 'C']
export const opportunityStatusOptions: OpportunityStatus[] = ['待跟进', '分析中', '已联系', '已报名', '已关闭']
export const emailStatusOptions: EmailStatus[] = ['未发送', '草稿', '已发送', '发送失败']
export const agentStatusOptions: AgentStatus[] = ['运行中', '待发布', '草稿', '停用']
export const agentCompositionModeOptions: AgentCompositionMode[] = ['专家团', '串行流', '并行会诊', '审批闭环']

export const defaultOpportunityFilters = (): OpportunityFilters => ({
  search: '',
  grades: [],
  statuses: [],
  emailStatuses: [],
  source: '全部',
  location: '全部',
  industry: '全部',
  assigned: '全部',
  ownerId: 'all',
  datePreset: 'all',
  fitScoreMin: 0,
  fitScoreMax: 100,
})

export const demoDepartments: Department[] = [
  { id: 'leadership', name: '管理层' },
  { id: 'sales', name: '销售部' },
  { id: 'presales', name: '售前解决方案部' },
  { id: 'support', name: '技术支持部' },
  { id: 'delivery', name: '项目交付部' },
  { id: 'marketing', name: '市场部' },
]

export const demoAttachmentLibrary: AttachmentItem[] = [
  { id: 'company-profile', name: '公司简介.pdf', type: 'PDF', size: '4.2 MB', source: '公司资料库' },
  { id: 'qualification-pack', name: '公司资质文件.zip', type: 'ZIP', size: '18.6 MB', source: '公司资料库' },
  { id: 'solution-pack', name: '智能诊修解决方案.pdf', type: 'PDF', size: '7.4 MB', source: '方案资料库' },
  { id: 'case-pack', name: '主机厂成功案例.pdf', type: 'PDF', size: '5.1 MB', source: '案例资料库' },
  { id: 'analysis-report', name: '项目分析报告.docx', type: 'DOCX', size: '1.6 MB', source: 'Agent 分析结果' },
]

export const demoTeamMembers: TeamMember[] = [
  {
    id: 'zhangchenyu',
    name: '张晨宇',
    departmentId: 'sales',
    department: '销售部',
    position: '销售总监',
    role: '销售负责人',
    phone: '13810238899',
    email: 'zhangchenyu@example.com',
    regions: ['全国', '华东', '华北'],
    industries: ['新能源汽车', '智能汽车', '车联网'],
    currentCustomers: ['小米汽车', '吉利汽车', '长安汽车'],
    opportunityCount: 2,
    emailEnabled: true,
    status: '在职',
  },
  {
    id: 'lisiyuan',
    name: '李思远',
    departmentId: 'sales',
    department: '销售部',
    position: '华东区销售经理',
    role: '销售人员',
    phone: '13922886632',
    email: 'lisiyuan@example.com',
    regions: ['华东', '上海', '浙江'],
    industries: ['新能源汽车', '汽车售后服务'],
    currentCustomers: ['吉利汽车', '极氪汽车'],
    opportunityCount: 1,
    emailEnabled: true,
    status: '在职',
  },
  {
    id: 'wangruolin',
    name: '王若琳',
    departmentId: 'presales',
    department: '售前解决方案部',
    position: '售前解决方案顾问',
    role: '售前顾问',
    phone: '18655787780',
    email: 'wangruolin@example.com',
    regions: ['华南', '西南'],
    industries: ['汽车', '商用车'],
    currentCustomers: ['广汽集团', '埃安', '一汽解放'],
    opportunityCount: 1,
    emailEnabled: true,
    status: '在职',
  },
  {
    id: 'chenyifan',
    name: '陈逸凡',
    departmentId: 'support',
    department: '技术支持部',
    position: '技术支持经理',
    role: '技术支持',
    phone: '13700051234',
    email: 'chenyifan@example.com',
    regions: ['全国'],
    industries: ['商用车', '车联网'],
    currentCustomers: ['一汽解放', '中国重汽'],
    opportunityCount: 0,
    emailEnabled: false,
    status: '在职',
  },
  {
    id: 'zhouming',
    name: '周明',
    departmentId: 'delivery',
    department: '项目交付部',
    position: '交付经理',
    role: '商机分析人员',
    phone: '13600077880',
    email: 'zhouming@example.com',
    regions: ['西南', '华南'],
    industries: ['汽车售后服务'],
    currentCustomers: ['长安汽车', '广汽集团'],
    opportunityCount: 0,
    emailEnabled: true,
    status: '暂停分配',
  },
  {
    id: 'hejia',
    name: '何佳',
    departmentId: 'marketing',
    department: '市场部',
    position: '市场经理',
    role: '管理员',
    phone: '13599886655',
    email: 'hejia@example.com',
    regions: ['全国'],
    industries: ['新能源汽车', '智能汽车'],
    currentCustomers: ['潜在线索池'],
    opportunityCount: 0,
    emailEnabled: true,
    status: '在职',
  },
]

export const demoImportMembers: TeamMember[] = [
  {
    id: 'sunjing',
    name: '孙静',
    departmentId: 'sales',
    department: '销售部',
    position: '华南区销售经理',
    role: '销售人员',
    phone: '13866778822',
    email: 'sunjing@example.com',
    regions: ['华南', '广东'],
    industries: ['新能源汽车', '智能汽车'],
    currentCustomers: ['广汽集团', '埃安'],
    opportunityCount: 0,
    emailEnabled: true,
    status: '在职',
  },
  {
    id: 'lianghao',
    name: '梁昊',
    departmentId: 'presales',
    department: '售前解决方案部',
    position: '解决方案架构师',
    role: '售前顾问',
    phone: '13977665544',
    email: 'lianghao@example.com',
    regions: ['华东', '浙江'],
    industries: ['新能源汽车', '车联网'],
    currentCustomers: ['吉利汽车', '极氪汽车'],
    opportunityCount: 0,
    emailEnabled: true,
    status: '在职',
  },
]

export const demoOpportunities: Opportunity[] = [
  {
    id: 'opp-remote-diagnosis',
    name: '小米汽车售后远程诊断平台建设项目',
    projectNo: 'XMAUTO-2026-0716',
    buyer: '小米汽车科技有限公司',
    buyerContact: '售后技术采购部',
    buyerEmail: 'aftersales-procurement@xiaomi-auto.com',
    source: '千里马招标网',
    location: '北京',
    budget: '680 万元',
    publishDate: '2026-06-26',
    deadline: '2026-07-05',
    fitScore: 86,
    grade: 'A',
    status: '待跟进',
    assignedTo: 'lisiyuan',
    emailStatus: '未发送',
    industry: '新能源汽车',
    summary: '小米汽车建设售后远程诊断平台，包含智能故障诊断、知识库、OTA远程升级支持和专家协同模块。',
    content: '招标范围包括远程诊断平台软件、故障知识库管理、OTA升级诊断支持、远程协同诊断、培训与落地服务。',
    techRequirements: '支持小米SU7/YU7车型ECU数据解析、CAN总线远程日志采集、智能故障知识图谱检索、权限审计。',
    serviceScope: '覆盖小米汽车全国售后服务中心、授权维修网点和移动服务车。',
    qualificationRequirements: '具备 ISO 9001、ISO/IEC 20000，近三年2个以上新能源汽车远程诊断平台案例。',
    milestones: ['2026-07-05 报名截止', '2026-07-12 技术答疑', '2026-07-20 开标'],
    originalLink: 'https://example.com/opportunity/xiaomi-remote-diagnosis',
    attachments: [
      { id: 'notice-1', name: '小米汽车售后远程诊断平台招标公告.pdf', type: 'PDF', size: '1.1 MB', source: '千里马招标网' },
      { id: 'appendix-1', name: '小米汽车远程诊断技术规范书.docx', type: 'DOCX', size: '2.4 MB', source: '招标附件' },
    ],
    isKey: true,
    budgetNumeric: 680,
    assignedAt: '2026-06-20',
    lastStatusChangeAt: '2026-06-25',
    competitors: ['华为车BU', '中科创达'],
    responseDays: 2,
    analysis: {
      totalScore: 86,
      dimensions: [
        { name: '业务范围匹配度', score: 92 },
        { name: '行业匹配度', score: 94 },
        { name: '公司资质匹配度', score: 81 },
        { name: '项目预算匹配度', score: 85 },
        { name: '项目区域匹配度', score: 88 },
        { name: '截止时间可执行性', score: 76 },
      ],
      matchReasons: ['远程诊断与知识库能力高度匹配', '已有新能源汽车售后数字化案例', '项目区域在北京已有覆盖团队'],
      mismatchReasons: ['需补充更完整的新能源主机厂直签交付证明'],
      qualificationGaps: ['需确认 ISO/IEC 20000 证书主体有效期'],
      riskWarnings: ['项目周期紧，建议 24 小时内完成首次触达'],
      recommendedAction: '建议 24 小时内发送能力介绍邮件并确认报名路径。',
      recommendedPersonId: 'lisiyuan',
      shouldBid: true,
      gradeExplanation: 'A 级：高度匹配，建议优先联系与报名。',
    },
  },
  {
    id: 'opp-aftersales-platform',
    name: '吉利汽车售后智能维修系统采购项目',
    projectNo: 'GEELY-2026-0682',
    buyer: '吉利汽车集团有限公司',
    buyerContact: '售后服务数字化部',
    buyerEmail: 'aftersales-digital@geely.com',
    source: '吉利汽车招标平台',
    location: '浙江',
    budget: '530 万元',
    publishDate: '2026-06-24',
    deadline: '2026-07-09',
    fitScore: 82,
    grade: 'A',
    status: '已联系',
    assignedTo: 'zhangchenyu',
    emailStatus: '已发送',
    sentAt: '2026-06-26 10:35',
    industry: '新能源汽车',
    summary: '吉利汽车采购售后智能维修系统，包含智能工单编排、AI诊断引导、配件推荐和远程技术支持。',
    content: '项目覆盖吉利、领克、极氪品牌售后服务流程数字化与维修技师赋能，强调与现有DMS/CRM系统集成能力。',
    techRequirements: '要求具备智能工单、AI诊断建议、配件库存联动、权限审计和服务质量看板。',
    serviceScope: '覆盖吉利汽车全国4S店集团与区域技术支持中心。',
    qualificationRequirements: '要求近三年汽车售后数字化项目案例、ISO 9001与运维保障团队。',
    milestones: ['2026-07-09 报名截止', '2026-07-18 现场演示', '2026-07-25 商务评审'],
    originalLink: 'https://example.com/opportunity/geely-aftersales-platform',
    attachments: [{ id: 'notice-2', name: '吉利汽车售后智能维修系统采购文件.pdf', type: 'PDF', size: '1.8 MB', source: '吉利汽车招标平台' }],
    isKey: true,
    budgetNumeric: 530,
    assignedAt: '2026-06-18',
    lastStatusChangeAt: '2026-06-26',
    competitors: ['东软集团', '中科创达', '德赛西威'],
    responseDays: 1,
    analysis: {
      totalScore: 82,
      dimensions: [
        { name: '业务范围匹配度', score: 88 },
        { name: '行业匹配度', score: 90 },
        { name: '公司资质匹配度', score: 79 },
        { name: '项目预算匹配度', score: 80 },
        { name: '项目区域匹配度', score: 84 },
        { name: '截止时间可执行性', score: 72 },
      ],
      matchReasons: ['售后系统与智能维修产品已有成熟方案', '已有4S店集团交付经验'],
      mismatchReasons: ['需补充更细的实施排期与驻场服务方案'],
      qualificationGaps: [],
      riskWarnings: ['买方要求较强的现场演示能力'],
      recommendedAction: '建议继续跟进并安排售前顾问参与下一轮沟通。',
      recommendedPersonId: 'zhangchenyu',
      shouldBid: true,
      gradeExplanation: 'A 级：整体匹配较高，可持续跟进。',
    },
  },
  {
    id: 'opp-service-digital',
    name: '长安汽车售后服务数字化平台建设项目',
    projectNo: 'CHANGAN-2026-0590',
    buyer: '重庆长安汽车股份有限公司',
    buyerContact: '售后服务部',
    buyerEmail: 'aftersales@changan.com.cn',
    source: '长安汽车供应商平台',
    location: '重庆',
    budget: '280 万元',
    publishDate: '2026-06-20',
    deadline: '2026-07-18',
    fitScore: 73,
    grade: 'B',
    status: '分析中',
    assignedTo: 'wangruolin',
    emailStatus: '草稿',
    industry: '新能源汽车',
    summary: '长安汽车建设售后服务数字化协同平台，覆盖智能工单、维修知识库、技师培训与服务质量评价。',
    content: '项目强调多品牌协同（长安、深蓝、阿维塔）、技师培训能力与区域运营落地。',
    techRequirements: '需要移动端巡检、AI辅助诊断、培训课程管理和工单数据看板。',
    serviceScope: '覆盖长安汽车西南区域服务中心与授权维修网点。',
    qualificationRequirements: '要求汽车行业服务案例和西南区域实施资源。',
    milestones: ['2026-07-18 截止', '2026-07-26 评审'],
    originalLink: 'https://example.com/opportunity/changan-service-digital',
    attachments: [{ id: 'notice-3', name: '长安汽车售后服务数字化平台需求清单.xlsx', type: 'XLSX', size: '0.5 MB', source: '长安汽车供应商平台' }],
    isKey: false,
    budgetNumeric: 280,
    assignedAt: '2026-06-22',
    lastStatusChangeAt: '2026-06-24',
    competitors: ['用友网络', '金蝶云'],
    responseDays: 5,
    analysis: {
      totalScore: 73,
      dimensions: [
        { name: '业务范围匹配度', score: 78 },
        { name: '行业匹配度', score: 70 },
        { name: '公司资质匹配度', score: 75 },
        { name: '项目预算匹配度', score: 68 },
        { name: '项目区域匹配度', score: 72 },
        { name: '截止时间可执行性', score: 80 },
      ],
      matchReasons: ['具备数字化平台与培训交付经验'],
      mismatchReasons: ['预算偏低，需要控制售前投入'],
      qualificationGaps: ['西南区域服务资源需进一步确认'],
      riskWarnings: ['可能更偏向本地服务商'],
      recommendedAction: '建议先电话核验预算与本地实施要求后再决定是否加大投入。',
      recommendedPersonId: 'wangruolin',
      shouldBid: true,
      gradeExplanation: 'B 级：部分匹配，需要人工确认预算与实施能力。',
    },
  },
  {
    id: 'opp-non-auto',
    name: '一汽解放重卡车联网平台运维项目',
    projectNo: 'FAW-2026-0412',
    buyer: '一汽解放汽车有限公司',
    buyerContact: '采购中心',
    buyerEmail: 'procurement@fawjiefang.com',
    source: '一汽解放供应商系统',
    location: '长春',
    budget: '120 万元',
    publishDate: '2026-06-18',
    deadline: '2026-06-28',
    fitScore: 42,
    grade: 'C',
    status: '已关闭',
    emailStatus: '发送失败',
    industry: '商用车',
    summary: '一汽解放重卡车联网平台运维项目，以商用车队管理和车辆监控为主，与乘用车售后业务能力边界偏离较大。',
    content: '以商用车车联网数据采集、车队调度和车辆状态监控为核心，不包含乘用车智能诊修场景。',
    techRequirements: '要求商用车OBD数据采集、车队管理平台和车辆实时监控能力。',
    serviceScope: '面向物流车队和商用车运维中心。',
    qualificationRequirements: '需提供商用车车联网平台运维案例。',
    milestones: ['2026-06-28 截止'],
    originalLink: 'https://example.com/opportunity/faw-jiefang-iot',
    attachments: [{ id: 'notice-4', name: '一汽解放车联网平台运维报名说明.pdf', type: 'PDF', size: '0.7 MB', source: '一汽解放供应商系统' }],
    isKey: false,
    hasSensitiveRisk: true,
    budgetNumeric: 120,
    assignedAt: '2026-06-19',
    lastStatusChangeAt: '2026-06-23',
    competitors: ['博泰车联网', '四维图新'],
    responseDays: 8,
    analysis: {
      totalScore: 42,
      dimensions: [
        { name: '业务范围匹配度', score: 38 },
        { name: '行业匹配度', score: 20 },
        { name: '公司资质匹配度', score: 64 },
        { name: '项目预算匹配度', score: 58 },
        { name: '项目区域匹配度', score: 50 },
        { name: '截止时间可执行性', score: 22 },
      ],
      matchReasons: ['具备部分车联网平台能力可复用'],
      mismatchReasons: ['商用车领域，与乘用车智能诊修能力边界偏离明显'],
      qualificationGaps: ['缺少商用车车联网运维案例'],
      riskWarnings: ['投入产出比低，不建议占用主要销售资源'],
      recommendedAction: '建议归档为情报，不安排重点跟进。',
      recommendedPersonId: 'zhangchenyu',
      shouldBid: false,
      gradeExplanation: 'C 级：匹配度较低，建议暂不投入主要销售资源。',
    },
  },
  {
    id: 'opp-byd-ai-service',
    name: '比亚迪售后AI智能客服系统升级项目',
    projectNo: 'BYD-2026-0827',
    buyer: '比亚迪汽车工业有限公司',
    buyerContact: '售后服务数字化中心',
    buyerEmail: 'aftersales-ai@byd.com',
    source: '比亚迪供应商门户',
    location: '深圳',
    budget: '450 万元',
    publishDate: '2026-06-13',
    deadline: '2026-06-27',
    fitScore: 89,
    grade: 'A',
    status: '待跟进',
    assignedTo: 'zhangchenyu',
    emailStatus: '未发送',
    industry: '新能源汽车',
    summary: '比亚迪售后AI智能客服系统升级，包含多轮对话理解、知识库联动、工单自动派发与服务质量分析。',
    content: '招标内容覆盖AI智能客服引擎升级、客户意图识别、维修知识库对接、坐席辅助、服务质量分析看板。',
    techRequirements: '需支持比亚迪王朝/海洋/腾势/仰望车系数据接入，要求多轮对话理解准确率≥92%。',
    serviceScope: '覆盖比亚迪全国售后服务中心、4S店、授权维修网点及在线客服中心。',
    qualificationRequirements: '具备 ISO 9001、CMMI 3级及以上认证，近三年2个以上车企智能客服平台案例。',
    milestones: ['2026-06-27 报名截止', '2026-07-04 技术答疑', '2026-07-11 开标'],
    originalLink: 'https://example.com/opportunity/byd-ai-service',
    attachments: [
      { id: 'notice-5', name: '比亚迪售后AI智能客服系统招标公告.pdf', type: 'PDF', size: '1.3 MB', source: '比亚迪供应商门户' },
      { id: 'appendix-5', name: '比亚迪售后AI客服技术规范.docx', type: 'DOCX', size: '2.0 MB', source: '招标附件' },
    ],
    isKey: true,
    budgetNumeric: 450,
    assignedAt: '2026-06-14',
    lastStatusChangeAt: '2026-06-26',
    competitors: ['科大讯飞', '小i机器人'],
    responseDays: 0,
    analysis: {
      totalScore: 89,
      dimensions: [
        { name: '业务范围匹配度', score: 94 },
        { name: '行业匹配度', score: 95 },
        { name: '公司资质匹配度', score: 85 },
        { name: '项目预算匹配度', score: 88 },
        { name: '项目区域匹配度', score: 90 },
        { name: '截止时间可执行性', score: 62 },
      ],
      matchReasons: ['AI客服与售后业务高度契合', '已有比亚迪同体系合作经验', '深圳本地交付资源充裕'],
      mismatchReasons: ['距截止时间不足24小时，准备时间紧'],
      qualificationGaps: [],
      riskWarnings: ['今日截止，需立即行动并审批快速通道'],
      recommendedAction: '立即指派销售总监及售前顾问，2小时内完成报名材料提交。',
      recommendedPersonId: 'zhangchenyu',
      shouldBid: true,
      gradeExplanation: 'A 级：高度匹配且今日截止，需紧急介入。',
    },
  },
  {
    id: 'opp-nio-knowledge',
    name: '蔚来汽车售后服务知识库建设项目',
    projectNo: 'NIO-2026-0712',
    buyer: '上海蔚来汽车有限公司',
    buyerContact: '用户服务部',
    buyerEmail: 'service-procurement@nio.com',
    source: '蔚来汽车采购平台',
    location: '上海',
    budget: '320 万元',
    publishDate: '2026-06-15',
    deadline: '2026-06-28',
    fitScore: 84,
    grade: 'A',
    status: '已联系',
    assignedTo: 'lisiyuan',
    emailStatus: '已发送',
    sentAt: '2026-06-25 14:20',
    industry: '新能源汽车',
    summary: '蔚来汽车建设售后服务知识库，覆盖故障案例、维修标准、零部件信息和用户问答库。',
    content: '项目包含知识图谱构建、案例库管理、智能搜索引擎、用户问答语料整理和知识审核流程。',
    techRequirements: '要求支持图谱推理、语义搜索、版本管理、多模态内容（文档/图片/视频）。',
    serviceScope: '覆盖蔚来全国服务中心、换电站售后及NIO House体验中心。',
    qualificationRequirements: '近三年至少3个汽车行业知识库或图谱项目案例，需具备图谱建模团队。',
    milestones: ['2026-06-28 报名截止', '2026-07-06 方案讲解', '2026-07-13 商务评审'],
    originalLink: 'https://example.com/opportunity/nio-knowledge',
    attachments: [
      { id: 'notice-6', name: '蔚来汽车售后知识库建设招标文件.pdf', type: 'PDF', size: '1.6 MB', source: '蔚来汽车采购平台' },
    ],
    isKey: true,
    budgetNumeric: 320,
    assignedAt: '2026-06-16',
    lastStatusChangeAt: '2026-06-25',
    competitors: ['海致科技', '明略科技'],
    responseDays: 1,
    analysis: {
      totalScore: 84,
      dimensions: [
        { name: '业务范围匹配度', score: 90 },
        { name: '行业匹配度', score: 92 },
        { name: '公司资质匹配度', score: 80 },
        { name: '项目预算匹配度', score: 82 },
        { name: '项目区域匹配度', score: 86 },
        { name: '截止时间可执行性', score: 70 },
      ],
      matchReasons: ['知识库与图谱能力成熟', '上海本地团队可快速响应', '已与蔚来体系有合作基础'],
      mismatchReasons: ['需补充蔚来车型数据建模经验'],
      qualificationGaps: [],
      riskWarnings: ['竞争对手较强，需突出差异化方案'],
      recommendedAction: '继续推进售前讲解，准备针对蔚来车型的图谱样例。',
      recommendedPersonId: 'lisiyuan',
      shouldBid: true,
      gradeExplanation: 'A 级：业务匹配度高，建议优先跟进。',
    },
  },
  {
    id: 'opp-chery-quality',
    name: '奇瑞汽车售后服务质量监控平台项目',
    projectNo: 'CHERY-2026-0613',
    buyer: '奇瑞汽车股份有限公司',
    buyerContact: '售后质量管理部',
    buyerEmail: 'quality-it@chery.cn',
    source: '安徽省招投标公共服务平台',
    location: '安徽',
    budget: '260 万元',
    publishDate: '2026-06-12',
    deadline: '2026-06-28',
    fitScore: 76,
    grade: 'B',
    status: '分析中',
    assignedTo: 'wangruolin',
    emailStatus: '草稿',
    industry: '新能源汽车',
    summary: '奇瑞汽车建设售后服务质量监控平台，包含服务满意度采集、异常工单识别和质量改进闭环。',
    content: '项目涵盖客户满意度调研系统、服务异常预警、改进任务跟踪和质量分析看板。',
    techRequirements: '需支持NPS/CSI多渠道采集、AI语义分析、异常工单识别和大屏可视化。',
    serviceScope: '覆盖奇瑞、星途、捷途品牌全国售后服务网络。',
    qualificationRequirements: '具备汽车售后质量项目案例，要求7×24小时运维服务。',
    milestones: ['2026-06-28 报名截止', '2026-07-05 方案答辩', '2026-07-12 中标公示'],
    originalLink: 'https://example.com/opportunity/chery-quality',
    attachments: [
      { id: 'notice-7', name: '奇瑞汽车售后服务质量监控平台招标公告.pdf', type: 'PDF', size: '0.9 MB', source: '安徽省招投标公共服务平台' },
    ],
    isKey: false,
    budgetNumeric: 260,
    assignedAt: '2026-06-17',
    lastStatusChangeAt: '2026-06-24',
    competitors: ['用友汽车', '神州数码'],
    responseDays: 3,
    analysis: {
      totalScore: 76,
      dimensions: [
        { name: '业务范围匹配度', score: 82 },
        { name: '行业匹配度', score: 80 },
        { name: '公司资质匹配度', score: 76 },
        { name: '项目预算匹配度', score: 70 },
        { name: '项目区域匹配度', score: 74 },
        { name: '截止时间可执行性', score: 72 },
      ],
      matchReasons: ['质量监控平台是公司核心产品', '近年已有同类型成熟案例'],
      mismatchReasons: ['安徽地区无常驻团队，需要远程实施'],
      qualificationGaps: ['需补充本地化运维方案'],
      riskWarnings: ['预算偏紧，需控制实施成本'],
      recommendedAction: '完善本地化运维方案后再提交报名。',
      recommendedPersonId: 'wangruolin',
      shouldBid: true,
      gradeExplanation: 'B 级：业务匹配较好，区域资源需补充。',
    },
  },
  {
    id: 'opp-lixiang-parts',
    name: '理想汽车售后零部件智能管理项目',
    projectNo: 'LIAUTO-2026-0698',
    buyer: '北京车和家信息技术有限公司',
    buyerContact: '售后供应链部',
    buyerEmail: 'parts-procurement@lixiang.com',
    source: '理想汽车供应商系统',
    location: '北京',
    budget: '580 万元',
    publishDate: '2026-06-16',
    deadline: '2026-06-29',
    fitScore: 88,
    grade: 'A',
    status: '待跟进',
    assignedTo: 'zhangchenyu',
    emailStatus: '未发送',
    industry: '新能源汽车',
    summary: '理想汽车建设售后零部件智能管理平台，覆盖库存预测、智能调拨、配件需求预测和供应商协同。',
    content: '项目包含零部件主数据治理、智能补货模型、调拨优化引擎、供应商协同门户和库存看板。',
    techRequirements: '需支持AI需求预测、库存优化算法、与SAP/Oracle ERP集成、移动端审批。',
    serviceScope: '覆盖理想汽车全国零部件中心库、区域分库和4S店备件库。',
    qualificationRequirements: '具备汽车零部件供应链项目案例，要求供应链算法团队。',
    milestones: ['2026-06-29 报名截止', '2026-07-08 现场答辩', '2026-07-15 商务评审'],
    originalLink: 'https://example.com/opportunity/lixiang-parts',
    attachments: [
      { id: 'notice-8', name: '理想汽车售后零部件智能管理项目招标书.pdf', type: 'PDF', size: '2.1 MB', source: '理想汽车供应商系统' },
      { id: 'appendix-8', name: '理想售后供应链业务现状说明.docx', type: 'DOCX', size: '1.5 MB', source: '招标附件' },
    ],
    isKey: true,
    budgetNumeric: 580,
    assignedAt: '2026-06-18',
    lastStatusChangeAt: '2026-06-26',
    competitors: ['鼎捷软件', '汉得信息'],
    responseDays: 1,
    analysis: {
      totalScore: 88,
      dimensions: [
        { name: '业务范围匹配度', score: 92 },
        { name: '行业匹配度', score: 93 },
        { name: '公司资质匹配度', score: 86 },
        { name: '项目预算匹配度', score: 90 },
        { name: '项目区域匹配度', score: 89 },
        { name: '截止时间可执行性', score: 75 },
      ],
      matchReasons: ['零部件智能管理是公司优势赛道', '已有理想汽车其他业务线合作', '北京交付资源充足'],
      mismatchReasons: [],
      qualificationGaps: [],
      riskWarnings: ['项目体量较大，需协调多产品线投入'],
      recommendedAction: '立即组建答辩团队，准备针对理想售后场景的方案。',
      recommendedPersonId: 'zhangchenyu',
      shouldBid: true,
      gradeExplanation: 'A 级：业务匹配度极高且预算充足，应优先投入资源。',
    },
  },
  {
    id: 'opp-xpeng-diagnosis',
    name: '小鹏汽车售后AI诊断助手项目',
    projectNo: 'XPENG-2026-0455',
    buyer: '广州小鹏汽车科技有限公司',
    buyerContact: '智能售后部',
    buyerEmail: 'service-tech@xiaopeng.com',
    source: '小鹏汽车供应商平台',
    location: '广州',
    budget: '380 万元',
    publishDate: '2026-06-15',
    deadline: '2026-06-30',
    fitScore: 85,
    grade: 'A',
    status: '已联系',
    assignedTo: 'wangruolin',
    emailStatus: '已发送',
    sentAt: '2026-06-24 09:50',
    industry: '新能源汽车',
    summary: '小鹏汽车开发售后AI诊断助手，辅助技师快速定位故障并推荐维修方案。',
    content: '项目包含智能故障诊断引擎、维修方案推荐、专家系统、培训内容生成和效果评估闭环。',
    techRequirements: '需支持小鹏全车系ECU/CAN数据解析、大模型推理、本地化部署、知识库自学习。',
    serviceScope: '覆盖小鹏汽车全国售后服务中心、自营门店和授权服务网点。',
    qualificationRequirements: '具备车企AI诊断或大模型应用案例，要求算法团队≥10人。',
    milestones: ['2026-06-30 报名截止', '2026-07-07 技术答辩', '2026-07-14 商务谈判'],
    originalLink: 'https://example.com/opportunity/xpeng-diagnosis',
    attachments: [
      { id: 'notice-9', name: '小鹏汽车售后AI诊断助手招标公告.pdf', type: 'PDF', size: '1.4 MB', source: '小鹏汽车供应商平台' },
    ],
    isKey: true,
    budgetNumeric: 380,
    assignedAt: '2026-06-17',
    lastStatusChangeAt: '2026-06-25',
    competitors: ['第四范式', '澜舟科技'],
    responseDays: 2,
    analysis: {
      totalScore: 85,
      dimensions: [
        { name: '业务范围匹配度', score: 91 },
        { name: '行业匹配度', score: 90 },
        { name: '公司资质匹配度', score: 82 },
        { name: '项目预算匹配度', score: 84 },
        { name: '项目区域匹配度', score: 86 },
        { name: '截止时间可执行性', score: 78 },
      ],
      matchReasons: ['AI诊断引擎已具备成熟产品', '广州本地团队覆盖到位'],
      mismatchReasons: ['需补充大模型在售后场景的落地数据'],
      qualificationGaps: [],
      riskWarnings: ['大模型方案需重点说明合规与数据安全'],
      recommendedAction: '提交答辩方案，准备本地化部署演示。',
      recommendedPersonId: 'wangruolin',
      shouldBid: true,
      gradeExplanation: 'A 级：业务高度匹配，建议重点跟进。',
    },
  },
  {
    id: 'opp-saicvw-digital',
    name: '上汽大众售后数字化转型一期项目',
    projectNo: 'SAICVW-2026-0773',
    buyer: '上汽大众汽车有限公司',
    buyerContact: '售后业务部',
    buyerEmail: 'aftersales-dt@saicvw.com',
    source: '上汽大众供应商门户',
    location: '上海',
    budget: '720 万元',
    publishDate: '2026-06-12',
    deadline: '2026-06-30',
    fitScore: 81,
    grade: 'A',
    status: '分析中',
    assignedTo: 'lisiyuan',
    emailStatus: '草稿',
    industry: '燃油及新能源汽车',
    summary: '上汽大众售后数字化转型一期项目，包含售后客户旅程数字化、服务流程优化和数据中台建设。',
    content: '项目覆盖客户旅程数字化、服务运营平台、数据中台、AI辅助决策和移动端工具。',
    techRequirements: '需支持与上汽大众现有DMS、CRM、ERP集成，要求微服务架构与高可用部署。',
    serviceScope: '覆盖上汽大众全国售后服务网络、大众及斯柯达品牌4S店。',
    qualificationRequirements: '具备主机厂数字化转型项目案例，要求项目经理具备PMP认证。',
    milestones: ['2026-06-30 报名截止', '2026-07-10 资格预审', '2026-07-22 商务评审'],
    originalLink: 'https://example.com/opportunity/saicvw-digital',
    attachments: [
      { id: 'notice-10', name: '上汽大众售后数字化转型招标文件.pdf', type: 'PDF', size: '2.5 MB', source: '上汽大众供应商门户' },
    ],
    isKey: true,
    budgetNumeric: 720,
    assignedAt: '2026-06-15',
    lastStatusChangeAt: '2026-06-24',
    competitors: ['埃森哲', '德勤数字化', '神州数码'],
    responseDays: 3,
    analysis: {
      totalScore: 81,
      dimensions: [
        { name: '业务范围匹配度', score: 86 },
        { name: '行业匹配度', score: 88 },
        { name: '公司资质匹配度', score: 78 },
        { name: '项目预算匹配度', score: 82 },
        { name: '项目区域匹配度', score: 88 },
        { name: '截止时间可执行性', score: 70 },
      ],
      matchReasons: ['售后数字化是公司主航道', '上海本地交付能力强'],
      mismatchReasons: ['需补充合资主机厂转型项目案例'],
      qualificationGaps: ['项目经理PMP需要确认'],
      riskWarnings: ['顶级咨询公司参与，竞争激烈'],
      recommendedAction: '突出本地化交付优势，准备差异化方案。',
      recommendedPersonId: 'lisiyuan',
      shouldBid: true,
      gradeExplanation: 'A 级：业务匹配良好，需差异化竞争。',
    },
  },
  {
    id: 'opp-hongqi-experience',
    name: '一汽红旗售后客户体验提升系统',
    projectNo: 'HONGQI-2026-0386',
    buyer: '一汽红旗销售有限公司',
    buyerContact: '客户体验中心',
    buyerEmail: 'cx-it@hongqi.com.cn',
    source: '一汽集团采购平台',
    location: '长春',
    budget: '290 万元',
    publishDate: '2026-06-18',
    deadline: '2026-07-01',
    fitScore: 72,
    grade: 'B',
    status: '待跟进',
    emailStatus: '未发送',
    industry: '高端燃油及新能源汽车',
    summary: '一汽红旗建设售后客户体验提升系统，覆盖客户旅程地图、触点管理和体验改进闭环。',
    content: '项目包含客户旅程建模、触点数据采集、体验问题识别、改进任务跟踪和高端客户分层管理。',
    techRequirements: '需支持多渠道触点数据汇聚、AI情感分析和高端客户隐私保护。',
    serviceScope: '覆盖红旗品牌全国售后服务体系。',
    qualificationRequirements: '具备客户体验项目案例，要求数据安全等级保护三级。',
    milestones: ['2026-07-01 报名截止', '2026-07-08 技术交流', '2026-07-18 评审'],
    originalLink: 'https://example.com/opportunity/hongqi-experience',
    attachments: [
      { id: 'notice-11', name: '一汽红旗售后客户体验提升系统招标公告.pdf', type: 'PDF', size: '1.0 MB', source: '一汽集团采购平台' },
    ],
    isKey: false,
    budgetNumeric: 290,
    lastStatusChangeAt: '2026-06-23',
    competitors: ['用友网络', '神策数据'],
    analysis: {
      totalScore: 72,
      dimensions: [
        { name: '业务范围匹配度', score: 76 },
        { name: '行业匹配度', score: 74 },
        { name: '公司资质匹配度', score: 80 },
        { name: '项目预算匹配度', score: 70 },
        { name: '项目区域匹配度', score: 64 },
        { name: '截止时间可执行性', score: 76 },
      ],
      matchReasons: ['客户体验产品具备成熟方案', '已通过等保三级测评'],
      mismatchReasons: ['长春区域无常驻团队'],
      qualificationGaps: ['需补充高端客户案例'],
      riskWarnings: ['本地化服务可能成为评分项'],
      recommendedAction: '先与一汽红旗对接确认本地化要求，再决定投入度。',
      recommendedPersonId: 'zhangchenyu',
      shouldBid: true,
      gradeExplanation: 'B 级：业务部分匹配，需关注本地化要求。',
    },
  },
  {
    id: 'opp-gac-dispatch',
    name: '广汽传祺售后服务智能调度平台',
    projectNo: 'GAC-2026-0541',
    buyer: '广州汽车集团乘用车有限公司',
    buyerContact: '售后运营部',
    buyerEmail: 'service-ops@gac.com.cn',
    source: '广汽集团供应商门户',
    location: '广州',
    budget: '420 万元',
    publishDate: '2026-06-19',
    deadline: '2026-07-02',
    fitScore: 83,
    grade: 'A',
    status: '已联系',
    assignedTo: 'wangruolin',
    emailStatus: '已发送',
    sentAt: '2026-06-26 16:10',
    industry: '燃油及新能源汽车',
    summary: '广汽传祺建设售后服务智能调度平台，包含工单智能派发、技师能力画像和服务时效优化。',
    content: '项目覆盖工单智能派发引擎、技师画像、服务时效预测、移动端调度和绩效分析看板。',
    techRequirements: '需支持基于位置、技能、负载的多维调度算法，移动端Android/iOS双平台。',
    serviceScope: '覆盖广汽传祺、广汽埃安、广汽本田、广汽丰田售后服务网络。',
    qualificationRequirements: '具备汽车售后调度系统案例，要求移动端开发团队。',
    milestones: ['2026-07-02 报名截止', '2026-07-09 方案讲解', '2026-07-16 商务评审'],
    originalLink: 'https://example.com/opportunity/gac-dispatch',
    attachments: [
      { id: 'notice-12', name: '广汽传祺售后服务智能调度平台招标书.pdf', type: 'PDF', size: '1.7 MB', source: '广汽集团供应商门户' },
    ],
    isKey: true,
    budgetNumeric: 420,
    assignedAt: '2026-06-20',
    lastStatusChangeAt: '2026-06-26',
    competitors: ['用友汽车', '东软集团'],
    responseDays: 2,
    analysis: {
      totalScore: 83,
      dimensions: [
        { name: '业务范围匹配度', score: 88 },
        { name: '行业匹配度', score: 86 },
        { name: '公司资质匹配度', score: 82 },
        { name: '项目预算匹配度', score: 84 },
        { name: '项目区域匹配度', score: 90 },
        { name: '截止时间可执行性', score: 76 },
      ],
      matchReasons: ['智能调度产品已在多个车企落地', '广州本地团队覆盖完整', '已与广汽体系有合作基础'],
      mismatchReasons: ['需补充多品牌联动场景设计'],
      qualificationGaps: [],
      riskWarnings: ['需在方案中突出多品牌兼容能力'],
      recommendedAction: '继续推进，准备多品牌兼容的方案细节。',
      recommendedPersonId: 'wangruolin',
      shouldBid: true,
      gradeExplanation: 'A 级：业务匹配度高，本地资源充足。',
    },
  },
  {
    id: 'opp-jac-graph',
    name: '江淮汽车售后维修知识图谱建设项目',
    projectNo: 'JAC-2026-0317',
    buyer: '安徽江淮汽车集团股份有限公司',
    buyerContact: '售后技术部',
    buyerEmail: 'aftersales-tech@jac.com.cn',
    source: '江淮汽车招标平台',
    location: '合肥',
    budget: '240 万元',
    publishDate: '2026-06-20',
    deadline: '2026-07-03',
    fitScore: 70,
    grade: 'B',
    status: '分析中',
    emailStatus: '草稿',
    industry: '商用车及乘用车',
    summary: '江淮汽车建设售后维修知识图谱，覆盖故障案例、维修工艺、零部件关联和专家经验沉淀。',
    content: '项目包含知识图谱建模、维修案例标注、智能问答接口和图谱运营工具。',
    techRequirements: '需支持图谱本体设计、关系抽取、问答API、可视化运营后台。',
    serviceScope: '覆盖江淮乘用车与商用车售后服务体系。',
    qualificationRequirements: '具备知识图谱项目案例，要求图谱建模团队≥5人。',
    milestones: ['2026-07-03 报名截止', '2026-07-12 资格审查', '2026-07-22 评审'],
    originalLink: 'https://example.com/opportunity/jac-graph',
    attachments: [
      { id: 'notice-13', name: '江淮汽车售后维修知识图谱招标公告.pdf', type: 'PDF', size: '0.8 MB', source: '江淮汽车招标平台' },
    ],
    isKey: false,
    budgetNumeric: 240,
    lastStatusChangeAt: '2026-06-25',
    competitors: ['海致科技', '文因互联'],
    analysis: {
      totalScore: 70,
      dimensions: [
        { name: '业务范围匹配度', score: 76 },
        { name: '行业匹配度', score: 68 },
        { name: '公司资质匹配度', score: 74 },
        { name: '项目预算匹配度', score: 66 },
        { name: '项目区域匹配度', score: 70 },
        { name: '截止时间可执行性', score: 80 },
      ],
      matchReasons: ['知识图谱能力具备成熟产品'],
      mismatchReasons: ['商用车场景经验偏少', '预算偏紧'],
      qualificationGaps: ['需补充乘商用车混合场景案例'],
      riskWarnings: ['可能更偏好本地服务商'],
      recommendedAction: '完成预算与本地化资源核验后再决定是否报名。',
      recommendedPersonId: 'wangruolin',
      shouldBid: true,
      gradeExplanation: 'B 级：业务部分匹配，需核实本地化要求。',
    },
  },
]

export const demoEmailTemplates: EmailTemplate[] = [
  {
    id: 'first-touch',
    name: '首次项目跟进邮件',
    subject: '【项目合作沟通】{{项目名称}}—{{公司名称}}能力与方案介绍',
    body: '您好，\n\n我们关注到 {{招标单位}} 发布的《{{项目名称}}》。{{公司名称}}长期服务于汽车售后数字化场景，核心能力包括：{{公司核心能力}}。\n\n项目分析摘要：\n- 投标契合度：{{投标契合度}} 分\n- 商机等级：{{商机等级}}\n- 项目分析结果：{{项目分析结果}}\n- 建议动作：{{建议动作}}\n\n如方便，期待由 {{当前负责人}} 与您进一步沟通项目报名与需求澄清。\n\n此致\n{{当前负责人}}',
    isDefault: true,
  },
  {
    id: 'material-share',
    name: '项目资料推荐邮件',
    subject: '【项目资料分享】{{项目名称}}相关能力材料',
    body: '您好，附件中为 {{公司名称}} 针对 {{项目名称}} 准备的公司资料、资质文件与成功案例，供您参考。\n\n项目分析结果：{{项目分析结果}}\n\n联系人：{{当前负责人}}',
    isDefault: false,
  },
  {
    id: 'qualification-intro',
    name: '资质与能力介绍邮件',
    subject: '【资质能力说明】{{公司名称}}参与 {{项目名称}} 的能力说明',
    body: '您好，{{公司名称}} 已具备相关实施与服务能力。本次项目契合度为 {{投标契合度}} 分，等级 {{商机等级}}。\n\n核心能力：{{公司核心能力}}\n\n谢谢。',
    isDefault: false,
  },
  {
    id: 'registration-confirm',
    name: '项目报名确认邮件',
    subject: '【项目报名确认】{{项目名称}}',
    body: '您好，{{当前负责人}} 希望确认 {{项目名称}} 的报名路径、报名时间与材料要求，以便我们按时准备。',
    isDefault: false,
  },
  {
    id: 'custom-template',
    name: '自定义模板',
    subject: '【自定义】{{项目名称}}',
    body: '您好，这是一封面向 {{项目名称}} 的自定义邮件。',
    isDefault: false,
  },
]

export const demoAgentResources: AgentResource[] = [
  {
    id: 'public-tender-hub',
    name: '公开招标库',
    type: '数据源',
    description: '汇总千里马、政府采购网、主机厂门户的标准化项目字段。',
    owner: '线索采集中心',
    freshness: '每日同步',
  },
  {
    id: 'company-qualification-pack',
    name: '公司资质档案',
    type: '公司资料',
    description: 'ISO、CMMI、软件著作权与历史投标证明材料。',
    owner: '公司档案',
    freshness: '按周校验',
  },
  {
    id: 'oem-case-library',
    name: '主机厂案例库',
    type: '知识库',
    description: '主机厂、4S 集团、售后服务平台实施案例与交付摘要。',
    owner: '方案知识库',
    freshness: '每周更新',
  },
  {
    id: 'approval-policy-center',
    name: '审批策略中心',
    type: '流程规则',
    description: '资格门槛、分层审批人与不同等级商机的转交流程。',
    owner: '审批规则',
    freshness: '策略实时生效',
  },
  {
    id: 'crm-master-data',
    name: 'CRM 客户主数据',
    type: '外部系统',
    description: '客户联系人、历史触达记录与跟进阶段。',
    owner: 'CRM 系统',
    freshness: '准实时',
  },
  {
    id: 'mail-template-center',
    name: '邮件模板中心',
    type: '知识库',
    description: '项目跟进、资质介绍、报名确认等模板及变量规则。',
    owner: '模板中心',
    freshness: '按模板变更更新',
  },
  {
    id: 'risk-whitelist',
    name: '风险黑白名单',
    type: '流程规则',
    description: '高敏行业、竞对限制、客户禁触达与优先跟进名单。',
    owner: '风控策略',
    freshness: '每日校准',
  },
]

export const demoAgentWorkflows: AgentWorkflow[] = [
  {
    id: 'qualification-first',
    name: '线索接入与资格预审流',
    trigger: '导入新线索、上传招标文件或抓取到新公告后自动触发',
    outcome: '完成字段抽取、资格预判和人工立项确认。',
    steps: [
      { id: 'wf1-step1', name: '接收并登记线索', type: '工具调用', owner: 'agent', description: '读取线索来源、文件路径与基础任务信息。' },
      { id: 'wf1-step2', name: '抽取招标字段', type: '分析', owner: 'agent', description: '识别项目名称、资格条件、时间节点和交付范围。' },
      { id: 'wf1-step3', name: '生成资格预判', type: '判断', owner: 'agent', description: '输出 PASS / FAIL / 待核验，并标记证据缺口。' },
      { id: 'wf1-step4', name: '人工确认是否立项', type: '人工审批', owner: 'human', description: '由销售负责人确认是否进入后续评分与推进。' },
    ],
  },
  {
    id: 'expert-council',
    name: '评分研判与立项审批流',
    trigger: '资格预审通过或需补充判断时进入评审队列',
    outcome: '完成评分、风险判断和立项建议输出。',
    steps: [
      { id: 'wf2-step1', name: '汇总评审输入', type: '工具调用', owner: 'agent', description: '拉取资格预审结论、客户资料、历史跟进记录和评分权重。' },
      { id: 'wf2-step2', name: '执行项目评分', type: '分析', owner: 'agent', description: '按照业务匹配度、客户价值、预算和时间紧迫度计算优先级。' },
      { id: 'wf2-step3', name: '生成立项建议', type: '判断', owner: 'agent', description: '输出推荐等级、风险提示和建议动作。' },
      { id: 'wf2-step4', name: '提交人工审批', type: '人工审批', owner: 'human', description: '由负责人确认是否立项、报名或转入待观察池。' },
    ],
  },
  {
    id: 'follow-up-loop',
    name: '触达执行与回写工作流',
    trigger: '销售领取商机、审批通过或需要发起客户触达时触发',
    outcome: '生成触达内容、写回 CRM 并安排后续跟进任务。',
    steps: [
      { id: 'wf3-step1', name: '选择邮件模板', type: '工具调用', owner: 'agent', description: '根据项目阶段匹配合适模板。' },
      { id: 'wf3-step2', name: '生成触达内容', type: '分析', owner: 'agent', description: '填充项目变量与项目分析摘要。' },
      { id: 'wf3-step3', name: '调用投递与 CRM 回写', type: '工具调用', owner: 'agent', description: '发送邮件并同步联系人动作。' },
      { id: 'wf3-step4', name: '生成后续任务', type: '通知', owner: 'agent', description: '为销售与售前生成下一步跟进事项。' },
    ],
  },
]

export const demoAgentMcpServers: AgentMcpServer[] = [
  {
    id: 'tender-crawl-mcp',
    name: '招标采集 MCP',
    category: '抓取',
    status: '已连接',
    description: '负责搜索公告、抓取正文与标准化字段提取。',
    tools: ['搜索公告', '抓取正文', '结构化字段提取'],
  },
  {
    id: 'doc-parse-mcp',
    name: '文档解析 MCP',
    category: '文档',
    status: '已连接',
    description: '解析 PDF、DOCX 与扫描件中的条款和附件信息。',
    tools: ['PDF 条款抽取', '表格识别', '附件目录整理'],
  },
  {
    id: 'knowledge-retrieval-mcp',
    name: '知识库检索 MCP',
    category: '知识库',
    status: '已连接',
    description: '从公司案例与能力库中拉取证据和案例摘要。',
    tools: ['案例检索', '资质证据召回', '差距解释'],
  },
  {
    id: 'crm-sync-mcp',
    name: 'CRM Sync MCP',
    category: 'CRM',
    status: '已连接',
    description: '同步客户联系人、商机阶段与跟进动作。',
    tools: ['联系人查询', '商机回写', '任务创建'],
  },
  {
    id: 'mail-delivery-mcp',
    name: '邮件投递 MCP',
    category: '消息',
    status: '已连接',
    description: '发送邮件、保存草稿并返回投递结果。',
    tools: ['发送邮件', '保存草稿', '回执跟踪'],
  },
  {
    id: 'approval-mcp',
    name: '审批流 MCP',
    category: '审批',
    status: '待接入',
    description: '接入审批系统，支持立项审批与异常回退。',
    tools: ['发起审批', '审批状态查询'],
  },
]

export const demoAgentModels: AgentModelProfile[] = [
  {
    id: 'o4-mini',
    name: 'o4-mini',
    provider: 'OpenAI',
    contextWindow: '128K',
    latency: '低',
    strengths: ['语言模型', '128K 上下文', '工具调用记忆'],
    enabled: true,
    accessStatus: '已接入',
    endpoint: 'https://api.openai.com/v1/responses',
    deployment: 'shared-prod',
    inputPrice: 8,
    outputPrice: 32,
    currency: 'CNY',
    rpm: 180,
    tpm: 1200000,
    defaultTemperature: 0.2,
    defaultMaxTokens: 4000,
  },
  {
    id: 'gpt-4.1',
    name: 'gpt-4.1',
    provider: 'OpenAI',
    contextWindow: '1M',
    latency: '中',
    strengths: ['语言模型', '1M 长上下文', '长期记忆'],
    enabled: true,
    accessStatus: '已接入',
    endpoint: 'https://api.openai.com/v1/responses',
    deployment: 'high-reasoning',
    inputPrice: 16,
    outputPrice: 64,
    currency: 'CNY',
    rpm: 90,
    tpm: 1000000,
    defaultTemperature: 0.1,
    defaultMaxTokens: 7000,
  },
  {
    id: 'gpt-4.1-mini',
    name: 'gpt-4.1-mini',
    provider: 'OpenAI',
    contextWindow: '1M',
    latency: '低',
    strengths: ['语言模型', '1M 长上下文', '会话记忆'],
    enabled: true,
    accessStatus: '已接入',
    endpoint: 'https://api.openai.com/v1/responses',
    deployment: 'rapid-routing',
    inputPrice: 3,
    outputPrice: 12,
    currency: 'CNY',
    rpm: 240,
    tpm: 1500000,
    defaultTemperature: 0.3,
    defaultMaxTokens: 3500,
  },
  {
    id: 'gpt-4o',
    name: 'gpt-4o',
    provider: 'OpenAI',
    contextWindow: '128K',
    latency: '低',
    strengths: ['识图模型', '128K 上下文', '多模态记忆'],
    enabled: true,
    accessStatus: '测试中',
    endpoint: 'https://api.openai.com/v1/responses',
    deployment: 'multimodal-intake',
    inputPrice: 18,
    outputPrice: 72,
    currency: 'CNY',
    rpm: 120,
    tpm: 800000,
    defaultTemperature: 0.2,
    defaultMaxTokens: 5000,
  },
]

export const demoAgentSkills: AgentSkill[] = [
  { id: 'routing-skill', name: '工具路由', category: '编排', summary: '按场景把任务分派到正确的 workflow 与 MCP。', level: '核心' },
  { id: 'qualification-skill', name: '资质条款抽取', category: '资质', summary: '从招标正文中识别资格条件与硬门槛。', level: '核心' },
  { id: 'evidence-skill', name: '证据矩阵映射', category: '资质', summary: '把公司资质、案例与条款逐项对齐。', level: '核心' },
  { id: 'industry-skill', name: '行业判断', category: '行业', summary: '识别主机厂、售后、维保等行业上下文差异。', level: '推荐' },
  { id: 'solution-skill', name: '方案生成', category: '售前', summary: '结合案例与范围生成售前切入建议。', level: '推荐' },
  { id: 'touchpoint-skill', name: '邮件触达', category: '执行', summary: '根据项目阶段自动组装邮件模板与附件。', level: '推荐' },
  { id: 'risk-skill', name: '风险复核', category: '风控', summary: '识别信息冲突、时间异常与敏感风险。', level: '可选' },
]

export const demoAgentExperts: AgentExpert[] = [
  { id: 'chief-orchestrator', name: '总控编排官', role: '总控专家', specialty: '控制主链路、分派任务、整合结论', summary: '负责把多 Agent 的结论整合为单一可执行建议。' },
  { id: 'qualification-judge', name: '资质裁决官', role: '资质专家', specialty: '资格条款与证据裁决', summary: '对硬门槛、缺口与补件优先级给出意见。' },
  { id: 'industry-strategist', name: '行业策略师', role: '行业专家', specialty: '主机厂场景、采购习惯与竞对环境判断', summary: '判断项目是否真的属于业务边界内的高价值线索。' },
  { id: 'solution-architect', name: '方案架构师', role: '方案专家', specialty: '售前切入点与解决方案骨架设计', summary: '把项目目标映射到智能诊修能力与案例。' },
  { id: 'delivery-risk-officer', name: '交付风险官', role: '交付专家', specialty: '实施复杂度、时程与资源约束判断', summary: '从交付视角识别承诺风险与资源冲突。' },
  { id: 'crm-executor', name: '客户推进官', role: '执行专家', specialty: 'CRM 回写、邮件触达与跟进动作闭环', summary: '保证输出动作能落地到 CRM 与销售触达。' },
]

export const demoAgentSquads: AgentSquad[] = [
  {
    id: 'expert-council-squad',
    name: '主线智能体专家团',
    style: '智能体专家团',
    summary: '适合高价值商机，强调多专家会诊后再进入人工审批。',
    focus: ['资格解释', '行业判断', '方案建议', '交付风险'],
    expertIds: ['chief-orchestrator', 'qualification-judge', 'industry-strategist', 'solution-architect', 'delivery-risk-officer'],
  },
  {
    id: 'rapid-strike-squad',
    name: '快速推进攻坚组',
    style: '专项攻坚组',
    summary: '适合已确认高匹配项目，强调快速触达与方案推进。',
    focus: ['方案生成', '客户推进', '资料输出'],
    expertIds: ['chief-orchestrator', 'solution-architect', 'crm-executor'],
  },
  {
    id: 'approval-loop-squad',
    name: '审批闭环复核组',
    style: '审批闭环组',
    summary: '适合资格存疑或信息冲突项目，强调证据复核与人工确认。',
    focus: ['资质复核', '风险判断', '人工确认'],
    expertIds: ['chief-orchestrator', 'qualification-judge', 'delivery-risk-officer'],
  },
]

export const demoAgents: AgentDefinition[] = [
  {
    id: 'lead-orchestrator',
    name: '商机总控 Agent',
    description: '负责接收线索、拆分任务、汇总多 Agent 结论并输出立项建议。',
    objective: '将公开线索转化为可解释的资格结论和下一步动作。',
    roleLabel: '总控编排官',
    systemPrompt: '你是商机总控 Agent。必须先判断资格是否满足，再决定是否进入高优先级推荐。输出时需要给出调用的资源、工具和下一步动作，不得跳过人工审批节点。',
    memoryMode: '项目记忆',
    memoryTopics: ['主机厂客户背景', '历史资格缺口', '销售跟进动作', '竞对情报'],
    stage: '总控编排',
    owner: '刘晓峰',
    status: '运行中',
    enabled: true,
    modelId: 'o4-mini',
    workflowId: 'expert-council',
    resourceIds: ['public-tender-hub', 'company-qualification-pack', 'oem-case-library', 'risk-whitelist'],
    mcpIds: ['tender-crawl-mcp', 'doc-parse-mcp', 'knowledge-retrieval-mcp', 'crm-sync-mcp'],
    skillIds: ['routing-skill', 'qualification-skill', 'industry-skill'],
    collaboratorIds: ['qualification-specialist', 'solution-strategist', 'crm-executor-agent'],
    teamTemplateId: 'expert-council-squad',
    compositionMode: '专家团',
    temperature: 0.3,
    maxTokens: 6000,
    dailyRuns: 148,
    successRate: 94,
  },
  {
    id: 'qualification-specialist',
    name: '资质核验 Agent',
    description: '解析资格条款、建立证据矩阵并给出 FAIL / PASS / 待核验结论。',
    objective: '在商机评分前先锁定资格门槛与证据缺口。',
    roleLabel: '资质裁决官',
    systemPrompt: '你是资质核验 Agent。对每一条资格条款都要回到证据矩阵逐项核验，只能输出 PASS、FAIL 或 待核验，且必须说明缺失证据与风险。',
    memoryMode: '长期记忆',
    memoryTopics: ['常见硬门槛', '证据矩阵模板', '近三月失败原因', '补件建议'],
    stage: '资格门控',
    owner: '王若琳',
    status: '运行中',
    enabled: true,
    modelId: 'gpt-4.1',
    workflowId: 'qualification-first',
    resourceIds: ['company-qualification-pack', 'approval-policy-center', 'risk-whitelist'],
    mcpIds: ['doc-parse-mcp', 'knowledge-retrieval-mcp'],
    skillIds: ['qualification-skill', 'evidence-skill', 'risk-skill'],
    collaboratorIds: [],
    teamTemplateId: 'approval-loop-squad',
    compositionMode: '审批闭环',
    temperature: 0.2,
    maxTokens: 8000,
    dailyRuns: 96,
    successRate: 97,
  },
  {
    id: 'industry-scout',
    name: '行业策略 Agent',
    description: '判断项目是否真正属于主机厂智能诊修边界，并识别竞对与采购习惯。',
    objective: '把“汽车行业”中的高价值线索与无关线索分层。',
    roleLabel: '行业策略师',
    systemPrompt: '你是行业策略 Agent。需要判断项目是否真正落在汽车售后智能诊修边界内，并标记竞对、采购习惯和进入时机，不输出未经验证的行业结论。',
    memoryMode: '会话记忆',
    memoryTopics: ['客户行业偏好', '竞对项目分布', '采购节奏', '区域产业带特征'],
    stage: '行业判断',
    owner: '张晨宇',
    status: '待发布',
    enabled: false,
    modelId: 'gpt-4.1-mini',
    workflowId: 'expert-council',
    resourceIds: ['public-tender-hub', 'oem-case-library', 'risk-whitelist'],
    mcpIds: ['tender-crawl-mcp', 'knowledge-retrieval-mcp'],
    skillIds: ['industry-skill', 'risk-skill'],
    collaboratorIds: ['qualification-specialist'],
    teamTemplateId: 'expert-council-squad',
    compositionMode: '并行会诊',
    temperature: 0.4,
    maxTokens: 5000,
    dailyRuns: 28,
    successRate: 88,
  },
  {
    id: 'solution-strategist',
    name: '方案生成 Agent',
    description: '将项目需求、行业背景和案例组合为售前切入建议与资料包。',
    objective: '缩短售前准备时间，提升项目沟通命中率。',
    roleLabel: '方案架构师',
    systemPrompt: '你是方案生成 Agent。需要根据招标需求、知识库案例和公司能力生成售前切入建议、资料清单和客户沟通重点，保持结果可执行、不过度承诺。',
    memoryMode: '项目记忆',
    memoryTopics: ['项目范围澄清', '资料包版本', '客户关注点', '方案风险备注'],
    stage: '售前推进',
    owner: '李思远',
    status: '运行中',
    enabled: true,
    modelId: 'gpt-4o',
    workflowId: 'expert-council',
    resourceIds: ['oem-case-library', 'mail-template-center', 'company-qualification-pack'],
    mcpIds: ['knowledge-retrieval-mcp', 'doc-parse-mcp', 'mail-delivery-mcp'],
    skillIds: ['solution-skill', 'touchpoint-skill', 'evidence-skill'],
    collaboratorIds: ['crm-executor-agent'],
    teamTemplateId: 'rapid-strike-squad',
    compositionMode: '串行流',
    temperature: 0.5,
    maxTokens: 7000,
    dailyRuns: 72,
    successRate: 91,
  },
  {
    id: 'crm-executor-agent',
    name: '跟进执行 Agent',
    description: '负责邮件触达、CRM 回写、提醒与下一步任务生成。',
    objective: '保证每一个可跟进商机都能形成动作闭环。',
    roleLabel: '客户推进官',
    systemPrompt: '你是跟进执行 Agent。你的职责是基于已确认的项目结论生成跟进消息、邮件和 CRM 动作，不得自行改写资格结论或跳过审批要求。',
    memoryMode: '会话记忆',
    memoryTopics: ['联系人反馈', '消息发送记录', '待办提醒', 'CRM 状态变更'],
    stage: '执行编排',
    owner: '李思远',
    status: '草稿',
    enabled: false,
    modelId: 'o4-mini',
    workflowId: 'follow-up-loop',
    resourceIds: ['crm-master-data', 'mail-template-center', 'company-qualification-pack'],
    mcpIds: ['crm-sync-mcp', 'mail-delivery-mcp', 'approval-mcp'],
    skillIds: ['routing-skill', 'touchpoint-skill'],
    collaboratorIds: [],
    teamTemplateId: 'rapid-strike-squad',
    compositionMode: '审批闭环',
    temperature: 0.3,
    maxTokens: 4000,
    dailyRuns: 18,
    successRate: 84,
  },
]

export function createDemoDepartments(): Department[] {
  return demoDepartments.map(item => ({
    ...item,
    children: item.children ? createDemoDepartmentsFrom(item.children) : undefined,
  }))
}

function createDemoDepartmentsFrom(departments: Department[]): Department[] {
  return departments.map(item => ({
    ...item,
    children: item.children ? createDemoDepartmentsFrom(item.children) : undefined,
  }))
}

export function createDemoTeamMembers(): TeamMember[] {
  return demoTeamMembers.map(member => ({
    ...member,
    regions: [...member.regions],
    industries: [...member.industries],
    currentCustomers: [...member.currentCustomers],
  }))
}

export function createDemoOpportunities(): Opportunity[] {
  return demoOpportunities.map(opportunity => ({
    ...opportunity,
    competitors: opportunity.competitors ? [...opportunity.competitors] : undefined,
    milestones: [...opportunity.milestones],
    attachments: opportunity.attachments.map(item => ({ ...item })),
    analysis: {
      ...opportunity.analysis,
      dimensions: opportunity.analysis.dimensions.map(item => ({ ...item })),
      matchReasons: [...opportunity.analysis.matchReasons],
      mismatchReasons: [...opportunity.analysis.mismatchReasons],
      qualificationGaps: [...opportunity.analysis.qualificationGaps],
      riskWarnings: [...opportunity.analysis.riskWarnings],
    },
  }))
}

export function createDemoEmailTemplates(): EmailTemplate[] {
  return demoEmailTemplates.map(template => ({ ...template }))
}

const demoMonitoringTasks: MonitoringTask[] = [
  {
    id: 'task-1',
    name: '小米汽车 · 吉利集团新能源售后监测',
    description: '监测小米汽车、吉利汽车新能源车型的售后服务、车联网和智能诊断相关招投标项目',
    status: '运行中',
    plan: {
      id: 'plan-1',
      name: '新能源主机厂售后方案',
      customers: ['小米汽车', '吉利汽车', '极氪汽车'],
      industries: ['新能源汽车', '智能汽车', '车联网'],
      services: ['智能诊修', '远程诊断', 'OTA升级', '车联网数据分析', '电池健康管理'],
      regions: ['北京', '上海', '浙江', '湖北'],
      agentIds: ['discovery', 'verify', 'qualification', 'matching', 'scoring', 'action'],
      filterRules: [
        { field: '是否属于汽车行业', operator: '等于', value: '是', logic: '且' },
        { field: '项目状态', operator: '不等于', value: '已中标', logic: '且' },
      ],
      weights: { 业务匹配度: 30, 资质匹配度: 20, 项目预算: 15, 客户价值: 15, 时间紧迫度: 10, 数据可信度: 10 },
    },
    sources: [
      { id: 'qianlima', name: '千里马招标网', icon: '◈', type: '招标数据 / API', coverage: '全国公开招投标', frequency: '每日', status: '已连接', enabled: true, configured: true, syncKeywords: ['小米汽车', '吉利汽车', '极氪', '新能源', '车联网', '智能诊断'] },
      { id: 'gov', name: '中国政府采购网', icon: '▦', type: '公开公告', coverage: '全国政府采购', frequency: '每日', status: '已连接', enabled: true, configured: true, syncKeywords: ['汽车售后', '智能维修', '远程诊断'] },
      { id: 'xiaomi-portal', name: '小米汽车供应商门户', icon: '◎', type: '供应商门户', coverage: '小米汽车采购', frequency: '每周', status: '已连接', enabled: true, configured: true, syncKeywords: ['供应商招募', '售后服务', '智能网联'] },
      { id: 'geely-portal', name: '吉利汽车招标平台', icon: '◉', type: '招标平台', coverage: '吉利集团采购', frequency: '每周', status: '已连接', enabled: true, configured: true, syncKeywords: ['售后系统', '数字化', '智能诊断'] },
      { id: 'wechat', name: '微信公众号', icon: '◍', type: 'OAuth 授权', coverage: '文章 / 活动', frequency: '每日', status: '待授权', enabled: false, configured: false },
    ],
    opportunityCount: 42,
    lastSyncAt: '2026-06-27 08:30',
    createdAt: '2026-06-20',
    assignedTo: '张晨宇',
  },
  {
    id: 'task-2',
    name: '长安汽车 · 广汽集团售后数字化监测',
    description: '监测长安汽车、广汽集团及其新能源品牌的售后数字化平台和智能维修系统采购',
    status: '运行中',
    plan: {
      id: 'plan-2',
      name: '传统车企数字化转型方案',
      customers: ['长安汽车', '广汽集团', '埃安', '阿维塔'],
      industries: ['汽车', '新能源汽车', '汽车售后服务'],
      services: ['维修工单系统', '维修知识库', '维修技师助手', '售后服务数字化', '配件智能推荐'],
      regions: ['重庆', '广东', '四川', '广西'],
      agentIds: ['discovery', 'verify', 'qualification', 'scoring'],
      filterRules: [
        { field: '是否属于汽车行业', operator: '等于', value: '是', logic: '且' },
        { field: '项目地区', operator: '包含', value: '华南', logic: '或' },
        { field: '项目地区', operator: '包含', value: '西南', logic: '或' },
      ],
      weights: { 业务匹配度: 35, 资质匹配度: 20, 项目预算: 15, 客户价值: 10, 时间紧迫度: 10, 数据可信度: 10 },
    },
    sources: [
      { id: 'qianlima', name: '千里马招标网', icon: '◈', type: '招标数据 / API', coverage: '全国公开招投标', frequency: '每日', status: '已连接', enabled: true, configured: true, syncKeywords: ['长安汽车', '广汽集团', '埃安', '售后系统'] },
      { id: 'changancv', name: '长安汽车供应商平台', icon: '◈', type: '供应商门户', coverage: '长安汽车采购', frequency: '每周', status: '已连接', enabled: true, configured: true, syncKeywords: ['售后服务', '数字化', '智能维修'] },
      { id: 'gac-sourcing', name: '广汽集团招标采购网', icon: '▦', type: '招标平台', coverage: '广汽集团采购', frequency: '每周', status: '已连接', enabled: true, configured: true, syncKeywords: ['售后平台', '维修系统', '配件管理'] },
      { id: 'public', name: '公共资源交易中心', icon: '⌘', type: '地区公告', coverage: '省市级', frequency: '每日', status: '已连接', enabled: true, configured: true },
    ],
    opportunityCount: 18,
    lastSyncAt: '2026-06-27 06:00',
    createdAt: '2026-06-22',
    assignedTo: '李思远',
  },
  {
    id: 'task-3',
    name: '一汽解放 · 重卡商用车队运维监测',
    description: '监测一汽解放、中国重汽、陕汽等重卡品牌的商用车队运维、车联网和预测性维护项目',
    status: '待配置',
    plan: {
      id: 'plan-3',
      name: '重卡车队运维方案',
      customers: ['一汽解放', '中国重汽', '陕汽控股'],
      industries: ['商用车', '物流车队', '智慧交通'],
      services: ['车队运维管理', '车联网数据分析', '预测性维护', '远程诊断', '配件供应链'],
      regions: ['全国'],
      agentIds: ['discovery', 'verify'],
      filterRules: [
        { field: '是否属于商用车行业', operator: '等于', value: '是', logic: '且' },
      ],
      weights: { 业务匹配度: 30, 资质匹配度: 20, 项目预算: 15, 客户价值: 15, 时间紧迫度: 10, 数据可信度: 10 },
    },
    sources: [
      { id: 'qianlima', name: '千里马招标网', icon: '◈', type: '招标数据 / API', coverage: '全国公开招投标', frequency: '每日', status: '未配置', enabled: false, configured: false, syncKeywords: ['一汽解放', '中国重汽', '陕汽', '商用车', '车队运维'] },
      { id: 'faw-jiefang', name: '一汽解放供应商系统', icon: '◎', type: '供应商门户', coverage: '一汽解放采购', frequency: '每周', status: '未配置', enabled: false, configured: false },
    ],
    opportunityCount: 0,
    lastSyncAt: '-',
    createdAt: '2026-06-25',
    assignedTo: '',
  },
]

export function createDemoMonitoringTasks(): MonitoringTask[] {
  return demoMonitoringTasks.map(task => ({
    ...task,
    plan: { ...task.plan, filterRules: [...task.plan.filterRules], weights: { ...task.plan.weights } },
    sources: task.sources.map(source => ({ ...source, syncKeywords: source.syncKeywords ? [...source.syncKeywords] : undefined })),
  }))
}

export function createDemoAgentResources(): AgentResource[] {
  return demoAgentResources.map(resource => ({ ...resource }))
}

export function createDemoAgentWorkflows(): AgentWorkflow[] {
  return demoAgentWorkflows.map(workflow => ({
    ...workflow,
    steps: workflow.steps.map(step => ({ ...step })),
  }))
}

export function createDemoAgentMcpServers(): AgentMcpServer[] {
  return demoAgentMcpServers.map(server => ({
    ...server,
    tools: [...server.tools],
  }))
}

export function createDemoAgentModels(): AgentModelProfile[] {
  return demoAgentModels.map(model => ({
    ...model,
    strengths: [...model.strengths],
  }))
}

export function createDemoAgentSkills(): AgentSkill[] {
  return demoAgentSkills.map(skill => ({ ...skill }))
}

export function createDemoAgentExperts(): AgentExpert[] {
  return demoAgentExperts.map(expert => ({ ...expert }))
}

export function createDemoAgentSquads(): AgentSquad[] {
  return demoAgentSquads.map(squad => ({
    ...squad,
    focus: [...squad.focus],
    expertIds: [...squad.expertIds],
  }))
}

export function createDemoAgents(): AgentDefinition[] {
  return demoAgents.map(agent => ({
    ...agent,
    memoryTopics: [...agent.memoryTopics],
    resourceIds: [...agent.resourceIds],
    mcpIds: [...agent.mcpIds],
    skillIds: [...agent.skillIds],
    collaboratorIds: [...agent.collaboratorIds],
  }))
}

export const dashboardTabs: { id: WorkbenchTab; label: string; icon: string }[] = [
  { id: 'dashboard', label: '商机中心', icon: '⌁' },
  { id: 'tasks', label: '监测任务', icon: '◔' },
  { id: 'company', label: '公司档案', icon: '◌' },
  { id: 'agents', label: 'Agent 管理', icon: '↗' },
  { id: 'templates', label: '模板中心', icon: '◫' },
  { id: 'settings', label: '系统设置', icon: '○' },
]

export function flattenDepartments(departments: Department[], level = 0): Array<{ id: string; name: string; level: number }> {
  return departments.flatMap(item => [
    { id: item.id, name: item.name, level },
    ...flattenDepartments(item.children ?? [], level + 1),
  ])
}

export function findDepartmentName(departments: Department[], id: string): string {
  for (const department of departments) {
    if (department.id === id) return department.name
    const nested = findDepartmentName(department.children ?? [], id)
    if (nested) return nested
  }
  return ''
}

export function maskPhone(phone: string): string {
  return phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

export function getAssignableMembers(members: TeamMember[]): TeamMember[] {
  return members.filter(member => member.status === '在职' && ['销售负责人', '销售人员', '售前顾问'].includes(member.role))
}

export function validateTeamMemberDraft(draft: TeamMemberDraft): Partial<Record<'name' | 'phone' | 'email', string>> {
  const errors: Partial<Record<'name' | 'phone' | 'email', string>> = {}
  if (!draft.name.trim()) errors.name = '姓名不能为空'
  if (!/^1\d{10}$/.test(draft.phone.trim())) errors.phone = '手机号格式不正确'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) errors.email = '邮箱格式不正确'
  return errors
}

function parseDate(dateText: string): Date {
  return new Date(`${dateText}T00:00:00`)
}

function isSameDay(dateText: string, target = new Date()): boolean {
  const date = parseDate(dateText)
  return date.getFullYear() === target.getFullYear() && date.getMonth() === target.getMonth() && date.getDate() === target.getDate()
}

function isClosingSoon(dateText: string, target = new Date()): boolean {
  const date = parseDate(dateText)
  const diff = date.getTime() - new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000
}

export function applyOpportunityFilters(opportunities: Opportunity[], filters: OpportunityFilters): Opportunity[] {
  const query = filters.search.trim().toLowerCase()

  return opportunities.filter(opportunity => {
    if (query && ![opportunity.name, opportunity.buyer, opportunity.location].some(value => value.toLowerCase().includes(query))) return false
    if (filters.grades.length && !filters.grades.includes(opportunity.grade)) return false
    if (filters.statuses.length && !filters.statuses.includes(opportunity.status)) return false
    if (filters.emailStatuses.length && !filters.emailStatuses.includes(opportunity.emailStatus)) return false
    if (filters.source !== '全部' && opportunity.source !== filters.source) return false
    if (filters.location !== '全部' && opportunity.location !== filters.location) return false
    if (filters.industry !== '全部' && opportunity.industry !== filters.industry) return false
    if (filters.assigned === '已分配' && !opportunity.assignedTo) return false
    if (filters.assigned === '未分配' && opportunity.assignedTo) return false
    if (filters.ownerId !== 'all' && opportunity.assignedTo !== filters.ownerId) return false
    if (opportunity.fitScore < filters.fitScoreMin || opportunity.fitScore > filters.fitScoreMax) return false
    if (filters.datePreset === 'today' && !isSameDay(opportunity.publishDate)) return false
    if (filters.datePreset === 'closing-soon' && !isClosingSoon(opportunity.deadline)) return false
    return true
  })
}

export function buildOpportunityStats(opportunities: Opportunity[]) {
  return {
    total: opportunities.length,
    byGrade: {
      A: opportunities.filter(item => item.grade === 'A').length,
      B: opportunities.filter(item => item.grade === 'B').length,
      C: opportunities.filter(item => item.grade === 'C').length,
    },
    todayNew: opportunities.filter(item => isSameDay(item.publishDate)).length,
    pendingFollowUp: opportunities.filter(item => ['待跟进', '分析中'].includes(item.status)).length,
    sentCount: opportunities.filter(item => item.emailStatus === '已发送').length,
    closingSoon: opportunities.filter(item => isClosingSoon(item.deadline)).length,
    assignedCount: opportunities.filter(item => Boolean(item.assignedTo)).length,
    draftCount: opportunities.filter(item => item.emailStatus === '草稿').length,
  }
}

export function parseBudgetNumeric(budget: string): number {
  const match = budget.match(/(\d+)/)
  return match ? Number(match[1]) : 0
}

export type TeamPerformance = {
  memberId: string
  memberName: string
  role: string
  activeCount: number
  totalValue: number
  avgResponseDays: number | null
  sentEmailCount: number
  conversionRate: number
}

export function buildTeamPerformance(
  opportunities: Opportunity[],
  members: TeamMember[],
): TeamPerformance[] {
  const results: TeamPerformance[] = []

  for (const member of members) {
    const memberOpps = opportunities.filter(o => o.assignedTo === member.id)
    const activeOpps = memberOpps.filter(o => o.status !== '已关闭')
    const totalValue = activeOpps.reduce((sum, o) => sum + (o.budgetNumeric ?? parseBudgetNumeric(o.budget)), 0)
    const responseDaysList = memberOpps.filter(o => o.responseDays != null).map(o => o.responseDays!)
    const avgResponseDays = responseDaysList.length > 0
      ? Math.round((responseDaysList.reduce((a, b) => a + b, 0) / responseDaysList.length) * 10) / 10
      : null
    const sentEmailCount = memberOpps.filter(o => o.emailStatus === '已发送').length
    const conversionRate = memberOpps.length > 0
      ? Math.round(((memberOpps.filter(o => ['已报名', '已关闭'].includes(o.status)).length) / memberOpps.length) * 100)
      : 0

    results.push({
      memberId: member.id,
      memberName: member.name,
      role: member.role,
      activeCount: activeOpps.length,
      totalValue,
      avgResponseDays,
      sentEmailCount,
      conversionRate,
    })
  }

  // Add "unassigned" group
  const unassignedOpps = opportunities.filter(o => !o.assignedTo)
  const unassignedActive = unassignedOpps.filter(o => o.status !== '已关闭')
  if (unassignedOpps.length > 0) {
    results.push({
      memberId: 'unassigned',
      memberName: '未分配',
      role: '-',
      activeCount: unassignedActive.length,
      totalValue: unassignedActive.reduce((sum, o) => sum + (o.budgetNumeric ?? parseBudgetNumeric(o.budget)), 0),
      avgResponseDays: null,
      sentEmailCount: unassignedOpps.filter(o => o.emailStatus === '已发送').length,
      conversionRate: 0,
    })
  }

  return results.sort((a, b) => b.activeCount - a.activeCount)
}

export type FunnelStage = {
  status: string
  count: number
  conversionRate: number | null
}

export type SourceQuality = {
  source: string
  totalCount: number
  gradeACount: number
  gradeARate: number
}

export function buildFunnelStats(opportunities: Opportunity[]): FunnelStage[] {
  const stageOrder = ['待跟进', '分析中', '已联系', '已报名', '已关闭']
  const stages: FunnelStage[] = []

  for (let i = 0; i < stageOrder.length; i++) {
    const status = stageOrder[i]
    const count = opportunities.filter(o => o.status === status).length
    const prevCount = i > 0 ? stages[i - 1].count : null
    const conversionRate = prevCount !== null && prevCount > 0
      ? Math.round((count / prevCount) * 100)
      : null
    stages.push({ status, count, conversionRate })
  }

  return stages
}

export function buildSourceQuality(opportunities: Opportunity[]): SourceQuality[] {
  const sourceMap = new Map<string, { totalCount: number; gradeACount: number }>()

  for (const o of opportunities) {
    const existing = sourceMap.get(o.source) ?? { totalCount: 0, gradeACount: 0 }
    sourceMap.set(o.source, {
      totalCount: existing.totalCount + 1,
      gradeACount: existing.gradeACount + (o.grade === 'A' ? 1 : 0),
    })
  }

  return Array.from(sourceMap.entries())
    .map(([source, data]) => ({
      source,
      ...data,
      gradeARate: data.totalCount > 0 ? Math.round((data.gradeACount / data.totalCount) * 100) : 0,
    }))
    .sort((a, b) => b.totalCount - a.totalCount)
}

export function buildPipelineStats(opportunities: Opportunity[]): PipelineStats {
  const active = opportunities.filter(o => o.status !== '已关闭')

  // Total pipeline value: sum of budgetNumeric for non-closed opportunities
  const totalValue = active.reduce((sum, o) => sum + (o.budgetNumeric ?? parseBudgetNumeric(o.budget)), 0)

  // By grade
  const byGrade = {
    A: active.filter(o => o.grade === 'A').length,
    B: active.filter(o => o.grade === 'B').length,
    C: active.filter(o => o.grade === 'C').length,
  }

  // By status
  const byStatus: Record<string, number> = {}
  for (const o of active) {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1
  }

  // By location
  const locationMap = new Map<string, { count: number; totalBudget: number }>()
  for (const o of active) {
    const existing = locationMap.get(o.location) ?? { count: 0, totalBudget: 0 }
    locationMap.set(o.location, {
      count: existing.count + 1,
      totalBudget: existing.totalBudget + (o.budgetNumeric ?? parseBudgetNumeric(o.budget)),
    })
  }
  const byLocation = Array.from(locationMap.entries())
    .map(([location, data]) => ({ location, ...data }))
    .sort((a, b) => b.count - a.count)

  // By industry
  const industryMap = new Map<string, number>()
  for (const o of active) {
    industryMap.set(o.industry, (industryMap.get(o.industry) || 0) + 1)
  }
  const byIndustry = Array.from(industryMap.entries())
    .map(([industry, count]) => ({ industry, count }))
    .sort((a, b) => b.count - a.count)

  // Closing soon list (within 7 days)
  const now = new Date()
  const closingSoonList = active
    .map(o => {
      const deadline = new Date(`${o.deadline}T00:00:00`)
      const diff = Math.ceil((deadline.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
      return { id: o.id, name: o.name, deadline: o.deadline, daysLeft: diff }
    })
    .filter(o => o.daysLeft >= 0 && o.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft)

  // Assignment rate
  const assignmentRate = active.length > 0
    ? Math.round((active.filter(o => Boolean(o.assignedTo)).length / active.length) * 100)
    : 0

  // Budget distribution
  const budgetRanges = [
    { range: '<100万', min: 0, max: 100 },
    { range: '100-300万', min: 100, max: 300 },
    { range: '300-500万', min: 300, max: 500 },
    { range: '>500万', min: 500, max: Infinity },
  ]
  const budgetDistribution = budgetRanges.map(r => ({
    range: r.range,
    count: active.filter(o => {
      const v = o.budgetNumeric ?? parseBudgetNumeric(o.budget)
      return v >= r.min && v < r.max
    }).length,
  }))

  return { totalValue, byGrade, byStatus, byLocation, byIndustry, closingSoonList, assignmentRate, budgetDistribution }
}

export function splitLeadImportLinks(value: string): string[] {
  const seen = new Set<string>()

  return value
    .split(/[\n\r\t,，\s]+/)
    .map(item => item.trim())
    .filter(item => /^https?:\/\//i.test(item))
    .filter(item => {
      if (seen.has(item)) return false
      seen.add(item)
      return true
    })
}

export function inferLeadImportCountFromName(name: string): number {
  const trimmed = name.trim()
  const semanticMatch = trimmed.match(/(\d{1,4})(?=\s*(?:条|线索|项目|rows?|leads?))/i)
  if (semanticMatch) return Number(semanticMatch[1])

  const suffixCountMatch = trimmed.match(/(?:^|[_-])(\d{1,3})(?=\.(?:csv|xlsx|xls|txt|md|zip|pdf|docx?|json)$)/i)
  if (suffixCountMatch) return Number(suffixCountMatch[1])

  const ext = trimmed.split('.').pop()?.toLowerCase()

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return ext === 'csv' ? 24 : 18
  }

  if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') return 20
  if (ext === 'txt' || ext === 'md' || ext === 'json') return 12
  if (ext === 'zip') return 30
  if (ext === 'pdf' || ext === 'doc' || ext === 'docx') return 1

  return 1
}

export function buildLeadImportSummary(draft: LeadImportDraft): LeadImportSummary {
  const batchFileClues = draft.batchFileNames.reduce((sum, name) => sum + inferLeadImportCountFromName(name), 0)
  const batchLinkClues = splitLeadImportLinks(draft.batchLinksText).length
  const singleClues = draft.singleLink.trim() || draft.singleFileName.trim() ? 1 : 0
  const csvFileClues = draft.csvFileNames.reduce((sum, name) => sum + inferLeadImportCountFromName(name), 0)
  const csvUrlClues = draft.csvUrl.trim() ? inferLeadImportCountFromName(draft.csvUrl.trim()) : 0
  const linkFileClues = draft.linkFileNames.reduce((sum, name) => sum + inferLeadImportCountFromName(name), 0)

  const batchClues = batchFileClues + batchLinkClues
  const csvClues = csvFileClues + csvUrlClues + linkFileClues
  const totalClues = batchClues + singleClues + csvClues
  const estimatedRelevant = totalClues === 0 ? 0 : totalClues === 1 ? 1 : Math.max(1, Math.min(totalClues, Math.round(totalClues * 0.17)))
  const estimatedKey = estimatedRelevant === 0 ? 0 : Math.max(1, Math.min(estimatedRelevant, Math.round(estimatedRelevant * 0.4)))
  const estimatedBranches = estimatedKey === 0 ? 0 : Math.min(3, Math.max(1, estimatedKey))

  const sourceBreakdownItems: LeadImportBreakdown[] = [
    {
      id: 'batch-files',
      label: '批量文件',
      count: batchFileClues,
      detail: `${draft.batchFileNames.length} 个文件`,
    },
    {
      id: 'batch-links',
      label: '批量链接',
      count: batchLinkClues,
      detail: `${splitLeadImportLinks(draft.batchLinksText).length} 条直达链接`,
    },
    {
      id: 'single-clue',
      label: '单一线索',
      count: singleClues,
      detail: singleClues ? '文件 / 链接合并为 1 条线索' : '未填写',
    },
    {
      id: 'csv-files',
      label: 'CSV 文件',
      count: csvFileClues,
      detail: `${draft.csvFileNames.length} 个 CSV / Excel 文件`,
    },
    {
      id: 'csv-url',
      label: 'CSV 链接地址',
      count: csvUrlClues,
      detail: draft.csvUrl.trim() ? '远程 CSV 拉取' : '未填写',
    },
    {
      id: 'link-files',
      label: '链接地址文件',
      count: linkFileClues,
      detail: `${draft.linkFileNames.length} 个链接清单文件`,
    },
  ]
  const sourceBreakdown = sourceBreakdownItems.filter(item => item.count > 0)

  return {
    totalClues,
    batchClues,
    singleClues,
    csvClues,
    estimatedRelevant,
    estimatedKey,
    estimatedBranches,
    sourceBreakdown,
  }
}

export function renderTemplate(template: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce(
    (text, [key, value]) => text.split(`{{${key}}}`).join(value),
    template,
  )
}

export function buildDefaultEmailDraft({
  opportunity,
  template,
  sender,
  companyName,
  companyCapability,
}: {
  opportunity: Opportunity
  template: EmailTemplate
  sender: TeamMember
  companyName: string
  companyCapability: string
}): EmailDraft {
  const analysisText = [
    `投标契合度：${opportunity.analysis.totalScore} 分`,
    `商机等级：${opportunity.grade} 级`,
    `业务匹配：${opportunity.analysis.matchReasons[0]}`,
    `资质匹配：${opportunity.analysis.qualificationGaps[0] ?? '已满足主要基础条件'}`,
  ].join('\n')

  const variables = {
    项目名称: opportunity.name,
    招标单位: opportunity.buyer,
    项目预算: opportunity.budget,
    项目截止时间: opportunity.deadline,
    当前负责人: sender.name,
    公司名称: companyName,
    公司核心能力: companyCapability,
    投标契合度: String(opportunity.analysis.totalScore),
    商机等级: `${opportunity.grade} 级`,
    项目分析结果: analysisText,
    建议动作: opportunity.analysis.recommendedAction,
  }

  return {
    templateId: template.id,
    subject: renderTemplate(template.subject, variables),
    body: renderTemplate(template.body, variables),
    to: opportunity.buyerEmail ? [opportunity.buyerEmail] : [],
    cc: [],
    bcc: [],
    senderId: sender.id,
    attachments: demoAttachmentLibrary.filter(item => ['company-profile', 'qualification-pack', 'analysis-report'].includes(item.id)),
  }
}

export function buildEmailChecks(draft: EmailDraft, opportunity: Opportunity) {
  return [
    { label: '已填写收件人', passed: draft.to.length > 0 },
    { label: '已选择发送人员', passed: Boolean(draft.senderId) },
    { label: '已填写邮件主题', passed: draft.subject.trim().length > 0 },
    { label: '已选择附件', passed: draft.attachments.length > 0 },
    { label: '正文包含项目名称', passed: draft.body.includes(opportunity.name) },
    { label: '正文包含项目分析结果', passed: draft.body.includes('投标契合度') || draft.body.includes('项目分析结果') },
    { label: '不存在敏感信息风险', passed: !opportunity.hasSensitiveRisk },
  ]
}

export function reassignMemberOpportunities(opportunities: Opportunity[], fromMemberId: string, toMemberId: string): Opportunity[] {
  return opportunities.map(opportunity =>
    opportunity.assignedTo === fromMemberId && opportunity.status !== '已关闭'
      ? { ...opportunity, assignedTo: toMemberId, previousOwnerId: fromMemberId }
      : opportunity,
  )
}

export function buildAgentDraft(agent?: Partial<AgentDefinition>): AgentDraft {
  return {
    name: agent?.name ?? '',
    description: agent?.description ?? '',
    objective: agent?.objective ?? '',
    roleLabel: agent?.roleLabel ?? '智能体角色',
    systemPrompt: agent?.systemPrompt ?? '',
    memoryMode: agent?.memoryMode ?? '会话记忆',
    memoryTopics: [...(agent?.memoryTopics ?? [])],
    stage: agent?.stage ?? '总控编排',
    owner: agent?.owner ?? '',
    status: agent?.status ?? '草稿',
    enabled: agent?.enabled ?? false,
    modelId: agent?.modelId ?? 'o4-mini',
    workflowId: agent?.workflowId ?? 'qualification-first',
    resourceIds: [...(agent?.resourceIds ?? [])],
    mcpIds: [...(agent?.mcpIds ?? [])],
    skillIds: [...(agent?.skillIds ?? [])],
    collaboratorIds: [...(agent?.collaboratorIds ?? [])],
    teamTemplateId: agent?.teamTemplateId ?? 'expert-council-squad',
    compositionMode: agent?.compositionMode ?? '专家团',
    temperature: agent?.temperature ?? 0.3,
    maxTokens: agent?.maxTokens ?? 4000,
  }
}

export function validateAgentDraft(draft: AgentDraft, selfId?: string): Partial<Record<'name' | 'objective' | 'modelId' | 'workflowId' | 'collaboratorIds', string>> {
  const errors: Partial<Record<'name' | 'objective' | 'modelId' | 'workflowId' | 'collaboratorIds', string>> = {}
  if (!draft.name.trim()) errors.name = 'Agent 名称不能为空'
  if (!draft.objective.trim()) errors.objective = 'Agent 目标不能为空'
  if (!draft.modelId) errors.modelId = '请选择模型'
  if (!draft.workflowId) errors.workflowId = '请选择工作流'
  if (selfId && draft.collaboratorIds.includes(selfId)) errors.collaboratorIds = '不能将当前 Agent 自身加入协作列表'
  return errors
}

export function buildAgentStats(agents: AgentDefinition[]) {
  return {
    total: agents.length,
    running: agents.filter(agent => agent.status === '运行中').length,
    draft: agents.filter(agent => agent.status === '草稿').length,
    pending: agents.filter(agent => agent.status === '待发布').length,
    enabled: agents.filter(agent => agent.enabled).length,
    orchestrated: agents.filter(agent => agent.collaboratorIds.length > 0).length,
    uniqueMcpCount: new Set(agents.flatMap(agent => agent.mcpIds)).size,
    uniqueSquadCount: new Set(agents.map(agent => agent.teamTemplateId).filter(Boolean)).size,
  }
}

export function buildAgentTeam(agent: AgentDefinition, agents: AgentDefinition[], experts: AgentExpert[], squads: AgentSquad[]) {
  const collaboratorSet = new Set(agent.collaboratorIds)
  const squad = squads.find(item => item.id === agent.teamTemplateId) ?? null
  const expertSet = new Set(squad?.expertIds ?? [])

  return {
    lead: agent,
    squad,
    collaborators: agents.filter(item => collaboratorSet.has(item.id)),
    experts: experts.filter(item => expertSet.has(item.id)),
  }
}

function placeArchitectureNodes<T extends { id: string; name: string }>(
  items: T[],
  lane: AgentGraphNode['lane'],
  x: number,
  yStart: number,
  yGap: number,
  tone: AgentGraphNode['tone'],
  meta: (item: T) => string,
): AgentGraphNode[] {
  return items.map((item, index) => ({
    id: item.id,
    label: item.name,
    meta: meta(item),
    lane,
    tone,
    x,
    y: yStart + index * yGap,
  }))
}

export function buildAgentArchitecture(
  agent: AgentDefinition,
  agents: AgentDefinition[],
  resources: AgentResource[],
  mcps: AgentMcpServer[],
  experts: AgentExpert[],
  squads: AgentSquad[],
): { nodes: AgentGraphNode[]; edges: AgentGraphEdge[] } {
  const team = buildAgentTeam(agent, agents, experts, squads)
  const selectedResources = resources.filter(item => agent.resourceIds.includes(item.id)).slice(0, 4)
  const selectedMcps = mcps.filter(item => agent.mcpIds.includes(item.id)).slice(0, 4)

  const resourceNodes = placeArchitectureNodes(selectedResources, 'resource', 145, 126, 82, 'blue', item => item.type)
  const leadNode: AgentGraphNode = {
    id: agent.id,
    label: agent.name,
    meta: `${agent.compositionMode} · ${agent.stage}`,
    lane: 'lead',
    tone: 'green',
    x: 460,
    y: 252,
  }
  const collaboratorNodes = placeArchitectureNodes(
    team.collaborators,
    'collaborator',
    850,
    126,
    82,
    'amber',
    item => item.stage,
  )
  const mcpNodes = placeArchitectureNodes(
    selectedMcps,
    'mcp',
    850,
    collaboratorNodes.length ? 366 : 260,
    selectedMcps.length > 2 ? 72 : 82,
    'purple',
    item => item.category,
  )
  const expertColumns = [240, 450, 660]
  const expertNodes: AgentGraphNode[] = team.experts.map((expert, index) => ({
    id: expert.id,
    label: expert.name,
    meta: expert.role,
    lane: 'expert',
    tone: 'slate',
    x: expertColumns[index % expertColumns.length],
    y: 490 + Math.floor(index / expertColumns.length) * 82,
  }))

  const edges: AgentGraphEdge[] = [
    ...resourceNodes.map(node => ({ id: `edge-${node.id}-${leadNode.id}`, from: node.id, to: leadNode.id, label: '输入' })),
    ...collaboratorNodes.map(node => ({ id: `edge-${leadNode.id}-${node.id}`, from: leadNode.id, to: node.id, label: '分派' })),
    ...mcpNodes.map(node => ({ id: `edge-${leadNode.id}-${node.id}`, from: leadNode.id, to: node.id, label: '调用' })),
    ...expertNodes.map(node => ({ id: `edge-${node.id}-${leadNode.id}`, from: node.id, to: leadNode.id, label: '会诊' })),
  ]

  return {
    nodes: [...resourceNodes, leadNode, ...collaboratorNodes, ...mcpNodes, ...expertNodes],
    edges,
  }
}

export type OperationalStats = {
  emailReachRate: number
  agingRate: number
  qualificationPassRate: number
  avgResponseDays: number | null
  totalActive: number
  agingCount: number
}

export function buildOperationalStats(opportunities: Opportunity[]): OperationalStats {
  const active = opportunities.filter(o => o.status !== '已关闭')
  const totalActive = active.length

  // Email reach rate: sent / (total - draft failures)
  const sendable = active.filter(o => o.emailStatus !== '发送失败')
  const sent = active.filter(o => o.emailStatus === '已发送')
  const emailReachRate = sendable.length > 0 ? Math.round((sent.length / sendable.length) * 100) : 0

  // Aging rate: >14 days since last status change
  const now = new Date()
  const agingThreshold = 14 * 24 * 60 * 60 * 1000
  const agingCount = active.filter(o => {
    const lastChange = o.lastStatusChangeAt || o.publishDate
    const changeDate = new Date(`${lastChange}T00:00:00`)
    return (now.getTime() - changeDate.getTime()) > agingThreshold
  }).length
  const agingRate = totalActive > 0 ? Math.round((agingCount / totalActive) * 100) : 0

  // Qualification pass rate: opportunities with analysis that should bid / total with analysis
  const analyzed = active.filter(o => o.analysis?.shouldBid !== undefined)
  const passed = analyzed.filter(o => o.analysis?.shouldBid === true)
  const qualificationPassRate = analyzed.length > 0 ? Math.round((passed.length / analyzed.length) * 100) : 0

  // Average response days
  const responseDaysValues = active.filter(o => o.responseDays != null).map(o => o.responseDays!)
  const avgResponseDays = responseDaysValues.length > 0
    ? Math.round((responseDaysValues.reduce((a, b) => a + b, 0) / responseDaysValues.length) * 10) / 10
    : null

  return { emailReachRate, agingRate, qualificationPassRate, avgResponseDays, totalActive, agingCount }
}
