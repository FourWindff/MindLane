import type { TextNodeData, ImageNodeData } from './nodeData.js'
import type { MindmapStyleState } from './mindmapStyle.js'

export type { TextNodeData, ImageNodeData } from './nodeData.js'
export type { MindLaneAsset } from './mindmapXml/types.js'
import type { MindLaneAsset } from './mindmapXml/types.js'

const DEFAULT_VIEWPORT = { x: 0, y: 0, zoom: 1 }

export function isDefaultViewport(vp: { x: number; y: number; zoom: number }): boolean {
  return (
    vp.x === DEFAULT_VIEWPORT.x && vp.y === DEFAULT_VIEWPORT.y && vp.zoom === DEFAULT_VIEWPORT.zoom
  )
}

export interface MindLaneFile {
  version: '1.0'
  metadata: {
    fileUuid: string
    title: string
    createdAt: string
    updatedAt: string
  }
  mindmap: {
    nodes: MindLaneNode[]
    edges: MindLaneEdge[]
    viewport: { x: number; y: number; zoom: number }
    /** Per-file style; older files may lack it, and loading falls back to the default style */
    style?: MindmapStyleState
  }
  /** Embedded image assets (XML assets section); nodes reference them via the asset attribute, deduped by sha256 */
  assets: MindLaneAsset[]
}

interface MindLaneEdge {
  id: string
  source: string
  target: string
  type?: string
  className?: string
}

export type MindLaneNode =
  | { id: string; type: 'text'; position: XY; data: TextNodeData }
  | { id: string; type: 'image'; position: XY; data: ImageNodeData }

interface XY {
  x: number
  y: number
}

export function isTextNodeData(data: unknown): data is TextNodeData {
  return (
    typeof data === 'object' &&
    data !== null &&
    'label' in data &&
    typeof (data as Record<string, unknown>).label === 'string'
  )
}

export function createEmptyFile(title = 'Untitled'): MindLaneFile {
  const now = new Date().toISOString()
  return {
    version: '1.0',
    metadata: { fileUuid: crypto.randomUUID(), title, createdAt: now, updatedAt: now },
    mindmap: {
      nodes: [
        {
          id: 'root',
          type: 'text',
          position: { x: 0, y: 0 },
          data: { label: 'Central Topic' },
        },
      ],
      edges: [],
      viewport: DEFAULT_VIEWPORT,
    },
    assets: [],
  }
}
