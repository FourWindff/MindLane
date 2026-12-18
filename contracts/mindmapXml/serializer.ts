/**
 * Serializer side (writer): MindmapNode tree → XML string.
 */

import type { MindLaneFile } from '../fileFormat.js'
import { escapeXml } from './escape.js'
import { xmlNodeTypeRegistry } from './registry.js'
import {
  MINDLANE_XML_VERSION,
  MINDLANE_ROOT_TAG,
  NODE_TAG,
  type MindmapXmlEdge,
  type MindmapXmlNode,
} from './types.js'

/**
 * Child order: visual order (position.y ascending), so the serialized sibling
 * order matches the UI and the edge-array order cannot drift from the visual one.
 */
export function getChildIdsOrdered(
  nodes: MindmapXmlNode[],
  edges: MindmapXmlEdge[],
  parentId: string,
): string[] {
  const ids = edges.filter((edge) => edge.source === parentId).map((edge) => edge.target)
  const y = new Map(nodes.map((n) => [n.id, n.position.y]))
  return ids.sort((a, b) => (y.get(a) ?? 0) - (y.get(b) ?? 0))
}

function buildChildrenMap(nodes: MindmapXmlNode[], edges: MindmapXmlEdge[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const parentId of new Set(edges.map((edge) => edge.source))) {
    map.set(parentId, getChildIdsOrdered(nodes, edges, parentId))
  }
  return map
}

export function findRootIds(nodes: MindmapXmlNode[], edges: MindmapXmlEdge[]): string[] {
  const targets = new Set(edges.map((e) => e.target))
  return nodes.filter((n) => !targets.has(n.id)).map((n) => n.id)
}

/** Serialize a single <node> element (including its tree subtree). */
function serializeNodeElement(node: MindmapXmlNode, childrenXml: string, depth: number): string {
  const indent = '  '.repeat(depth)
  const descriptor = xmlNodeTypeRegistry.get(node.type ?? '')
  const typeAttrs = descriptor ? descriptor.write(node) : { content: '' }
  const attrs: Record<string, string> = { id: node.id, type: node.type ?? 'text', ...typeAttrs }

  // Generic flags: collapsed / leftCollapsed / rightCollapsed (omitted by default = expanded)
  const genericFlags = ['collapsed', 'leftCollapsed', 'rightCollapsed'] as const
  for (const flag of genericFlags) {
    if ((node.data as Record<string, unknown>)[flag] === true) attrs[flag] = 'true'
  }

  const attrText = Object.entries(attrs)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => ` ${key}="${escapeXml(String(value))}"`)
    .join('')

  if (!childrenXml) {
    return `${indent}<${NODE_TAG}${attrText} />`
  }
  return `${indent}<${NODE_TAG}${attrText}>\n${childrenXml}\n${indent}</${NODE_TAG}>`
}

function serializeSubtree(
  nodeId: string,
  nodesById: Map<string, MindmapXmlNode>,
  childrenOf: Map<string, string[]>,
  depth: number,
): string {
  const node = nodesById.get(nodeId)
  if (!node) return ''

  const childrenXml = (childrenOf.get(nodeId) ?? [])
    .map((childId) => serializeSubtree(childId, nodesById, childrenOf, depth + 1))
    .filter(Boolean)
    .join('\n')

  return serializeNodeElement(node, childrenXml, depth)
}

function textOf(value: string | undefined): string {
  return escapeXml(value ?? '')
}

/** Serialize the metadata section. */
function serializeMetadata(file: MindLaneFile): string {
  const { metadata, mindmap } = file
  const style = mindmap.style
  const styleAttrs = style
    ? ` structureType="${escapeXml(style.structureType)}" visualVariant="${escapeXml(style.visualVariant)}" colorScheme="${escapeXml(style.colorScheme)}"`
    : ''
  return [
    `  <metadata>`,
    `    <fileUuid>${textOf(metadata.fileUuid)}</fileUuid>`,
    `    <title>${textOf(metadata.title)}</title>`,
    `    <createdAt>${textOf(metadata.createdAt)}</createdAt>`,
    `    <updatedAt>${textOf(metadata.updatedAt)}</updatedAt>`,
    `    <viewport x="${textOf(String(mindmap.viewport.x))}" y="${textOf(String(mindmap.viewport.y))}" zoom="${textOf(String(mindmap.viewport.zoom))}" />`,
    `    <style${styleAttrs} />`,
    `  </metadata>`,
  ].join('\n')
}

/** Serialize the assets section. */
function serializeAssets(file: MindLaneFile): string {
  const assets = file.assets ?? []
  if (assets.length === 0) return `  <assets />`
  const lines = assets.map(
    (asset) =>
      `    <asset id="${textOf(asset.id)}" mime="${textOf(asset.mime)}" sha256="${textOf(asset.sha256)}">${asset.data}</asset>`,
  )
  return [`  <assets>`, ...lines, `  </assets>`].join('\n')
}

/**
 * Serialize the normalized file model into a complete XML document (single root
 * <mindlane version="1.0">). The version sits only on the root element;
 * position/edges/layout products are never persisted.
 */
export function serializeMindLaneFile(file: MindLaneFile): string {
  const nodesById = new Map(file.mindmap.nodes.map((n) => [n.id, n]))
  const childrenOf = buildChildrenMap(file.mindmap.nodes as MindmapXmlNode[], file.mindmap.edges)
  const roots = findRootIds(file.mindmap.nodes as MindmapXmlNode[], file.mindmap.edges)
  const mindmapXml = roots.map((rid) => serializeSubtree(rid, nodesById, childrenOf, 2)).join('\n')

  const body = [
    serializeMetadata(file),
    `  <mindmap>`,
    mindmapXml,
    `  </mindmap>`,
    serializeAssets(file),
  ].join('\n')

  return `<${MINDLANE_ROOT_TAG} version="${MINDLANE_XML_VERSION}">\n${body}\n</${MINDLANE_ROOT_TAG}>`
}
