import { useCallback, useMemo, useState } from 'react'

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

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return <label className="mb-1.5 block text-sm font-semibold text-slate-700">{required && <span className="mr-1 text-red-500">*</span>}{label}</label>
}

function textInputClass(error?: string) {
  return cx('w-full rounded-lg border px-3 py-2.5 text-sm', error ? 'border-red-300 bg-red-50/50' : 'border-slate-300')
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ApiEndpoint = {
  id: string
  name: string
  url: string
  auth: 'API Key' | 'Bearer Token' | 'OAuth 2.0' | '无需鉴权'
  status: '已连接' | '未配置' | '连接异常'
  lastTest: string
  timeout: number
  enabled: boolean
  retries: number
  secret: string
  headers: Array<{ key: string; value: string }>
}

type ApiEndpointDraft = Omit<ApiEndpoint, 'id' | 'status' | 'lastTest'>

type GlobalApiSettings = {
  defaultTimeout: number
  defaultRetries: number
  retryDelay: number
  proxy: string
  logLevel: 'debug' | 'info' | 'warn' | 'error'
}

type ApiStats = {
  today: { calls: number; successRate: number; avgLatency: string }
  week: { calls: number; successRate: number; avgLatency: string }
  month: { calls: number; successRate: number; avgLatency: string }
}

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

const mockApiEndpoints: ApiEndpoint[] = [
  { id: 'api1', name: '千里马招标网API', url: 'https://api.qianlima.com/v2', auth: 'API Key', status: '已连接', lastTest: '2026-06-27 09:00', timeout: 15000, enabled: true, retries: 3, secret: 'demo-key-qlm-xxxx-xxxx-xxxx', headers: [] },
  { id: 'api2', name: '中国政府采购网', url: 'https://www.ccgp.gov.cn/api', auth: 'OAuth 2.0', status: '已连接', lastTest: '2026-06-27 08:30', timeout: 20000, enabled: true, retries: 2, secret: 'oauth-ccgp-token-xxxx', headers: [{ key: 'X-App-Id', value: 'autobid-agent' }] },
  { id: 'api3', name: '企业工商信息查询', url: 'https://api.tianyancha.com/v2', auth: 'Bearer Token', status: '连接异常', lastTest: '2026-06-26 15:00', timeout: 10000, enabled: false, retries: 1, secret: 'eyJhbGciOiJIUzI1NiJ9.xxxx', headers: [] },
  { id: 'api4', name: '邮件发送服务', url: 'https://smtp.example.com/api/v1', auth: 'API Key', status: '已连接', lastTest: '2026-06-27 07:00', timeout: 8000, enabled: true, retries: 3, secret: 'demo-key-mail-xxxx-xxxx', headers: [] },
  { id: 'api5', name: '本地知识库服务', url: 'http://localhost:8080/api', auth: '无需鉴权', status: '未配置', lastTest: '-', timeout: 5000, enabled: false, retries: 0, secret: '', headers: [] },
]

const mockApiStats: ApiStats = {
  today: { calls: 1250, successRate: 98.5, avgLatency: '856ms' },
  week: { calls: 8420, successRate: 97.8, avgLatency: '920ms' },
  month: { calls: 35600, successRate: 98.1, avgLatency: '880ms' },
}

const defaultGlobalSettings: GlobalApiSettings = {
  defaultTimeout: 15000,
  defaultRetries: 3,
  retryDelay: 1000,
  proxy: '',
  logLevel: 'info',
}

const authOptions: ApiEndpoint['auth'][] = ['API Key', 'Bearer Token', 'OAuth 2.0', '无需鉴权']
const logLevelOptions: GlobalApiSettings['logLevel'][] = ['debug', 'info', 'warn', 'error']

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function statusTone(status: ApiEndpoint['status']): keyof typeof toneMap {
  return status === '已连接' ? 'green' : status === '连接异常' ? 'red' : 'slate'
}

function buildDraft(endpoint?: ApiEndpoint): ApiEndpointDraft {
  return {
    name: endpoint?.name ?? '',
    url: endpoint?.url ?? '',
    auth: endpoint?.auth ?? 'API Key',
    timeout: endpoint?.timeout ?? 15000,
    enabled: endpoint?.enabled ?? true,
    retries: endpoint?.retries ?? 3,
    secret: endpoint?.secret ?? '',
    headers: endpoint?.headers.map(h => ({ ...h })) ?? [],
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ApiConfigTab({ onToast }: { onToast: (text: string, type?: 'success' | 'error' | 'info') => void }) {
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>(mockApiEndpoints)
  const [globalSettings, setGlobalSettings] = useState<GlobalApiSettings>(defaultGlobalSettings)
  const [stats] = useState<ApiStats>(mockApiStats)
  const [showEndpointModal, setShowEndpointModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<ApiEndpointDraft>(buildDraft())
  const [draftErrors, setDraftErrors] = useState<Partial<Record<'name' | 'url' | 'timeout', string>>>({})
  const [testingId, setTestingId] = useState<string | null>(null)
  const [showGlobalSettings, setShowGlobalSettings] = useState(false)
  const [globalDraft, setGlobalDraft] = useState<GlobalApiSettings>(defaultGlobalSettings)
  const [statsView, setStatsView] = useState<'today' | 'week' | 'month'>('today')

  // Endpoint CRUD -----------------------------------------------------------

  const openCreateModal = () => {
    setEditingId(null)
    setDraft(buildDraft())
    setDraftErrors({})
    setShowEndpointModal(true)
  }

  const openEditModal = (endpoint: ApiEndpoint) => {
    setEditingId(endpoint.id)
    setDraft(buildDraft(endpoint))
    setDraftErrors({})
    setShowEndpointModal(true)
  }

  const validateDraft = (): boolean => {
    const errors: typeof draftErrors = {}
    if (!draft.name.trim()) errors.name = '服务名称不能为空'
    if (!draft.url.trim()) errors.url = '端点地址不能为空'
    if (draft.timeout < 1000 || draft.timeout > 120000) errors.timeout = '超时范围 1000 - 120000ms'
    setDraftErrors(errors)
    return Object.keys(errors).length === 0
  }

  const saveEndpoint = () => {
    if (!validateDraft()) return

    if (editingId) {
      setEndpoints(current =>
        current.map(ep =>
          ep.id === editingId
            ? { ...ep, ...draft, headers: draft.headers.map(h => ({ ...h })) }
            : ep,
        ),
      )
      onToast('API 端点已更新')
    } else {
      const newEndpoint: ApiEndpoint = {
        id: `api-${Date.now()}`,
        ...draft,
        headers: draft.headers.map(h => ({ ...h })),
        status: '未配置',
        lastTest: '-',
      }
      setEndpoints(current => [newEndpoint, ...current])
      onToast('已新增 API 端点')
    }

    setShowEndpointModal(false)
    setEditingId(null)
  }

  const toggleEndpoint = (id: string) => {
    setEndpoints(current =>
      current.map(ep => (ep.id === id ? { ...ep, enabled: !ep.enabled } : ep)),
    )
  }

  const testEndpoint = (id: string) => {
    setTestingId(id)
    // Simulate network test
    setTimeout(() => {
      setEndpoints(current =>
        current.map(ep =>
          ep.id === id
            ? { ...ep, status: '已连接', lastTest: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') }
            : ep,
        ),
      )
      setTestingId(null)
      onToast('连接测试成功')
    }, 1200)
  }

  // Header helpers ----------------------------------------------------------

  const addHeader = () => {
    setDraft(current => ({
      ...current,
      headers: [...current.headers, { key: '', value: '' }],
    }))
  }

  const updateHeader = (index: number, field: 'key' | 'value', value: string) => {
    setDraft(current => ({
      ...current,
      headers: current.headers.map((h, i) => (i === index ? { ...h, [field]: value } : h)),
    }))
  }

  const removeHeader = (index: number) => {
    setDraft(current => ({
      ...current,
      headers: current.headers.filter((_, i) => i !== index),
    }))
  }

  // Global settings ---------------------------------------------------------

  const openGlobalSettings = () => {
    setGlobalDraft({ ...globalSettings })
    setShowGlobalSettings(true)
  }

  const saveGlobalSettings = () => {
    setGlobalSettings({ ...globalDraft })
    setShowGlobalSettings(false)
    onToast('全局 API 设置已保存')
  }

  // Stats -------------------------------------------------------------------

  const activeStats = stats[statsView]

  // Render ------------------------------------------------------------------

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">后端 API 配置管理</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              管理招投标数据源、工商查询、邮件服务等后端 API 端点的连接配置与健康状态。
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={openGlobalSettings}>全局设置</Button>
            <Button onClick={openCreateModal}>+ 新增端点</Button>
          </div>
        </div>
      </div>

      {/* API Stats */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">API 调用统计</h2>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5">
            {([['today', '今日'], ['week', '本周'], ['month', '本月']] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatsView(key)}
                className={cx(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition',
                  statsView === key ? 'bg-white text-[#0d3b87] shadow-sm' : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-5">
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
            <span className="text-xs text-blue-600">调用总量</span>
            <b className="mt-2 block text-2xl text-blue-900">{activeStats.calls.toLocaleString()}</b>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <span className="text-xs text-emerald-600">成功率</span>
            <b className="mt-2 block text-2xl text-emerald-900">{activeStats.successRate}%</b>
          </div>
          <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
            <span className="text-xs text-violet-600">平均响应时间</span>
            <b className="mt-2 block text-2xl text-violet-900">{activeStats.avgLatency}</b>
          </div>
        </div>
      </div>

      {/* Endpoint list */}
      <div className="space-y-4">
        {endpoints.map(endpoint => (
          <div key={endpoint.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-900">{endpoint.name}</h3>
                  <Badge tone={statusTone(endpoint.status)}>{endpoint.status}</Badge>
                  {!endpoint.enabled && <Badge tone="slate">已禁用</Badge>}
                  <Badge tone="blue">{endpoint.auth}</Badge>
                </div>
                <p className="mt-2 break-all font-mono text-xs text-slate-500">{endpoint.url}</p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
                  <span>超时：{endpoint.timeout}ms</span>
                  <span>重试：{endpoint.retries} 次</span>
                  <span>最后测试：{endpoint.lastTest}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Toggle checked={endpoint.enabled} onChange={() => toggleEndpoint(endpoint.id)} label={endpoint.enabled ? '禁用' : '启用'} />
                <Button className="!px-3 !py-1.5" variant="secondary" onClick={() => testEndpoint(endpoint.id)} disabled={testingId === endpoint.id}>
                  {testingId === endpoint.id ? '测试中...' : '测试连接'}
                </Button>
                <Button className="!px-3 !py-1.5" variant="ghost" onClick={() => openEditModal(endpoint)}>编辑</Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Endpoint modal */}
      {showEndpointModal && (
        <Modal title={editingId ? '编辑 API 端点' : '新增 API 端点'} onClose={() => { setShowEndpointModal(false); setEditingId(null) }} width="max-w-2xl">
          <div className="space-y-4 p-6">
            <div>
              <FieldLabel label="服务名称" required />
              <input
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                className={textInputClass(draftErrors.name)}
                placeholder="例如：千里马招标网API"
              />
              {draftErrors.name && <p className="mt-1 text-xs text-red-600">{draftErrors.name}</p>}
            </div>
            <div>
              <FieldLabel label="端点 URL 地址" required />
              <input
                value={draft.url}
                onChange={e => setDraft({ ...draft, url: e.target.value })}
                className={textInputClass(draftErrors.url)}
                placeholder="https://api.example.com/v1"
              />
              {draftErrors.url && <p className="mt-1 text-xs text-red-600">{draftErrors.url}</p>}
            </div>
            <div>
              <FieldLabel label="认证方式" required />
              <select
                value={draft.auth}
                onChange={e => setDraft({ ...draft, auth: e.target.value as ApiEndpoint['auth'] })}
                className={textInputClass()}
              >
                {authOptions.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            {draft.auth !== '无需鉴权' && (
              <div>
                <FieldLabel label={draft.auth === 'API Key' ? 'API Key' : draft.auth === 'Bearer Token' ? 'Token' : 'OAuth 凭证'} required />
                <input
                  type="password"
                  value={draft.secret}
                  onChange={e => setDraft({ ...draft, secret: e.target.value })}
                  className={textInputClass()}
                  placeholder="输入密钥或令牌"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel label="请求超时 (ms)" required />
                <input
                  type="number"
                  value={draft.timeout}
                  onChange={e => setDraft({ ...draft, timeout: Number(e.target.value) })}
                  className={textInputClass(draftErrors.timeout)}
                  min={1000}
                  max={120000}
                />
                {draftErrors.timeout && <p className="mt-1 text-xs text-red-600">{draftErrors.timeout}</p>}
              </div>
              <div>
                <FieldLabel label="重试次数" />
                <input
                  type="number"
                  value={draft.retries}
                  onChange={e => setDraft({ ...draft, retries: Math.max(0, Math.min(10, Number(e.target.value))) })}
                  className={textInputClass()}
                  min={0}
                  max={10}
                />
              </div>
            </div>
            {/* Custom headers */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <FieldLabel label="自定义请求头" />
                <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={addHeader}>+ 添加</Button>
              </div>
              {draft.headers.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-400">暂无自定义请求头</p>
              )}
              {draft.headers.map((header, index) => (
                <div key={index} className="mt-2 flex items-center gap-2">
                  <input
                    value={header.key}
                    onChange={e => updateHeader(index, 'key', e.target.value)}
                    className={cx(textInputClass(), 'flex-1')}
                    placeholder="Header Key"
                  />
                  <input
                    value={header.value}
                    onChange={e => updateHeader(index, 'value', e.target.value)}
                    className={cx(textInputClass(), 'flex-1')}
                    placeholder="Header Value"
                  />
                  <button type="button" onClick={() => removeHeader(index)} className="shrink-0 rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">✕</button>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-700">启用此端点</p>
                <p className="text-xs text-slate-500">禁用后该端点将不参与自动数据采集</p>
              </div>
              <Toggle checked={draft.enabled} onChange={checked => setDraft({ ...draft, enabled: checked })} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => { setShowEndpointModal(false); setEditingId(null) }}>取消</Button>
              <Button onClick={saveEndpoint}>{editingId ? '保存修改' : '创建端点'}</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Global settings modal */}
      {showGlobalSettings && (
        <Modal title="全局 API 设置" onClose={() => setShowGlobalSettings(false)} width="max-w-2xl">
          <div className="space-y-4 p-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel label="默认请求超时 (ms)" />
                <input
                  type="number"
                  value={globalDraft.defaultTimeout}
                  onChange={e => setGlobalDraft({ ...globalDraft, defaultTimeout: Number(e.target.value) })}
                  className={textInputClass()}
                  min={1000}
                  max={120000}
                />
              </div>
              <div>
                <FieldLabel label="默认重试次数" />
                <input
                  type="number"
                  value={globalDraft.defaultRetries}
                  onChange={e => setGlobalDraft({ ...globalDraft, defaultRetries: Math.max(0, Math.min(10, Number(e.target.value))) })}
                  className={textInputClass()}
                  min={0}
                  max={10}
                />
              </div>
            </div>
            <div>
              <FieldLabel label="重试间隔 (ms)" />
              <input
                type="number"
                value={globalDraft.retryDelay}
                onChange={e => setGlobalDraft({ ...globalDraft, retryDelay: Number(e.target.value) })}
                className={textInputClass()}
                min={100}
                max={30000}
              />
            </div>
            <div>
              <FieldLabel label="HTTP 代理地址" />
              <input
                value={globalDraft.proxy}
                onChange={e => setGlobalDraft({ ...globalDraft, proxy: e.target.value })}
                className={textInputClass()}
                placeholder="http://127.0.0.1:7890（留空表示不使用代理）"
              />
            </div>
            <div>
              <FieldLabel label="日志级别" />
              <select
                value={globalDraft.logLevel}
                onChange={e => setGlobalDraft({ ...globalDraft, logLevel: e.target.value as GlobalApiSettings['logLevel'] })}
                className={textInputClass()}
              >
                {logLevelOptions.map(option => (
                  <option key={option} value={option}>{option.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-6 text-blue-900">
              全局设置会应用于所有未单独配置的端点。单个端点的独立设置优先级高于全局设置。
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setShowGlobalSettings(false)}>取消</Button>
              <Button onClick={saveGlobalSettings}>保存全局设置</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default ApiConfigTab
