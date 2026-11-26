import { useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react'
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ControlButton,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  type Edge,
  type NodeMouseHandler,
  type EdgeMouseHandler,
  type ReactFlowInstance,
  type Connection,
} from '@xyflow/react'
import {
  palette,
  type ConceptMap,
  type ConceptNode,
  type ConceptConnection,
  type CanvasPosition,
} from '../domain/map'
import {
  ConceptNodeCard,
  type ConceptFlowNode,
} from './ConceptNodeCard'
import { CategoryBubbles } from './CategoryBubbles'

interface ConceptMapCanvasProps {
  map: ConceptMap
  onSelectNode: (nodeId: string) => void
  onSelectConnection: (connectionId: string) => void
  onClearSelection: () => void
  connecting: boolean
  placingNode: boolean
  onPlaceNode: (position: CanvasPosition) => void
  selectedNodeId: string | null
  onConnectNodes: (connection: Connection) => void
  onMoveNode: (nodeId: string, position: { x: number; y: number }) => void
}

const nodeTypes = { concept: ConceptNodeCard }
// React Flow needs a positive lower bound. Two percent is effectively
// unrestricted for a large study map while avoiding a zero-scale viewport.
const MIN_ZOOM = 0.02
const MAX_ZOOM = 1.8
const CONTROL_ZOOM_FACTOR = 1.2
const WHEEL_ZOOM_SENSITIVITY = 0.0018

interface EdgeHandles {
  sourceHandle: string
  targetHandle: string
}

interface PreviewPoint {
  x: number
  y: number
}

interface DragPreviewEdge {
  connection: ConceptConnection
  path: SVGPathElement
  source: PreviewPoint
  target: PreviewPoint
  sourceHandle: string
  targetHandle: string
  originalElement: SVGElement | null
  originalOpacity: string
}

interface DragPreview {
  nodeId: string
  startPosition: CanvasPosition
  zoom: number
  ghost: HTMLElement
  ghostLeft: number
  ghostTop: number
  originalNode: HTMLElement
  originalOpacity: string
  edges: DragPreviewEdge[]
}

function previewCurve(source: PreviewPoint, target: PreviewPoint, sourceHandle: string, targetHandle: string) {
  const directions: Record<string, PreviewPoint> = {
    top: { x: 0, y: -1 }, right: { x: 1, y: 0 },
    bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 },
  }
  const startDirection = directions[sourceHandle.split('-')[0]] ?? directions.right
  const endDirection = directions[targetHandle.split('-')[0]] ?? directions.left
  const distance = Math.max(28, Math.hypot(target.x - source.x, target.y - source.y) * 0.4)
  const bend = Math.min(18, distance * 0.22)
  return `M ${source.x} ${source.y} C ${source.x + startDirection.x * distance + bend} ${source.y + startDirection.y * distance}, ${target.x + endDirection.x * distance + bend} ${target.y + endDirection.y * distance}, ${target.x} ${target.y}`
}

function getFacingHandles(
  source: ConceptNode,
  target: ConceptNode,
): EdgeHandles {
  const horizontalDistance = target.position.x - source.position.x
  const verticalDistance = target.position.y - source.position.y

  if (Math.abs(horizontalDistance) >= Math.abs(verticalDistance)) {
    if (horizontalDistance >= 0) {
      return verticalDistance >= 0
        ? { sourceHandle: 'right-bottom', targetHandle: 'left-top' }
        : { sourceHandle: 'right-top', targetHandle: 'left-bottom' }
    }

    return verticalDistance >= 0
      ? { sourceHandle: 'left-bottom', targetHandle: 'right-top' }
      : { sourceHandle: 'left-top', targetHandle: 'right-bottom' }
  }

  if (verticalDistance >= 0) {
    return horizontalDistance >= 0
      ? { sourceHandle: 'bottom-right', targetHandle: 'top-left' }
      : { sourceHandle: 'bottom-left', targetHandle: 'top-right' }
  }

  return horizontalDistance >= 0
    ? { sourceHandle: 'top-right', targetHandle: 'bottom-left' }
    : { sourceHandle: 'top-left', targetHandle: 'bottom-right' }
}

