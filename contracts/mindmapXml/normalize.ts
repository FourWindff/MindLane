/**
 * Tolerant-XML preprocessor: self-closing tag expansion + structural checks.
 *
 * Tolerant HTML parsers (browser DOMParser / linkedom) treat a custom tag's
 * `/>` as ordinary attribute characters — `<node id="a" />` gets swallowed
 * into `<node id="a">` and every following sibling becomes its subtree. Files
 * written by the editor use self-closing node tags, so normalize: every
 * self-closing non-void tag expands to an open/close pair before parsing.
 */

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

const SELF_CLOSING_RE = /<([A-Za-z][A-Za-z0-9_-]*)((?:"[^"]*"|'[^']*'|[^"'>])*?)\s*\/\s*>/g

/** Expand a self-closing non-void tag `<tag … />` into `<tag …></tag>`. */
export function normalizeSelfClosingTags(xml: string): string {
  return xml.replace(SELF_CLOSING_RE, (match, tag: string, attrs: string) => {
    const lower = tag.toLowerCase()
    if (VOID_TAGS.has(lower)) return match
    return `<${tag}${attrs}></${tag}>`
  })
}

/**
 * Structural integrity check for tag pairing (quote-aware; skips
 * comments/CDATA/processing instructions).
 *
 * linkedom's XML mode reports no malformed input (it yields no parsererror) and
 * the browser HTML mode never errors either; to make the `xml_parse_error` code
 * deterministic across environments, the raw text gets one lightweight check:
 * open/close tags must pair and attribute quotes must be closed.
 */
export function checkXmlWellFormed(xml: string): string | null {
  const stack: string[] = []
  let i = 0
  const n = xml.length

  const skipUntil = (needle: string): boolean => {
    const idx = xml.indexOf(needle, i)
    if (idx < 0) return false
    i = idx + needle.length
    return true
  }

  while (i < n) {
    const lt = xml.indexOf('<', i)
    if (lt < 0) break

    // Comment / CDATA / processing instruction: skip to the matching terminator
    if (xml.startsWith('<!--', lt)) {
      if (!skipUntil('-->')) return 'Unclosed comment'
      continue
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      if (!skipUntil(']]>')) return 'Unclosed CDATA'
      continue
    }
    if (xml.startsWith('<?', lt)) {
      if (!skipUntil('?>')) return 'Unclosed processing instruction'
      continue
    }

    // Tag: find the name
    const nameMatch = /^<\/?([A-Za-z][A-Za-z0-9_.:-]*)/.exec(xml.slice(lt))
    if (!nameMatch) {
      return `Unrecognized '<' at position ${lt}`
    }
    const isClose = xml[lt + 1] === '/'
    const name = nameMatch[1]!

    // Quote-aware scan to the end of the tag '>'
    let j = lt + nameMatch[0].length
    let quote: string | null = null
    for (; j < n; j++) {
      const ch = xml[j]!
      if (quote) {
        if (ch === quote) quote = null
        continue
      }
      if (ch === '"' || ch === "'") {
        quote = ch
        continue
      }
      if (ch === '>') break
    }
    if (j >= n) return `Tag <${name}> is not closed`
    const tagBody = xml.slice(lt + nameMatch[0].length, j)
    const selfClosing = /\/\s*$/.test(tagBody)

    if (isClose) {
      const open = stack.pop()
      if (open !== name) {
        return open ? `Tag mismatch: </${name}> closes <${open}>` : `Stray closing tag </${name}>`
      }
    } else if (!selfClosing) {
      stack.push(name)
    }
    i = j + 1
  }

  if (stack.length > 0) {
    return `Tag <${stack[stack.length - 1]}> is not closed`
  }
  return null
}
