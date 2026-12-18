/**
 * Deserializer side (reader): XML → normalized file model.
 *
 * Files use strict XML parsing; malformed input is always mapped to an error
 * code, never thrown bare.
 */

import type { MindLaneFile, MindLaneNode } from '../fileFormat.js'
import { unescapeXml } from './escape.js'
import { normalizeSelfClosingTags } from './normalize.js'
import { parseXmlStrict, type ParsedDocumentLike } from './parser.js'
import { attrOf, xmlNodeTypeRegistry } from './registry.js'
import {
  MINDLANE_ROOT_TAG,
  MINDLANE_XML_VERSION,
  MindmapXmlError,
  NODE_TAG,
  type MindmapXmlEdge,
  type MindmapXmlNode,
  type XmlElementLike,
} from './types.js'
import type { DomElementLike } from './dom.js'
import { newId } from '../ids.js'

/** Fold a DOM element into a parser-agnostic view. */
function elementView(el: DomElementLike): XmlElementLike {
  const attrs: Record<string, string> = {}
  for (const attr of Array.from(el.attributes)) {
    // The HTML parser lowercases attribute names; keep both the original name and a lowercase key so reads are case-insensitive
    attrs[attr.name] = unescapeXml(attr.value)
    if (attr.name !== attr.name.toLowerCase()) {
      attrs[attr.name.toLowerCase()] = attrs[attr.name]
    }
  }
  const elements: XmlElementLike[] = []
  let text = ''
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === 1) {
      elements.push(elementView(child as DomElementLike))
    } else if (child.nodeType === 3) {
      text += child.textContent ?? ''
    }
  }
  return { tag: el.tagName.toLowerCase(), attrs, text: text.trim(), elements }
}

function isNodeElement(el: DomElementLike): boolean {
  return el.tagName.toLowerCase() === NODE_TAG
}

function assertNodeTreeValid(seenIds: Set<string>, id: string): void {
  if (seenIds.has(id)) {
    throw new MindmapXmlError(
      'tree_invalid',
      `Duplicate node id "${id}" in the file (a pure tree allows no multiple parents/cycles)`,
    )
  }
  seenIds.add(id)
}

/** Recursively build a node + its edges from a single <node> element. */
function nodeFromElement(
  el: DomElementLike,
  seenIds: Set<string>,
  parentId: string | null,
): { node: MindmapXmlNode; edges: MindmapXmlEdge[] } {
  const view = elementView(el)
  const { attrs } = view

  const type = attrOf(attrs, 'type')
  if (!type) {
    throw new MindmapXmlError('invalid_type', '<node> is missing the required type attribute')
  }
  const descriptor = xmlNodeTypeRegistry.get(type)
  if (!descriptor) {
    throw new MindmapXmlError(
      'invalid_type',
      `Unknown node type "${type}"; use a type from the registry`,
    )
  }

  const id = attrOf(attrs, 'id') !== undefined ? attrOf(attrs, 'id')! : newId()
  assertNodeTreeValid(seenIds, id)

  const data = descriptor.read({ attrs, elements: [] })

  if (attrOf(attrs, 'collapsed') === 'true') data.collapsed = true
  if (attrOf(attrs, 'leftCollapsed') === 'true') data.leftCollapsed = true
  if (attrOf(attrs, 'rightCollapsed') === 'true') data.rightCollapsed = true

  // Image nodes must reference an asset (external URLs are disabled)
  if (type === 'image' && !attrOf(attrs, 'asset')) {
    throw new MindmapXmlError(
      'asset_not_found',
      'image nodes must reference the asset attribute (images are embedded in the <assets> section)',
    )
  }

  const node: MindmapXmlNode = {
    id,
    type,
    position: { x: 0, y: 0 },
    data,
  }

  const edges: MindmapXmlEdge[] = []
  if (parentId) {
    edges.push({ id: `e-${parentId}-${id}`, source: parentId, target: id, type: 'mindmap' })
  }

  for (const childEl of Array.from(el.children)) {
    if (!isNodeElement(childEl)) continue
    const sub = nodeFromElement(childEl, seenIds, id)
    edges.push(...sub.edges)
    const nodeData = node.data as Record<string, unknown> & { __children?: MindmapXmlNode[] }
    nodeData.__children ??= []
    nodeData.__children.push(sub.node)
  }

  return { node, edges }
}

