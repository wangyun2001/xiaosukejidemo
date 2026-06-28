import { describe, expect, it } from 'vitest'
import {
  agentGraphNodeGutter,
  agentGraphZoom,
  buildAgentGraphEdgePath,
  centerAgentGraphTransform,
  createAgentGraphNodeBox,
  clampAgentGraphZoom,
  doAgentGraphNodeBoxesOverlap,
  fallbackAgentGraphNodeBox,
  fitAgentGraphTransform,
  inflateAgentGraphNodeBox,
  zoomAgentGraphTransform,
  type AgentGraphNodeBox,
} from './agent-graph-layout'
import {
  applyOpportunityFilters,
  buildLeadImportSummary,
  buildAgentArchitecture,
  buildAgentDraft,
  buildAgentStats,
  buildAgentTeam,
  buildDefaultEmailDraft,
  buildOpportunityStats,
  createDemoAgentExperts,
  createDemoAgentMcpServers,
  createDemoAgentResources,
  createDemoAgents,
  createDemoAgentSquads,
  demoEmailTemplates,
  demoOpportunities,
  demoTeamMembers,
  reassignMemberOpportunities,
  splitLeadImportLinks,
  validateAgentDraft,
  validateTeamMemberDraft,
} from './workbench-model'

describe('validateTeamMemberDraft', () => {
  it('flags invalid phone and email formats', () => {
    const result = validateTeamMemberDraft({
      name: '测试人员',
      departmentId: 'sales',
      department: '销售部',
      position: '销售经理',
      role: '销售人员',
      phone: '12345',
      email: 'invalid-email',
      regions: ['华东'],
      industries: ['汽车'],
      emailEnabled: true,
      status: '在职',
    })

    expect(result.phone).toContain('手机号')
    expect(result.email).toContain('邮箱')
  })
})

describe('buildAgentGraphEdgePath', () => {
  const box = (left: number, right: number, top: number, bottom: number): AgentGraphNodeBox => ({
    left,
    right,
    top,
    bottom,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  })

  it('anchors resource input paths to the measured node edges', () => {
    const path = buildAgentGraphEdgePath(
      { lane: 'resource', x: 145 },
      { lane: 'lead', x: 460 },
      box(40, 236.5, 92, 168),
      box(372.25, 548.75, 218, 302),
    )

    expect(path).toBe('M 236.5 130 H 310 V 260 H 372.25')
  })

  it('anchors expert consultation paths to measured vertical edges', () => {
    const path = buildAgentGraphEdgePath(
      { lane: 'expert', x: 430 },
      { lane: 'lead', x: 460 },
      box(338, 524, 430.5, 512.5),
      box(374, 546, 219, 303),
    )

    expect(path).toBe('M 431 430.5 V 424 H 460 V 303')
  })
})

describe('agent graph node spacing', () => {
  it('keeps a guard edge around node boxes', () => {
    const left = createAgentGraphNodeBox(100, 100, 170, 64)
    const right = createAgentGraphNodeBox(270, 100, 170, 64)

    expect(doAgentGraphNodeBoxesOverlap(left, right)).toBe(false)
    expect(doAgentGraphNodeBoxesOverlap(left, inflateAgentGraphNodeBox(right, agentGraphNodeGutter))).toBe(true)
  })

  it('builds the default architecture without guarded node overlap', () => {
    const agents = createDemoAgents()
    const architecture = buildAgentArchitecture(
      agents[0],
      agents,
      createDemoAgentResources(),
      createDemoAgentMcpServers(),
      createDemoAgentExperts(),
      createDemoAgentSquads(),
    )

    architecture.nodes.forEach((node, index) => {
      architecture.nodes.slice(index + 1).forEach(otherNode => {
        expect(
          doAgentGraphNodeBoxesOverlap(
            fallbackAgentGraphNodeBox(node),
            inflateAgentGraphNodeBox(fallbackAgentGraphNodeBox(otherNode), agentGraphNodeGutter),
          ),
          `${node.id} should not overlap ${otherNode.id}`,
        ).toBe(false)
      })
    })
  })
})

