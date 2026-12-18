import type { ComponentProps } from 'react'
import { Controls, ReactFlow, SelectionMode, useOnSelectionChange, type Node } from '@xyflow/react'

type ReactFlowProps = ComponentProps<typeof ReactFlow>

/** ReactFlow's own props, except the selection callback this wrapper owns. */
type MindmapCanvasProps = Omit<ReactFlowProps, 'onSelectionChange'> & {
  onSelectionChange: (nodes: Node[]) => void
}

export function MindmapCanvas({ onSelectionChange, ...rest }: MindmapCanvasProps) {
  useOnSelectionChange({ onChange: ({ nodes: selectedNodes }) => onSelectionChange(selectedNodes) })

  return (
    <ReactFlow
      {...rest}
      className="[&_.react-flow__pane]:cursor-default [&_.react-flow__controls]:shadow-glass [&_.react-flow__controls-button]:!border-b [&_.react-flow__controls-button]:!border-border [&_.react-flow__controls-button]:!bg-background [&_.react-flow__controls-button]:!fill-foreground [&_.react-flow__controls-button:hover]:!bg-muted/40"
      onEdgesChange={rest.onEdgesChange}
      onConnect={rest.onConnect}
      onPaneContextMenu={(event) => event.preventDefault()}
      selectionOnDrag
      panOnDrag={[1]}
      selectionMode={SelectionMode.Partial}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      minZoom={0.2}
      maxZoom={1.5}
      proOptions={{ hideAttribution: true }}
    >
      <Controls showInteractive={false} />
    </ReactFlow>
  )
}
