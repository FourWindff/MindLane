/**
 * Node type registry (mindmapXml side): typeId and its XML read/write contract.
 *
 * Each type carries its own writer (node → XML attributes) and reader
 * (XML attributes → node data). Adding a node type = registering one entry.
 */

import type { MindmapXmlNode, XmlElementLike } from './types.js'

interface XmlNodeReaderContext {
  /** XML attributes (lowercase keys, entities already unescaped) */
  attrs: Record<string, string>
  /** Type-specific child elements (excluding <node> tree children; text is trimmed) */
  elements: XmlElementLike[]
}

/**
 * Read an attribute case-insensitively: `elementView` stores both the original
 * name and a lowercase key for every attribute, so an "exact + lowercase"
 * double lookup is enough (XML is case-sensitive; the HTML parser lowercases).
 */
export function attrOf(attrs: Record<string, string>, name: string): string | undefined {
  return attrs[name] ?? attrs[name.toLowerCase()]
}

interface XmlNodeTypeDescriptor {
  typeId: string
  /** Node → XML attributes. Excludes id/type/collapsed (handled by the generic layer). */
  write(node: MindmapXmlNode): Record<string, string | undefined>
  /** XML attributes + specific child elements → node data. */
  read(ctx: XmlNodeReaderContext): Record<string, unknown>
}

const descriptors = new Map<string, XmlNodeTypeDescriptor>()

function register(descriptor: XmlNodeTypeDescriptor): void {
  descriptors.set(descriptor.typeId, descriptor)
}

export const xmlNodeTypeRegistry = {
  get(typeId: string): XmlNodeTypeDescriptor | undefined {
    return descriptors.get(typeId)
  },
}

// ─── text ────────────────────────────────────────────────────────────────────

register({
  typeId: 'text',
  write(node) {
    const data = node.data as Record<string, unknown>
    return {
      content: typeof data.label === 'string' ? data.label : '',
    }
  },
  read({ attrs }) {
    const data: Record<string, unknown> = { label: attrOf(attrs, 'content') ?? '' }
    return data
  },
})

// ─── image ───────────────────────────────────────────────────────────────────

register({
  typeId: 'image',
  write(node) {
    const data = node.data as Record<string, unknown>
    return {
      asset: typeof data.assetId === 'string' ? data.assetId : '',
      ...(typeof data.alt === 'string' && { alt: data.alt }),
      ...(typeof data.width === 'number' && { width: String(data.width) }),
      ...(typeof data.height === 'number' && { height: String(data.height) }),
    }
  },
  read({ attrs }) {
    const data: Record<string, unknown> = { assetId: attrOf(attrs, 'asset') ?? '' }
    const alt = attrOf(attrs, 'alt')
    if (alt !== undefined) data.alt = alt
    const width = attrOf(attrs, 'width')
    if (width !== undefined) data.width = Number(width) || undefined
    const height = attrOf(attrs, 'height')
    if (height !== undefined) data.height = Number(height) || undefined
    return data
  },
})
