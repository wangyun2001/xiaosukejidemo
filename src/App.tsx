import { useEffect, useMemo, useState } from 'react'
import WorkbenchShell from './workbench'
import {
  applyOpportunityFilters,
  buildOpportunityStats,
  createDemoAgentExperts,
  createDemoAgentMcpServers,
  createDemoAgentModels,
  createDemoAgentResources,
  createDemoAgents,
  createDemoAgentSkills,
  createDemoAgentSquads,
  createDemoAgentWorkflows,
  createDemoDepartments,
  createDemoEmailTemplates,
  createDemoMonitoringTasks,
  createDemoOpportunities,
  createDemoTeamMembers,
  dashboardTabs,
  getAssignableMembers,
  renderTemplate,
  type LeadImportSummary,
  type MonitoringTask,
  type WorkbenchTab,
} from './workbench-model'

type View = 'workbench' | 'wizard' | 'qualification' | 'success' | 'team' | 'opportunities' | 'monitoring'
type SourceStatus = '未配置' | '待授权' | '已连接' | '配置异常' | '暂停监测'
type QualificationStatus = 'PASS' | 'FAIL' | 'MISSING_EVIDENCE' | 'MANUAL_REVIEW'
type Notice = { type: 'success' | 'error' | 'info'; text: string } | null

type Source = {
  id: string
  name: string
  icon: string
  type: string
  coverage: string
  frequency: string
  status: SourceStatus
  enabled: boolean
  configured?: boolean
}

type Agent = {
  id: string
  name: string
  subtitle: string
  enabled: boolean
  stage: string
  icon: string
}

type Filter = { id: number; field: string; operator: string; value: string; logic: '且' | '或' }

type UploadedFile = { id: number; name: string; size: string; status: '解析中' | '解析完成'; type: string }

type Company = {
  name: string
  founded: string
  teamSize: string
  capital: string
  city: string
  website: string
  contact: string
  contactChannel: string
  products: string
  industries: string
  customerTypes: string
  hasDiagnosis: string
  qualifications: Record<string, string>
}

type Config = {
  id: string
  planName: string
  customers: string[]
  industries: string[]
  services: string[]
  regions: string[]
  profileText: string
  company: Company
  companyTab: 'upload' | 'ai' | 'manual'
  uploadedFiles: UploadedFile[]
  confirmedFields: string[]
  aiMessages: { role: 'ai' | 'user'; text: string }[]
  sources: Source[]
  fields: string[]
  agents: Agent[]
  weights: Record<string, number>
  filters: Filter[]
  lastStep: number
  savedAt?: string
}

type Case = {
  id: string
  name: string
  buyer: string
  area: string
  budget: string
  fit: number
  qualification: QualificationStatus
  tier: string
  recommend: string
  statusText: string
  branch: string
  audit: string[]
}

type TeamMember = {
  id: string
  name: string
  department: string
  position: string
  role: '管理员' | '销售负责人' | '销售人员' | '售前顾问' | '技术支持' | '商机分析人员'
  phone: string
  email: string
  regions: string[]
  industries: string[]
  customerCount: number
  opportunityCount: number
  emailEnabled: boolean
  status: '在职' | '离职' | '暂停分配'
}

type Department = {
  id: string
  name: string
  children?: Department[]
}

type Opportunity = {
  id: string
  name: string
  buyer: string
  source: string
  location: string
  budget: string
  deadline: string
  publishDate: string
  fitScore: number
  grade: 'A' | 'B' | 'C'
  status: '待跟进' | '分析中' | '已联系' | '已报名' | '已关闭'
  assignedTo?: string
  emailStatus: '未发送' | '草稿' | '已发送' | '发送失败'
  industry: string
  content: string
  techRequirements: string
  serviceScope: string
  qualificationRequirements: string
  analysis: {
    totalScore: number
    dimensions: { name: string; score: number }[]
    matchReasons: string[]
    mismatchReasons: string[]
    qualificationGaps: string[]
    riskWarnings: string[]
    recommendedAction: string
    recommendedPerson: string
    shouldBid: boolean
    gradeExplanation: string
  }
}

type EmailTemplate = {
  id: string
  name: string
  subject: string
  body: string
  isDefault: boolean
}

type EmailDraft = {
  templateId: string
  subject: string
  body: string
  to: string[]
  cc: string[]
  bcc: string[]
  sender: string
  attachments: { name: string; type: string; size: string }[]
}

const STORAGE_KEY = 'autobid-agent-demo-draft-v1'

const industryOptions = ['汽车', '主机厂', '新能源汽车', '汽车售后服务', '汽车维修', '商用车', '工程机械', '物流车队', '智慧交通', '车联网', '汽车零部件', '4S 店集团', '政府交通管理部门']
const serviceOptions = ['智能诊修', '智能诊断', '汽车诊断', '远程诊断', '智能维修', '引导诊断', '故障码诊断', '维修工单系统', '维修知识库', '维修技师助手', '远程专家支持', '售后服务数字化', '车辆健康管理', '预测性维护', '配件智能推荐', '维修手册智能检索', '车联网数据分析', '车队运维管理']
const requiredFields = ['项目名称', '招标单位', '发布时间', '截止时间', '项目地区', '招标内容', '招标状态', '来源网站', '原始链接']
const optionalFields = ['项目预算', '采购方式', '中标金额', '中标单位', '联系人', '采购品类', '所属行业', '关键词', '竞争对手', '智能诊修场景', '业务范围匹配', '商机等级', '数据可信度', '更新时间']

const emptyCompany = (): Company => ({
  name: '', founded: '', teamSize: '', capital: '', city: '', website: '', contact: '', contactChannel: '',
  products: '', industries: '', customerTypes: '', hasDiagnosis: '',
  qualifications: { CMMI: '不确定', ISO9001: '不确定', ISO20000: '不确定', ISO27001: '不确定', 等保: '不确定', 高新技术企业: '不确定' },
})

const defaultSources = (): Source[] => [
  { id: 'qianlima', name: '千里马招标网', icon: '◈', type: '招标数据 / API', coverage: '全国公开招投标', frequency: '每日', status: '未配置', enabled: false },
  { id: 'gov', name: '中国政府采购网', icon: '▦', type: '公开公告', coverage: '全国政府采购', frequency: '每日', status: '待授权', enabled: false },
  { id: 'public', name: '公共资源交易中心', icon: '⌘', type: '地区公告', coverage: '省市级', frequency: '每日', status: '未配置', enabled: false },
  { id: 'website', name: '企业官网', icon: '◌', type: '网站栏目', coverage: '采购 / 新闻 / 招募', frequency: '每周', status: '未配置', enabled: false },
  { id: 'wechat', name: '微信公众号', icon: '◍', type: 'OAuth 授权', coverage: '文章 / 活动', frequency: '每日', status: '待授权', enabled: false },
  { id: 'mini', name: '微信小程序', icon: '▱', type: '授权数据', coverage: '门店 / 服务入口', frequency: '每日', status: '未配置', enabled: false },
  { id: 'supplier', name: '主机厂供应商门户', icon: '◫', type: '供应商门户', coverage: '主机厂招募', frequency: '每周', status: '未配置', enabled: false },
  { id: 'custom', name: '自定义数据源', icon: '+', type: '网站 / API', coverage: '用户配置', frequency: '自定义', status: '未配置', enabled: false },
]

const defaultAgents = (): Agent[] => [
  { id: 'discovery', name: '招标商机发现 Agent', subtitle: '发现与业务边界相关的公开机会', enabled: true, stage: '输入与发现', icon: '⌁' },
  { id: 'verify', name: '信息核验与去重 Agent', subtitle: '识别重复、过期与低可信度内容', enabled: true, stage: '数据净化', icon: '◎' },
  { id: 'qualification', name: '客户资质研判 Agent', subtitle: '资格条款与公司证据逐条比对', enabled: true, stage: '资格门控', icon: '✓' },
  { id: 'matching', name: '需求匹配 Agent', subtitle: '匹配智能诊修与交付能力', enabled: true, stage: '需求研判', icon: '⇄' },
  { id: 'scoring', name: '商机评分与优先级 Agent', subtitle: '在资格结论后进行资源排序', enabled: true, stage: '优先级', icon: '◔' },
  { id: 'action', name: '商机跟进建议 Agent', subtitle: '生成补件、报名、售前调研任务', enabled: true, stage: '执行编排', icon: '↗' },
]

const emptyConfig = (): Config => ({
  id: `cfg-${Date.now()}`,
  planName: '未命名商机监测方案', customers: [], industries: [], services: [], regions: [], profileText: '',
  company: emptyCompany(), companyTab: 'upload', uploadedFiles: [], confirmedFields: [],
  aiMessages: [{ role: 'ai', text: '您好，我会优先收集必填信息。请先告诉我贵公司的名称。' }],
  sources: defaultSources(), fields: [...requiredFields, '项目预算', '所属行业', '关键词', '商机等级', '数据可信度'],
  agents: defaultAgents(),
  weights: { 业务匹配度: 30, 资质匹配度: 20, 项目预算: 15, 客户价值: 15, 时间紧迫度: 10, 数据可信度: 10 },
  filters: [{ id: 1, field: '是否属于汽车行业', operator: '等于', value: '是', logic: '且' }, { id: 2, field: '项目状态', operator: '不等于', value: '已中标', logic: '且' }],
  lastStep: 1,
})

const demoConfig = (): Config => ({
  ...emptyConfig(),
  id: 'cfg-demo-20260627', planName: '新能源主机厂 · 售后智能诊修监测',
  customers: ['小米汽车', '吉利汽车', '长安汽车', '广汽集团'], industries: ['新能源汽车', '智能汽车', '车联网', '商用车'],
  services: ['智能诊修', '远程诊断', 'OTA升级', '车联网数据分析', '电池健康管理', '预测性维护'], regions: ['北京', '上海', '浙江', '广东', '重庆'],
  profileText: '该企业聚焦小米、吉利、长安、广汽等新能源与智能汽车主机厂客户，提供智能诊修、远程诊断、OTA升级、车联网数据分析和电池健康管理服务，重点关注全国主要汽车产业集群区域的售后数字化与智能运维项目。',
  company: {
    name: '北京智诊科技有限公司', founded: '2018', teamSize: '101–300 人', capital: '1000 万元', city: '北京', website: 'https://www.zhidemo.example', contact: '李工', contactChannel: 'li@zhidemo.example',
    products: '远程诊断平台、智能维修工单、维修知识库', industries: '汽车、主机厂、售后服务', customerTypes: '主机厂、4S店集团、车联网平台', hasDiagnosis: '具备',
    qualifications: { CMMI: '已具备', ISO9001: '已具备', ISO20000: '已具备', ISO27001: '已具备', 等保: '申请中', 高新技术企业: '已具备' },
  },
  uploadedFiles: [{ id: 1, name: '公司资质与案例证明包.pdf', size: '5.8 MB', status: '解析完成', type: 'PDF' }],
  confirmedFields: ['公司名称', '成立时间', '员工规模', '注册资金', 'ISO9001', 'CMMI 认证', '智能诊修案例'],
  sources: defaultSources().map(s => s.id === 'qianlima' ? { ...s, enabled: true, status: '已连接', configured: true } : s.id === 'website' ? { ...s, enabled: true, status: '已连接', configured: true } : s.id === 'wechat' ? { ...s, enabled: true, status: '已连接', configured: true } : s),
  lastStep: 4,
})

const demoCases: Case[] = [
  { id: 'main', name: '小米汽车智能网联售后服务平台建设项目', buyer: '小米汽车科技有限公司', area: '北京', budget: '500–800 万元', fit: 96, qualification: 'FAIL', tier: 'P2 · 资格缺口', recommend: '核验是否存在尚未纳入统计的新能源整车企业直签售后项目；若无，不建议投入投标资源。', statusText: '暂不建议报名', branch: '主线：业务高度匹配，但并列硬门槛单点失败', audit: ['导入 60 条本地公开线索', '业务相关性初筛：命中车联网 / 售后服务 / 远程诊断', '解析招标文件：已提取 12 条资格与材料要求', '售后服务类业绩累计 300 万元，低于 500 万元硬门槛', '资格结论 FAIL，禁止进入 P0 推荐'] },
  { id: 'pass', name: '吉利汽车远程诊断与维修知识库项目', buyer: '吉利汽车集团有限公司', area: '浙江', budget: '320–480 万元', fit: 91, qualification: 'PASS', tier: 'P0 · 建议立项', recommend: '建议 3 个工作日内准备远程诊断案例、ISO 证书、新能源主机厂服务案例，进入售前调研。', statusText: '可进入立项审批', branch: '对照案例：资格通过后，才允许进行优先级判断与人工立项', audit: ['数据源已完成去重与有效期校验', '资格条款 9 项，证据覆盖 9 项', '资格结论 PASS', '商机评分 89 分，建议 P0', '等待销售 VP 人工审批'] },
  { id: 'blocked', name: '一汽解放重卡车联网平台运维项目', buyer: '一汽解放汽车有限公司', area: '长春', budget: '80–120 万元', fit: 22, qualification: 'FAIL', tier: 'P3 · 自动过滤', recommend: '商用车车联网运维与乘用车智能诊修能力边界不匹配，归档为情报。', statusText: '自动阻断', branch: '支线 A：汽车项目不等于业务相关项目', audit: ['命中”汽车”行业词，但未命中智能诊修强能力词', '运维范围要求商用车车联网平台服务业绩', '业务相关性低，且资格不满足', '归档，不进入主线审批'] },
  { id: 'review', name: '广汽埃安新能源售后系统采购项目', buyer: '广汽埃安新能源汽车有限公司', area: '广州', budget: '预算待明确', fit: 54, qualification: 'MANUAL_REVIEW', tier: 'P1 · 待核验', recommend: '公告日期与报名截止时间存在冲突，先回源核验时间信息与采购阶段。', statusText: '需人工核验', branch: '支线 B：信息异常，不编造确定性结论', audit: ['项目方向与当前能力边界不清', '页面日期与报名截止时间冲突', '生成回源核验任务', 'MANUAL_REVIEW 状态下不输出最终报名建议'] },
]

const defaultDepartments: Department[] = [
  { id: 'mgmt', name: '管理层', children: [] },
  { id: 'sales', name: '销售部', children: [{ id: 'sales-east', name: '华东区', children: [] }, { id: 'sales-south', name: '华南区', children: [] }, { id: 'sales-north', name: '华北区', children: [] }] },
  { id: 'presales', name: '售前解决方案部', children: [] },
  { id: 'tech', name: '技术支持部', children: [] },
  { id: 'delivery', name: '项目交付部', children: [] },
  { id: 'marketing', name: '市场部', children: [] },
]

const demoTeamMembers: TeamMember[] = [
  { id: 't1', name: '张晨宇', department: '销售部', position: '销售总监', role: '销售负责人', phone: '138****8899', email: 'zhangchenyu@example.com', regions: ['全国'], industries: ['汽车', '主机厂', '新能源汽车'], customerCount: 12, opportunityCount: 8, emailEnabled: true, status: '在职' },
  { id: 't2', name: '李思远', department: '销售部', position: '华东区销售经理', role: '销售人员', phone: '139****6632', email: 'lisiyuan@example.com', regions: ['上海', '江苏', '浙江'], industries: ['汽车', '新能源汽车'], customerCount: 8, opportunityCount: 5, emailEnabled: true, status: '在职' },
  { id: 't3', name: '王若琳', department: '售前解决方案部', position: '售前解决方案顾问', role: '售前顾问', phone: '186****7780', email: 'wangruolin@example.com', regions: ['华东', '华南'], industries: ['汽车', '车联网'], customerCount: 0, opportunityCount: 3, emailEnabled: true, status: '在职' },
  { id: 't4', name: '陈志强', department: '技术支持部', position: '技术经理', role: '技术支持', phone: '137****5521', email: 'chenzhiqiang@example.com', regions: ['全国'], industries: ['汽车', '商用车'], customerCount: 0, opportunityCount: 2, emailEnabled: false, status: '在职' },
  { id: 't5', name: '刘晓峰', department: '管理层', position: '销售副总裁', role: '管理员', phone: '136****9900', email: 'liuxiaofeng@example.com', regions: ['全国'], industries: ['汽车', '主机厂', '新能源汽车', '车联网'], customerCount: 0, opportunityCount: 0, emailEnabled: true, status: '在职' },
  { id: 't6', name: '赵雨晴', department: '市场部', position: '商机分析专员', role: '商机分析人员', phone: '158****3344', email: 'zhaoyuqing@example.com', regions: ['全国'], industries: ['汽车'], customerCount: 0, opportunityCount: 15, emailEnabled: false, status: '在职' },
  { id: 't7', name: '孙浩然', department: '销售部', position: '华南区销售', role: '销售人员', phone: '159****7766', email: 'sunhaoran@example.com', regions: ['广东', '福建'], industries: ['汽车', '4S 店集团'], customerCount: 6, opportunityCount: 4, emailEnabled: true, status: '暂停分配' },
]

