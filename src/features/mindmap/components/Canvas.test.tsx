import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComponentProps } from 'react'
import type { ReactFlow } from '@xyflow/react'

let reactFlowProps: ComponentProps<typeof ReactFlow> | null = null

vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<typeof import('@xyflow/react')>('@xyflow/react')
  return {
    ...actual,
    ReactFlow: (props: ComponentProps<typeof ReactFlow>) => {
      reactFlowProps = props
      return <div data-testid="react-flow">{props.children}</div>
    },
    Controls: () => <div data-testid="controls" />,
    useOnSelectionChange: vi.fn(),
  }
})

import { MindmapCanvas } from './Canvas'

describe('MindmapCanvas', () => {
  beforeEach(() => {
    reactFlowProps = null
  })

  it('forwards editing callbacks and keeps the pure-tree constraints', () => {
    const onNodesChange = vi.fn()
    const onEdgesChange = vi.fn()
    const onConnect = vi.fn()

    renderToString(
      <MindmapCanvas
        nodes={[]}
        edges={[]}
        nodeTypes={{}}
        edgeTypes={{}}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={vi.fn()}
      />,
    )

    expect(reactFlowProps?.onNodesChange).toBe(onNodesChange)
    expect(reactFlowProps?.onEdgesChange).toBe(onEdgesChange)
    expect(reactFlowProps?.onConnect).toBe(onConnect)
    expect(reactFlowProps?.nodesDraggable).toBe(false)
    expect(reactFlowProps?.nodesConnectable).toBe(false)
    expect(reactFlowProps?.elementsSelectable).toBe(true)
  })

  it('attaches the context menu handler to nodes', () => {
    const onNodeContextMenu = vi.fn()

    renderToString(
      <MindmapCanvas
        nodes={[]}
        edges={[]}
        nodeTypes={{}}
        edgeTypes={{}}
        onNodeContextMenu={onNodeContextMenu}
        onSelectionChange={vi.fn()}
      />,
    )

    expect(reactFlowProps?.onNodeContextMenu).toBe(onNodeContextMenu)
  })
})
