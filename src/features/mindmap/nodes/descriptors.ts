import type { ComponentType } from 'react'
import type { NodeProps } from '@xyflow/react'
import { TextNodeComponent } from './text/TextNodeComponent'
import { ImageNodeComponent } from './image/ImageNodeComponent'
import type { TextNodeData, ImageNodeData } from '@contracts/nodeData'

/** One node type: React Flow render component + on-disk serialization. */
export interface NodeTypeDescriptor<
  TData extends Record<string, unknown> = Record<string, unknown>,
> {
  typeId: string
  component: ComponentType<NodeProps>
  serialize(data: TData): unknown
}

const TEXT: NodeTypeDescriptor<TextNodeData> = {
  typeId: 'text',
  component: TextNodeComponent,
  serialize(data) {
    return {
      label: data.label,
      // Layout artifacts (depth/branchIndex/side) are not persisted (PRD 2.2); layout is recomputed on open
      ...(data.collapsed === true && { collapsed: true }),
      ...(data.leftCollapsed === true && { leftCollapsed: true }),
      ...(data.rightCollapsed === true && { rightCollapsed: true }),
    }
  },
}

const IMAGE: NodeTypeDescriptor<ImageNodeData> = {
  typeId: 'image',
  component: ImageNodeComponent,
  serialize(data) {
    return {
      assetId: data.assetId,
      ...(data.alt != null && { alt: data.alt }),
      ...(data.width != null && { width: data.width }),
      ...(data.height != null && { height: data.height }),
    }
  },
}

/** Node type descriptor table: adding a type here is all the registry needs. */
export const NODE_TYPE_DESCRIPTORS: NodeTypeDescriptor[] = [TEXT, IMAGE]