export function ConceptMapCanvas({
  map,
  onSelectNode,
  onSelectConnection,
  onClearSelection,
  connecting,
  placingNode,
  onPlaceNode,
  selectedNodeId,
  onConnectNodes,
  onMoveNode,
}: ConceptMapCanvasProps) {
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance<
    ConceptFlowNode,
    Edge
  > | null>(null)
  const [isMiniMapVisible, setIsMiniMapVisible] = useState(true)
  const [interactionMode, setInteractionMode] = useState<'explore' | 'move'>('explore')
  const canvasRef = useRef<HTMLDivElement>(null)
  const placementGhostRef = useRef<HTMLDivElement>(null)
  const dragPreviewLayerRef = useRef<HTMLDivElement>(null)
  const dragPreviewRef = useRef<DragPreview | null>(null)
  const highlightedHandlesRef = useRef<HTMLElement[]>([])
  const [labelFontSize, setLabelFontSize] = useState(12)

  const clearHighlightedHandles = () => {
    highlightedHandlesRef.current.forEach((handle) =>
      handle.classList.remove('concept-node__handle--edge-hovered'),
    )
    highlightedHandlesRef.current = []
  }

  const highlightConnectionEndpoints = (edgeId: string) => {
    clearHighlightedHandles()
    const connection = map.connections.find((item) => item.id === edgeId)
    if (!connection) return
    const source = map.nodes.find((node) => node.id === connection.sourceNodeId)
    const target = map.nodes.find((node) => node.id === connection.targetNodeId)
    if (!source || !target) return
    const fallback = getFacingHandles(source, target)
    const endpoints = [
      { nodeId: source.id, handleId: connection.sourceHandle ?? fallback.sourceHandle },
      { nodeId: target.id, handleId: connection.targetHandle ?? fallback.targetHandle },
    ]
    const handles = canvasRef.current?.querySelectorAll<HTMLElement>('.concept-node__handle')
    handles?.forEach((handle) => {
      if (endpoints.some(({ nodeId, handleId }) =>
        handle.dataset.nodeid === nodeId && handle.dataset.handleid === handleId
      )) {
        handle.classList.add('concept-node__handle--edge-hovered')
        highlightedHandlesRef.current.push(handle)
      }
    })
  }

  const handleMove = (_: unknown, viewport: { zoom: number }) => {
    canvasRef.current?.style.setProperty('--canvas-zoom', String(viewport.zoom))
    const fillOpacity = Math.max(0, Math.min(1, (0.8 - viewport.zoom) / 0.45))
    canvasRef.current?.style.setProperty('--category-fill-opacity', String(fillOpacity))
    const labelOpacity = Math.max(0, Math.min(1, (viewport.zoom - 0.5) / 0.2))
    canvasRef.current?.style.setProperty('--relationship-label-opacity', String(labelOpacity))
    canvasRef.current?.style.setProperty(
      '--relationship-label-pointer-events',
      labelOpacity > 0 ? 'all' : 'none',
    )

    const fontSize = Math.round(
      viewport.zoom < 1 ? 12 + (1 - viewport.zoom) * 5 : 12,
    )
    setLabelFontSize((previous) => previous === fontSize ? previous : fontSize)
  }

  const nodes = useMemo<ConceptFlowNode[]>(
    () =>
      map.nodes.map((node) => ({
        id: node.id,
        type: 'concept',
        position: node.position,
        data: {
          title: node.title,
          description: node.description,
          color: node.color,
          connecting,
        },
        draggable: interactionMode === 'move' && !connecting && !placingNode && node.id === selectedNodeId,
        ariaLabel: `Concept: ${node.title}`,
      })),
    [connecting, interactionMode, map.nodes, placingNode, selectedNodeId],
  )

  const clearDragPreview = () => {
    const preview = dragPreviewRef.current
    if (!preview) return
    preview.originalNode.style.opacity = preview.originalOpacity
    preview.ghost.remove()
    preview.edges.forEach(({ path, originalElement, originalOpacity }) => {
      path.removeAttribute('d')
      path.style.opacity = '0'
      if (originalElement) originalElement.style.opacity = originalOpacity
    })
    dragPreviewRef.current = null
  }

  const updateDragPreview = (position: CanvasPosition) => {
    const preview = dragPreviewRef.current
    if (!preview) return
    const offset = {
      x: (position.x - preview.startPosition.x) * preview.zoom,
      y: (position.y - preview.startPosition.y) * preview.zoom,
    }
    preview.ghost.style.left = `${preview.ghostLeft + offset.x}px`
    preview.ghost.style.top = `${preview.ghostTop + offset.y}px`
    preview.edges.forEach((edge) => {
      const source = edge.connection.sourceNodeId === preview.nodeId
        ? { x: edge.source.x + offset.x, y: edge.source.y + offset.y }
        : edge.source
      const target = edge.connection.targetNodeId === preview.nodeId
        ? { x: edge.target.x + offset.x, y: edge.target.y + offset.y }
        : edge.target
      edge.path.setAttribute('d', previewCurve(source, target, edge.sourceHandle, edge.targetHandle))
    })
  }

  const startDragPreview = (nodeId: string, position: CanvasPosition) => {
    clearDragPreview()
    const canvas = canvasRef.current
    const layer = dragPreviewLayerRef.current
    if (!canvas || !layer || !flowInstance) return
    const originalNode = [...canvas.querySelectorAll<HTMLElement>('.react-flow__node')]
      .find((element) => element.dataset.id === nodeId)
    const card = originalNode?.querySelector<HTMLElement>('.concept-node')
    if (!originalNode || !card) return

    const zoom = flowInstance.getViewport().zoom
    const canvasBounds = canvas.getBoundingClientRect()
    const nodeBounds = originalNode.getBoundingClientRect()
    const ghost = card.cloneNode(true) as HTMLElement
    ghost.querySelectorAll('.concept-node__handle').forEach((handle) => handle.remove())
    ghost.classList.remove('concept-node--selected')
    ghost.classList.add('drag-preview-node')
    ghost.setAttribute('aria-hidden', 'true')
    ghost.style.width = `${nodeBounds.width / zoom}px`
    const ghostLeft = nodeBounds.left - canvasBounds.left
    const ghostTop = nodeBounds.top - canvasBounds.top
    ghost.style.left = `${ghostLeft}px`
    ghost.style.top = `${ghostTop}px`
    ghost.style.transform = `scale(${zoom})`
    layer.appendChild(ghost)

    const handles = [...canvas.querySelectorAll<HTMLElement>('.react-flow__node .concept-node__handle')]
    const pointFor = (id: string, handleId: string): PreviewPoint | null => {
      const handle = handles.find((item) => item.dataset.nodeid === id && item.dataset.handleid === handleId)
      if (!handle) return null
      const bounds = handle.getBoundingClientRect()
      return {
        x: bounds.left + bounds.width / 2 - canvasBounds.left,
        y: bounds.top + bounds.height / 2 - canvasBounds.top,
      }
    }
    const edges = map.connections.flatMap((connection): DragPreviewEdge[] => {
      if (connection.sourceNodeId !== nodeId && connection.targetNodeId !== nodeId) return []
      const source = map.nodes.find((item) => item.id === connection.sourceNodeId)
      const target = map.nodes.find((item) => item.id === connection.targetNodeId)
      if (!source || !target) return []
      const fallback = getFacingHandles(source, target)
      const sourceHandle = connection.sourceHandle ?? fallback.sourceHandle
      const targetHandle = connection.targetHandle ?? fallback.targetHandle
      const sourcePoint = pointFor(source.id, sourceHandle)
      const targetPoint = pointFor(target.id, targetHandle)
      const path = [...layer.querySelectorAll<SVGPathElement>('[data-preview-connection]')]
        .find((element) => element.dataset.previewConnection === connection.id)
      if (!sourcePoint || !targetPoint || !path) return []
      const originalElement = [...canvas.querySelectorAll<SVGElement>('.react-flow__edge')]
        .find((element) => element.dataset.id === connection.id) ?? null
      const originalOpacity = originalElement?.style.opacity ?? ''
      if (originalElement) originalElement.style.opacity = '0.15'
      path.style.opacity = '1'
      return [{ connection, path, source: sourcePoint, target: targetPoint, sourceHandle, targetHandle, originalElement, originalOpacity }]
    })
    const originalOpacity = originalNode.style.opacity
    originalNode.style.opacity = '0.2'
    dragPreviewRef.current = {
      nodeId, startPosition: position, zoom, ghost, ghostLeft, ghostTop,
      originalNode, originalOpacity, edges,
    }
    updateDragPreview(position)
  }

  const edges = useMemo<Edge[]>(
    () =>
      map.connections.map((connection) => {
        const colors = palette[connection.color]
        const sourceNode = map.nodes.find(
          (node) => node.id === connection.sourceNodeId,
        )
        const targetNode = map.nodes.find(
          (node) => node.id === connection.targetNodeId,
        )
        const handles =
          sourceNode && targetNode
            ? getFacingHandles(sourceNode, targetNode)
            : undefined

        return {
          id: connection.id,
          source: connection.sourceNodeId,
          target: connection.targetNodeId,
          sourceHandle: connection.sourceHandle ?? handles?.sourceHandle,
          targetHandle: connection.targetHandle ?? handles?.targetHandle,
          type: 'default',
          pathOptions: { curvature: 0.32 },
          label: connection.label || undefined,
          ariaLabel: `Relationship from ${sourceNode?.title} to ${targetNode?.title}${
            connection.label ? `: ${connection.label}` : ''
          }`,
          focusable: true,
          markerEnd: connection.directed
            ? {
                type: MarkerType.ArrowClosed,
                color: colors.border,
                width: 20,
                height: 20,
              }
            : undefined,
          markerStart: connection.bidirectional
            ? {
                type: MarkerType.ArrowClosed,
                color: colors.border,
                width: 20,
                height: 20,
              }
            : undefined,
          style: { stroke: colors.border, strokeWidth: 2 },
          labelStyle: {
            fill: colors.ink,
            fontSize: labelFontSize,
            fontWeight: 700,
          },
          labelBgStyle: { fill: '#ffffff', fillOpacity: 0.92 },
          labelBgPadding: [6, 4] as [number, number],
          labelBgBorderRadius: 5,
        }
      }),
    [labelFontSize, map.connections, map.nodes],
  )

  const handleNodeClick: NodeMouseHandler<ConceptFlowNode> = (_, node) => {
    onSelectNode(node.id)
  }

  const handleEdgeClick: EdgeMouseHandler = (_, edge) => {
    onSelectConnection(edge.id)
  }

  const handleWheelZoom = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!flowInstance) return

    const target = event.target as HTMLElement
    if (
      target.closest(
        '.react-flow__controls, .react-flow__minimap, .minimap-toggle',
      )
    ) {
      return
    }

    event.preventDefault()
    const bounds = event.currentTarget.getBoundingClientRect()
    const pointer = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    }
    const viewport = flowInstance.getViewport()
    const pixelDelta = event.deltaY * (
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1
    )
    const limitedDelta = Math.max(-120, Math.min(120, pixelDelta))
    const nextZoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        viewport.zoom * Math.exp(-limitedDelta * WHEEL_ZOOM_SENSITIVITY),
      ),
    )
    const flowPoint = {
      x: (pointer.x - viewport.x) / viewport.zoom,
      y: (pointer.y - viewport.y) / viewport.zoom,
    }

    void flowInstance.setViewport({
      x: pointer.x - flowPoint.x * nextZoom,
      y: pointer.y - flowPoint.y * nextZoom,
      zoom: nextZoom,
    })
  }

  const movePlacementGhost = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!placingNode || !placementGhostRef.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    placementGhostRef.current.style.left = `${event.clientX - bounds.left}px`
    placementGhostRef.current.style.top = `${event.clientY - bounds.top}px`
    placementGhostRef.current.style.opacity = '1'
  }

  const placeNodeAtPointer = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!placingNode || !flowInstance) return
    if ((event.target as HTMLElement).closest('.react-flow__controls, .react-flow__minimap, .minimap-toggle, .interaction-mode-switch')) return
    event.stopPropagation()
    onPlaceNode(flowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY }))
  }

  return (
    <div
      className={`map-canvas${connecting ? ' map-canvas--connecting' : ''}${placingNode ? ' map-canvas--placing' : ''}${interactionMode === 'move' ? ' map-canvas--move' : ''}`}
      ref={canvasRef}
      onWheelCapture={handleWheelZoom}
      onMouseMove={movePlacementGhost}
      onMouseLeave={() => { if (placementGhostRef.current) placementGhostRef.current.style.opacity = '0' }}
      onClickCapture={placeNodeAtPointer}
    >
      {placingNode ? <div className="placement-ghost" ref={placementGhostRef} aria-hidden="true"><span>Concept</span><strong>New concept</strong></div> : null}
      <div className="drag-preview-layer" ref={dragPreviewLayerRef} aria-hidden="true">
        <svg>
          <defs>
            {Object.entries(palette).map(([name, colors]) => (
              <marker key={name} id={`drag-preview-arrow-${name}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse" markerUnits="strokeWidth">
                <path d="M 0 0 L 8 4 L 0 8 Z" fill={colors.border} />
              </marker>
            ))}
          </defs>
          {map.connections.map((connection) => (
            <path
              key={connection.id}
              data-preview-connection={connection.id}
              fill="none"
              stroke={palette[connection.color].border}
              strokeWidth="2"
              markerEnd={connection.directed ? `url(#drag-preview-arrow-${connection.color})` : undefined}
              markerStart={connection.bidirectional ? `url(#drag-preview-arrow-${connection.color})` : undefined}
            />
          ))}
        </svg>
      </div>
      <ReactFlow<ConceptFlowNode, Edge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={interactionMode === 'move' && !connecting && !placingNode}
        nodesConnectable={connecting}
        connectionMode={ConnectionMode.Loose}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomOnScroll={false}
        onInit={(instance) => {
          setFlowInstance(instance)
          canvasRef.current?.style.setProperty('--canvas-zoom', String(instance.getViewport().zoom))
        }}
        onNodeClick={handleNodeClick}
        onEdgeClick={handleEdgeClick}
        onEdgeMouseEnter={(_, edge) => highlightConnectionEndpoints(edge.id)}
        onEdgeMouseLeave={clearHighlightedHandles}
        onPaneClick={onClearSelection}
        onConnect={(connection) => onConnectNodes(connection)}
        onNodeDragStart={(_, node) => startDragPreview(node.id, node.position)}
        onNodeDrag={(_, node) => updateDragPreview(node.position)}
        onNodeDragStop={(_, node) => {
          clearDragPreview()
          onMoveNode(node.id, node.position)
        }}
        onMove={handleMove}
        aria-label="Mathematical concept map"
        colorMode="light"
      >
        <Panel position="top-right" className="interaction-mode-switch">
          <div role="group" aria-label="Canvas interaction mode">
            <button
              type="button"
              title="Explore: select, pan, and zoom"
              aria-label="Explore mode"
              aria-pressed={interactionMode === 'explore'}
              disabled={connecting || placingNode}
              onClick={() => setInteractionMode('explore')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v16l4.2-4.2 3.1 6 2.1-1.1-3.1-6H17L5 3Z" /></svg>
              <span>Explore</span>
            </button>
            <button
              type="button"
              title="Move: drag the selected concept"
              aria-label="Move mode"
              aria-pressed={interactionMode === 'move'}
              disabled={connecting || placingNode}
              onClick={() => setInteractionMode('move')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 9 5h2v5H6V8L3 11l3 3v-2h5v5H9l3 3 3-3h-2v-5h5v2l3-3-3-3v2h-5V5h2l-3-3Z" /></svg>
              <span>Move</span>
            </button>
          </div>
        </Panel>
        <CategoryBubbles
          categories={map.categories}
          nodes={map.nodes}
          connections={map.connections}
        />
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.3} />
        <Controls
          showZoom={false}
          showInteractive={false}
          position="bottom-left"
        >
          <ControlButton
            onClick={() =>
              void flowInstance?.zoomTo(
                Math.min(
                  MAX_ZOOM,
                  flowInstance.getViewport().zoom * CONTROL_ZOOM_FACTOR,
                ),
                { duration: 220 },
              )
            }
            title="Zoom in"
            aria-label="Zoom in"
          >
            <span aria-hidden="true">+</span>
          </ControlButton>
          <ControlButton
            onClick={() =>
              void flowInstance?.zoomTo(
                Math.max(
                  MIN_ZOOM,
                  flowInstance.getViewport().zoom / CONTROL_ZOOM_FACTOR,
                ),
                { duration: 220 },
              )
            }
            title="Zoom out"
            aria-label="Zoom out"
          >
            <span aria-hidden="true">−</span>
          </ControlButton>
        </Controls>
        {isMiniMapVisible ? (
          <MiniMap
            id="concept-map-minimap"
            pannable
            zoomable
            position="bottom-right"
            nodeColor={(node) =>
              palette[(node.data?.color as keyof typeof palette) ?? 'slate']
                .surface
            }
            nodeStrokeColor={(node) =>
              palette[(node.data?.color as keyof typeof palette) ?? 'slate']
                .border
            }
            maskColor="rgba(241, 245, 249, 0.72)"
          />
        ) : null}
        <Panel
          position="bottom-right"
          className={`minimap-toggle ${
            isMiniMapVisible ? 'minimap-toggle--open' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setIsMiniMapVisible((visible) => !visible)}
            aria-expanded={isMiniMapVisible}
            aria-controls="concept-map-minimap"
          >
            <span aria-hidden="true">{isMiniMapVisible ? '−' : '+'}</span>{' '}
            Overview
          </button>
        </Panel>
      </ReactFlow>
    </div>
  )
}

