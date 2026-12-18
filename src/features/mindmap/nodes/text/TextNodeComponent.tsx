import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  useActiveMindmapEditor,
  useActiveMindmapStore,
} from '@/features/mindmap/hooks/useActiveOpenFile'
import { useMapStyle } from '@/features/mindmap/theme/useMapStyle'
import { getNodeColor } from '@/features/mindmap/theme/colorPalettes'
import { useNodeGlide, usePrefersReducedMotion } from '@/features/mindmap/hooks/useNodeMotion'
import type { TextNodeData } from '@contracts/nodeData'
import { cn } from '@/lib/utils'

function TextNodeInner({
  id,
  data: rawData,
  selected,
  positionAbsoluteX,
  positionAbsoluteY,
}: NodeProps) {
  const data = rawData as TextNodeData
  const editor = useActiveMindmapEditor()
  const edges = useActiveMindmapStore((state) => state.edges)
  const nodes = useActiveMindmapStore((state) => state.nodes)
  const [label, setLabel] = useState(data.label)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { visualVariant, colorScheme, structureType } = useMapStyle()

  const editing = !!data.editing
  const collapsed = data.collapsed === true
  const leftSide = structureType === 'mindmap' && data.side === 'left'
  const hasChildren = edges.some((e) => e.source === id)

  const isMindmapRoot = structureType === 'mindmap' && !edges.some((e) => e.target === id)
  const sideChildren = useMemo(() => {
    if (!isMindmapRoot) return null
    let left = 0
    let right = 0
    for (const edge of edges) {
      if (edge.source !== id) continue
      const child = nodes.find((n) => n.id === edge.target)
      const side = (child?.data as TextNodeData | undefined)?.side
      if (side === 'left') left++
      else if (side === 'right') right++
    }
    return { left, right }
  }, [edges, id, isMindmapRoot, nodes])
  const leftCollapsed = collapsed || data.leftCollapsed === true
  const rightCollapsed = collapsed || data.rightCollapsed === true

  const toggleCollapsed = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      editor.setNodeCollapsed(id, !collapsed)
    },
    [collapsed, editor, id],
  )

  const toggleSideCollapsed = useCallback(
    (side: 'left' | 'right', e: React.MouseEvent) => {
      e.stopPropagation()
      const effective = side === 'left' ? leftCollapsed : rightCollapsed
      editor.setNodeSideCollapsed(id, side, !effective)
    },
    [editor, id, leftCollapsed, rightCollapsed],
  )

  const clearEditing = useCallback(() => {
    editor.setNodeEditing(id, false)
  }, [id, editor])

  const commit = useCallback(() => {
    const next = label.trim() || 'Untitled'
    setLabel(next)
    editor.updateNodeData(id, { label: next, editing: undefined })
  }, [id, label, editor])

  useEffect(() => {
    setLabel(data.label)
  }, [data.label])

  useEffect(() => {
    if (!editing) return
    requestAnimationFrame(() => {
      const ta = textareaRef.current
      if (!ta) return
      ta.focus()
      ta.select()
    })
  }, [editing])

  const onAnimationEnd = useCallback(
    (e: React.AnimationEvent<HTMLDivElement>) => {
      if (!e.animationName.includes('text-node-enter')) return
      editor.clearNodeFlag(id, 'justAdded')
    },
    [id, editor],
  )

  const depth = data.depth ?? 0
  const branchIndex = data.branchIndex ?? 0
  const nodeColors = getNodeColor(colorScheme, depth, branchIndex)
  const reduced = usePrefersReducedMotion()

  const colorStyle = {
    '--node-bg': nodeColors.nodeBg,
    '--node-border': nodeColors.nodeBorder,
    '--node-text': nodeColors.nodeText,
  } as React.CSSProperties

  const glideStyle = useNodeGlide(data, positionAbsoluteX, positionAbsoluteY, reduced)
  const style: React.CSSProperties = {
    ...colorStyle,
    ...glideStyle,
    ...(data.exitingDelay ? { '--node-exit-delay': `${data.exitingDelay}ms` } : {}),
  }

  return (
    <div
      className={cn(
        'group relative min-w-[120px] max-w-[480px] origin-center text-[0.9rem] leading-[1.35]',
        visualVariant === 'card' &&
          'rounded-[10px] border-2 border-solid border-[var(--node-border)] bg-[var(--node-bg)] px-3 py-[0.55rem] text-[var(--node-text)] shadow-[0_1px_3px_rgba(0,0,0,0.06),0_4px_12px_rgba(0,0,0,0.04)]',
        visualVariant === 'card' &&
          colorScheme === 'rainbow' &&
          'bg-[linear-gradient(180deg,color-mix(in_srgb,var(--node-bg)_80%,white),var(--node-bg))]',
        visualVariant === 'outline' &&
          'rounded-md border-[1.5px] border-solid border-[var(--node-border)] bg-transparent px-[0.7rem] py-[0.45rem] text-[var(--node-text)]',
        visualVariant === 'minimal' &&
          'min-w-[60px] rounded-none border-0 border-b-2 border-solid border-[var(--node-border)] bg-transparent px-0.5 py-1 text-[var(--node-text)]',
        selected &&
          visualVariant === 'card' &&
          'border-[#151210] shadow-[0_0_0_2px_rgba(0,0,0,0.16),0_4px_20px_rgba(0,0,0,0.1)]',
        selected &&
          visualVariant === 'outline' &&
          'border-[var(--node-border)] shadow-[0_0_0_3px_var(--node-border)]',
        selected && visualVariant === 'minimal' && 'border-b-[#151210]',
        data.justAdded &&
          'animate-[text-node-enter_0.34s_cubic-bezier(0.22,1,0.36,1)_both] [animation-delay:var(--node-enter-delay,0s)] motion-reduce:animate-none',
        data.exiting &&
          'pointer-events-none animate-[text-node-exit_0.28s_cubic-bezier(0.4,0,1,1)_forwards] [animation-delay:var(--node-exit-delay,0ms)] motion-reduce:animate-none',
      )}
      style={style}
      onAnimationEnd={onAnimationEnd}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="target" position={Position.Top} />
      <Handle type="target" position={Position.Right} />
      <Handle type="target" position={Position.Bottom} />
      <Handle type="source" position={Position.Right} />
      <Handle type="source" position={Position.Bottom} />
      <Handle type="source" position={Position.Left} />
      <Handle type="source" position={Position.Top} />

      {editing ? (
        <textarea
          ref={textareaRef}
          className="block min-w-full max-w-full resize-none overflow-hidden border-none bg-transparent p-0 text-inherit outline-none [field-sizing:content] [font:inherit] [line-height:inherit] break-words"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              commit()
            }
            if (e.key === 'Escape') {
              setLabel(data.label)
              clearEditing()
            }
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="block break-words">{label}</span>
      )}
      {!editing &&
        (isMindmapRoot ? (
          <>
            {sideChildren && sideChildren.right > 0 && (
              <CollapseButton
                side="right"
                collapsed={rightCollapsed}
                onClick={(e) => toggleSideCollapsed('right', e)}
              />
            )}
            {sideChildren && sideChildren.left > 0 && (
              <CollapseButton
                side="left"
                mirrored
                collapsed={leftCollapsed}
                onClick={(e) => toggleSideCollapsed('left', e)}
              />
            )}
          </>
        ) : (
          hasChildren && (
            <CollapseButton
              side="subtree"
              mirrored={leftSide}
              collapsed={collapsed}
              onClick={toggleCollapsed}
            />
          )
        ))}
    </div>
  )
}