const demoOpportunities: Opportunity[] = [
  {
    id: 'opp1', name: '小米汽车售后远程诊断平台建设项目', buyer: '小米汽车科技有限公司', source: '千里马招标网', location: '北京', budget: '500–800 万元', deadline: '2026-07-15', publishDate: '2026-06-20', fitScore: 86, grade: 'A', status: '待跟进', assignedTo: '李思远', emailStatus: '未发送', industry: '新能源汽车',
    content: '小米汽车建设售后远程诊断平台，包含智能故障诊断、OTA远程升级支持、车辆健康管理等模块。', techRequirements: '需支持小米SU7/YU7车型OTA升级、CAN总线数据采集、故障码实时解析', serviceScope: '覆盖小米汽车全国售后服务网络，含授权服务中心和移动服务车', qualificationRequirements: 'ISO9001、ISO20000、近三年2个以上新能源汽车远程诊断平台案例',
    analysis: { totalScore: 86, dimensions: [{ name: '业务范围匹配度', score: 95 }, { name: '行业匹配度', score: 90 }, { name: '公司资质匹配度', score: 80 }, { name: '项目预算匹配度', score: 85 }, { name: '项目区域匹配度', score: 75 }, { name: '截止时间可执行性', score: 90 }], matchReasons: ['智能诊断与远程诊修需求高度匹配', '车联网数据分析能力符合项目要求'], mismatchReasons: ['售后服务业绩累计金额略低于门槛'], qualificationGaps: ['售后服务项目累计金额需补充证明'], riskWarnings: ['截止时间较紧，需尽快准备材料'], recommendedAction: '建议 24 小时内联系招标单位确认报名要求', recommendedPerson: '李思远', shouldBid: true, gradeExplanation: 'A 级：高度匹配，资质基本满足，建议优先联系与报名' }
  },
  {
    id: 'opp2', name: '吉利汽车售后智能维修系统采购项目', buyer: '吉利汽车集团有限公司', source: '吉利汽车招标平台', location: '浙江', budget: '300–500 万元', deadline: '2026-07-20', publishDate: '2026-06-22', fitScore: 82, grade: 'A', status: '分析中', assignedTo: '张晨宇', emailStatus: '草稿', industry: '新能源汽车',
    content: '吉利汽车采购售后智能维修系统，含智能工单、AI诊断引导、配件推荐和远程支持等模块。', techRequirements: '需支持吉利、领克、极氪多品牌车型、AI诊断建议、配件库存联动', serviceScope: '覆盖吉利汽车全国4S店集团与区域技术支持中心', qualificationRequirements: 'ISO9001、高新技术企业认证、近三年汽车售后数字化项目案例',
    analysis: { totalScore: 82, dimensions: [{ name: '业务范围匹配度', score: 88 }, { name: '行业匹配度', score: 85 }, { name: '公司资质匹配度', score: 82 }, { name: '项目预算匹配度', score: 78 }, { name: '项目区域匹配度', score: 80 }, { name: '截止时间可执行性', score: 78 }], matchReasons: ['智能维修与维修知识库为核心业务', '高新技术企业资质已具备'], mismatchReasons: ['多品牌车型支持经验有限'], qualificationGaps: [], riskWarnings: [], recommendedAction: '建议准备新能源主机厂合作案例，3个工作日内提交报名', recommendedPerson: '张晨宇', shouldBid: true, gradeExplanation: 'A 级：高度匹配，资质基本满足，建议优先联系与报名' }
  },
  {
    id: 'opp3', name: '长安汽车售后服务数字化平台建设项目', buyer: '重庆长安汽车股份有限公司', source: '长安汽车供应商平台', location: '重庆', budget: '150–250 万元', deadline: '2026-08-01', publishDate: '2026-06-18', fitScore: 73, grade: 'B', status: '待跟进', assignedTo: '李思远', emailStatus: '未发送', industry: '新能源汽车',
    content: '长安汽车建设售后服务数字化协同平台，含智能工单管理、技师培训、配件追溯等。', techRequirements: '需支持长安、深蓝、阿维塔多品牌、移动端巡检、AI辅助诊断', serviceScope: '覆盖长安汽车西南区域服务中心与授权维修网点', qualificationRequirements: 'ISO9001、软件著作权、汽车行业服务案例',
    analysis: { totalScore: 73, dimensions: [{ name: '业务范围匹配度', score: 70 }, { name: '行业匹配度', score: 75 }, { name: '公司资质匹配度', score: 72 }, { name: '项目预算匹配度', score: 65 }, { name: '项目区域匹配度', score: 80 }, { name: '截止时间可执行性', score: 76 }], matchReasons: ['维修工单系统为核心产品', '重庆地区有服务团队'], mismatchReasons: ['预算偏低', '西南区域资源需确认'], qualificationGaps: ['需确认软件著作权数量是否满足'], riskWarnings: ['项目付款周期可能较长'], recommendedAction: '建议人工确认资质后决定是否报名', recommendedPerson: '李思远', shouldBid: true, gradeExplanation: 'B 级：部分匹配，需要人工确认资质、预算或实施能力' }
  },
  {
    id: 'opp4', name: '一汽解放重卡车联网平台运维项目', buyer: '一汽解放汽车有限公司', source: '一汽解放供应商系统', location: '长春', budget: '80–120 万元', deadline: '2026-07-10', publishDate: '2026-06-15', fitScore: 42, grade: 'C', status: '已关闭', assignedTo: undefined, emailStatus: '未发送', industry: '商用车',
    content: '一汽解放重卡车联网平台运维，以商用车队管理和车辆监控为主。', techRequirements: '需支持商用车OBD数据采集、车队管理平台和车辆实时监控', serviceScope: '面向物流车队和商用车运维中心', qualificationRequirements: '需提供商用车车联网平台运维案例',
    analysis: { totalScore: 42, dimensions: [{ name: '业务范围匹配度', score: 25 }, { name: '行业匹配度', score: 20 }, { name: '公司资质匹配度', score: 60 }, { name: '项目预算匹配度', score: 50 }, { name: '项目区域匹配度', score: 40 }, { name: '截止时间可执行性', score: 55 }], matchReasons: ['具备部分车联网平台能力'], mismatchReasons: ['商用车领域，与乘用车智能诊修能力不匹配'], qualificationGaps: ['缺少商用车车联网运维案例'], riskWarnings: ['行业不匹配，投入产出比低'], recommendedAction: '暂不投入主要销售资源，归档为情报', recommendedPerson: '', shouldBid: false, gradeExplanation: 'C 级：匹配度较低，建议暂不投入主要销售资源' }
  },
]

const demoEmailTemplates: EmailTemplate[] = [
  { id: 'tpl1', name: '首次项目跟进邮件', subject: '【项目合作沟通】{{项目名称}}—{{公司名称}}能力与方案介绍', body: '尊敬的 {{招标单位}} 负责人：\n\n您好！我司 {{公司名称}} 关注到贵单位发布的 "{{项目名称}}" 项目，我司在智能诊修和汽车售后数字化领域具有丰富的项目经验。\n\n【项目分析摘要】\n投标契合度：{{投标契合度}} 分\n商机等级：{{商机等级}}\n\n如需进一步了解，欢迎随时联系。\n\n此致\n{{当前负责人}}\n{{公司名称}}', isDefault: true },
  { id: 'tpl2', name: '项目资料推荐邮件', subject: '【资料推荐】{{项目名称}}相关解决方案与案例', body: '尊敬的 {{招标单位}} 负责人：\n\n附件为我司 {{公司名称}} 针对 "{{项目名称}}" 项目的解决方案及成功案例材料，请查收。\n\n{{项目分析结果}}\n\n如有疑问，请联系 {{当前负责人}}。', isDefault: false },
  { id: 'tpl3', name: '资质与能力介绍邮件', subject: '【公司介绍】{{公司名称}}—智能诊修领域能力展示', body: '尊敬的 {{招标单位}} 负责人：\n\n{{公司名称}} 专注于智能诊修与汽车售后数字化，核心能力包括：\n• 远程诊断平台\n• 智能维修工单系统\n• 维修知识库\n\n详见附件公司简介。', isDefault: false },
  { id: 'tpl4', name: '项目报名确认邮件', subject: '【报名确认】{{项目名称}}—{{公司名称}}报名回执', body: '尊敬的 {{招标单位}} 负责人：\n\n{{公司名称}} 确认参与 "{{项目名称}}" 项目的投标报名，附件为报名材料及资质文件。\n\n请查收确认。\n\n{{当前负责人}}', isDefault: false },
]

const stepNames = ['业务定位', '公司信息与资质', '招标数据源', 'Agent 与筛选规则']
const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ')

