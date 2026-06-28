import type { AgentGraphNode } from './workbench-model'

export const agentGraphCanvas = {
  width: 960,
  height: 620,
} as const

export const agentGraphNodeFallbackSize = {
  width: 170,
  height: 64,
} as const

export const agentGraphNodeGutter = 8

export const agentGraphZoom = {
  min: 0.5,
  max: 2.2,
  step: 1.12,
} as const

export type AgentGraphNodeBox = {
  left: number
  right: number
  top: number
  bottom: number
  centerX: number
  centerY: number
}

export type AgentGraphTransform = {
  x: number
  y: number
  zoom: number
}

type AnchorSide = 'left' | 'right' | 'top' | 'bottom'

export function roundAgentGraphCoordinate(value: number) {
  return Math.round(value * 100) / 100
}

export function clampAgentGraphZoom(value: number) {
  return Math.min(agentGraphZoom.max, Math.max(agentGraphZoom.min, value))
}

export function zoomAgentGraphTransform(
  transform: AgentGraphTransform,
  nextZoomValue: number,
  origin: { x: number; y: number },
): AgentGraphTransform {
  const nextZoom = clampAgentGraphZoom(nextZoomValue)
  const canvasX = (origin.x - transform.x) / transform.zoom
  const canvasY = (origin.y - transform.y) / transform.zoom

  return {
    x: roundAgentGraphCoordinate(origin.x - canvasX * nextZoom),
    y: roundAgentGraphCoordinate(origin.y - canvasY * nextZoom),
    zoom: roundAgentGraphCoordinate(nextZoom),
  }
}

export function fitAgentGraphTransform(
  viewportWidth: number,
  viewportHeight: number,
  padding = 32,
): AgentGraphTransform {
  const availableWidth = Math.max(1, viewportWidth - padding * 2)
  const availableHeight = Math.max(1, viewportHeight - padding * 2)
  const zoom = clampAgentGraphZoom(Math.min(availableWidth / agentGraphCanvas.width, availableHeight / agentGraphCanvas.height))

  return {
    x: roundAgentGraphCoordinate((viewportWidth - agentGraphCanvas.width * zoom) / 2),
    y: roundAgentGraphCoordinate((viewportHeight - agentGraphCanvas.height * zoom) / 2),
    zoom: roundAgentGraphCoordinate(zoom),
  }
}

export function centerAgentGraphTransform(
  viewportWidth: number,
  viewportHeight: number,
): AgentGraphTransform {
  return {
    x: roundAgentGraphCoordinate(Math.max(0, (viewportWidth - agentGraphCanvas.width) / 2)),
    y: roundAgentGraphCoordinate(Math.max(0, (viewportHeight - agentGraphCanvas.height) / 2)),
    zoom: 1,
  }
}

export function fallbackAgentGraphNodeBox(node: Pick<AgentGraphNode, 'x' | 'y'>): AgentGraphNodeBox {
  return createAgentGraphNodeBox(node.x, node.y)
}

export function createAgentGraphNodeBox(
  centerX: number,
  centerY: number,
  width: number = agentGraphNodeFallbackSize.width,
  height: number = agentGraphNodeFallbackSize.height,
): AgentGraphNodeBox {
  const halfWidth = width / 2
  const halfHeight = height / 2

  return {
    left: roundAgentGraphCoordinate(centerX - halfWidth),
    right: roundAgentGraphCoordinate(centerX + halfWidth),
    top: roundAgentGraphCoordinate(centerY - halfHeight),
    bottom: roundAgentGraphCoordinate(centerY + halfHeight),
    centerX: roundAgentGraphCoordinate(centerX),
    centerY: roundAgentGraphCoordinate(centerY),
  }
}

export function inflateAgentGraphNodeBox(box: AgentGraphNodeBox, padding = agentGraphNodeGutter): AgentGraphNodeBox {
  return {
    left: roundAgentGraphCoordinate(box.left - padding),
    right: roundAgentGraphCoordinate(box.right + padding),
    top: roundAgentGraphCoordinate(box.top - padding),
    bottom: roundAgentGraphCoordinate(box.bottom + padding),
    centerX: box.centerX,
    centerY: box.centerY,
  }
}

export function doAgentGraphNodeBoxesOverlap(a: AgentGraphNodeBox, b: AgentGraphNodeBox) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

export function clampAgentGraphNodePosition(
  x: number,
  y: number,
  width: number = agentGraphNodeFallbackSize.width,
  height: number = agentGraphNodeFallbackSize.height,
  padding: number = agentGraphNodeGutter,
) {
  const halfWidth = width / 2
  const halfHeight = height / 2

  return {
    x: roundAgentGraphCoordinate(Math.min(agentGraphCanvas.width - halfWidth - padding, Math.max(halfWidth + padding, x))),
    y: roundAgentGraphCoordinate(Math.min(agentGraphCanvas.height - halfHeight - padding, Math.max(halfHeight + padding, y))),
  }
}

export function areAgentGraphNodeBoxesEqual(
  previous: Record<string, AgentGraphNodeBox>,
  next: Record<string, AgentGraphNodeBox>,
) {
  const previousKeys = Object.keys(previous)
  const nextKeys = Object.keys(next)

  if (previousKeys.length !== nextKeys.length) return false

  return nextKeys.every(key => {
    const a = previous[key]
    const b = next[key]

    return !!a && a.left === b.left && a.right === b.right && a.top === b.top && a.bottom === b.bottom && a.centerX === b.centerX && a.centerY === b.centerY
  })
}

function anchor(box: AgentGraphNodeBox, side: AnchorSide) {
  if (side === 'left') return { x: box.left, y: box.centerY }
  if (side === 'right') return { x: box.right, y: box.centerY }
  if (side === 'top') return { x: box.centerX, y: box.top }
  return { x: box.centerX, y: box.bottom }
}

export function buildAgentGraphEdgePath(
  fromNode: Pick<AgentGraphNode, 'lane' | 'x'>,
  toNode: Pick<AgentGraphNode, 'lane' | 'x'>,
  fromBox: AgentGraphNodeBox,
  toBox: AgentGraphNodeBox,
) {
  if (fromNode.lane === 'resource' && toNode.lane === 'lead') {
    const start = anchor(fromBox, 'right')
    const end = anchor(toBox, 'left')
    const busX = 310
    return `M ${start.x} ${start.y} H ${busX} V ${end.y} H ${end.x}`
  }

  if (fromNode.lane === 'lead' && (toNode.lane === 'collaborator' || toNode.lane === 'mcp')) {
    const start = anchor(fromBox, 'right')
    const end = anchor(toBox, 'left')
    const busX = 690
    return `M ${start.x} ${start.y} H ${busX} V ${end.y} H ${end.x}`
  }

  if (fromNode.lane === 'expert' && toNode.lane === 'lead') {
    const start = anchor(fromBox, 'top')
    const end = anchor(toBox, 'bottom')
    const busY = 424
    return `M ${start.x} ${start.y} V ${busY} H ${end.x} V ${end.y}`
  }

  const start = anchor(fromBox, fromNode.x < toNode.x ? 'right' : 'left')
  const end = anchor(toBox, fromNode.x < toNode.x ? 'left' : 'right')
  const busX = roundAgentGraphCoordinate((start.x + end.x) / 2)

  return `M ${start.x} ${start.y} H ${busX} V ${end.y} H ${end.x}`
}