type CollapseSide = 'left' | 'right' | 'subtree'

const COLLAPSE_LABELS: Record<CollapseSide, { collapsed: string; expanded: string }> = {
  left: { collapsed: 'Expand left branch', expanded: 'Collapse left branch' },
  right: { collapsed: 'Expand right branch', expanded: 'Collapse right branch' },
  subtree: { collapsed: 'Expand subtree', expanded: 'Collapse subtree' },
}

function CollapseButton({
  side,
  mirrored,
  collapsed,
  onClick,
}: {
  side: CollapseSide
  mirrored?: boolean
  collapsed: boolean
  onClick: (e: React.MouseEvent) => void
}) {
  const Chevron = collapsed ? (mirrored ? ChevronLeft : ChevronRight) : ChevronDown
  const label = COLLAPSE_LABELS[side][collapsed ? 'collapsed' : 'expanded']
  return (
    <button
      type="button"
      className={cn(
        'absolute top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full border bg-white p-0 text-inherit opacity-0 shadow-[0_1px_3px_rgba(0,0,0,0.15)] transition-opacity group-hover:opacity-100',
        mirrored ? '-left-[18px]' : '-right-[18px]',
        collapsed && 'opacity-100',
      )}
      onClick={onClick}
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <Chevron size={14} strokeWidth={2} />
    </button>
  )
}

export const TextNodeComponent = memo(TextNodeInner)