function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'blue' | 'green' | 'amber' | 'red' | 'slate' | 'purple' }) {
  const tones = { blue: 'bg-blue-50 text-blue-700 border-blue-200', green: 'bg-emerald-50 text-emerald-700 border-emerald-200', amber: 'bg-amber-50 text-amber-800 border-amber-200', red: 'bg-red-50 text-red-700 border-red-200', slate: 'bg-slate-50 text-slate-600 border-slate-200', purple: 'bg-violet-50 text-violet-700 border-violet-200' }
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

function Button({ children, variant = 'primary', className = '', disabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; className?: string }) {
  const variants = { primary: 'bg-[#0d3b87] text-white hover:bg-[#0a306e] shadow-sm', secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50', ghost: 'text-slate-600 hover:bg-slate-100', danger: 'bg-red-600 text-white hover:bg-red-700' }
  return <button disabled={disabled} className={cx('inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45', variants[variant], className)} {...props}>{children}</button>
}

function Modal({ title, children, onClose, width = 'max-w-xl' }: { title: string; children: React.ReactNode; onClose: () => void; width?: string }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-5"><div className={cx('animate-enter w-full rounded-2xl bg-white shadow-2xl', width)}><div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><h3 className="text-base font-bold text-slate-900">{title}</h3><button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button></div>{children}</div></div>
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label?: string }) {
  return <button onClick={() => onChange(!checked)} aria-label={label} className={cx('relative inline-flex h-6 w-11 items-center rounded-full transition', checked ? 'bg-[#0d3b87]' : 'bg-slate-300')}><span className={cx('inline-block h-4 w-4 rounded-full bg-white shadow transition', checked ? 'translate-x-6' : 'translate-x-1')} /></button>
}

function Chip({ label, selected, onClick, tone = 'blue' }: { label: string; selected: boolean; onClick: () => void; tone?: 'blue' | 'slate' }) {
  return <button onClick={onClick} className={cx('rounded-full border px-3 py-1.5 text-sm transition', selected ? tone === 'blue' ? 'border-[#0d3b87] bg-[#0d3b87] text-white' : 'border-slate-700 bg-slate-700 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50')}>{selected ? '✓ ' : ''}{label}</button>
}

function getInitialWorkbenchTab(): WorkbenchTab {
  if (typeof window === 'undefined') return 'dashboard'
  const tab = new URLSearchParams(window.location.search).get('tab')
  return dashboardTabs.some(item => item.id === tab) ? (tab as WorkbenchTab) : 'dashboard'
}

function App() {
  const [view, setView] = useState<View>('workbench')
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>(() => getInitialWorkbenchTab())
  const [config, setConfig] = useState<Config>(() => demoConfig())
  const [step, setStep] = useState(1)
  const [completed, setCompleted] = useState<number[]>([])
  const [notice, setNotice] = useState<Notice>(null)
  const [showRestore, setShowRestore] = useState(false)
  const [showLeave, setShowLeave] = useState(false)
  const [showComplete, setShowComplete] = useState(false)
  const [showImpact, setShowImpact] = useState(false)
  const [pendingTarget, setPendingTarget] = useState<View | null>(null)
  const [dirty, setDirty] = useState(false)
  const [pipeline, setPipeline] = useState<'idle' | 'running' | 'done'>('idle')
  const [importSummary, setImportSummary] = useState<LeadImportSummary | null>(null)
  const [selectedCase, setSelectedCase] = useState<Case>(demoCases[0])
  const [crmTasks, setCrmTasks] = useState<string[]>([])
  const [scopeSnapshot, setScopeSnapshot] = useState<string>('')
  const [departments, setDepartments] = useState(() => createDemoDepartments())
  const [teamMembers, setTeamMembers] = useState(() => createDemoTeamMembers())
  const [opportunities, setOpportunities] = useState(() => createDemoOpportunities())
  const [emailTemplates, setEmailTemplates] = useState(() => createDemoEmailTemplates())
  const [monitoringTasks, setMonitoringTasks] = useState(() => createDemoMonitoringTasks())
  const [managedAgents, setManagedAgents] = useState(() => createDemoAgents())
  const [agentResources] = useState(() => createDemoAgentResources())
  const [agentWorkflows] = useState(() => createDemoAgentWorkflows())
  const [agentMcps] = useState(() => createDemoAgentMcpServers())
  const [agentModels, setAgentModels] = useState(() => createDemoAgentModels())
  const [agentSkills] = useState(() => createDemoAgentSkills())
  const [agentExperts] = useState(() => createDemoAgentExperts())
  const [agentSquads] = useState(() => createDemoAgentSquads())

  const toast = (text: string, type: Exclude<Notice, null>['type'] = 'success') => {
    setNotice({ text, type: type ?? 'success' })
    window.setTimeout(() => setNotice(null), 2600)
  }

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) setShowRestore(true)
  }, [])

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ config: { ...config, lastStep: step }, completed, savedAt: new Date().toLocaleString('zh-CN') }))
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [config, step, completed, dirty])

  useEffect(() => {
    if (view !== 'workbench') return
    const url = new URL(window.location.href)
    url.searchParams.set('tab', workbenchTab)
    window.history.replaceState({}, '', url.toString())
  }, [view, workbenchTab])

  const scopeKey = (c: Config) => JSON.stringify({ industries: c.industries, services: c.services })
  const qualifiedSources = config.sources.filter(s => s.enabled && s.status === '已连接').length
  const enabledAgents = config.agents.filter(a => a.enabled).length
  const scoreTotal = Object.values(config.weights).reduce((a, b) => a + Number(b), 0)
  const isStep1Done = config.customers.length > 0 && config.industries.length > 0 && config.services.length > 0
  const isStep2Done = [config.company.name, config.company.founded, config.company.teamSize, config.company.capital, config.company.city, config.company.website, config.company.contact, config.company.contactChannel, config.company.products, config.company.industries, config.company.customerTypes, config.company.hasDiagnosis].every(Boolean)
  const isStep3Done = qualifiedSources > 0
  const isStep4Done = enabledAgents > 0 && scoreTotal === 100 && config.filters.length > 0

  const updateConfig = (updater: (old: Config) => Config) => { setConfig(old => updater(old)); setDirty(true) }
  const saveDraft = (silent = false) => {
    const savedAt = new Date().toLocaleString('zh-CN')
    const next = { ...config, lastStep: step, savedAt }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ config: next, completed, savedAt }))
    setConfig(next)
    setDirty(false)
    if (!silent) toast(`草稿已保存 · ${savedAt}`)
  }
  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as { config: Config; completed: number[] }
      setConfig(parsed.config); setStep(parsed.config.lastStep || 1); setCompleted(parsed.completed || []); setView('wizard'); setDirty(false); setShowRestore(false); toast('已恢复本地草稿', 'info')
    } catch { toast('草稿恢复失败，请重新开始', 'error'); setShowRestore(false) }
  }
  const startNew = (fromTemplate = false) => {
    const next = fromTemplate ? demoConfig() : emptyConfig()
    setConfig(next); setStep(1); setCompleted(fromTemplate ? [1, 2, 3] : []); setScopeSnapshot(fromTemplate ? scopeKey(next) : ''); setView('wizard'); setDirty(false)
    if (fromTemplate) toast('已加载“智能诊修通用模板”，您可继续调整配置。', 'info')
  }
  const requestLeave = (target: View = 'workbench') => {
    if (dirty) { setPendingTarget(target); setShowLeave(true); return }
    setView(target)
  }
  const discardAndLeave = () => { setDirty(false); setShowLeave(false); setView(pendingTarget ?? 'workbench'); setPendingTarget(null) }
  const saveAndLeave = () => { saveDraft(true); setShowLeave(false); setView(pendingTarget ?? 'workbench'); setPendingTarget(null); toast('草稿已保存') }
  const toggleInArray = (field: 'industries' | 'services' | 'regions', value: string) => updateConfig(c => ({ ...c, [field]: c[field].includes(value) ? c[field].filter(i => i !== value) : [...c[field], value] }))
  const markCompleted = (n: number) => setCompleted(prev => prev.includes(n) ? prev : [...prev, n])
  const currentValid = (n: number) => n === 1 ? isStep1Done : n === 2 ? isStep2Done : n === 3 ? isStep3Done : isStep4Done
  const errorForStep = (n: number) => n === 1 ? '请补充主要客户、目标行业和业务范围。' : n === 2 ? '请补充公司名称、成立年份、人员规模、注册资金、联系人与核心能力。' : n === 3 ? '请至少连接一个数据源。' : '请检查 Agent、评分权重和筛选规则。'

  const nextStep = () => {
    if (!currentValid(step)) { toast(errorForStep(step), 'error'); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    if (step === 1 && completed.includes(1) && scopeSnapshot && scopeSnapshot !== scopeKey(config)) { setShowImpact(true); return }
    markCompleted(step); saveDraft(true)
    if (step === 1 && !scopeSnapshot) setScopeSnapshot(scopeKey(config))
    if (step < 4) { setStep(step + 1); updateConfig(c => ({ ...c, lastStep: step + 1 })); toast(`第 ${step} 步已暂存，进入第 ${step + 1} 步`, 'info') } else setShowComplete(true)
  }
  const goStep = (target: number) => {
    if (target === step) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    if (target > step && !completed.includes(target - 1)) { toast(`请先完成第 ${target - 1} 步中的必填信息后再继续。`, 'error'); return }
    saveDraft(true); setStep(target); updateConfig(c => ({ ...c, lastStep: target }))
  }
  const finalizeConfig = () => {
    if (![isStep1Done, isStep2Done, isStep3Done, isStep4Done].every(Boolean)) { setShowComplete(false); toast('配置仍有必填信息或连接状态未完成。', 'error'); return }
    setShowComplete(false); setDirty(false); localStorage.setItem(STORAGE_KEY, JSON.stringify({ config: { ...config, lastStep: 4 }, completed: [1, 2, 3, 4], savedAt: new Date().toLocaleString('zh-CN') })); setView('success')
  }
  const runPipeline = (summary?: LeadImportSummary) => {
    if (summary) setImportSummary(summary)
    setPipeline('running')
    window.setTimeout(() => {
      setPipeline('done')
      toast(summary ? `批处理完成：${summary.totalClues} 条线索 → ${summary.estimatedRelevant} 条业务相关项目 → ${summary.estimatedKey} 条重点演示案例` : '批处理完成：60 条线索 → 10 条业务相关项目 → 4 条重点演示案例')
    }, 1300)
  }

  if (view === 'workbench') return <WorkbenchShell activeTab={workbenchTab} onChangeTab={setWorkbenchTab} onTemplate={() => startNew(true)} onResume={() => { const saved = localStorage.getItem(STORAGE_KEY); if (saved) restoreDraft(); else { setConfig(demoConfig()); setStep(4); setCompleted([1, 2, 3]); setView('wizard') } }} onRun={runPipeline} pipeline={pipeline} onOpenCase={(c) => { setSelectedCase(demoCases.find(item => item.id === c.id) ?? demoCases[0]); setView('qualification') }} crmTasks={crmTasks} notice={notice} onToast={toast} showRestore={showRestore} onRestore={restoreDraft} onDiscardRestore={() => { localStorage.removeItem(STORAGE_KEY); setShowRestore(false) }} configSummary={{ planName: config.planName, sourceCount: qualifiedSources, agentCount: enabledAgents, companyName: config.company.name || '智行汽车诊断科技有限公司' }} importSummary={importSummary} departments={departments} onDepartmentsChange={setDepartments} teamMembers={teamMembers} onTeamMembersChange={setTeamMembers} opportunities={opportunities} onOpportunitiesChange={setOpportunities} emailTemplates={emailTemplates} onEmailTemplatesChange={setEmailTemplates} monitoringTasks={monitoringTasks} onMonitoringTasksChange={setMonitoringTasks} agents={managedAgents} onAgentsChange={setManagedAgents} agentResources={agentResources} agentWorkflows={agentWorkflows} agentMcps={agentMcps} agentModels={agentModels} onAgentModelsChange={setAgentModels} agentSkills={agentSkills} agentExperts={agentExperts} agentSquads={agentSquads} />

  if (view === 'qualification') return <QualificationView selected={selectedCase} onBack={() => setView('workbench')} onSelect={setSelectedCase} onTask={(task) => { setCrmTasks(tasks => [task, ...tasks]); toast('已生成待执行任务'); }} onApprove={() => { const task = `${selectedCase.name} · 售前调研与报名准备`; setCrmTasks(tasks => [task, ...tasks]); toast('审批通过，CRM 任务已写入'); }} crmTasks={crmTasks} />
  if (view === 'success') return <SuccessView config={config} onWorkbench={() => setView('workbench')} onWizard={() => { setStep(4); setView('wizard') }} />

  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
    {notice && <Toast notice={notice} />}
    <WizardHeader step={step} completed={completed} onStep={goStep} onSave={() => saveDraft()} onHome={() => requestLeave('workbench')} />
    <main className="mx-auto max-w-[1480px] px-6 pb-28 pt-7">
      <div className="mb-5 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span><b>演示说明：</b>所有文件解析、授权、筛选和 Agent 结果均为示例数据，不会收集密码。</span><span className="text-xs text-blue-600">当前方案 ID：{config.id}</span></div>
      <div className="grid grid-cols-[minmax(0,1fr)_312px] gap-6">
        <section className="min-w-0 animate-enter">
          {step === 1 && <BusinessStep config={config} updateConfig={updateConfig} toggleInArray={toggleInArray} />}
          {step === 2 && <CompanyStep config={config} updateConfig={updateConfig} toast={toast} />}
          {step === 3 && <SourceStep config={config} updateConfig={updateConfig} toast={toast} />}
          {step === 4 && <AgentStep config={config} updateConfig={updateConfig} toast={toast} onOpenCase={(c) => { setSelectedCase(c); setView('qualification') }} />}
        </section>
        <SummaryPanel config={config} step={step} qualifiedSources={qualifiedSources} enabledAgents={enabledAgents} scoreTotal={scoreTotal} />
      </div>
    </main>
    <FooterActions step={step} onBack={() => { if (step === 1) requestLeave('workbench'); else { saveDraft(true); setStep(step - 1) } }} onSave={() => saveDraft()} onNext={nextStep} isLast={step === 4} />
    {showRestore && <Modal title="检测到未完成的配置草稿" onClose={() => setShowRestore(false)}><div className="p-6"><p className="text-sm leading-6 text-slate-600">系统发现本地保存的未完成草稿。恢复后将返回上次编辑步骤，并保留已选标签、已上传文件、数据源、Agent 和筛选规则。</p><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => { localStorage.removeItem(STORAGE_KEY); setShowRestore(false) }}>放弃草稿</Button><Button onClick={restoreDraft}>恢复草稿</Button></div></div></Modal>}
    {showLeave && <Modal title="当前修改尚未保存，是否离开？" onClose={() => setShowLeave(false)}><div className="p-6"><p className="text-sm leading-6 text-slate-600">离开后，未保存的配置修改将不会保留。您可以先保存草稿，再继续其他操作。</p><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowLeave(false)}>取消</Button><Button variant="ghost" onClick={discardAndLeave}>不保存并离开</Button><Button onClick={saveAndLeave}>保存草稿并离开</Button></div></div></Modal>}
    {showImpact && <Modal title="此修改可能影响后续商机筛选规则" onClose={() => setShowImpact(false)}><div className="p-6"><p className="text-sm leading-6 text-slate-600">目标行业或业务范围已变化。系统将重新检查数据源关键词、需求匹配 Agent、评分规则和历史商机优先级。</p><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => { setShowImpact(false); markCompleted(1); setStep(2); toast('已保存当前修改，后续规则标记为“待检查”', 'info') }}>仅保存当前修改</Button><Button onClick={() => { updateConfig(c => ({ ...c, filters: [...c.filters, { id: Date.now(), field: '业务标签', operator: '包含', value: c.services.slice(0, 2).join(' / '), logic: '且' }] })); setScopeSnapshot(scopeKey(config)); setShowImpact(false); markCompleted(1); setStep(2); toast('已自动更新关键词与建议筛选规则') }}>保存并自动更新后续规则</Button></div></div></Modal>}
    {showComplete && <CompleteModal config={config} qualifiedSources={qualifiedSources} enabledAgents={enabledAgents} onClose={() => setShowComplete(false)} onConfirm={finalizeConfig} />}
  </div>
}

function Toast({ notice }: { notice: Exclude<Notice, null> }) {
  const style = notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : notice.type === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-blue-200 bg-blue-50 text-blue-800'
  return <div className={cx('fixed right-6 top-5 z-[70] animate-enter rounded-xl border px-4 py-3 text-sm font-medium shadow-lg', style)}>{notice.type === 'success' ? '✓ ' : notice.type === 'error' ? '⚠ ' : 'i '}{notice.text}</div>
}

function WizardHeader({ step, completed, onStep, onSave, onHome }: { step: number; completed: number[]; onStep: (step: number) => void; onSave: () => void; onHome: () => void }) {
  return <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex h-[74px] max-w-[1480px] items-center gap-8 px-6"><button onClick={onHome} className="flex shrink-0 items-center gap-2 text-left"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#0d3b87] text-lg font-black text-white">智</span><span><b className="block text-sm text-slate-900">商机雷达</b><span className="block text-xs text-slate-500">招投标资格预审 Agent</span></span></button><div className="flex flex-1 items-center justify-center gap-1"><span className="mr-3 text-xs font-semibold text-slate-400">配置流程</span>{stepNames.map((name, index) => { const n = index + 1; const done = completed.includes(n); const active = n === step; return <button key={name} onClick={() => onStep(n)} className="group flex items-center"><span className={cx('grid h-7 w-7 place-items-center rounded-full text-xs font-bold', active ? 'bg-[#0d3b87] text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500')}>{done && !active ? '✓' : n}</span><span className={cx('ml-2 text-sm font-medium', active ? 'text-[#0d3b87]' : done ? 'text-slate-700' : 'text-slate-400')}>{name}</span>{n < 4 && <span className="mx-4 h-px w-9 bg-slate-200" />}</button> })}</div><div className="flex shrink-0 items-center gap-2"><Button variant="ghost" onClick={onSave}>保存草稿</Button><Button variant="ghost" onClick={() => alert('帮助：先完成四步配置，再回到商机工作台运行线索预审。')}>配置帮助</Button><span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">AC</span></div></div></header>
}

function SectionTitle({ title, subtitle, required }: { title: string; subtitle?: string; required?: boolean }) {
  return <div className="mb-4"><h2 className="text-base font-bold text-slate-900">{required && <span className="mr-1 text-red-500">*</span>}{title}</h2>{subtitle && <p className="mt-1 text-sm leading-6 text-slate-500">{subtitle}</p>}</div>
}

function BusinessStep({ config, updateConfig, toggleInArray }: { config: Config; updateConfig: (fn: (c: Config) => Config) => void; toggleInArray: (f: 'industries' | 'services' | 'regions', v: string) => void }) {
  const [query, setQuery] = useState('')
  const [customService, setCustomService] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const recommendations = [
    { name: '小米汽车', type: '新能源汽车主机厂', area: '北京' }, { name: '吉利汽车', type: '汽车集团', area: '杭州' }, { name: '长安汽车', type: '汽车集团', area: '重庆' }, { name: '广汽集团', type: '汽车集团', area: '广州' }, { name: '一汽解放', type: '商用车主机厂', area: '长春' },
  ].filter(x => !query || x.name.includes(query) || x.type.includes(query))
  const profile = config.profileText || `该企业聚焦${config.industries.slice(0, 2).join('与') || '目标行业'}客户，提供${config.services.slice(0, 4).join('、') || '核心业务'}服务，重点关注${config.regions.join('、') || '重点区域'}的汽车售后数字化与智能运维项目。`
  return <div className="space-y-5">
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><Badge tone="blue">步骤 1 / 4</Badge><h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">业务定位与目标客户配置</h1><p className="mt-2 text-sm leading-6 text-slate-500">请先明确核心客户、目标行业及业务能力范围，系统将据此推荐适合监测的招标项目与潜在商机。</p></div>
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <SectionTitle title="主要客户" required subtitle="可添加多个客户；自定义客户将以标签形式保留在配置中。" />
      <input value={query} onChange={e => setQuery(e.target.value)} placeholder="请输入主要客户名称，例如：小米汽车、吉利汽车、长安汽车" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" />
      {query !== '' && <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">{recommendations.map(r => <button key={r.name} onClick={() => { if (!config.customers.includes(r.name)) updateConfig(c => ({ ...c, customers: [...c.customers, r.name] })); setQuery('') }} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"><span><b className="text-sm text-slate-800">{r.name}</b><span className="ml-2 text-xs text-slate-500">{r.type} · {r.area}</span></span><span className="text-[#0d3b87]">添加</span></button>)}<button onClick={() => { if (query && !config.customers.includes(query)) updateConfig(c => ({ ...c, customers: [...c.customers, query] })); setQuery('') }} className="w-full border-t border-slate-100 px-4 py-3 text-left text-sm font-medium text-[#0d3b87]">+ 创建自定义客户 “{query}”</button></div>}
      <div className="mt-4 flex flex-wrap gap-2">{config.customers.length ? config.customers.map(c => <Badge key={c} tone="blue">{c}<button onClick={() => updateConfig(x => ({ ...x, customers: x.customers.filter(v => v !== c) }))} className="ml-1 text-blue-600 hover:text-red-500">×</button></Badge>) : <span className="text-sm text-slate-400">尚未选择主要客户</span>}</div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><SectionTitle title="目标行业" required subtitle="至少选择一个行业；标签将在商机规则和数据源关键词中复用。" /><div className="flex flex-wrap gap-2">{industryOptions.map(o => <Chip key={o} label={o} selected={config.industries.includes(o)} onClick={() => toggleInArray('industries', o)} />)}</div></div>
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><SectionTitle title="业务范围" required subtitle="支持多选。选择远程诊断或车联网数据分析后，将提示补充安全与系统集成相关资质。" /><div className="flex flex-wrap gap-2">{serviceOptions.map(o => <Chip key={o} label={o} selected={config.services.includes(o)} onClick={() => toggleInArray('services', o)} />)}</div><div className="mt-4 flex gap-2"><input value={customService} onChange={e => setCustomService(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && customService.trim()) { e.preventDefault(); updateConfig(c => ({ ...c, services: Array.from(new Set([...c.services, customService.trim()])) })); setCustomService('') } }} placeholder="输入自定义能力，例如：电池健康诊断，按 Enter 添加" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" /><Button variant="secondary" onClick={() => { if (customService.trim()) { updateConfig(c => ({ ...c, services: Array.from(new Set([...c.services, customService.trim()])) })); setCustomService('') } }}>添加</Button></div>{(config.services.includes('远程诊断') || config.services.includes('车联网数据分析')) && <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">建议后续补充：ISO27001、等保、系统集成和远程服务相关资质。</div>}{(config.services.includes('智能维修') || config.services.includes('维修技师助手')) && <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">建议后续补充：维修案例、知识库能力和服务网点覆盖范围。</div>}</div>
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><SectionTitle title="重点业务区域" subtitle="选填。用于缩小地区范围，并可在数据源中自动带入。" /><div className="flex flex-wrap gap-2">{['全国', '上海', '江苏', '浙江', '广东', '北京', '华东', '华南', '华北'].map(o => <Chip key={o} label={o} selected={config.regions.includes(o)} onClick={() => toggleInArray('regions', o)} tone="slate" />)}</div></div>
    <div className="rounded-2xl border border-[#b9d3ff] bg-gradient-to-br from-blue-50 to-white p-7"><div className="flex items-center justify-between"><SectionTitle title="能力画像预览" subtitle="系统根据已填写信息自动生成；可手动编辑。" /><Button variant="ghost" onClick={() => setEditingProfile(!editingProfile)}>{editingProfile ? '完成编辑' : '编辑描述'}</Button></div>{editingProfile ? <textarea value={config.profileText || profile} onChange={e => updateConfig(c => ({ ...c, profileText: e.target.value }))} className="min-h-28 w-full rounded-xl border border-blue-200 bg-white p-4 text-sm leading-7" /> : <p className="rounded-xl border border-blue-100 bg-white/80 p-4 text-sm leading-7 text-slate-700">{profile}</p>}</div>
  </div>
}

