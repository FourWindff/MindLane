import { memo, useCallback } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import {
  useActiveMindmapEditor,
  useActiveMindmapStore,
} from '@/features/mindmap/hooks/useActiveOpenFile'
import type { ImageNodeData } from '@contracts/nodeData'
import { assetToDataUrl } from '@contracts/mindmapXml/asset'
import { cn } from '@/lib/utils'

function ImageNodeInner({ id, data: rawData, selected }: NodeProps) {
  const data = rawData as ImageNodeData
  const editor = useActiveMindmapEditor()
  const assets = useActiveMindmapStore((state) => state.assets)
  const asset = assets.find((a) => a.id === data.assetId)

  const onAnimationEnd = useCallback(
    (e: React.AnimationEvent<HTMLDivElement>) => {
      if (!e.animationName.includes('image-node-enter')) return
      editor.clearNodeFlag(id, 'justAdded')
    },
    [id, editor],
  )

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border-2 border-border bg-card p-1.5 shadow-glass',
        selected && 'border-primary ring-2 ring-primary/20',
        data.justAdded &&
          'animate-[image-node-enter_0.34s_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none',
        data.exiting &&
          'pointer-events-none animate-[image-node-exit_0.28s_cubic-bezier(0.4,0,1,1)_forwards] motion-reduce:animate-none',
      )}
      onAnimationEnd={onAnimationEnd}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
      <Handle type="source" position={Position.Bottom} />
      {asset ? (
        <img
          className="block h-auto max-w-full rounded-lg"
          src={assetToDataUrl(asset)}
          alt={data.alt ?? ''}
          style={{
            ...(data.width ? { width: data.width } : {}),
            ...(data.height ? { height: data.height } : {}),
          }}
          draggable={false}
        />
      ) : (
        <div
          className="flex min-h-16 min-w-28 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground"
          title={`Missing image asset (asset=${data.assetId})`}
        >
          Image missing
        </div>
      )}
    </div>
  )
}

export const ImageNodeComponent = memo(ImageNodeInner)
