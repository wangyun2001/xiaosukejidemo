# 商机雷达 · 设计规范文档

## 设计概述

商机雷达是一个面向汽车售后行业的招投标资格预审与商机管理 Agent 平台。设计风格采用**企业级 SaaS 产品**的视觉语言，强调信息密度、专业感和可操作性。

---

## 色彩系统

### 主色调

| 色彩角色 | 色值 | 用途 |
|---------|------|------|
| 主色（Primary） | `#0d3b87` | 按钮、导航高亮、品牌标识、关键数字 |
| 主色悬停 | `#0a306e` | 主按钮悬停状态 |
| 背景色 | `#f5f7fb` | 页面整体背景 |
| 卡片背景 | `#ffffff` | 卡片、面板、弹窗 |

### 语义色

| 色彩角色 | 色值 | 用途 |
|---------|------|------|
| 成功（Success） | `#059669` / `emerald-500` | PASS 状态、已完成、已连接 |
| 警告（Warning） | `#d97706` / `amber-500` | MANUAL_REVIEW、待核验、中优先级 |
| 错误（Error） | `#dc2626` / `red-600` | FAIL 状态、硬门槛阻断、高风险 |
| 信息（Info） | `#2563eb` / `blue-600` | 提示信息、链接、可操作项 |
| 紫色（Purple） | `#7c3aed` / `violet-700` | P2 层级、特殊标记 |
| 灰色（Slate） | `#64748b` / `slate-500` | 次要文本、占位符、禁用状态 |

### 商机等级色

| 等级 | 色彩 | 视觉表现 |
|------|------|---------|
| P0 / A 级 | `emerald-50` + `emerald-700` | 深绿色标签，高优先级 |
| P1 / B 级 | `amber-50` + `amber-800` | 橙色标签，中优先级 |
| P2 / C 级 | `violet-50` + `violet-700` | 紫色标签，低优先级 |
| P3 | `slate-50` + `slate-600` | 灰色标签，自动过滤 |

---

## 字体系统

### 字体栈

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 
             "PingFang SC", "Microsoft YaHei", sans-serif;