function CompanyStep({ config, updateConfig, toast }: { config: Config; updateConfig: (fn: (c: Config) => Config) => void; toast: (text: string, type?: Exclude<Notice, null>['type']) => void }) {
  const [question, setQuestion] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({ base: true, capability: true, qualification: true, cases: false })
  const parsedFields = [
    ['公司名称', '北京智诊科技有限公司', '公司介绍与资质证明包.pdf', '高'], ['成立时间', '2018 年', '公司介绍与资质证明包.pdf', '高'], ['员工规模', '120 人', '公司介绍与资质证明包.pdf', '中'], ['注册资金', '1000 万元', '营业执照扫描件.pdf', '高'], ['ISO9001', '已识别，证书有效', 'ISO9001证书.pdf', '高'], ['CMMI 认证', 'CMMI 3 级', '公司介绍与资质证明包.pdf', '中'], ['智能诊修案例', '某主机厂远程诊断平台', '案例材料.docx', '中'],
  ]
  const setCompany = (key: keyof Company, value: string) => updateConfig(c => ({ ...c, company: { ...c.company, [key]: value } }))
  const handleUpload = (files: FileList | null) => {
    if (!files?.length) return
    Array.from(files).forEach((file, index) => { const id = Date.now() + index; updateConfig(c => ({ ...c, uploadedFiles: [...c.uploadedFiles, { id, name: file.name, size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, status: '解析中', type: file.name.split('.').pop()?.toUpperCase() || 'FILE' }] })); window.setTimeout(() => updateConfig(c => ({ ...c, uploadedFiles: c.uploadedFiles.map(f => f.id === id ? { ...f, status: '解析完成' } : f) })), 800 + index * 200) })
    toast('文件已进入模拟解析队列', 'info')
  }
  const confirmAll = () => { updateConfig(c => ({ ...c, confirmedFields: parsedFields.map(x => x[0]), company: { ...c.company, name: c.company.name || '北京智诊科技有限公司', founded: c.company.founded || '2018', teamSize: c.company.teamSize || '101–300 人', capital: c.company.capital || '1000 万元', products: c.company.products || '远程诊断平台、智能维修工单、维修知识库', qualifications: { ...c.company.qualifications, CMMI: '已具备', ISO9001: '已具备' } } })); toast('识别结果已写入公司档案') }
  const sendAnswer = () => { if (!question.trim()) return; const answer = question.trim(); updateConfig(c => { const next = { ...c, aiMessages: [...c.aiMessages, { role: 'user' as const, text: answer }, { role: 'ai' as const, text: '已提取到可编辑字段。接下来请补充成立年份、团队规模或注册资金。' }] }; if (!c.company.name && answer.length <= 24) next.company = { ...next.company, name: answer }; return next }); setQuestion('') }
  return <div className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><Badge tone="blue">步骤 2 / 4</Badge><h1 className="mt-3 text-2xl font-bold text-slate-900">公司信息与资质收集</h1><p className="mt-2 text-sm leading-6 text-slate-500">可上传公司介绍、资质、案例材料；也可用 AI 问答或手动填写补齐关键字段。自动识别结果必须由用户确认后写入档案。</p></div><div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">{([{ id: 'upload', name: '上传文件解析' }, { id: 'ai', name: 'AI 问答收集' }, { id: 'manual', name: '手动填写' }] as const).map(t => <button key={t.id} onClick={() => updateConfig(c => ({ ...c, companyTab: t.id }))} className={cx('flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold', config.companyTab === t.id ? 'bg-[#0d3b87] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50')}>{t.name}</button>)}</div>
    {config.companyTab === 'upload' && <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-8 text-center"><div className="text-3xl">⇪</div><p className="mt-3 font-semibold text-slate-800">拖拽或点击上传公司介绍、资质证书、案例材料、产品手册</p><p className="mt-1 text-sm text-slate-500">支持 PDF / DOC / DOCX / Markdown / TXT，单个文件最大 20MB；仅用于本地模拟解析。</p><label className="mt-5 inline-flex cursor-pointer items-center rounded-lg bg-[#0d3b87] px-4 py-2 text-sm font-semibold text-white"><input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.md,.txt" onChange={e => handleUpload(e.target.files)} />选择文件</label></div><div className="mt-6 grid grid-cols-[.78fr_1.22fr] gap-6"><div><h3 className="font-bold text-slate-800">原始文件</h3><div className="mt-3 space-y-2">{config.uploadedFiles.length ? config.uploadedFiles.map(f => <div key={f.id} className="rounded-xl border border-slate-200 p-3"><div className="flex items-start justify-between gap-2"><div><b className="block text-sm text-slate-700">{f.name}</b><span className="text-xs text-slate-500">{f.type} · {f.size}</span></div><Badge tone={f.status === '解析完成' ? 'green' : 'blue'}>{f.status}</Badge></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={cx('h-full bg-blue-600 transition-all', f.status === '解析完成' ? 'w-full' : 'w-2/3')} /></div></div>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-400">等待上传文件</p>}</div></div><div><div className="flex items-center justify-between"><h3 className="font-bold text-slate-800">识别结果预览</h3><Button variant="secondary" onClick={confirmAll}>确认全部</Button></div><div className="mt-3 space-y-2">{parsedFields.map(([label, value, source, confidence]) => <div key={label} className="flex items-center justify-between rounded-xl border border-slate-200 p-3"><div><div className="flex items-center gap-2"><b className="text-sm text-slate-700">{label}</b>{config.confirmedFields.includes(label) && <Badge tone="green">已确认</Badge>}</div><p className="mt-1 text-sm text-slate-600">{value}</p><p className="mt-1 text-xs text-slate-400">来自 {source}</p></div><div className="flex items-center gap-2"><Badge tone={confidence === '高' ? 'green' : 'amber'}>{confidence}置信度</Badge><button onClick={() => updateConfig(c => ({ ...c, confirmedFields: c.confirmedFields.includes(label) ? c.confirmedFields.filter(x => x !== label) : [...c.confirmedFields, label] }))} className="text-sm font-semibold text-[#0d3b87]">{config.confirmedFields.includes(label) ? '撤销' : '确认'}</button></div></div>)}</div></div></div></div>}
    {config.companyTab === 'ai' && <div className="grid grid-cols-[1.35fr_.85fr] gap-5"><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><b>AI 资质采集助手</b><p className="mt-1 text-xs text-slate-500">优先补齐必填字段；回答后会写入右侧可编辑面板。</p></div><Badge tone="purple">Mock AI</Badge></div><div className="h-[360px] space-y-3 overflow-y-auto py-5">{config.aiMessages.map((m, i) => <div key={i} className={cx('max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6', m.role === 'ai' ? 'bg-slate-100 text-slate-700' : 'ml-auto bg-[#0d3b87] text-white')}>{m.text}</div>)}</div><div className="flex gap-2 border-t border-slate-100 pt-4"><input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAnswer()} placeholder="输入公司信息，例如：北京智诊科技有限公司" className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /><Button onClick={sendAnswer}>发送</Button></div></div><CollectedPanel company={config.company} setCompany={setCompany} /></div>}
    {config.companyTab === 'manual' && <div className="space-y-4"><CompanyAccordion title="A. 基础信息" open={open.base} onToggle={() => setOpen(x => ({ ...x, base: !x.base }))}><div className="grid grid-cols-2 gap-4"><Input label="公司名称" required value={config.company.name} onChange={v => setCompany('name', v)} placeholder="请输入公司名称" /><Input label="成立年份" required value={config.company.founded} onChange={v => setCompany('founded', v)} placeholder="例如 2018" /><SelectInput label="公司人员规模" required value={config.company.teamSize} onChange={v => setCompany('teamSize', v)} options={['1–20 人', '21–50 人', '51–100 人', '101–300 人', '301–500 人', '500 人以上']} /><Input label="注册资金" required value={config.company.capital} onChange={v => setCompany('capital', v)} placeholder="例如 1000 万元" /><Input label="所在城市" required value={config.company.city} onChange={v => setCompany('city', v)} placeholder="例如 北京" /><Input label="公司官网" required value={config.company.website} onChange={v => setCompany('website', v)} placeholder="https://" /><Input label="联系人姓名" required value={config.company.contact} onChange={v => setCompany('contact', v)} placeholder="请输入姓名" /><Input label="联系人手机号或邮箱" required value={config.company.contactChannel} onChange={v => setCompany('contactChannel', v)} placeholder="至少填写一个" /></div></CompanyAccordion><CompanyAccordion title="B. 产品与业务能力" open={open.capability} onToggle={() => setOpen(x => ({ ...x, capability: !x.capability }))}><div className="grid grid-cols-2 gap-4"><Input label="核心产品或服务" required value={config.company.products} onChange={v => setCompany('products', v)} placeholder="例如 远程诊断平台、维修知识库" /><Input label="服务行业" required value={config.company.industries} onChange={v => setCompany('industries', v)} placeholder="例如 汽车、主机厂" /><Input label="典型客户类型" required value={config.company.customerTypes} onChange={v => setCompany('customerTypes', v)} placeholder="例如 主机厂、4S店集团" /><SelectInput label="是否具备智能诊修相关能力" required value={config.company.hasDiagnosis} onChange={v => setCompany('hasDiagnosis', v)} options={['具备', '部分具备', '暂不具备']} /></div></CompanyAccordion><CompanyAccordion title="C. 公司资质筛选" open={open.qualification} onToggle={() => setOpen(x => ({ ...x, qualification: !x.qualification }))}><p className="mb-4 rounded-xl bg-blue-50 p-3 text-sm leading-6 text-blue-800">CMMI 归类为软件研发过程成熟度/研发能力认证；数据安全资质单列 ISO27001、等保和 SOC 2 等字段。</p><div className="grid grid-cols-2 gap-3">{Object.entries(config.company.qualifications).map(([key, value]) => <div key={key} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3"><span className="text-sm font-semibold text-slate-700">{key}</span><select value={value} onChange={e => updateConfig(c => ({ ...c, company: { ...c.company, qualifications: { ...c.company.qualifications, [key]: e.target.value } } }))} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"><option>已具备</option><option>申请中</option><option>暂不具备</option><option>不确定</option></select></div>)}</div></CompanyAccordion><CompanyAccordion title="D. 项目案例与合作经验" open={open.cases} onToggle={() => setOpen(x => ({ ...x, cases: !x.cases }))}><div className="rounded-xl border border-dashed border-slate-300 p-4"><b className="text-sm">某主机厂远程诊断平台</b><p className="mt-1 text-sm text-slate-500">主机厂 · 2024 · 300–500 万元 · 可作为商机匹配案例</p><div className="mt-3 flex gap-2"><Button variant="secondary">编辑</Button><Button variant="ghost">复制</Button><Button variant="ghost">删除</Button></div></div><Button className="mt-3" variant="secondary" onClick={() => toast('已新增空白案例卡片（Demo 中最多 10 个）', 'info')}>+ 新增案例</Button></CompanyAccordion></div>}
  </div>
}

function CompanyAccordion({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) { return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><button onClick={onToggle} className="flex w-full items-center justify-between px-6 py-5 text-left"><b className="text-slate-800">{title}</b><span className="text-slate-400">{open ? '⌃' : '⌄'}</span></button>{open && <div className="border-t border-slate-100 p-6">{children}</div>}</div> }
function Input({ label, value, onChange, placeholder, required }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean }) { return <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">{required && <span className="mr-1 text-red-500">*</span>}{label}</span><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />{required && value && <span className="mt-1 block text-xs text-emerald-600">✓ 已填写</span>}</label> }
function SelectInput({ label, value, onChange, options, required }: { label: string; value: string; onChange: (v: string) => void; options: string[]; required?: boolean }) { return <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">{required && <span className="mr-1 text-red-500">*</span>}{label}</span><select value={value} onChange={e => onChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">请选择</option>{options.map(x => <option key={x}>{x}</option>)}</select>{required && value && <span className="mt-1 block text-xs text-emerald-600">✓ 已填写</span>}</label> }
function CollectedPanel({ company, setCompany }: { company: Company; setCompany: (key: keyof Company, value: string) => void }) { return <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><b>已收集公司信息</b><Badge tone="green">{Object.values(company).filter(v => typeof v === 'string' && v).length} 项已填</Badge></div><div className="mt-4 space-y-3"><Input label="公司名称" value={company.name} onChange={v => setCompany('name', v)} /><Input label="成立年份" value={company.founded} onChange={v => setCompany('founded', v)} /><Input label="人员规模" value={company.teamSize} onChange={v => setCompany('teamSize', v)} /><Input label="注册资金" value={company.capital} onChange={v => setCompany('capital', v)} /><Input label="核心产品" value={company.products} onChange={v => setCompany('products', v)} /></div><Button className="mt-4 w-full" variant="secondary">生成公司能力总结</Button></div> }

function SourceStep({ config, updateConfig, toast }: { config: Config; updateConfig: (fn: (c: Config) => Config) => void; toast: (text: string, type?: Exclude<Notice, null>['type']) => void }) {
  const [drawer, setDrawer] = useState<Source | null>(null)
  const [testing, setTesting] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const configure = (source: Source) => setDrawer(source)
  const toggleSource = (id: string, checked: boolean) => updateConfig(c => ({ ...c, sources: c.sources.map(s => s.id === id ? { ...s, enabled: checked } : s) }))
  const testConnection = () => { if (!drawer) return; setTesting(true); window.setTimeout(() => { updateConfig(c => ({ ...c, sources: c.sources.map(s => s.id === drawer.id ? { ...s, status: '已连接', enabled: true, configured: true } : s) })); setDrawer(s => s ? { ...s, status: '已连接', enabled: true } : null); setTesting(false); toast('连接测试成功，状态已更新为“已连接”') }, 900) }
  const allFields = [...requiredFields, ...optionalFields]
  return <div className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><Badge tone="blue">步骤 3 / 4</Badge><h1 className="mt-3 text-2xl font-bold text-slate-900">招标数据源与信息字段配置</h1><p className="mt-2 text-sm leading-6 text-slate-500">选择需要监测的来源，并配置需要提取的字段。外部连接均为授权模拟，不保存真实密钥。</p></div><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="mb-5 flex items-center justify-between"><SectionTitle title="数据源" subtitle="每个数据源均支持启用、配置、测试连接与状态反馈。" /><Badge tone="blue">已连接 {config.sources.filter(s => s.status === '已连接').length} / {config.sources.length}</Badge></div><div className="grid grid-cols-2 gap-4">{config.sources.map(s => <div key={s.id} className={cx('rounded-2xl border p-5 transition', s.enabled ? 'border-blue-200 bg-blue-50/30' : 'border-slate-200 bg-white')}><div className="flex items-start justify-between"><div className="flex gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-lg text-[#0d3b87]">{s.icon}</span><div><b className="block text-sm text-slate-800">{s.name}</b><span className="text-xs text-slate-500">{s.type} · {s.coverage}</span></div></div><Toggle checked={s.enabled} onChange={v => toggleSource(s.id, v)} label={`启用${s.name}`} /></div><div className="mt-4 flex items-center justify-between"><div><Badge tone={s.status === '已连接' ? 'green' : s.status === '配置异常' ? 'red' : s.status === '待授权' ? 'amber' : 'slate'}>{s.status}</Badge><span className="ml-2 text-xs text-slate-400">{s.frequency}</span></div><Button variant="secondary" onClick={() => configure(s)}>配置</Button></div></div>)}</div></div><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-start justify-between"><SectionTitle title="需要提取的招标字段" subtitle="必选字段始终保留；可选字段可用于筛选、排序和商机解释。" /><Button variant="secondary" onClick={() => updateConfig(c => ({ ...c, fields: [...requiredFields, '项目预算', '所属行业', '关键词', '商机等级', '数据可信度'] }))}>恢复默认字段</Button></div><div className="grid grid-cols-[1fr_.7fr] gap-6"><div><p className="mb-3 text-xs font-bold tracking-wider text-slate-400">必选字段</p><div className="flex flex-wrap gap-2">{requiredFields.map(x => <Badge key={x} tone="blue">✓ {x}</Badge>)}</div><p className="mb-3 mt-6 text-xs font-bold tracking-wider text-slate-400">可选字段</p><div className="flex flex-wrap gap-2">{optionalFields.map(x => <Chip key={x} label={x} selected={config.fields.includes(x)} onClick={() => updateConfig(c => ({ ...c, fields: c.fields.includes(x) ? c.fields.filter(v => v !== x || requiredFields.includes(v)) : [...c.fields, x] }))} tone="slate" />)}</div></div><div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-sm font-bold text-slate-700">输出字段预览</p><ol className="mt-3 space-y-2">{config.fields.map((f, i) => <li key={f} className="flex items-center gap-2 text-sm text-slate-600"><span className="grid h-5 w-5 place-items-center rounded bg-white text-xs text-slate-400">{i + 1}</span>{f}</li>)}</ol><Button className="mt-4 w-full" variant="secondary" onClick={() => setShowSample(true)}>查看数据样例</Button></div></div></div>
    {drawer && <Modal title={`配置：${drawer.name}`} onClose={() => setDrawer(null)} width="max-w-2xl"><div className="p-6"><div className="grid grid-cols-2 gap-4"><Input label={drawer.id === 'qianlima' ? 'API Key（模拟）' : drawer.id === 'website' ? '官网地址' : drawer.id === 'wechat' ? '公众号名称' : '数据源名称'} value={drawer.id === 'website' ? 'https://www.example.com' : drawer.id === 'wechat' ? '小米汽车服务号' : 'demo_••••••••••'} onChange={() => {}} /><SelectInput label="数据同步频率" value="每日" onChange={() => {}} options={['每日', '每周', '每月']} /><Input label="关注关键词" value={config.services.slice(0, 3).join('、')} onChange={() => {}} /><SelectInput label="授权方式" value={drawer.id === 'wechat' ? 'OAuth 授权模拟' : 'API Token 授权模拟'} onChange={() => {}} options={['API Token 授权模拟', 'OAuth 授权模拟', '公开页面监测']} /></div><div className="mt-5 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm leading-6 text-amber-800">仅监测公开页面或已获得授权的网站内容。本 Demo 不会请求或保存真实密码、Cookie、API Secret。</div><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowSample(true)}>查看示例数据</Button><Button variant="secondary" onClick={testConnection} disabled={testing}>{testing ? '测试中…' : '测试连接'}</Button><Button onClick={() => { updateConfig(c => ({ ...c, sources: c.sources.map(s => s.id === drawer.id ? { ...s, configured: true } : s) })); setDrawer(null); toast('数据源配置已保存') }}>保存配置</Button></div></div></Modal>}
    {showSample && <Modal title="模拟招标数据样例" onClose={() => setShowSample(false)} width="max-w-4xl"><div className="p-6"><div className="overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">项目名称</th><th>地区</th><th>预算</th><th>状态</th><th>可信度</th></tr></thead><tbody>{demoCases.map(c => <tr key={c.id} className="border-t border-slate-100"><td className="px-4 py-3 font-medium text-slate-700">{c.name}</td><td>{c.area}</td><td>{c.budget}</td><td><Badge tone={c.qualification === 'PASS' ? 'green' : c.qualification === 'MANUAL_REVIEW' ? 'amber' : 'red'}>{c.qualification}</Badge></td><td>92%</td></tr>)}</tbody></table></div></div></Modal>}
  </div>
}

function AgentStep({ config, updateConfig, toast, onOpenCase }: { config: Config; updateConfig: (fn: (c: Config) => Config) => void; toast: (text: string, type?: Exclude<Notice, null>['type']) => void; onOpenCase: (c: Case) => void }) {
  const [active, setActive] = useState('qualification')
  const [showConfirm, setShowConfirm] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const weightSum = Object.values(config.weights).reduce((a, b) => a + Number(b), 0)
  const setWeight = (key: string, value: number) => updateConfig(c => ({ ...c, weights: { ...c.weights, [key]: value } }))
  const activeAgent = config.agents.find(a => a.id === active) ?? config.agents[0]
  const addFilter = () => updateConfig(c => ({ ...c, filters: [...c.filters, { id: Date.now(), field: '项目预算', operator: '大于等于', value: '300 万元', logic: '且' }] }))
  const updateFilter = (id: number, key: keyof Filter, value: string) => updateConfig(c => ({ ...c, filters: c.filters.map(f => f.id === id ? { ...f, [key]: value } : f) }))
  const runPreview = () => { setPreviewLoading(true); window.setTimeout(() => { setPreviewLoading(false); toast('已按当前规则重算模拟商机结果') }, 700) }
  return <div className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><Badge tone="blue">步骤 4 / 4</Badge><h1 className="mt-3 text-2xl font-bold text-slate-900">Agent 配置与商机筛选规则</h1><p className="mt-2 text-sm leading-6 text-slate-500">资格结论与商机优先级必须分层：资格失败的项目不能被高分掩盖为 P0。选择 Agent、调整规则后可在右侧预览演示结果。</p></div><div className="grid grid-cols-[280px_minmax(0,1fr)_330px] gap-5"><aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><div className="px-2 pb-3 pt-1"><b className="text-sm text-slate-800">Agent 工作流</b><p className="mt-1 text-xs leading-5 text-slate-500">支持启用、关闭与查看详细配置。</p></div><div className="space-y-2">{config.agents.map(a => <div key={a.id} className={cx('rounded-xl border p-3 transition', active === a.id ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:bg-slate-50')}><div className="flex items-start gap-2"><button onClick={() => setActive(a.id)} className="flex min-w-0 flex-1 gap-2 text-left"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#0d3b87] shadow-sm">{a.icon}</span><span className="min-w-0"><b className="block truncate text-sm text-slate-800">{a.name}</b><span className="mt-0.5 block text-xs text-slate-500">{a.stage}</span></span></button><Toggle checked={a.enabled} onChange={checked => { if (!checked) setShowConfirm(a.id); else updateConfig(c => ({ ...c, agents: c.agents.map(x => x.id === a.id ? { ...x, enabled: true } : x) })) }} /></div></div>)}</div><div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3 text-xs leading-5 text-slate-500">当前流转：发现 → 去重 → 资格研判 → 需求匹配 → 优先级 → 行动建议</div></aside><section className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-start justify-between"><div><Badge tone="purple">{activeAgent.stage}</Badge><h2 className="mt-2 text-lg font-bold text-slate-900">{activeAgent.name}</h2><p className="mt-1 text-sm text-slate-500">{activeAgent.subtitle}</p></div><Toggle checked={activeAgent.enabled} onChange={checked => updateConfig(c => ({ ...c, agents: c.agents.map(a => a.id === activeAgent.id ? { ...a, enabled: checked } : a) }))} /></div>{active === 'qualification' && <div className="mt-5 grid grid-cols-2 gap-3">{['成立年限门槛', '公司人员规模门槛', '注册资金门槛', 'CMMI 要求', 'ISO9001 要求', 'ISO20000 要求', 'ISO27001 / 等保要求', '汽车行业案例要求'].map((x, i) => <div key={x} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><span>{x}</span><Badge tone={i < 4 ? 'blue' : 'slate'}>{i < 4 ? '启用' : '可选'}</Badge></div>)}</div>}{active === 'scoring' && <div className="mt-5 space-y-4">{Object.entries(config.weights).map(([key, value]) => <div key={key}><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium text-slate-700">{key}</span><span className="font-bold text-[#0d3b87]">{value}%</span></div><input type="range" min="0" max="50" value={value} onChange={e => setWeight(key, Number(e.target.value))} className="w-full accent-[#0d3b87]" /></div>)}<div className={cx('rounded-xl border p-3 text-sm', weightSum === 100 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800')}>权重合计：<b>{weightSum}%</b> {weightSum === 100 ? '✓ 可用于商机评分' : '请调整为 100% 才能完成配置'}</div><Button variant="secondary" onClick={() => updateConfig(c => ({ ...c, weights: { 业务匹配度: 30, 资质匹配度: 20, 项目预算: 15, 客户价值: 15, 时间紧迫度: 10, 数据可信度: 10 } }))}>恢复默认权重</Button></div>}{active !== 'qualification' && active !== 'scoring' && <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">此 Agent 的 Mock 配置会从业务定位、数据源、公司档案中自动带入。切换到“客户资质研判”或“商机评分与优先级”可以调整关键门槛和权重。</div>}</div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-start justify-between"><SectionTitle title="商机筛选标准" subtitle="可组合“且 / 或”条件。规则会影响右侧模拟商机数量与等级。" /><Button variant="secondary" onClick={addFilter}>+ 新增筛选条件</Button></div><div className="space-y-3">{config.filters.map((f, index) => <div key={f.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3"><select value={f.logic} onChange={e => updateFilter(f.id, 'logic', e.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm"><option>且</option><option>或</option></select><select value={f.field} onChange={e => updateFilter(f.id, 'field', e.target.value)} className="min-w-36 rounded-lg border border-slate-300 px-2 py-2 text-sm"><option>是否属于汽车行业</option><option>项目状态</option><option>项目预算</option><option>项目地区</option><option>业务标签</option><option>是否要求 ISO27001</option></select><select value={f.operator} onChange={e => updateFilter(f.id, 'operator', e.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm"><option>等于</option><option>不等于</option><option>包含</option><option>大于等于</option></select><input value={f.value} onChange={e => updateFilter(f.id, 'value', e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button onClick={() => updateConfig(c => ({ ...c, filters: c.filters.filter(x => x.id !== f.id) }))} className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="删除条件">✕</button>{index === 0 && <Badge tone="blue">推荐</Badge>}</div>)}</div></div></section><aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><b className="text-slate-800">商机结果预览</b><p className="mt-1 text-xs leading-5 text-slate-500">资格结论在前，评分只对允许参与的项目生效。</p></div><Button variant="ghost" onClick={runPreview}>{previewLoading ? '重算中…' : '刷新'}</Button></div><div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><span className="font-bold text-[#0d3b87]">60</span> 条线索 <span>→</span> <span className="font-bold text-[#0d3b87]">10</span> 条业务相关 <span>→</span> <span className="font-bold text-[#0d3b87]">4</span> 个演示案例</div><div className="mt-4 space-y-3">{demoCases.map(c => <button key={c.id} onClick={() => onOpenCase(c)} className="w-full rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50"><div className="flex items-start justify-between gap-2"><b className="line-clamp-2 text-sm leading-5 text-slate-800">{c.name}</b><Badge tone={c.qualification === 'PASS' ? 'green' : c.qualification === 'MANUAL_REVIEW' ? 'amber' : 'red'}>{c.qualification}</Badge></div><div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>{c.area} · {c.budget}</span><span>匹配 {c.fit}%</span></div><div className="mt-2"><Badge tone={c.tier.startsWith('P0') ? 'green' : c.tier.startsWith('P1') ? 'amber' : c.tier.startsWith('P2') ? 'purple' : 'slate'}>{c.tier}</Badge></div></button>)}</div></aside></div>
    {showConfirm && <Modal title="确认关闭 Agent？" onClose={() => setShowConfirm(null)}><div className="p-6"><p className="text-sm leading-6 text-slate-600">关闭后，该维度将不参与商机筛选和评分。资格、需求、优先级的结果可能发生变化。</p><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setShowConfirm(null)}>取消</Button><Button variant="danger" onClick={() => { updateConfig(c => ({ ...c, agents: c.agents.map(a => a.id === showConfirm ? { ...a, enabled: false } : a) })); setShowConfirm(null); toast('Agent 已关闭，结果预览需重新计算', 'info') }}>确认关闭</Button></div></div></Modal>}
  </div>
}

function SummaryPanel({ config, step, qualifiedSources, enabledAgents, scoreTotal }: { config: Config; step: number; qualifiedSources: number; enabledAgents: number; scoreTotal: number }) {
  const completeness = [config.customers.length, config.industries.length, config.services.length, config.company.name, qualifiedSources, enabledAgents].filter(Boolean).length
  return <aside className="sticky top-[102px] h-fit space-y-4"><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h3 className="font-bold text-slate-800">当前配置摘要</h3><Badge tone="blue">步骤 {step}/4</Badge></div><div className="mt-4 rounded-xl bg-slate-50 p-3"><div className="flex items-center justify-between text-xs text-slate-500"><span>配置完整度</span><b className="text-[#0d3b87]">{Math.round(completeness / 6 * 100)}%</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div style={{ width: `${Math.round(completeness / 6 * 100)}%` }} className="h-full rounded-full bg-[#0d3b87] transition-all" /></div></div><SummaryBlock label="主要客户" values={config.customers} empty="尚未选择" /><SummaryBlock label="目标行业" values={config.industries} empty="尚未选择" /><SummaryBlock label="业务范围" values={config.services} empty="尚未选择" /><SummaryBlock label="重点区域" values={config.regions} empty="选填" /><div className="mt-5 border-t border-slate-100 pt-4"><div className="flex justify-between py-1.5 text-sm"><span className="text-slate-500">公司档案</span><Badge tone={config.company.name ? 'green' : 'amber'}>{config.company.name ? '已填写' : '待补充'}</Badge></div><div className="flex justify-between py-1.5 text-sm"><span className="text-slate-500">已连接数据源</span><b>{qualifiedSources} 个</b></div><div className="flex justify-between py-1.5 text-sm"><span className="text-slate-500">已启用 Agent</span><b>{enabledAgents} 个</b></div><div className="flex justify-between py-1.5 text-sm"><span className="text-slate-500">评分权重</span><Badge tone={scoreTotal === 100 ? 'green' : 'red'}>{scoreTotal}%</Badge></div></div></div><div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>资格门控提示</b><br />资格不符合的项目会进入 P2/P3 或人工核验，不允许被高商机分数直接推荐为 P0。</div></aside>
}
function SummaryBlock({ label, values, empty }: { label: string; values: string[]; empty: string }) { return <div className="mt-5"><p className="mb-2 text-xs font-bold tracking-wider text-slate-400">{label}</p><div className="flex flex-wrap gap-1.5">{values.length ? values.slice(0, 5).map(x => <Badge key={x} tone="slate">{x}</Badge>) : <span className="text-sm text-slate-400">{empty}</span>}{values.length > 5 && <Badge tone="slate">+{values.length - 5}</Badge>}</div></div> }

function FooterActions({ step, onBack, onSave, onNext, isLast }: { step: number; onBack: () => void; onSave: () => void; onNext: () => void; isLast: boolean }) { return <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 px-6 py-4 backdrop-blur"><div className="mx-auto flex max-w-[1480px] items-center justify-between"><Button variant="secondary" onClick={onBack}>{step === 1 ? '← 返回首页' : '← 上一步'}</Button><div className="flex items-center gap-3"><span className="text-xs text-slate-400">自动暂存已开启</span><Button variant="secondary" onClick={onSave}>保存草稿</Button><Button onClick={onNext}>{isLast ? '完成配置 →' : '下一步 →'}</Button></div></div></div> }

function Workbench({ onNew, onTemplate, onResume, onRun, pipeline, onOpenCase, onNavigate, crmTasks, notice, showRestore, onRestore, onDiscardRestore }: { onNew: () => void; onTemplate: () => void; onResume: () => void; onRun: () => void; pipeline: 'idle' | 'running' | 'done'; onOpenCase: (c: Case) => void; onNavigate: (view: View) => void; crmTasks: string[]; notice: Notice; showRestore: boolean; onRestore: () => void; onDiscardRestore: () => void }) {
  const [nav, setNav] = useState('商机中心')
  const navItems = [{ name: '商机中心', icon: '⌁' }, { name: '商机列表', icon: '◎' }, { name: '监测任务', icon: '◔' }, { name: '公司档案', icon: '◌' }, { name: '人员管理', icon: '◉' }, { name: 'Agent 管理', icon: '↗' }, { name: '模板中心', icon: '◫' }, { name: '系统设置', icon: '○' }]
  const handleNav = (name: string) => {
    if (name === '人员管理') { onNavigate('team'); return }
    if (name === '商机列表') { onNavigate('opportunities'); return }
    if (name === '监测任务') { onNavigate('monitoring'); return }
    setNav(name)
  }
  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800">{notice && <Toast notice={notice} />}<aside className="fixed inset-y-0 left-0 w-60 border-r border-slate-800 bg-[#102a57] p-5 text-slate-200"><div className="mb-10 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-lg font-black text-[#0d3b87]">智</span><div><b className="block text-white">商机雷达</b><span className="text-xs text-blue-200">企业级线索工作台</span></div></div><nav className="space-y-1">{navItems.map(item => <button key={item.name} onClick={() => handleNav(item.name)} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition', nav === item.name ? 'bg-white/15 font-semibold text-white' : 'text-blue-100 hover:bg-white/10')}><span className="w-5 text-center">{item.icon}</span>{item.name}</button>)}</nav></aside><main className="ml-60 min-h-screen"><header className="flex h-[74px] items-center justify-between border-b border-slate-200 bg-white px-8"><div><b className="text-lg text-slate-900">{nav}</b><p className="mt-0.5 text-xs text-slate-500">智能商机线索Agent</p></div><span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">AC</span></header><div className="mx-auto max-w-[1480px] p-8">{showRestore && <div className="mb-5 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span>检测到本地未完成草稿。恢复后将返回您上次编辑的位置。</span><span className="flex gap-2"><Button className="!px-3 !py-1.5" variant="secondary" onClick={onDiscardRestore}>放弃草稿</Button><Button className="!px-3 !py-1.5" onClick={onRestore}>恢复草稿</Button></span></div>}<div className="rounded-2xl bg-gradient-to-r from-[#0d3b87] via-[#1f5ba8] to-[#477fbd] p-7 text-white shadow-lg"><div className="flex items-end justify-between"><div><Badge tone="blue">资格先行 · 证据驱动 · 人工审批</Badge><h1 className="mt-3 text-2xl font-bold">从多源公开线索池，智能筛选高价值的招投标商机线索</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-blue-100">先做业务相关性过滤，再解析招标条款并逐条匹配公司证据；资格结论与商机优先级分层，最终实现商用线索智能闭环管理。</p></div><Button className="bg-white !text-[#0d3b87] hover:!bg-blue-50" onClick={onRun} disabled={pipeline === 'running'}>{pipeline === 'running' ? '正在导入与预审…' : pipeline === 'done' ? '✓ 已完成批处理' : '导入 60 条线索'}</Button></div><div className="mt-6 grid grid-cols-4 gap-3">{[['60', '本地公开线索'], ['10', '业务相关项目'], ['4', '重点演示案例'], ['3', '不同处置分支']].map(([n, l]) => <div key={l} className="rounded-xl border border-white/15 bg-white/10 p-3"><b className="text-xl">{n}</b><span className="ml-2 text-xs text-blue-100">{l}</span></div>)}</div></div><div className="mt-7 grid grid-cols-4 gap-4">{[['运行中的方案', '2', '新能源主机厂 · 售后智能诊修监测'], ['今日新增线索', pipeline === 'done' ? '10' : '0', pipeline === 'done' ? '已完成业务相关性初筛' : '点击导入线索开始'], ['待人工核验', '1', '时间信息异常 / 回源核验'], ['待执行 CRM 任务', String(crmTasks.length), crmTasks[0] || '暂无任务']].map(([label, number, sub]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">{label}</span><b className="mt-2 block text-3xl text-slate-900">{number}</b><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{sub}</p></div>)}</div><div className="mt-7 grid grid-cols-[1.3fr_.7fr] gap-6"><section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">重点商机与资格预审结果</h2><p className="mt-1 text-sm text-slate-500">点击项目可查看要求抽取、证据矩阵、资格结论、审批与任务写入。</p></div><Badge tone="blue">实时 Mock</Badge></div><div className="mt-5 overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">项目</th><th>业务匹配</th><th>资格结论</th><th>推荐层级</th><th className="pr-4">操作</th></tr></thead><tbody>{demoCases.map(c => <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50"><td className="max-w-0 px-4 py-4"><b className="block truncate text-slate-800">{c.name}</b><span className="text-xs text-slate-500">{c.buyer} · {c.area}</span></td><td><span className="font-semibold text-[#0d3b87]">{c.fit}%</span></td><td><Badge tone={c.qualification === 'PASS' ? 'green' : c.qualification === 'MANUAL_REVIEW' ? 'amber' : 'red'}>{c.qualification}</Badge></td><td><Badge tone={c.tier.startsWith('P0') ? 'green' : c.tier.startsWith('P1') ? 'amber' : c.tier.startsWith('P2') ? 'purple' : 'slate'}>{c.tier}</Badge></td><td className="pr-4"><Button className="!px-3 !py-1.5" variant="secondary" onClick={() => onOpenCase(c)}>查看预审</Button></td></tr>)}</tbody></table></div></section><section className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-bold text-slate-900">配置方案</h2><div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-start justify-between"><div><b className="text-sm text-slate-800">新能源主机厂 · 售后智能诊修监测</b><p className="mt-1 text-xs text-slate-500">已完成 · 3 个数据源 · 6 个 Agent</p></div><Badge tone="green">运行中</Badge></div><div className="mt-4 flex gap-2"><Button variant="secondary" onClick={onResume}>继续配置</Button><Button variant="ghost" onClick={onTemplate}>复制方案</Button></div></div></div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-bold text-slate-900">演示路径</h2><ol className="mt-4 space-y-3 text-sm text-slate-600"><li className="flex gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">1</span>导入 60 条线索，完成业务初筛</li><li className="flex gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">2</span>打开主线项目，查看单点资格失败</li><li className="flex gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">3</span>查看 PASS 项目，批准并写入 CRM</li></ol></div></section></div></div></main></div>
}

function QualificationView({ selected, onBack, onSelect, onTask, onApprove, crmTasks }: { selected: Case; onBack: () => void; onSelect: (c: Case) => void; onTask: (task: string) => void; onApprove: () => void; crmTasks: string[] }) {
  const tone = selected.qualification === 'PASS' ? 'green' : selected.qualification === 'MANUAL_REVIEW' ? 'amber' : 'red'
  const matrix = selected.id === 'main' ? [
    ['智能诊断项目 ≥3 个，累计金额 ≥500 万', '20 个，约 1000 万', 'PASS', '需核验整车企业直签合同与验收材料'], ['售后服务项目 ≥3 个，累计金额 ≥500 万', '10 个，约 300 万', 'FAIL', '数量满足；累计金额少约 200 万，属于硬门槛'], ['车联网数据指标平台 ≥3 个，累计金额 ≥500 万', '30 个，约 1 亿', 'PASS', '需核验直签合同与材料'], ['ISO20000 + ISO27001', '证书已上传', 'MISSING_EVIDENCE', '需核验有效期与认证主体'], ['ISO9001 或 IATF16949', 'IATF 证书', 'PASS', '需核验证书主体'], ['公司成立满 5 年', '成立于 2018 年', 'PASS', '营业执照支持'], ['注册资本 ≥1000 万', '1000 万元', 'PASS', '营业执照支持'], ['不接受联合体、二次分包、转包', '参与方式待确认', 'MANUAL_REVIEW', '需确认独立投标与独立交付'],
  ] : selected.id === 'pass' ? [ ['远程诊断案例 ≥3 个', '8 个', 'PASS', '合同与验收已覆盖'], ['累计合同金额 ≥300 万', '约 860 万', 'PASS', '金额页完整'], ['ISO9001、ISO20000、ISO27001', '3 张有效证书', 'PASS', '认证主体一致'], ['主机厂合作证明', '2 份合作证明', 'PASS', '可作为资格附件'], ['成立年限 ≥3 年', '2018 年成立', 'PASS', '营业执照支持'], ['不接受联合体', '独立投标', 'PASS', '投标策略确认'], ] : selected.id === 'review' ? [ ['报名截止时间', '页面日期与公告正文冲突', 'MANUAL_REVIEW', '需要回源核验'], ['项目阶段', '采购意向 / 正式招标不明', 'MANUAL_REVIEW', '不进入正式报名路径'], ['模具相关能力', '业务边界不清', 'MISSING_EVIDENCE', '需要售前确认'], ] : [ ['变频器柜维保业绩', '未提供', 'FAIL', '能力范围不匹配'], ['西门子设备服务证明', '未提供', 'FAIL', '硬条件不满足'], ['汽车行业词', '命中', 'PASS', '不能替代业务能力匹配'], ]
  const hardFails = matrix.filter(x => x[2] === 'FAIL').length
  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-[72px] max-w-[1480px] items-center justify-between px-6"><div className="flex items-center gap-4"><Button variant="secondary" onClick={onBack}>← 返回商机中心</Button><div><b className="text-sm text-slate-900">资格预审与立项判断</b><p className="text-xs text-slate-500">证据化工作流 · 人工审批不越权</p></div></div><div className="flex items-center gap-2"><Badge tone="blue">已处理 60 条线索</Badge><Badge tone={tone}>{selected.qualification}</Badge></div></div></header><main className="mx-auto max-w-[1480px] px-6 py-7"><div className="grid grid-cols-[1fr_320px] gap-6"><section className="space-y-5"><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2"><Badge tone={tone}>{selected.statusText}</Badge><Badge tone={selected.tier.startsWith('P0') ? 'green' : selected.tier.startsWith('P1') ? 'amber' : selected.tier.startsWith('P2') ? 'purple' : 'slate'}>{selected.tier}</Badge></div><h1 className="mt-3 text-2xl font-bold leading-9 text-slate-900">{selected.name}</h1><p className="mt-2 text-sm text-slate-500">{selected.buyer} · {selected.area} · 预算 {selected.budget}</p></div><div className="rounded-xl bg-blue-50 px-4 py-3 text-center"><span className="text-xs text-blue-600">业务匹配度</span><b className="block text-2xl text-[#0d3b87]">{selected.fit}%</b></div></div><div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-7 text-blue-900"><b>{selected.branch}</b><br />{selected.recommend}</div></div><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">资格矩阵：要求与公司证据逐条比对</h2><p className="mt-1 text-sm text-slate-500">所有结论均保留来源锚点、证据状态与人工核验入口。并列硬门槛按“同时满足”计算。</p></div><Badge tone={hardFails ? 'red' : selected.qualification === 'MANUAL_REVIEW' ? 'amber' : 'green'}>{hardFails ? `${hardFails} 个硬性阻断项` : selected.qualification === 'MANUAL_REVIEW' ? '等待人工核验' : '全部硬门槛通过'}</Badge></div><div className="mt-5 overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="w-[31%] px-4 py-3">招标要求</th><th className="w-[23%]">公司证据</th><th className="w-[16%]">比对状态</th><th className="pr-4">理由 / 后续动作</th></tr></thead><tbody>{matrix.map(([req, proof, status, reason]) => <tr key={req} className="border-t border-slate-100 align-top"><td className="px-4 py-4 font-medium leading-6 text-slate-700">{req}</td><td className="py-4 leading-6 text-slate-600">{proof}</td><td className="py-4"><Badge tone={status === 'PASS' ? 'green' : status === 'FAIL' ? 'red' : status === 'MANUAL_REVIEW' ? 'amber' : 'purple'}>{status}</Badge></td><td className="pr-4 py-4 leading-6 text-slate-500">{reason}<button className="ml-2 text-xs font-semibold text-[#0d3b87]">查看来源锚点</button></td></tr>)}</tbody></table></div></div><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><h2 className="text-lg font-bold text-slate-900">资格结论与推荐动作</h2><div className="mt-4 grid grid-cols-3 gap-3"><DecisionCard title="资格结论" value={selected.qualification} tone={tone} detail={selected.qualification === 'FAIL' ? '资格失败不会进入 P0 推荐' : selected.qualification === 'PASS' ? '可进入商机优先级与审批' : '等待回源或人工核验'} /><DecisionCard title="商机层级" value={selected.tier} tone={selected.tier.startsWith('P0') ? 'green' : selected.tier.startsWith('P1') ? 'amber' : selected.tier.startsWith('P2') ? 'purple' : 'slate'} detail={`业务匹配 ${selected.fit}%`} /><DecisionCard title="建议动作" value={selected.id === 'pass' ? '提交审批' : selected.id === 'review' ? '回源核验' : selected.id === 'blocked' ? '归档' : '补齐证据'} tone="blue" detail="系统生成任务草案，人工决定是否执行" /></div><div className="mt-5 flex flex-wrap gap-3">{selected.id === 'pass' ? <><Button onClick={onApprove}>批准立项并写入 CRM</Button><Button variant="secondary" onClick={() => onTask(`${selected.name} · 售前调研任务`)}>要求补充材料</Button><Button variant="ghost" onClick={() => onTask(`${selected.name} · 驳回归档记录`)}>驳回归档</Button></> : selected.id === 'main' ? <><Button onClick={() => onTask(`${selected.name} · 资格缺口核验任务`)}>生成资格缺口核验任务</Button><Button variant="secondary" onClick={() => onTask(`${selected.name} · 长期能力补齐建议`)}>转能力补齐池</Button><Button variant="ghost" onClick={() => onTask(`${selected.name} · 归档记录`)}>暂不投入资源</Button></> : selected.id === 'review' ? <><Button onClick={() => onTask(`${selected.name} · 回源核验任务`)}>生成回源核验任务</Button><Button variant="secondary" onClick={() => onTask(`${selected.name} · 情报补充任务`)}>补充进入路径信息</Button></> : <><Button variant="secondary" onClick={() => onTask(`${selected.name} · P3 归档情报`)}>归档为情报</Button><Button variant="ghost" onClick={() => onTask(`${selected.name} · 能力边界复核`)}>复核能力边界</Button></>}</div></div><div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">处理审计轨迹</h2><Badge tone="slate">可解释</Badge></div><ol className="mt-4 space-y-3">{selected.audit.map((a, i) => <li key={a} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{i + 1}</span><span className="pt-0.5 text-sm leading-5 text-slate-600">{a}</span></li>)}</ol></div></section><aside className="space-y-5"><div className="sticky top-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-bold text-slate-800">演示分支</h3><p className="mt-1 text-xs leading-5 text-slate-500">同一工作流展示主线及不同异常分支。</p><div className="mt-4 space-y-2">{demoCases.map(c => <button key={c.id} onClick={() => onSelect(c)} className={cx('w-full rounded-xl border p-3 text-left transition', c.id === selected.id ? 'border-blue-300 bg-blue-50' : 'border-slate-200 hover:bg-slate-50')}><div className="flex items-start justify-between gap-2"><b className="line-clamp-2 text-sm leading-5 text-slate-700">{c.id === 'main' ? '主线：软件/车联网项目' : c.id === 'pass' ? '对照：资格通过项目' : c.id === 'blocked' ? '支线 A：维保不匹配' : '支线 B：时间异常'}</b><Badge tone={c.qualification === 'PASS' ? 'green' : c.qualification === 'MANUAL_REVIEW' ? 'amber' : 'red'}>{c.qualification}</Badge></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{c.statusText}</p></button>)}</div><div className="mt-5 border-t border-slate-100 pt-4"><p className="text-xs font-bold tracking-wider text-slate-400">已写入 CRM 的模拟任务</p>{crmTasks.length ? <div className="mt-3 space-y-2">{crmTasks.slice(0, 3).map(t => <div key={t} className="rounded-lg bg-emerald-50 p-2 text-xs leading-5 text-emerald-800">✓ {t}</div>)}</div> : <p className="mt-3 text-sm text-slate-400">暂无已写入任务</p>}</div></div></aside></div></main></div>
}
function DecisionCard({ title, value, tone, detail }: { title: string; value: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'purple'; detail: string }) { return <div className="rounded-xl border border-slate-200 p-4"><span className="text-xs text-slate-400">{title}</span><div className="mt-2"><Badge tone={tone}>{value}</Badge></div><p className="mt-3 text-xs leading-5 text-slate-500">{detail}</p></div> }

function CompleteModal({ config, qualifiedSources, enabledAgents, onClose, onConfirm }: { config: Config; qualifiedSources: number; enabledAgents: number; onClose: () => void; onConfirm: () => void }) { return <Modal title="确认完成商机监测配置" onClose={onClose} width="max-w-2xl"><div className="p-6"><p className="text-sm leading-6 text-slate-600">确认后将保存当前方案并创建模拟监测任务。后续可以在“配置方案”中编辑；已运行方案修改后需重新发布。</p><div className="mt-5 grid grid-cols-3 gap-3">{[['主要客户', String(config.customers.length)], ['目标行业', String(config.industries.length)], ['业务能力', String(config.services.length)], ['公司信息', config.company.name ? '已完成' : '待补充'], ['已连接数据源', `${qualifiedSources} 个`], ['已启用 Agent', `${enabledAgents} 个`], ['筛选规则', `${config.filters.length} 条`], ['预计每日线索', '18–25 条'], ['预计高价值商机', '2–4 条']].map(([k, v]) => <div key={k} className="rounded-xl border border-slate-200 p-3"><span className="block text-xs text-slate-400">{k}</span><b className="mt-1 block text-sm text-slate-800">{v}</b></div>)}</div><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={onClose}>返回修改</Button><Button variant="secondary" onClick={() => alert('模板已保存')}>保存为模板</Button><Button onClick={onConfirm}>立即开始监测</Button></div></div></Modal> }

function SuccessView({ config, onWorkbench, onWizard }: { config: Config; onWorkbench: () => void; onWizard: () => void }) { return <div className="grid min-h-screen place-items-center bg-[#f5f7fb] p-8"><div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xl"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div><Badge tone="green">配置已发布</Badge><h1 className="mt-4 text-2xl font-bold text-slate-900">商机监测配置已创建</h1><p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">系统将按照您设置的数据源、行业范围、业务能力和筛选规则持续发现潜在线索。资格结论会先于商机评分生成，重要商业动作仍由人工审批。</p><div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-left"><div><span className="text-xs text-slate-400">方案名称</span><b className="mt-1 block text-sm text-slate-800">{config.planName}</b></div><div><span className="text-xs text-slate-400">覆盖行业</span><b className="mt-1 block text-sm text-slate-800">{config.industries.length} 个</b></div><div><span className="text-xs text-slate-400">监测状态</span><b className="mt-1 block text-sm text-emerald-700">运行中</b></div></div><div className="mt-7 flex justify-center gap-3"><Button variant="secondary" onClick={onWizard}>查看配置</Button><Button onClick={onWorkbench}>查看商机中心</Button></div></div></div> }

function TeamView({ onBack, toast }: { onBack: () => void; toast: (text: string, type?: 'success' | 'error' | 'info') => void }) {
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [detailMember, setDetailMember] = useState<TeamMember | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null)
  const [members, setMembers] = useState<TeamMember[]>(demoTeamMembers)
  const [draftName, setDraftName] = useState('')
  const [draftDept, setDraftDept] = useState('')
  const [draftPosition, setDraftPosition] = useState('')
  const [draftRole, setDraftRole] = useState<TeamMember['role']>('销售人员')
  const [draftPhone, setDraftPhone] = useState('')
  const [draftEmail, setDraftEmail] = useState('')
  const [draftRegions, setDraftRegions] = useState('')
  const [draftIndustries, setDraftIndustries] = useState('')

  const flatDepts = (list: Department[], acc: { id: string; name: string; depth: number }[] = [], depth = 0) => {
    list.forEach(d => { acc.push({ id: d.id, name: d.name, depth }); if (d.children?.length) flatDepts(d.children, acc, depth + 1) })
    return acc
  }
  const allDepts = flatDepts(defaultDepartments)

  const filteredMembers = selectedDeptId ? members.filter(m => {
    const dept = defaultDepartments.find(d => d.id === selectedDeptId)
    if (!dept) return false
    if (m.department === dept.name) return true
    if (dept.children?.length) return dept.children.some(c => m.department === c.name)
    return false
  }) : members

  const deptCount = (deptId: string) => {
    const dept = defaultDepartments.find(d => d.id === deptId)
    if (!dept) return 0
    const names = [dept.name, ...(dept.children?.map(c => c.name) ?? [])]
    return members.filter(m => names.includes(m.department)).length
  }

  const statusTone = (s: TeamMember['status']) => s === '在职' ? 'green' : s === '离职' ? 'red' : 'amber'

  const resetDraft = () => { setDraftName(''); setDraftDept(''); setDraftPosition(''); setDraftRole('销售人员'); setDraftPhone(''); setDraftEmail(''); setDraftRegions(''); setDraftIndustries('') }

  const handleAdd = () => {
    if (!draftName.trim() || !draftPhone.trim() || !draftEmail.trim()) { toast('请填写姓名、手机号和邮箱', 'error'); return }
    const newMember: TeamMember = {
      id: `t-${Date.now()}`, name: draftName.trim(), department: draftDept || '销售部', position: draftPosition.trim() || '未设置',
      role: draftRole, phone: draftPhone.trim(), email: draftEmail.trim(),
      regions: draftRegions ? draftRegions.split(/[,，、\s]+/).filter(Boolean) : ['全国'],
      industries: draftIndustries ? draftIndustries.split(/[,，、\s]+/).filter(Boolean) : [],
      customerCount: 0, opportunityCount: 0, emailEnabled: true, status: '在职',
    }
    setMembers(prev => [...prev, newMember]); setShowAddModal(false); resetDraft(); toast(`已添加成员：${newMember.name}`)
  }

  const handleDisable = (m: TeamMember) => {
    setMembers(prev => prev.map(x => x.id === m.id ? { ...x, status: x.status === '暂停分配' ? '在职' : '暂停分配' } : x))
    toast(m.status === '暂停分配' ? `${m.name} 已恢复分配` : `${m.name} 已暂停分配`, 'info')
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    setMembers(prev => prev.filter(x => x.id !== deleteTarget.id)); setDeleteTarget(null); setDetailMember(null); toast(`已删除：${deleteTarget.name}`)
  }

  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[74px] max-w-[1480px] items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Button variant="secondary" onClick={onBack}>← 返回</Button>
          <div>
            <b className="text-base text-slate-900">人员管理</b>
            <p className="text-xs text-slate-500">管理团队成员、部门分配与权限角色</p>
          </div>
        </div>
        <Button onClick={() => { resetDraft(); setShowAddModal(true) }}>+ 新增人员</Button>
      </div>
    </header>

    <main className="mx-auto max-w-[1480px] px-6 py-7">
      <div className="grid grid-cols-[240px_minmax(0,1fr)] gap-6">
        {/* Left: Department Tree */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm h-fit sticky top-[98px]">
          <h3 className="mb-4 text-sm font-bold text-slate-800">组织架构</h3>
          <button onClick={() => setSelectedDeptId(null)} className={cx('mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition', !selectedDeptId ? 'bg-[#0d3b87] text-white font-semibold' : 'text-slate-600 hover:bg-slate-50')}>
            <span>全部成员</span>
            <span className={cx('text-xs', !selectedDeptId ? 'text-blue-200' : 'text-slate-400')}>{members.length}</span>
          </button>
          {defaultDepartments.map(dept => {
            const children = dept.children ?? []
            const isSelected = selectedDeptId === dept.id
            return <div key={dept.id}>
              <button onClick={() => setSelectedDeptId(dept.id)} className={cx('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition', isSelected ? 'bg-[#0d3b87] text-white font-semibold' : 'text-slate-700 hover:bg-slate-50')}>
                <span>{dept.name}</span>
                <span className={cx('text-xs', isSelected ? 'text-blue-200' : 'text-slate-400')}>{deptCount(dept.id)}</span>
              </button>
              {children.map(child => {
                const isChildSelected = selectedDeptId === child.id
                const childCount = members.filter(m => m.department === child.name).length
                return <button key={child.id} onClick={() => setSelectedDeptId(child.id)} className={cx('ml-4 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm transition', isChildSelected ? 'bg-blue-100 text-[#0d3b87] font-semibold' : 'text-slate-500 hover:bg-slate-50')}>
                  <span>{child.name}</span>
                  <span className="text-xs text-slate-400">{childCount}</span>
                </button>
              })}
            </div>
          })}
        </aside>

        {/* Right: Members Table */}
        <section className="min-w-0">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedDeptId ? defaultDepartments.find(d => d.id === selectedDeptId)?.name ?? '全部成员' : '全部成员'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">共 {filteredMembers.length} 人</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="green">{members.filter(m => m.status === '在职').length} 人在职</Badge>
                <Badge tone="amber">{members.filter(m => m.status === '暂停分配').length} 暂停</Badge>
                <Badge tone="red">{members.filter(m => m.status === '离职').length} 离职</Badge>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">姓名</th>
                    <th className="px-4 py-3">部门</th>
                    <th className="px-4 py-3">职位</th>
                    <th className="px-4 py-3">手机号</th>
                    <th className="px-4 py-3">邮箱</th>
                    <th className="px-4 py-3">负责客户</th>
                    <th className="px-4 py-3">进行中商机</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.length === 0 ? (
                    <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-400">该部门暂无成员</td></tr>
                  ) : filteredMembers.map(m => (
                    <tr key={m.id} className="border-t border-slate-100 hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <button onClick={() => setDetailMember(m)} className="font-semibold text-[#0d3b87] hover:underline">{m.name}</button>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{m.department}</td>
                      <td className="px-4 py-3 text-slate-600">{m.position}</td>
                      <td className="px-4 py-3 text-slate-600">{m.phone}</td>
                      <td className="px-4 py-3 text-slate-600">{m.email}</td>
                      <td className="px-4 py-3 text-slate-600">{m.customerCount}</td>
                      <td className="px-4 py-3 text-slate-600">{m.opportunityCount}</td>
                      <td className="px-4 py-3"><Badge tone={statusTone(m.status)}>{m.status}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setDetailMember(m)} className="rounded px-2 py-1 text-xs font-medium text-[#0d3b87] hover:bg-blue-50">详情</button>
                          <button onClick={() => { setDraftName(m.name); setDraftDept(m.department); setDraftPosition(m.position); setDraftRole(m.role); setDraftPhone(m.phone); setDraftEmail(m.email); setDraftRegions(m.regions.join('、')); setDraftIndustries(m.industries.join('、')); setShowAddModal(true) }} className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100">编辑</button>
                          <button onClick={() => handleDisable(m)} className={cx('rounded px-2 py-1 text-xs font-medium', m.status === '暂停分配' ? 'text-emerald-600 hover:bg-emerald-50' : 'text-amber-600 hover:bg-amber-50')}>{m.status === '暂停分配' ? '恢复' : '停用'}</button>
                          <button onClick={() => setDeleteTarget(m)} className="rounded px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50">删除</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>

    {/* Add/Edit Member Modal */}
    {showAddModal && <Modal title={draftName && members.some(m => m.name === draftName) ? '编辑人员' : '新增人员'} onClose={() => setShowAddModal(false)} width="max-w-2xl">
      <div className="p-6">
        <div className="grid grid-cols-2 gap-4">
          <Input label="姓名" required value={draftName} onChange={setDraftName} placeholder="请输入姓名" />
          <SelectInput label="部门" required value={draftDept} onChange={setDraftDept} options={allDepts.map(d => d.name)} />
          <Input label="职位" value={draftPosition} onChange={setDraftPosition} placeholder="例如 销售经理" />
          <SelectInput label="角色" required value={draftRole} onChange={v => setDraftRole(v as TeamMember['role'])} options={['管理员', '销售负责人', '销售人员', '售前顾问', '技术支持', '商机分析人员']} />
          <Input label="手机号" required value={draftPhone} onChange={setDraftPhone} placeholder="11 位手机号" />
          <Input label="邮箱" required value={draftEmail} onChange={setDraftEmail} placeholder="name@example.com" />
          <Input label="负责区域" value={draftRegions} onChange={setDraftRegions} placeholder="多个用顿号分隔，如 华东、华南" />
          <Input label="负责行业" value={draftIndustries} onChange={setDraftIndustries} placeholder="多个用顿号分隔，如 汽车、主机厂" />
        </div>
        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
          人员创建后可在列表中编辑角色、状态和负责范围。停用后将暂停商机分配，但不影响已有客户归属。
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>取消</Button>
          <Button onClick={handleAdd}>确认保存</Button>
        </div>
      </div>
    </Modal>}

    {/* Detail Drawer */}
    {detailMember && <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-950/30" onClick={() => setDetailMember(null)} />
      <div className="relative h-full w-[420px] animate-enter overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">成员详情</h3>
          <button onClick={() => setDetailMember(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#0d3b87] text-xl font-bold text-white">
              {detailMember.name.slice(0, 1)}
            </div>
            <div>
              <b className="text-lg text-slate-900">{detailMember.name}</b>
              <p className="text-sm text-slate-500">{detailMember.position}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge tone={statusTone(detailMember.status)}>{detailMember.status}</Badge>
            <Badge tone="blue">{detailMember.role}</Badge>
          </div>
          <div className="space-y-3">
            {[
              ['部门', detailMember.department],
              ['手机号', detailMember.phone],
              ['邮箱', detailMember.email],
              ['负责区域', detailMember.regions.join('、') || '未设置'],
              ['负责行业', detailMember.industries.join('、') || '未设置'],
              ['负责客户数', String(detailMember.customerCount)],
              ['进行中商机', String(detailMember.opportunityCount)],
              ['邮件通知', detailMember.emailEnabled ? '已开启' : '已关闭'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <span className="text-sm text-slate-500">{label}</span>
                <span className="text-sm font-medium text-slate-800">{value}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setDetailMember(null); handleDisable(detailMember) }}>
              {detailMember.status === '暂停分配' ? '恢复分配' : '暂停分配'}
            </Button>
            <Button variant="danger" className="flex-1" onClick={() => { setDeleteTarget(detailMember) }}>
              删除成员
            </Button>
          </div>
        </div>
      </div>
    </div>}

    {/* Delete Confirmation */}
    {deleteTarget && <Modal title="确认删除成员" onClose={() => setDeleteTarget(null)}>
      <div className="p-6">
        <p className="text-sm leading-6 text-slate-600">
          确定要删除 <b>{deleteTarget.name}</b> 吗？删除后该成员的客户和商机将自动解除关联，此操作不可撤销。
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>取消</Button>
          <Button variant="danger" onClick={handleDelete}>确认删除</Button>
        </div>
      </div>
    </Modal>}
  </div>
}

function OpportunitiesView({ onBack, toast }: { onBack: () => void; toast: (text: string, type?: 'success' | 'error' | 'info') => void }) {
  const [filterGrade, setFilterGrade] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [search, setSearch] = useState('')
  const [detailOpp, setDetailOpp] = useState<Opportunity | null>(null)
  const [emailOpp, setEmailOpp] = useState<Opportunity | null>(null)
  const [emailDraft, setEmailDraft] = useState<EmailDraft>({ templateId: 'tpl1', subject: '', body: '', to: [], cc: [], bcc: [], sender: '李思远', attachments: [] })
  const [emailSending, setEmailSending] = useState(false)
  const [assignOpp, setAssignOpp] = useState<Opportunity | null>(null)

  const filtered = demoOpportunities.filter(o => {
    if (filterGrade && o.grade !== filterGrade) return false
    if (filterStatus && o.status !== filterStatus) return false
    if (search && !o.name.includes(search) && !o.buyer.includes(search)) return false
    return true
  })
  const stats = [
    { label: '商机总数', value: demoOpportunities.length, filter: '' },
    { label: 'A 级商机', value: demoOpportunities.filter(o => o.grade === 'A').length, filter: 'A' },
    { label: 'B 级商机', value: demoOpportunities.filter(o => o.grade === 'B').length, filter: 'B' },
    { label: 'C 级商机', value: demoOpportunities.filter(o => o.grade === 'C').length, filter: 'C' },
    { label: '今日新增', value: 2, filter: '' },
    { label: '待跟进', value: demoOpportunities.filter(o => o.status === '待跟进').length, filter: '' },
    { label: '已发送邮件', value: demoOpportunities.filter(o => o.emailStatus === '已发送').length, filter: '' },
    { label: '即将截止', value: 1, filter: '' },
  ]
  const openEmail = (opp: Opportunity) => {
    const tpl = demoEmailTemplates.find(t => t.id === 'tpl1')!
    const body = tpl.body.replace(/\{\{项目名称\}\}/g, opp.name).replace(/\{\{招标单位\}\}/g, opp.buyer).replace(/\{\{公司名称\}\}/g, '智行汽车诊断科技有限公司').replace(/\{\{当前负责人\}\}/g, opp.assignedTo || '待分配').replace(/\{\{投标契合度\}\}/g, String(opp.fitScore)).replace(/\{\{商机等级\}\}/g, opp.grade + ' 级')
    setEmailDraft({ templateId: tpl.id, subject: `【项目合作沟通】${opp.name}—智行汽车诊断科技有限公司能力与方案介绍`, body, to: [], cc: [], bcc: [], sender: opp.assignedTo || '李思远', attachments: [{ name: '公司简介.pdf', type: 'PDF', size: '2.1 MB' }] })
    setEmailOpp(opp)
  }
  const handleSendEmail = () => {
    setEmailSending(true)
    window.setTimeout(() => { setEmailSending(false); setEmailOpp(null); toast('邮件发送成功（模拟）') }, 1200)
  }
  const gradeTone = (g: string) => g === 'A' ? 'green' : g === 'B' ? 'amber' : 'slate'
  const statusTone = (s: string) => s === '已发送' ? 'green' : s === '草稿' ? 'blue' : s === '发送失败' ? 'red' : 'slate'

  return <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[74px] max-w-[1480px] items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Button variant="secondary" onClick={onBack}>← 返回商机中心</Button>
          <div><b className="text-sm text-slate-900">商机列表与邮件触达</b><p className="text-xs text-slate-500">筛选、分析、分配与邮件发送</p></div>
        </div>
        <Button onClick={() => toast('批量发送功能（Demo 中模拟）')}>批量发送邮件</Button>
      </div>
    </header>
    <main className="mx-auto max-w-[1480px] px-6 py-7">
      <div className="grid grid-cols-4 gap-3 mb-6">
        {stats.map(s => <button key={s.label} onClick={() => { if (s.filter) { setFilterGrade(filterGrade === s.filter ? '' : s.filter) } }} className={cx('rounded-2xl border p-4 text-left transition', filterGrade === s.filter && s.filter ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50')}>
          <span className="text-xs text-slate-500">{s.label}</span>
          <b className="mt-1 block text-2xl text-slate-900">{s.value}</b>
        </button>)}
      </div>
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索项目名称或招标单位" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select value={filterGrade} onChange={e => setFilterGrade(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option value="">全部等级</option><option>A</option><option>B</option><option>C</option></select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option value="">全部状态</option><option>待跟进</option><option>分析中</option><option>已联系</option><option>已报名</option><option>已关闭</option></select>
        <Button variant="ghost" onClick={() => { setFilterGrade(''); setFilterStatus(''); setSearch('') }}>重置</Button>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">项目名称</th><th>招标单位</th><th>来源</th><th>所在地</th><th>预算</th><th>截止时间</th><th>契合度</th><th>等级</th><th>负责人</th><th>状态</th><th>邮件</th><th className="pr-4">操作</th></tr></thead>
          <tbody>{filtered.map(o => <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50">
            <td className="px-4 py-3 max-w-[200px]"><button onClick={() => setDetailOpp(o)} className="text-left"><b className="block truncate text-slate-800 hover:text-[#0d3b87]">{o.name}</b></button></td>
            <td className="text-slate-600">{o.buyer}</td>
            <td><Badge tone="blue">{o.source}</Badge></td>
            <td className="text-slate-600">{o.location}</td>
            <td className="text-slate-600">{o.budget}</td>
            <td className={cx('text-slate-600', new Date(o.deadline) < new Date('2026-07-01') && 'text-red-600 font-semibold')}>{o.deadline}</td>
            <td><span className="font-semibold text-[#0d3b87]">{o.fitScore}</span></td>
            <td><Badge tone={gradeTone(o.grade)}>{o.grade} 级</Badge></td>
            <td className="text-slate-600">{o.assignedTo || <span className="text-slate-400">未分配</span>}</td>
            <td><Badge tone={o.status === '待跟进' ? 'blue' : o.status === '已关闭' ? 'slate' : 'green'}>{o.status}</Badge></td>
            <td><Badge tone={statusTone(o.emailStatus)}>{o.emailStatus}</Badge></td>
            <td className="pr-4"><div className="flex gap-1"><Button className="!px-2 !py-1" variant="ghost" onClick={() => setDetailOpp(o)}>查看</Button><Button className="!px-2 !py-1" variant="ghost" onClick={() => setAssignOpp(o)}>分配</Button><Button className="!px-2 !py-1" variant="ghost" onClick={() => openEmail(o)}>发邮件</Button></div></td>
          </tr>)}
          {filtered.length === 0 && <tr><td colSpan={12} className="px-4 py-12 text-center text-slate-400">暂未发现符合条件的商机</td></tr>}
        </tbody></table>
      </div>
    </main>

    {detailOpp && <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setDetailOpp(null)}>
      <div className="absolute inset-0 bg-slate-950/30" />
      <div className="relative w-[480px] h-full overflow-y-auto bg-white shadow-2xl animate-enter" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <b className="text-base text-slate-900">商机详情</b>
          <button onClick={() => setDetailOpp(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100">✕</button>
        </div>
        <div className="p-6 space-y-5">
          <div><Badge tone={gradeTone(detailOpp.grade)}>{detailOpp.grade} 级</Badge><span className="ml-2 inline-block"><Badge tone="blue">{detailOpp.status}</Badge></span><h2 className="mt-3 text-lg font-bold text-slate-900">{detailOpp.name}</h2><p className="mt-1 text-sm text-slate-500">{detailOpp.buyer} · {detailOpp.location}</p></div>
          <div className="grid grid-cols-2 gap-3">{[
            ['预算', detailOpp.budget], ['截止时间', detailOpp.deadline], ['数据来源', detailOpp.source], ['行业', detailOpp.industry],
            ['负责人', detailOpp.assignedTo || '未分配'], ['契合度', `${detailOpp.fitScore} 分`],
          ].map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-400">{k}</span><b className="mt-1 block text-sm text-slate-800">{v}</b></div>)}</div>
          <div className="rounded-2xl border border-slate-200 p-5"><h3 className="font-bold text-slate-800 mb-3">招标内容</h3><p className="text-sm leading-6 text-slate-600">{detailOpp.content}</p><div className="mt-3 space-y-2"><p className="text-sm"><b className="text-slate-700">技术要求：</b>{detailOpp.techRequirements}</p><p className="text-sm"><b className="text-slate-700">服务范围：</b>{detailOpp.serviceScope}</p><p className="text-sm"><b className="text-slate-700">资质要求：</b>{detailOpp.qualificationRequirements}</p></div></div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4"><h3 className="font-bold text-slate-800">Agent 分析结果</h3><Badge tone={detailOpp.analysis.shouldBid ? 'green' : 'red'}>{detailOpp.analysis.shouldBid ? '建议投标' : '不建议投标'}</Badge></div>
            <div className="mb-4 rounded-xl bg-blue-50 p-3 text-center"><span className="text-xs text-blue-600">投标契合度总分</span><b className="block text-3xl text-[#0d3b87]">{detailOpp.analysis.totalScore}</b></div>
            <div className="space-y-3 mb-4">{detailOpp.analysis.dimensions.map(d => <div key={d.name}><div className="flex justify-between text-sm mb-1"><span className="text-slate-600">{d.name}</span><span className="font-semibold text-[#0d3b87]">{d.score}</span></div><div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-[#0d3b87] transition-all" style={{ width: `${d.score}%` }} /></div></div>)}</div>
            <div className="space-y-3 text-sm">
              <div><b className="text-emerald-700">匹配原因：</b>{detailOpp.analysis.matchReasons.map((r, i) => <p key={i} className="text-slate-600 ml-4">· {r}</p>)}</div>
              {detailOpp.analysis.mismatchReasons.length > 0 && <div><b className="text-amber-700">不匹配原因：</b>{detailOpp.analysis.mismatchReasons.map((r, i) => <p key={i} className="text-slate-600 ml-4">· {r}</p>)}</div>}
              {detailOpp.analysis.riskWarnings.length > 0 && <div><b className="text-red-700">风险提示：</b>{detailOpp.analysis.riskWarnings.map((r, i) => <p key={i} className="text-slate-600 ml-4">· {r}</p>)}</div>}
              <div className="rounded-xl bg-blue-50 p-3"><b className="text-[#0d3b87]">推荐行动：</b><p className="text-slate-700">{detailOpp.analysis.recommendedAction}</p></div>
              <p className="text-xs text-slate-500">{detailOpp.analysis.gradeExplanation}</p>
            </div>
          </div>
          <div className="flex gap-2"><Button onClick={() => { setDetailOpp(null); openEmail(detailOpp) }}>生成邮件</Button><Button variant="secondary" onClick={() => { setAssignOpp(detailOpp); setDetailOpp(null) }}>分配负责人</Button></div>
        </div>
      </div>
    </div>}

    {emailOpp && <Modal title="发送邮件" onClose={() => setEmailOpp(null)} width="max-w-3xl">
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">邮件模板</span>
            <select value={emailDraft.templateId} onChange={e => {
              const tpl = demoEmailTemplates.find(t => t.id === e.target.value)!
              const body = tpl.body.replace(/\{\{项目名称\}\}/g, emailOpp.name).replace(/\{\{招标单位\}\}/g, emailOpp.buyer).replace(/\{\{公司名称\}\}/g, '智行汽车诊断科技有限公司').replace(/\{\{当前负责人\}\}/g, emailOpp.assignedTo || '待分配').replace(/\{\{投标契合度\}\}/g, String(emailOpp.fitScore)).replace(/\{\{商机等级\}\}/g, emailOpp.grade + ' 级')
              setEmailDraft(d => ({ ...d, templateId: tpl.id, subject: `【项目合作沟通】${emailOpp.name}—智行汽车诊断科技有限公司能力与方案介绍`, body }))
            }} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
              {demoEmailTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <Input label="发送人员" value={emailDraft.sender} onChange={v => setEmailDraft(d => ({ ...d, sender: v }))} />
        </div>
        <Input label="邮件主题" value={emailDraft.subject} onChange={v => setEmailDraft(d => ({ ...d, subject: v }))} />
        <div><span className="mb-1.5 block text-sm font-medium text-slate-700">邮件正文</span><textarea value={emailDraft.body} onChange={e => setEmailDraft(d => ({ ...d, body: e.target.value }))} className="min-h-[200px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-6" /></div>
        <div className="grid grid-cols-3 gap-4">
          <Input label="收件人" value={emailDraft.to.join(';')} onChange={v => setEmailDraft(d => ({ ...d, to: v.split(';').filter(Boolean) }))} placeholder="用分号分隔" />
          <Input label="抄送" value={emailDraft.cc.join(';')} onChange={v => setEmailDraft(d => ({ ...d, cc: v.split(';').filter(Boolean) }))} placeholder="选填" />
          <Input label="密送" value={emailDraft.bcc.join(';')} onChange={v => setEmailDraft(d => ({ ...d, bcc: v.split(';').filter(Boolean) }))} placeholder="选填" />
        </div>
        <div><p className="mb-2 text-sm font-medium text-slate-700">附件</p><div className="space-y-2">{emailDraft.attachments.map((a, i) => <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"><div><b className="text-sm text-slate-700">{a.name}</b><span className="ml-2 text-xs text-slate-500">{a.type} · {a.size}</span></div><button onClick={() => setEmailDraft(d => ({ ...d, attachments: d.attachments.filter((_, j) => j !== i) }))} className="text-slate-400 hover:text-red-500">✕</button></div>)}</div></div>
        <div className="rounded-xl bg-slate-50 p-4"><p className="mb-2 text-sm font-bold text-slate-700">发送前检查</p><div className="space-y-2">{[
          ['收件人', emailDraft.to.length > 0],
          ['发送人员', !!emailDraft.sender],
          ['邮件主题', !!emailDraft.subject],
          ['附件', emailDraft.attachments.length > 0],
          ['项目名称', emailDraft.body.includes(emailOpp.name)],
          ['项目分析结果', emailDraft.body.includes(String(emailOpp.fitScore))],
        ].map(([label, ok]) => <div key={String(label)} className="flex items-center gap-2 text-sm"><span className={ok ? 'text-emerald-600' : 'text-red-500'}>{ok ? '✓' : '✕'}</span><span className={ok ? 'text-slate-700' : 'text-red-600'}>{label}</span></div>)}</div></div>
        <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setEmailOpp(null)}>取消</Button><Button variant="secondary" onClick={() => { setEmailOpp(null); toast('已保存为草稿') }}>保存草稿</Button><Button onClick={handleSendEmail} disabled={emailSending}>{emailSending ? '发送中…' : '发送邮件'}</Button></div>
      </div>
    </Modal>}

    {assignOpp && <Modal title="分配商机负责人" onClose={() => setAssignOpp(null)}>
      <div className="p-6 space-y-4">
        <p className="text-sm text-slate-600">为 "{assignOpp.name}" 选择负责人：</p>
        <div className="space-y-2">{demoTeamMembers.filter(m => m.role === '销售人员' || m.role === '销售负责人').map(m => <button key={m.id} onClick={() => { setAssignOpp(null); toast(`已分配给 ${m.name}`) }} className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-blue-300 hover:bg-blue-50 transition"><div><b className="text-sm text-slate-800">{m.name}</b><span className="ml-2 text-xs text-slate-500">{m.position}</span></div><div className="flex items-center gap-2"><Badge tone="slate">{m.opportunityCount} 个商机</Badge><span className="text-[#0d3b87] text-sm">选择</span></div></button>)}</div>
      </div>
    </Modal>}
  </div>
}

export default App
