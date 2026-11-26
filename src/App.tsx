import { useMemo, useState, type FormEvent } from 'react'
import type { Connection } from '@xyflow/react'
import { ConceptMapCanvas } from './components/ConceptMapCanvas'
import { sampleMap } from './data/sampleMap'
import {
  palette,
  type ConceptConnection,
  type ConceptExample,
  type ConceptMap,
  type ConceptNode,
  type CanvasPosition,
  type PaletteColor,
} from './domain/map'

type Selection =
  | { kind: 'node'; id: string }
  | { kind: 'connection'; id: string }
  | null

interface ConnectionSummary {
  connection: ConceptConnection
  otherNodeTitle: string
  direction: 'outgoing' | 'incoming' | 'related'
}

interface ConnectionListProps {
  heading: string
  items: ConnectionSummary[]
  onSelect: (connectionId: string) => void
}

function ConnectionList({ heading, items, onSelect }: ConnectionListProps) {
  if (items.length === 0) return null

  return (
    <div className="connection-group">
      <h4>{heading}</h4>
      <ul>
        {items.map(({ connection, otherNodeTitle, direction }) => (
          <li key={connection.id}>
            <button
              className="connection-link"
              type="button"
              onClick={() => onSelect(connection.id)}
            >
              <span className="connection-link__route">
                {direction === 'outgoing'
                  ? `→ ${otherNodeTitle}`
                  : direction === 'incoming'
                    ? `← ${otherNodeTitle}`
                    : `↔ ${otherNodeTitle}`}
              </span>
              <span className="connection-link__label">
                {connection.label || 'Unlabelled relationship'}
              </span>
              <span className="connection-link__description">
                {connection.description}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function copyMap(map: ConceptMap): ConceptMap {
  return {
    ...map,
    categories: map.categories.map((category) => ({ ...category })),
    nodes: map.nodes.map((node) => ({
      ...node,
      position: { ...node.position },
      examples: node.examples.map((example) => ({ ...example })),
    })),
    connections: map.connections.map((connection) => ({ ...connection })),
    viewport: map.viewport ? { ...map.viewport } : undefined,
  }
}

function newExample(): ConceptExample {
  return {
    id: `example-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    prompt: '',
    solution: '',
  }
}

function App() {
  const [map, setMap] = useState<ConceptMap>(() => copyMap(sampleMap))
  const [selection, setSelection] = useState<Selection>(null)
  const [isDetailsCollapsed, setIsDetailsCollapsed] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isPlacingNode, setIsPlacingNode] = useState(false)
  const [newNodeId, setNewNodeId] = useState<string | null>(null)
  const [newConnectionId, setNewConnectionId] = useState<string | null>(null)
  const [editingConnectionId, setEditingConnectionId] = useState<string | null>(null)
  const [confirmDeleteConnectionId, setConfirmDeleteConnectionId] = useState<string | null>(null)
  const [connectionDraft, setConnectionDraft] = useState<ConceptConnection | null>(null)
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [confirmDeleteNodeId, setConfirmDeleteNodeId] = useState<string | null>(null)
  const [nodeDraft, setNodeDraft] = useState<ConceptNode | null>(null)
  const [removedConnectionIds, setRemovedConnectionIds] = useState<Set<string>>(
    () => new Set(),
  )

  const selectedNode = useMemo(
    () =>
      selection?.kind === 'node'
        ? map.nodes.find((node) => node.id === selection.id)
        : undefined,
    [map.nodes, selection],
  )

  const selectedConnection = useMemo(
    () =>
      selection?.kind === 'connection'
        ? map.connections.find(
            (connection) => connection.id === selection.id,
          )
        : undefined,
    [map.connections, selection],
  )

  const selectedNodeConnections = useMemo<ConnectionSummary[]>(() => {
    if (!selectedNode) return []

    return map.connections
      .filter(
        (connection) =>
          connection.sourceNodeId === selectedNode.id ||
          connection.targetNodeId === selectedNode.id,
      )
      .map((connection) => {
        const isSource = connection.sourceNodeId === selectedNode.id
        const otherNodeId = isSource
          ? connection.targetNodeId
          : connection.sourceNodeId

        return {
          connection,
          otherNodeTitle:
            map.nodes.find((node) => node.id === otherNodeId)?.title ??
            'Unknown concept',
          direction: connection.bidirectional ? 'related' : connection.directed
            ? isSource
              ? 'outgoing'
              : 'incoming'
            : 'related',
        }
      })
  }, [map.connections, map.nodes, selectedNode])

  const selectedCategory = map.categories.find(
    (category) => category.id === selectedNode?.categoryId,
  )

  const sourceTitle = map.nodes.find(
    (node) => node.id === selectedConnection?.sourceNodeId,
  )?.title
  const targetTitle = map.nodes.find(
    (node) => node.id === selectedConnection?.targetNodeId,
  )?.title

  const isEditingSelectedNode =
    selectedNode !== undefined && editingNodeId === selectedNode.id && nodeDraft

  const visibleDraftConnections = selectedNodeConnections.filter(
    ({ connection }) => !removedConnectionIds.has(connection.id),
  )

  const finishNodeEditing = () => {
    setConfirmDeleteNodeId(null)
    setNewNodeId(null)
    setEditingNodeId(null)
    setNodeDraft(null)
    setRemovedConnectionIds(new Set())
  }

  const stopEditing = () => {
    if (newNodeId) {
      setMap((current) => ({ ...current, nodes: current.nodes.filter((node) => node.id !== newNodeId) }))
      setNewNodeId(null)
    }
    finishNodeEditing()
  }

  const stopConnectionEditing = () => {
    if (newConnectionId) {
      setMap((current) => ({
        ...current,
        connections: current.connections.filter((connection) => connection.id !== newConnectionId),
      }))
      setNewConnectionId(null)
    }
    setEditingConnectionId(null)
    setConnectionDraft(null)
    setConfirmDeleteConnectionId(null)
  }

  const selectNode = (id: string) => {
    if (isConnecting || isPlacingNode) return
    if (id !== editingNodeId) stopEditing()
    stopConnectionEditing()
    setSelection({ kind: 'node', id })
    setIsDetailsCollapsed(false)
  }

  const selectConnection = (id: string) => {
    stopEditing()
    if (id !== editingConnectionId) stopConnectionEditing()
    setSelection({ kind: 'connection', id })
    setIsDetailsCollapsed(false)
  }

  const startEditing = () => {
    if (!selectedNode) return
    setConfirmDeleteNodeId(null)
    setEditingNodeId(selectedNode.id)
    setNodeDraft({
      ...selectedNode,
      position: { ...selectedNode.position },
      examples: selectedNode.examples.map((example) => ({ ...example })),
    })
    setRemovedConnectionIds(new Set())
  }

  const startPlacingNode = () => {
    stopEditing()
    stopConnectionEditing()
    setIsConnecting(false)
    setIsPlacingNode((placing) => !placing)
  }

  const addNode = (position: CanvasPosition) => {
    const node: ConceptNode = {
      id: crypto.randomUUID(), title: 'New concept', description: '', notes: '',
      examples: [], position: { x: position.x - 84, y: position.y - 38 },
      color: 'blue', categoryId: map.categories[0]?.id ?? '',
    }
    setMap((current) => ({ ...current, nodes: [...current.nodes, node] }))
    setSelection({ kind: 'node', id: node.id })
    setNewNodeId(node.id)
    setEditingNodeId(node.id)
    setNodeDraft(node)
    setIsPlacingNode(false)
    setIsDetailsCollapsed(false)
  }

  const addConnection = (connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) return
    stopEditing()
    stopConnectionEditing()
    const created: ConceptConnection = {
      id: crypto.randomUUID(), sourceNodeId: connection.source,
      targetNodeId: connection.target, sourceHandle: connection.sourceHandle ?? undefined,
      targetHandle: connection.targetHandle ?? undefined, label: '', description: '',
      notes: '', color: 'slate', directed: true,
    }
    setMap((current) => ({ ...current, connections: [...current.connections, created] }))
    setSelection({ kind: 'connection', id: created.id })
    setNewConnectionId(created.id)
    setEditingConnectionId(created.id)
    setConnectionDraft(created)
    setIsConnecting(false)
    setIsDetailsCollapsed(false)
  }

  const startConnectionEditing = () => {
    if (!selectedConnection) return
    setConfirmDeleteConnectionId(null)
    setEditingConnectionId(selectedConnection.id)
    setConnectionDraft({ ...selectedConnection })
  }

  const saveConnection = (event: FormEvent) => {
    event.preventDefault()
    if (!connectionDraft) return
    const saved = {
      ...connectionDraft,
      label: connectionDraft.label.trim(),
      description: connectionDraft.description.trim(),
      notes: connectionDraft.notes.trim(),
    }
    setMap((current) => ({
      ...current,
      connections: current.connections.map((connection) => connection.id === saved.id ? saved : connection),
    }))
    setNewConnectionId(null)
    setEditingConnectionId(null)
    setConnectionDraft(null)
    setConfirmDeleteConnectionId(null)
  }

  const deleteSelectedConnection = () => {
    if (!selectedConnection || confirmDeleteConnectionId !== selectedConnection.id) return
    const connectionId = selectedConnection.id
    setMap((current) => ({
      ...current,
      connections: current.connections.filter((connection) => connection.id !== connectionId),
    }))
    setNewConnectionId(null)
    setEditingConnectionId(null)
    setConnectionDraft(null)
    setConfirmDeleteConnectionId(null)
    setSelection(null)
  }

  const changeDirection = (value: string) => {
    setConnectionDraft((current) => {
      if (!current) return null
      if (value === 'reverse') return {
        ...current, sourceNodeId: current.targetNodeId, targetNodeId: current.sourceNodeId,
        sourceHandle: current.targetHandle, targetHandle: current.sourceHandle,
        directed: current.directed, bidirectional: current.bidirectional,
      }
      return { ...current, directed: value !== 'none', bidirectional: value === 'both' }
    })
  }

  const updateDraft = (changes: Partial<ConceptNode>) => {
    setNodeDraft((current) => (current ? { ...current, ...changes } : current))
  }

  const updateExample = (
    exampleId: string,
    changes: Partial<ConceptExample>,
  ) => {
    setNodeDraft((current) =>
      current
        ? {
            ...current,
            examples: current.examples.map((example) =>
              example.id === exampleId ? { ...example, ...changes } : example,
            ),
          }
        : current,
    )
  }

  const saveNode = (event: FormEvent) => {
    event.preventDefault()
    if (!nodeDraft) return

    const savedNode = {
      ...nodeDraft,
      title: nodeDraft.title.trim() || 'Untitled concept',
      description: nodeDraft.description.trim(),
      notes: nodeDraft.notes.trim(),
      examples: nodeDraft.examples
        .map((example) => ({
          ...example,
          prompt: example.prompt.trim(),
          solution: example.solution.trim(),
        }))
        .filter((example) => example.prompt || example.solution),
    }

    setMap((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === savedNode.id ? savedNode : node,
      ),
      connections: current.connections.filter(
        (connection) => !removedConnectionIds.has(connection.id),
      ),
    }))
    finishNodeEditing()
  }

  const deleteSelectedNode = () => {
    if (!selectedNode || confirmDeleteNodeId !== selectedNode.id) return
    const nodeId = selectedNode.id
    setMap((current) => ({
      ...current,
      nodes: current.nodes.filter((node) => node.id !== nodeId),
      connections: current.connections.filter(
        (connection) => connection.sourceNodeId !== nodeId && connection.targetNodeId !== nodeId,
      ),
    }))
    finishNodeEditing()
    setSelection(null)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            CA
          </div>
          <div>
            <p className="brand-kicker">Mathematics, connected</p>
            <h1>Concept Atlas</h1>
          </div>
        </div>
        <div className="stage-badge" aria-label="Current build stage">
          Foundation preview
        </div>
      </header>

      <main className={`workspace${isDetailsCollapsed ? ' workspace--details-collapsed' : ''}`}>
        <section className="canvas-region" aria-labelledby="map-heading">
          <div className="canvas-toolbar">
            <div>
              <p className="section-kicker">Sample map</p>
              <h2 id="map-heading">Linear algebra foundations</h2>
            </div>
            <div className="map-actions">
              <button className={`button${isPlacingNode ? ' button--primary' : ''}`} type="button" aria-pressed={isPlacingNode} onClick={startPlacingNode}>{isPlacingNode ? 'Cancel Placement' : '+ Add Node'}</button>
              <button
                className={`button${isConnecting ? ' button--primary' : ''}`}
                type="button"
                aria-pressed={isConnecting}
                onClick={() => { stopEditing(); stopConnectionEditing(); setIsPlacingNode(false); setIsConnecting((value) => !value) }}
              >
                {isConnecting ? 'Cancel Connection' : '+ Add Connection'}
              </button>
              {isConnecting ? <span className="connection-instruction" role="status">Drag from one concept’s dot to another. The arrow points toward the destination.</span> : null}
            </div>
          </div>
          <div className="canvas-frame">
            <ConceptMapCanvas
              map={map}
              connecting={isConnecting}
              placingNode={isPlacingNode}
              onPlaceNode={addNode}
              selectedNodeId={selection?.kind === 'node' ? selection.id : null}
              onConnectNodes={addConnection}
              onMoveNode={(id, position) => {
                setMap((current) => ({
                  ...current,
                  nodes: current.nodes.map((node) => node.id === id ? { ...node, position } : node),
                }))
                setNodeDraft((current) => current?.id === id ? { ...current, position } : current)
              }}
              onSelectNode={selectNode}
              onSelectConnection={selectConnection}
              onClearSelection={() => {
                if (isConnecting || isPlacingNode) return
                stopEditing()
                stopConnectionEditing()
                setSelection(null)
              }}
            />
          </div>
        </section>

        <aside
          className={`details-panel${isDetailsCollapsed ? ' details-panel--collapsed' : ''}`}
          aria-label="Concept details"
        >
          <div className="details-panel__toolbar">
            <button
              className="details-panel__toggle"
              type="button"
              aria-label={isDetailsCollapsed ? 'Expand details panel' : 'Collapse details panel'}
              aria-expanded={!isDetailsCollapsed}
              aria-controls="details-content"
              title={isDetailsCollapsed ? 'Expand details panel' : 'Collapse details panel'}
              onClick={() => setIsDetailsCollapsed((collapsed) => !collapsed)}
            >
              <span aria-hidden="true">{isDetailsCollapsed ? '‹' : '›'}</span>
            </button>
          </div>
          {!isDetailsCollapsed ? (
          <div id="details-content" aria-live="polite">
          {selectedNode ? (
            isEditingSelectedNode ? (
              <form className="node-editor" onSubmit={saveNode}>
                <div className="details-heading-row">
                  <p className="section-kicker">Editing concept</p>
                  <div className="details-actions">
                    <button
                      className="button button--quiet"
                      type="button"
                      onClick={stopEditing}
                    >
                      Cancel
                    </button>
                    <button className="button button--primary" type="submit">
                      Save
                    </button>
                  </div>
                </div>

                <label className="editor-field editor-field--title">
                  <span>Title</span>
                  <input
                    value={nodeDraft.title}
                    onChange={(event) =>
                      updateDraft({ title: event.target.value })
                    }
                    autoFocus
                  />
                </label>

                <div className="editor-field-row">
                  <label className="editor-field">
                    <span>Color</span>
                    <select
                      value={nodeDraft.color}
                      onChange={(event) =>
                        updateDraft({
                          color: event.target.value as PaletteColor,
                        })
                      }
                    >
                      {Object.entries(palette).map(([value, color]) => (
                        <option value={value} key={value}>
                          {color.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="editor-field">
                    <span>Category</span>
                    <select
                      value={nodeDraft.categoryId}
                      onChange={(event) =>
                        updateDraft({ categoryId: event.target.value })
                      }
                    >
                      {map.categories.map((category) => (
                        <option value={category.id} key={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="editor-field">
                  <span>Description</span>
                  <textarea
                    rows={3}
                    value={nodeDraft.description}
                    onChange={(event) =>
                      updateDraft({ description: event.target.value })
                    }
                  />
                </label>

                <div className="details-block editor-section">
                  <div className="editor-section__heading">
                    <h3>Notes</h3>
                    {nodeDraft.notes ? (
                      <button
                        className="text-button text-button--danger"
                        type="button"
                        onClick={() => updateDraft({ notes: '' })}
                      >
                        Remove section
                      </button>
                    ) : null}
                  </div>
                  {nodeDraft.notes ? (
                    <label className="editor-field editor-field--unlabelled">
                      <span className="sr-only">Notes</span>
                      <textarea
                        rows={6}
                        value={nodeDraft.notes}
                        onChange={(event) =>
                          updateDraft({ notes: event.target.value })
                        }
                      />
                    </label>
                  ) : (
                    <button
                      className="add-section-button"
                      type="button"
                      onClick={() => updateDraft({ notes: ' ' })}
                    >
                      + Add notes
                    </button>
                  )}
                </div>

                <div className="details-block editor-section">
                  <div className="editor-section__heading">
                    <h3>Examples</h3>
                    {nodeDraft.examples.length > 0 ? (
                      <button
                        className="text-button text-button--danger"
                        type="button"
                        onClick={() => updateDraft({ examples: [] })}
                      >
                        Remove section
                      </button>
                    ) : null}
                  </div>
                  <div className="example-editor-list">
                    {nodeDraft.examples.map((example, index) => (
                      <fieldset className="example-editor" key={example.id}>
                        <legend>Example {index + 1}</legend>
                        <label className="editor-field">
                          <textarea
                            aria-label="Example or question"
                            rows={3}
                            value={example.prompt}
                            onChange={(event) =>
                              updateExample(example.id, {
                                prompt: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="editor-field">
                          <span>Solution</span>
                          <textarea
                            rows={4}
                            value={example.solution}
                            onChange={(event) =>
                              updateExample(example.id, {
                                solution: event.target.value,
                              })
                            }
                          />
                        </label>
                        <button
                          className="text-button text-button--danger"
                          type="button"
                          onClick={() =>
                            updateDraft({
                              examples: nodeDraft.examples.filter(
                                (item) => item.id !== example.id,
                              ),
                            })
                          }
                        >
                          Remove example
                        </button>
                      </fieldset>
                    ))}
                  </div>
                  <button
                    className="add-section-button"
                    type="button"
                    onClick={() =>
                      updateDraft({
                        examples: [...nodeDraft.examples, newExample()],
                      })
                    }
                  >
                    + Add example
                  </button>
                </div>

                {visibleDraftConnections.length > 0 ? (
                  <div className="details-block editor-section connections-block">
                    <div className="editor-section__heading">
                      <h3>Connections</h3>
                      <button
                        className="text-button text-button--danger"
                        type="button"
                        onClick={() =>
                          setRemovedConnectionIds(
                            new Set(
                              selectedNodeConnections.map(
                                ({ connection }) => connection.id,
                              ),
                            ),
                          )
                        }
                      >
                        Remove section
                      </button>
                    </div>
                    {visibleDraftConnections.map(
                      ({ connection, otherNodeTitle, direction }) => (
                        <div className="connection-editor-row" key={connection.id}>
                          <div>
                            <strong>
                              {direction === 'outgoing'
                                ? `→ ${otherNodeTitle}`
                                : direction === 'incoming'
                                  ? `← ${otherNodeTitle}`
                                  : `↔ ${otherNodeTitle}`}
                            </strong>
                            <span>
                              {connection.label || 'Unlabelled relationship'}
                            </span>
                          </div>
                          <button
                            className="text-button text-button--danger"
                            type="button"
                            onClick={() =>
                              setRemovedConnectionIds((current) => {
                                const next = new Set(current)
                                next.add(connection.id)
                                return next
                              })
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ),
                    )}
                  </div>
                ) : null}
                <div className="details-block delete-node-section">
                  {confirmDeleteNodeId === selectedNode.id ? (
                    <div className="delete-node-confirmation" role="group" aria-label="Confirm concept deletion">
                      <p>
                        Delete “{selectedNode.title}” and its {selectedNodeConnections.length}{' '}
                        {selectedNodeConnections.length === 1 ? 'relationship' : 'relationships'}?
                      </p>
                      <div className="details-actions">
                        <button className="button button--quiet" type="button" onClick={() => setConfirmDeleteNodeId(null)}>Keep concept</button>
                        <button className="button button--danger" type="button" onClick={deleteSelectedNode}>Confirm delete</button>
                      </div>
                    </div>
                  ) : (
                    <button className="button button--danger-outline" type="button" onClick={() => setConfirmDeleteNodeId(selectedNode.id)}>Delete concept</button>
                  )}
                </div>
              </form>
            ) : (
            <>
              <div className="details-heading-row">
                <p className="section-kicker">Selected concept</p>
                <button
                  className="button button--edit"
                  type="button"
                  onClick={startEditing}
                >
                  Edit
                </button>
              </div>
              <h2>{selectedNode.title}</h2>
              <span
                className="color-chip"
                style={{
                  '--chip-color': palette[selectedNode.color].border,
                } as React.CSSProperties}
              >
                {palette[selectedNode.color].name}
              </span>
              <dl className="node-summary">
                <div>
                  <dt>Category</dt>
                  <dd>{selectedCategory?.name ?? 'Uncategorized'}</dd>
                </div>
                <div>
                  <dt>Description</dt>
                  <dd>{selectedNode.description}</dd>
                </div>
              </dl>
              {selectedNode.notes ? (
                <div className="details-block">
                  <h3>Notes</h3>
                  <p>{selectedNode.notes}</p>
                </div>
              ) : null}
              {selectedNode.examples.length > 0 ? (
                <div className="details-block examples-block">
                <h3>Examples</h3>
                <div className="example-list">
                    {selectedNode.examples.map((example) => (
                      <details className="example-item" key={example.id}>
                        <summary>
                          <span>{example.prompt}</span>
                        </summary>
                        <div className="example-item__solution">
                          <span>Solution</span>
                          <p>{example.solution}</p>
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              ) : null}
              {selectedNodeConnections.length > 0 ? (
                <div className="details-block connections-block">
                <h3>Connections</h3>
                <ConnectionList
                  heading="Outgoing"
                  items={selectedNodeConnections.filter(
                    (item) => item.direction === 'outgoing',
                  )}
                  onSelect={(id) => setSelection({ kind: 'connection', id })}
                />
                <ConnectionList
                  heading="Incoming"
                  items={selectedNodeConnections.filter(
                    (item) => item.direction === 'incoming',
                  )}
                  onSelect={(id) => setSelection({ kind: 'connection', id })}
                />
                <ConnectionList
                  heading="Related"
                  items={selectedNodeConnections.filter(
                    (item) => item.direction === 'related',
                  )}
                  onSelect={(id) => setSelection({ kind: 'connection', id })}
                />
              </div>
              ) : null}
            </>
            )
          ) : selectedConnection && editingConnectionId === selectedConnection.id && connectionDraft ? (
            <form className="node-editor" onSubmit={saveConnection}>
              <div className="details-heading-row">
                <p className="section-kicker">Editing relationship</p>
                <div className="details-actions">
                  <button className="button button--quiet" type="button" onClick={stopConnectionEditing}>Cancel</button>
                  <button className="button button--primary" type="submit">Save</button>
                </div>
              </div>
              <p className="editor-help">The arrow starts at From and points to To.</p>
              <dl className="relationship-summary relationship-summary--editing">
                <div><dt>From</dt><dd>{map.nodes.find((node) => node.id === connectionDraft.sourceNodeId)?.title}</dd></div>
                <div><dt>To</dt><dd>{map.nodes.find((node) => node.id === connectionDraft.targetNodeId)?.title}</dd></div>
              </dl>
              <button className="button button--quiet" type="button" onClick={() => changeDirection('reverse')}>Reverse direction</button>
              <label className="editor-field"><span>Direction</span>
                <select value={connectionDraft.bidirectional ? 'both' : connectionDraft.directed ? 'forward' : 'none'} onChange={(event) => changeDirection(event.target.value)}>
                  <option value="forward">From → To</option>
                  <option value="both">Both directions</option>
                  <option value="none">No arrow</option>
                </select>
              </label>
              <label className="editor-field"><span>Label</span><input value={connectionDraft.label} onChange={(event) => setConnectionDraft({ ...connectionDraft, label: event.target.value })} /></label>
              <label className="editor-field"><span>Color</span>
                <select value={connectionDraft.color} onChange={(event) => setConnectionDraft({ ...connectionDraft, color: event.target.value as PaletteColor })}>
                  {Object.entries(palette).map(([value, color]) => <option value={value} key={value}>{color.name}</option>)}
                </select>
              </label>
              <label className="editor-field"><span>Description</span><textarea rows={3} value={connectionDraft.description} onChange={(event) => setConnectionDraft({ ...connectionDraft, description: event.target.value })} /></label>
              <label className="editor-field"><span>Notes</span><textarea rows={6} value={connectionDraft.notes} onChange={(event) => setConnectionDraft({ ...connectionDraft, notes: event.target.value })} /></label>
              <div className="details-block delete-node-section">
                {confirmDeleteConnectionId === selectedConnection.id ? (
                  <div className="delete-node-confirmation" role="group" aria-label="Confirm connection deletion">
                    <p>Delete this connection between {sourceTitle} and {targetTitle}?</p>
                    <div className="details-actions">
                      <button className="button button--quiet" type="button" onClick={() => setConfirmDeleteConnectionId(null)}>Keep connection</button>
                      <button className="button button--danger" type="button" onClick={deleteSelectedConnection}>Confirm delete</button>
                    </div>
                  </div>
                ) : (
                  <button className="button button--danger-outline" type="button" onClick={() => setConfirmDeleteConnectionId(selectedConnection.id)}>Delete connection</button>
                )}
              </div>
            </form>
          ) : selectedConnection ? (
            <>
              <div className="details-heading-row">
                <p className="section-kicker">Selected relationship</p>
                <button className="button button--edit" type="button" onClick={startConnectionEditing}>Edit</button>
              </div>
              <h2>{selectedConnection.label || 'Unlabelled relationship'}</h2>
              <span
                className="color-chip"
                style={{
                  '--chip-color': palette[selectedConnection.color].border,
                } as React.CSSProperties}
              >
                {palette[selectedConnection.color].name}
              </span>
              <dl className="relationship-summary">
                <div>
                  <dt>From</dt>
                  <dd>
                    <button
                      className="relationship-node-link"
                      type="button"
                      onClick={() =>
                        setSelection({
                          kind: 'node',
                          id: selectedConnection.sourceNodeId,
                        })
                      }
                    >
                      {sourceTitle}
                    </button>
                  </dd>
                </div>
                <div>
                  <dt>To</dt>
                  <dd>
                    <button
                      className="relationship-node-link"
                      type="button"
                      onClick={() =>
                        setSelection({
                          kind: 'node',
                          id: selectedConnection.targetNodeId,
                        })
                      }
                    >
                      {targetTitle}
                    </button>
                  </dd>
                </div>
                <div>
                  <dt>Direction</dt>
                  <dd>{selectedConnection.bidirectional ? 'Bidirectional' : selectedConnection.directed ? 'Directed' : 'Undirected'}</dd>
                </div>
                <div>
                  <dt>Description</dt>
                  <dd>{selectedConnection.description}</dd>
                </div>
              </dl>
              <div className="details-block">
                <h3>Notes</h3>
                <p>{selectedConnection.notes}</p>
              </div>
            </>
          ) : (
            <div className="details-empty">
              <div className="details-empty__icon" aria-hidden="true">
                ↗
              </div>
              <p className="section-kicker">Details</p>
              <h2>Choose something on the map</h2>
              <p>
                Select a concept or relationship to inspect its information here.
              </p>
            </div>
          )}
          </div>
          ) : null}
        </aside>
      </main>
    </div>
  )
}

export default App