/** Parse the top-level <node> elements into nodes/edges. */
function collectNodes(candidates: Iterable<DomElementLike>): {
  nodes: MindmapXmlNode[]
  edges: MindmapXmlEdge[]
  rootIds: string[]
} {
  const seenIds = new Set<string>()
  const nodes: MindmapXmlNode[] = []
  const edges: MindmapXmlEdge[] = []
  const rootIds: string[] = []

  for (const el of candidates) {
    if (!isNodeElement(el)) continue
    const { node, edges: subEdges } = nodeFromElement(el, seenIds, null)
    nodes.push(node)
    rootIds.push(node.id)
    edges.push(...subEdges)
  }
  return { nodes, edges, rootIds }
}

/** Flatten the `__children` intermediate state into flat nodes (parent before child). */
function flattenChildren(nodes: MindmapXmlNode[]): MindmapXmlNode[] {
  const flat: MindmapXmlNode[] = []
  const visit = (n: MindmapXmlNode) => {
    const children = ((n.data as Record<string, unknown>).__children ?? []) as MindmapXmlNode[]
    delete (n.data as Record<string, unknown>).__children
    flat.push(n)
    for (const child of children) visit(child)
  }
  for (const n of nodes) visit(n)
  return flat
}

// ─── File surface ──────────────────────────────────────────────────────────────────

function sectionElement(doc: ParsedDocumentLike, tag: string): DomElementLike | undefined {
  return Array.from(doc.documentElement.children).find((el) => el.tagName.toLowerCase() === tag)
}

function childElementText(el: DomElementLike, tag: string): string | undefined {
  const lowerTag = tag.toLowerCase()
  for (const child of Array.from(el.children)) {
    if (child.tagName.toLowerCase() === lowerTag) {
      return (child.textContent ?? '').trim()
    }
  }
  return undefined
}

function childElements(el: DomElementLike, tag: string): DomElementLike[] {
  return Array.from(el.children).filter((child) => child.tagName.toLowerCase() === tag)
}