describe('agent graph canvas transform', () => {
  it('clamps zoom to the supported range', () => {
    expect(clampAgentGraphZoom(0.1)).toBe(agentGraphZoom.min)
    expect(clampAgentGraphZoom(10)).toBe(agentGraphZoom.max)
    expect(clampAgentGraphZoom(1.25)).toBe(1.25)
  })

  it('keeps the same canvas point under the zoom origin', () => {
    const before = { x: 40, y: 20, zoom: 1 }
    const origin = { x: 280, y: 180 }
    const canvasX = (origin.x - before.x) / before.zoom
    const canvasY = (origin.y - before.y) / before.zoom
    const after = zoomAgentGraphTransform(before, 1.6, origin)

    expect(origin.x - canvasX * after.zoom).toBe(after.x)
    expect(origin.y - canvasY * after.zoom).toBe(after.y)
  })

  it('fits the graph inside the viewport without distorting aspect ratio', () => {
    const transform = fitAgentGraphTransform(1200, 720, 32)

    expect(transform.zoom).toBeGreaterThanOrEqual(agentGraphZoom.min)
    expect(transform.zoom).toBeLessThanOrEqual(agentGraphZoom.max)
    expect(transform.x).toBeGreaterThanOrEqual(0)
    expect(transform.y).toBeGreaterThanOrEqual(0)
  })

  it('centers the 1:1 graph when the viewport has spare space', () => {
    const transform = centerAgentGraphTransform(1600, 720)

    expect(transform.zoom).toBe(1)
    expect(transform.x).toBe(320)
    expect(transform.y).toBe(50)
  })
})

describe('applyOpportunityFilters', () => {
  it('filters by search text, grade and email status together', () => {
    const result = applyOpportunityFilters(demoOpportunities, {
      search: '远程诊断',
      grades: ['A'],
      statuses: [],
      emailStatuses: ['未发送'],
      source: '全部',
      location: '全部',
      industry: '全部',
      assigned: '全部',
      ownerId: 'all',
      datePreset: 'all',
      fitScoreMin: 0,
      fitScoreMax: 100,
    })

    expect(result).toHaveLength(1)
    expect(result[0].name).toContain('远程诊断')
    expect(result[0].grade).toBe('A')
    expect(result[0].emailStatus).toBe('未发送')
  })
})

describe('buildOpportunityStats', () => {
  it('computes headline counts from the current opportunity list', () => {
    const stats = buildOpportunityStats(demoOpportunities)

    expect(stats.total).toBe(demoOpportunities.length)
    expect(stats.byGrade.A).toBe(demoOpportunities.filter(o => o.grade === 'A').length)
    expect(stats.byGrade.B).toBe(demoOpportunities.filter(o => o.grade === 'B').length)
    expect(stats.byGrade.C).toBe(demoOpportunities.filter(o => o.grade === 'C').length)
    expect(stats.pendingFollowUp).toBeGreaterThan(0)
  })
})

describe('lead import helpers', () => {
  it('parses and de-duplicates http links from mixed separators', () => {
    const result = splitLeadImportLinks('https://a.example.com/1, https://b.example.com/2\nhttps://a.example.com/1 invalid-link')

    expect(result).toEqual([
      'https://a.example.com/1',
      'https://b.example.com/2',
    ])
  })

  it('builds import counts for batch, single and csv-based lead ingestion', () => {
    const summary = buildLeadImportSummary({
      batchFileNames: ['新能源主机厂_12条线索.csv', '招标公告汇总.zip'],
      batchLinksText: 'https://a.example.com/1\nhttps://b.example.com/2\nhttps://a.example.com/1',
      singleLink: 'https://single.example.com/notice',
      singleFileName: '单条项目公告.pdf',
      csvFileNames: ['华东项目_18条线索.csv'],
      csvUrl: 'https://example.com/export/leads.csv',
      linkFileNames: ['门户链接清单.txt'],
    })

    expect(summary.batchClues).toBe(44)
    expect(summary.singleClues).toBe(1)
    expect(summary.csvClues).toBe(54)
    expect(summary.totalClues).toBe(99)
    expect(summary.estimatedRelevant).toBe(17)
    expect(summary.estimatedKey).toBe(7)
    expect(summary.estimatedBranches).toBe(3)
    expect(summary.sourceBreakdown.map(item => item.id)).toEqual([
      'batch-files',
      'batch-links',
      'single-clue',
      'csv-files',
      'csv-url',
      'link-files',
    ])
  })
})

