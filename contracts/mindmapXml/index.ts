/**
 * mindmapXml parsing module: registry / serializer / deserializer.
 * Parse/serialize logic lives in this parsing module, so a format issue is
 * fixed in exactly one place.
 */

export { MindmapXmlError, NODE_TAG } from './types.js'
export type { MindLaneAsset } from './types.js'
export type { DomElementLike, DomNodeLike, ParsedDocumentLike } from './dom.js'
export { escapeXml } from './escape.js'
export { normalizeSelfClosingTags } from './normalize.js'
export { parseXmlStrict } from './parser.js'
export { serializeMindLaneFile } from './serializer.js'
export { deserializeMindLaneFile } from './deserializer.js'