function parseMetadata(el: DomElementLike | undefined, fileUuid: string): MindLaneFile['metadata'] {
  const metadata: MindLaneFile['metadata'] = {
    fileUuid,
    title: 'Untitled',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  if (!el) return metadata
  metadata.fileUuid = childElementText(el, 'fileUuid') ?? metadata.fileUuid
  metadata.title = childElementText(el, 'title') ?? metadata.title
  metadata.createdAt = childElementText(el, 'createdAt') ?? metadata.createdAt
  metadata.updatedAt = childElementText(el, 'updatedAt') ?? metadata.updatedAt
  return metadata
}

function parseViewport(el: DomElementLike | undefined): { x: number; y: number; zoom: number } {
  const vp = { x: 0, y: 0, zoom: 1 }
  if (!el) return vp
  const x = Number(el.getAttribute('x'))
  const y = Number(el.getAttribute('y'))
  const zoom = Number(el.getAttribute('zoom'))
  if (!Number.isNaN(x)) vp.x = x
  if (!Number.isNaN(y)) vp.y = y
  if (!Number.isNaN(zoom)) vp.zoom = zoom
  return vp
}

function parseStyle(el: DomElementLike | undefined): MindLaneFile['mindmap']['style'] {
  if (!el) return undefined
  const structureType = el.getAttribute('structureType')
  const visualVariant = el.getAttribute('visualVariant')
  const colorScheme = el.getAttribute('colorScheme')
  if (!structureType && !visualVariant && !colorScheme) return undefined
  return {
    ...(structureType === 'logic' || structureType === 'mindmap' ? { structureType } : {}),
    ...(visualVariant === 'card' || visualVariant === 'outline' || visualVariant === 'minimal'
      ? { visualVariant }
      : {}),
    ...(colorScheme ? { colorScheme } : {}),
  } as MindLaneFile['mindmap']['style']
}

function parseAsset(el: DomElementLike): MindLaneFile['assets'][number] {
  return {
    id: el.getAttribute('id') ?? newId(),
    mime: el.getAttribute('mime') ?? 'image/png',
    sha256: el.getAttribute('sha256') ?? '',
    data: (el.textContent ?? '').trim(),
  }
}

/** Parse the mindmap section (strict: exactly one tree, root node fixed to id="root"). */
function parseMindmapSection(el: DomElementLike | undefined): {
  nodes: MindLaneNode[]
  edges: MindmapXmlEdge[]
} {
  if (!el) return { nodes: [], edges: [] }
  const { nodes, edges, rootIds } = collectNodes(Array.from(el.children))

  if (nodes.length === 0) {
    throw new MindmapXmlError('empty_xml', 'mindmap section is empty: no root node')
  }
  if (rootIds.length > 1) {
    throw new MindmapXmlError(
      'tree_invalid',
      `mindmap section has multiple root nodes (${rootIds.join(', ')}); a file must be exactly one tree`,
    )
  }
  if (rootIds[0] !== 'root') {
    throw new MindmapXmlError(
      'tree_invalid',
      `mindmap section root node must be id="root" (actual: "${rootIds[0]}")`,
    )
  }

  const flat = flattenChildren(nodes)

  return {
    nodes: flat.map(
      (n) =>
        ({
          id: n.id,
          type: n.type! as MindLaneNode['type'],
          position: { x: 0, y: 0 },
          data: n.data,
        }) as MindLaneNode,
    ),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
    })),
  }
}

/**
 * Deserialize a complete XML file (strict mode). Files are produced by the
 * editor; malformed input maps to error codes. Positions are not persisted →
 * all set to {0,0}; the layout algorithm recomputes them on open (caller's job).
 */
export async function deserializeMindLaneFile(xml: string): Promise<MindLaneFile> {
  const trimmed = xml.trim()
  if (!trimmed) {
    throw new MindmapXmlError('empty_xml', 'File content is empty')
  }
  const doc = parseXmlStrict(normalizeSelfClosingTags(trimmed))
  const root = doc.documentElement
  if (root.tagName.toLowerCase() !== MINDLANE_ROOT_TAG) {
    throw new MindmapXmlError(
      'xml_parse_error',
      `Root element must be <${MINDLANE_ROOT_TAG}> (actual: <${root.tagName}>)`,
    )
  }
  const version = root.getAttribute('version')
  if (version !== MINDLANE_XML_VERSION) {
    throw new MindmapXmlError(
      'xml_parse_error',
      `Unsupported version "${version ?? '(missing)'}"; only ${MINDLANE_XML_VERSION} is supported`,
    )
  }

  const metadataEl = sectionElement(doc, 'metadata')
  const metadata = parseMetadata(metadataEl, '')
  const viewportEl = metadataEl ? childElements(metadataEl, 'viewport')[0] : undefined
  const styleEl = metadataEl ? childElements(metadataEl, 'style')[0] : undefined

  const mindmapEl = sectionElement(doc, 'mindmap')
  const { nodes, edges } = parseMindmapSection(mindmapEl)
  const viewport = parseViewport(viewportEl)
  const style = parseStyle(styleEl)

  const assetsEl = sectionElement(doc, 'assets')
  const assets = assetsEl ? childElements(assetsEl, 'asset').map(parseAsset) : []

  return {
    version: MINDLANE_XML_VERSION,
    metadata,
    mindmap: { nodes, edges, viewport, style },
    assets,
  }
}
