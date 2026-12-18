/**
 * Type and error contracts of the mindmapXml protocol module.
 *
 * XML is the file storage format; this module is the single boundary for
 * parse/serialize/validate.
 */

/** Parse/validation error codes. */
export type MindmapXmlErrorCode =
  | 'xml_parse_error'
  | 'empty_xml'
  | 'block_not_found'
  | 'invalid_type'
  | 'tree_invalid'
  | 'asset_not_found'

export const MINDLANE_XML_VERSION = '1.0'

/** Root tag name (parsed case-insensitively). */
export const MINDLANE_ROOT_TAG = 'mindlane'

/** Tree node tag name. */
export const NODE_TAG = 'node'

/** Embedded image asset (base64 data, no data: prefix). */
export interface MindLaneAsset {
  id: string
  mime: string
  sha256: string
  /** base64-encoded image data */
  data: string
}

/**
 * Parse/validation failure exception. All malformed input maps to an error code
 * through this exception, never thrown bare.
 */
export class MindmapXmlError extends Error {
  readonly code: MindmapXmlErrorCode

  constructor(code: MindmapXmlErrorCode, message: string) {
    super(message)
    this.name = 'MindmapXmlError'
    this.code = code
  }
}

/**
 * Minimal parser-agnostic element view for the node registry's type-specific
 * readers (keeps the concrete DOM implementation out of the registry).
 */
export interface XmlElementLike {
  /** Tag name (lowercase) */
  tag: string
  attrs: Record<string, string>
  /** Direct text content (trimmed) */
  text: string
  /** Type-specific child elements (excluding <node> tree children) */
  elements: XmlElementLike[]
}

/**
 * Minimal node shape the XML layer reads and writes. ReactFlow's `Node` is
 * structurally assignable to it, so the renderer can hand its live nodes to the
 * serializer without an adapter; the contracts layer stays UI-free.
 */
export interface MindmapXmlNode {
  id: string
  type?: string
  position: { x: number; y: number }
  data: Record<string, unknown>
}

/** Minimal edge shape the XML layer reads (ReactFlow's `Edge` assigns to it). */
export interface MindmapXmlEdge {
  id: string
  source: string
  target: string
  type?: string
}