```

### 字号层级

| 层级 | 字号 | 字重 | 用途 |
|------|------|------|------|
| H1 | `text-2xl` (24px) | `font-bold` (700) | 页面主标题 |
| H2 | `text-lg` (18px) | `font-bold` (700) | 区块标题 |
| H3 | `text-base` (16px) | `font-bold` (700) | 卡片标题 |
| Body | `text-sm` (14px) | `font-medium` (500) | 正文内容 |
| Caption | `text-xs` (12px) | `font-medium` (500) | 辅助说明、标签 |
| Small | `text-xs` (12px) | `font-semibold` (600) | 分组标题（大写追踪） |

---

## 间距系统

基于 Tailwind CSS 的 4px 网格：

| 级别 | 值 | 用途 |
|------|-----|------|
| xs | `1` (4px) | 图标与文字间距 |
| sm | `2` (8px) | 紧凑元素间距 |
| md | `3` (12px) | 按钮内边距、标签间距 |
| base | `4` (16px) | 卡片内边距 |
| lg | `5` (20px) | 区块间距 |
| xl | `6` (24px) | 大区块内边距 |
| 2xl | `7` (28px) | 卡片内容区上边距 |
| 3xl | `8` (32px) | 页面主区域内边距 |
| 4xl | `10` (40px) | 侧边栏内边距 |

---

## 圆角系统

| 元素 | 圆角 | Tailwind |
|------|------|----------|
| 卡片、面板 | 16px | `rounded-2xl` |
| 按钮、输入框 | 8px | `rounded-lg` |
| 标签（Badge） | 9999px | `rounded-full` |
| 头像 | 9999px | `rounded-full` |
| 小按钮 | 6px | `rounded-md` |

---

## 阴影系统

| 层级 | 样式 | 用途 |
|------|------|------|
| sm | `shadow-sm` | 卡片、按钮 |
| md | `shadow-md` | 下拉菜单 |
| lg | `shadow-lg` | Toast 提示 |
| xl | `shadow-xl` | 弹窗 |
| 2xl | `shadow-2xl` | Modal 弹窗 |

---

## 组件规范

### 1. 按钮（Button）

**变体：**

| 变体 | 样式 | 用途 |
|------|------|------|
| Primary | `bg-[#0d3b87] text-white hover:bg-[#0a306e] shadow-sm` | 主要操作 |
| Secondary | `border border-slate-300 bg-white text-slate-700 hover:bg-slate-50` | 次要操作 |
| Ghost | `text-slate-600 hover:bg-slate-100` | 文字链接式操作 |
| Danger | `bg-red-600 text-white hover:bg-red-700` | 危险操作 |

**尺寸：**
- 默认：`px-3.5 py-2 text-sm`
- 小：`!px-3 !py-1.5 text-sm`
- 大：`px-5 py-3 text-base`

**状态：**
- 禁用：`disabled:cursor-not-allowed disabled:opacity-45`

### 2. 徽章（Badge）

**颜色变体：**

| 色彩 | 样式 |
|------|------|
| blue | `bg-blue-50 text-blue-700 border-blue-200` |
| green | `bg-emerald-50 text-emerald-700 border-emerald-200` |
| amber | `bg-amber-50 text-amber-800 border-amber-200` |
| red | `bg-red-50 text-red-700 border-red-200` |
| slate | `bg-slate-50 text-slate-600 border-slate-200` |
| purple | `bg-violet-50 text-violet-700 border-violet-200` |

**基础样式：** `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium`

### 3. 输入框（Input）

**样式：**
```
w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
```

**聚焦状态：**
```
outline: 2px solid rgba(37, 99, 235, .22)
border-color: #2563eb
```

**验证状态：**
- 已填写：显示 `✓ 已填写`（`text-xs text-emerald-600`）
- 必填标记：`*` 前缀（`text-red-500`）

### 4. 选择器（Select）

**样式：**
```
w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm
```

### 5. 卡片（Card）

**基础样式：**
```
rounded-2xl border border-slate-200 bg-white p-7 shadow-sm
```

**高亮卡片：**
```
rounded-2xl border border-blue-200 bg-blue-50/30
```

**渐变卡片：**
```
rounded-2xl border border-[#b9d3ff] bg-gradient-to-br from-blue-50 to-white
```

### 6. 模态框（Modal）

**遮罩层：**
```
fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-5
```

**内容区：**
```
animate-enter w-full rounded-2xl bg-white shadow-2xl
```

**头部：**
```
flex items-center justify-between border-b border-slate-200 px-6 py-4
```

### 7. 表格（Table）

**表头：**
```
bg-slate-50 text-slate-500
```

**表头单元格：**
```
px-4 py-3 text-sm font-medium
```

**数据行：**
```
border-t border-slate-100 hover:bg-slate-50
```

**数据单元格：**
```
px-4 py-4 text-sm
```

### 8. 标签选择器（Chip）

**默认状态：**
```
rounded-full border border-slate-200 bg-white text-slate-600 
hover:border-blue-300 hover:bg-blue-50
```

**选中状态（蓝色）：**
```
border-[#0d3b87] bg-[#0d3b87] text-white
```

**选中状态（灰色）：**
```
border-slate-700 bg-slate-700 text-white
```

### 9. 开关（Toggle）

**容器：**
```
relative inline-flex h-6 w-11 items-center rounded-full transition
```

**开启：** `bg-[#0d3b87]`
**关闭：** `bg-slate-300`

**滑块：**
```
inline-block h-4 w-4 rounded-full bg-white shadow transition
```

**位置：** 开启 `translate-x-6`，关闭 `translate-x-1`

### 10. Toast 提示

**成功：** `border-emerald-200 bg-emerald-50 text-emerald-800`
**错误：** `border-red-200 bg-red-50 text-red-800`
**信息：** `border-blue-200 bg-blue-50 text-blue-800`

**位置：** `fixed right-6 top-5 z-[70]`
**动画：** `animate-enter rounded-xl border px-4 py-3 text-sm font-medium shadow-lg`

---

## 布局系统

### 页面布局

```
┌─────────────────────────────────────────────────────┐
│                    Header (74px)                     │
├──────────┬──────────────────────────────────────────┤
│          │                                          │
│  Sidebar │           Main Content                   │
│ (240px)  │         (max-w-[1480px])                  │
│          │                                          │
│          │    ┌─────────────┐ ┌─────────────┐       │
│          │    │   Section   │ │   Summary   │       │
│          │    │   (flex-1)  │ │  (312px)    │       │
│          │    └─────────────┘ └─────────────┘       │
│          │                                          │
└──────────┴──────────────────────────────────────────┘
```

### 工作台布局

- 左侧固定侧边栏：`w-60`（240px）
- 顶部导航栏：`h-[74px]`
- 主内容区：`max-w-[1480px] mx-auto`
- 配置向导：双栏布局 `grid-cols-[minmax(0,1fr)_312px]`
- Agent 步骤：三栏布局 `grid-cols-[280px_minmax(0,1fr)_330px]`

### 配置向导布局

```
┌─────────────────────────────────────────────────────┐
│              WizardHeader (Steps 1-4)               │
├────────────────────────────┬────────────────────────┤
│                            │                        │
│    Step Content Area       │    Summary Panel       │
│    (min-width: 0, 1fr)     │    (312px fixed)       │
│                            │                        │
│    ┌──────────────────┐    │    ┌──────────────┐    │
│    │  Section Card    │    │    │ Config Summary│    │
│    └──────────────────┘    │    └──────────────┘    │
│    ┌──────────────────┐    │    ┌──────────────┐    │
│    │  Section Card    │    │    │ Status Cards  │    │
│    └──────────────────┘    │    └──────────────┘    │
│                            │                        │
├────────────────────────────┴────────────────────────┤
│                 Footer Actions (fixed)              │
└─────────────────────────────────────────────────────┘
```

---

## 动画系统

### 进入动画

```css
.animate-enter {
  animation: enter .22s ease-out both;
}

@keyframes enter {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
```

**应用场景：**
- 页面区块加载
- 模态框弹出
- Toast 提示出现
- 下拉菜单展开

### 过渡效果

- 颜色过渡：`transition`（默认 150ms）
- 变换过渡：`transition`（Toggle 开关）
- 宽度过渡：`transition-all`（进度条）

---

## 图标系统

使用 Unicode 字符作为图标，保持轻量级：

| 图标 | Unicode | 用途 |
|------|---------|------|
| ⌁ | `⌁` | 商机中心 |
| ◈ | `◈` | 千里马招标网 |
| ▦ | `▦` | 配置方案、政府采购网 |
| ⌘ | `⌘` | 公共资源交易中心 |
| ◌ | `◌` | 企业官网 |
| ◍ | `◍` | 微信公众号 |
| ▱ | `▱` | 微信小程序 |
| ◫ | `◫` | 供应商门户 |
| ◔ | `◔` | 监测任务 |
| ○ | `○` | 默认菜单图标 |
| ⇪ | `⇪` | 上传文件 |
| ✓ | `✓` | 确认、通过 |
| ✕ | `✕` | 关闭、删除 |
| ⚠ | `⚠` | 警告 |
| i | - | 信息提示 |

---

## 状态指示

### 连接状态

| 状态 | 标签色彩 | 说明 |
|------|---------|------|
| 已连接 | green | 数据源正常 |
| 待授权 | amber | 需要用户授权 |
| 未配置 | slate | 尚未配置 |
| 配置异常 | red | 配置错误 |
| 暂停监测 | slate | 已暂停 |

### 资格状态

| 状态 | 标签色彩 | 说明 |
|------|---------|------|
| PASS | green | 资格通过 |
| FAIL | red | 资格失败 |
| MISSING_EVIDENCE | purple | 证据缺失 |
| MANUAL_REVIEW | amber | 需人工核验 |

### 商机层级

| 层级 | 标签色彩 | 说明 |
|------|---------|------|
| P0 | green | 建议立项 |
| P1 | amber | 待核验 |
| P2 | purple | 资格缺口 |
| P3 | slate | 自动过滤 |

---

## 间距与布局规范

### 卡片内部间距

```
┌─────────────────────────────┐
│ padding: 28px (p-7)         │
│ ┌─────────────────────────┐ │
│ │ Badge                   │ │
│ │ margin-top: 12px (mt-3) │ │
│ │ Title                   │ │
│ │ margin-top: 8px (mt-2)  │ │
│ │ Description             │ │
│ │ margin-top: 20px (mt-5) │ │
│ │ Content                 │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

### 区块间距

- 卡片之间：`space-y-5`（20px）
- 表单项之间：`gap-4`（16px）
- 按钮之间：`gap-3`（12px）
- 标签之间：`gap-2`（8px）

---

## 响应式规范

### 最小宽度

- 页面整体：`min-width: 1180px`
- 不支持移动端，专注桌面端体验

### 最大宽度

- 主内容区：`max-w-[1480px]`
- 模态框：`max-w-xl` / `max-w-2xl` / `max-w-4xl`

---

## 可访问性

### 焦点状态

```css
input:focus, select:focus, textarea:focus {
  outline: 2px solid rgba(37, 99, 235, .22);
  border-color: #2563eb !important;
}
```

### 禁用状态

- 按钮：`disabled:cursor-not-allowed disabled:opacity-45`
- 输入框：灰色背景 + 灰色文字

### 滚动条样式

```css
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
```

---

## 页面清单

### 已实现页面

1. **工作台（Workbench）** - 商机中心首页
2. **配置向导（Wizard）** - 四步配置流程
   - 步骤 1：业务定位
   - 步骤 2：公司信息与资质
   - 步骤 3：数据源配置
   - 步骤 4：Agent 与筛选规则
3. **资格预审（Qualification）** - 单项目资格研判
4. **配置完成（Success）** - 配置发布成功页

### 待实现页面（基于功能文档）

5. **公司人员管理** - 组织架构与销售人员管理
6. **商机列表** - 商机筛选、分配、跟进
7. **邮件发送** - 邮件模板配置与发送