describe('buildDefaultEmailDraft', () => {
  it('renders a draft with template variables replaced by opportunity data', () => {
    const draft = buildDefaultEmailDraft({
      opportunity: demoOpportunities[0],
      template: demoEmailTemplates[0],
      sender: demoTeamMembers[0],
      companyName: '智行汽车诊断科技有限公司',
      companyCapability: '智能诊断、远程诊修、汽车售后数字化平台',
    })

    expect(draft.subject).toContain(demoOpportunities[0].name)
    expect(draft.body).toContain('投标契合度')
    expect(draft.body).toContain('智行汽车诊断科技有限公司')
    expect(draft.body).toContain(demoTeamMembers[0].name)
  })
})

describe('reassignMemberOpportunities', () => {
  it('moves open opportunities from a deleted owner to the replacement owner', () => {
    const fromMember = demoTeamMembers[0]
    const toMember = demoTeamMembers[1]

    const reassigned = reassignMemberOpportunities(demoOpportunities, fromMember.id, toMember.id)

    expect(
      reassigned.filter(
        item =>
          item.assignedTo === toMember.id &&
          item.status !== '已关闭' &&
          item.previousOwnerId === fromMember.id,
      ).length,
    ).toBeGreaterThan(0)
  })
})

describe('validateAgentDraft', () => {
  it('requires core fields and forbids adding the current agent as its own collaborator', () => {
    const draft = buildAgentDraft({
      name: '',
      objective: '',
      modelId: '',
      workflowId: '',
      collaboratorIds: ['lead-orchestrator'],
    })

    const result = validateAgentDraft(draft, 'lead-orchestrator')

    expect(result.name).toContain('名称')
    expect(result.objective).toContain('目标')
    expect(result.modelId).toContain('模型')
    expect(result.workflowId).toContain('工作流')
    expect(result.collaboratorIds).toContain('自身')
  })
})

describe('buildAgentStats', () => {
  it('summarizes running, draft and orchestrated agent counts', () => {
    const stats = buildAgentStats(createDemoAgents())

    expect(stats.total).toBe(5)
    expect(stats.running).toBe(3)
    expect(stats.draft).toBe(1)
    expect(stats.pending).toBe(1)
    expect(stats.enabled).toBe(3)
    expect(stats.orchestrated).toBe(3)
    expect(stats.uniqueMcpCount).toBe(6)
  })
})

describe('buildAgentTeam', () => {
  it('returns the lead agent, collaborator agents and selected expert squad', () => {
    const agents = createDemoAgents()
    const experts = createDemoAgentExperts()
    const squads = createDemoAgentSquads()

    const team = buildAgentTeam(agents[0], agents, experts, squads)

    expect(team.lead.id).toBe('lead-orchestrator')
    expect(team.collaborators).toHaveLength(3)
    expect(team.squad?.style).toBe('智能体专家团')
    expect(team.experts.length).toBeGreaterThan(3)
  })
})

describe('buildAgentArchitecture', () => {
  it('builds a graph that connects resources, lead agent, collaborators, MCPs and experts', () => {
    const agents = createDemoAgents()
    const graph = buildAgentArchitecture(
      agents[0],
      agents,
      createDemoAgentResources(),
      createDemoAgentMcpServers(),
      createDemoAgentExperts(),
      createDemoAgentSquads(),
    )

    expect(graph.nodes.some(node => node.lane === 'lead' && node.id === 'lead-orchestrator')).toBe(true)
    expect(graph.nodes.filter(node => node.lane === 'resource')).toHaveLength(4)
    expect(graph.nodes.filter(node => node.lane === 'collaborator')).toHaveLength(3)
    expect(graph.nodes.filter(node => node.lane === 'mcp')).toHaveLength(4)
    expect(graph.nodes.filter(node => node.lane === 'expert').length).toBeGreaterThan(3)
    expect(graph.edges.some(edge => edge.from === 'lead-orchestrator' && edge.to === 'qualification-specialist')).toBe(true)

    const lead = graph.nodes.find(node => node.id === 'lead-orchestrator')!
    expect(graph.nodes.filter(node => node.lane === 'resource').every(node => node.x < lead.x)).toBe(true)
    expect(graph.nodes.filter(node => node.lane === 'collaborator' || node.lane === 'mcp').every(node => node.x > lead.x)).toBe(true)
    expect(graph.nodes.filter(node => node.lane === 'expert').every(node => node.y > lead.y)).toBe(true)
    expect(graph.edges.some(edge => edge.label === '会诊' && edge.to === 'lead-orchestrator')).toBe(true)
  })
})
