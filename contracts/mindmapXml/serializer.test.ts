import { describe, it, expect } from 'vitest'
import { createEmptyFile, type MindLaneFile } from '../fileFormat.js'
import type { MindmapXmlEdge, MindmapXmlNode } from './types.js'
import { serializeMindLaneFile } from './serializer'
import { deserializeMindLaneFile } from './deserializer'

function makeNodes(
  ...specs: Array<{ id: string; type: string; label?: string }>
): MindmapXmlNode[] {
  return specs.map((s) => ({
    id: s.id,
    type: s.type,
    position: { x: 100, y: 200 },
    data: { label: s.label ?? '' },
  }))
}

describe('serializeMindLaneFile', () => {
  it('produces a single-root document with metadata, mindmap and assets sections', () => {
    const file = createEmptyFile('Test title')
    const xml = serializeMindLaneFile(file)

    expect(xml.startsWith('<mindlane version="1.0">')).toBe(true)
    expect(xml.endsWith('</mindlane>')).toBe(true)
    expect(xml).toContain('<metadata>')
    expect(xml).toContain('<mindmap>')
    expect(xml).toContain('<assets />')
    expect(xml).not.toContain('<documents')
    expect(xml).toContain('<node id="root" type="text" content="Central Topic" />')
    // The version sits only on the root element
    expect(xml.match(/version=/g)).toHaveLength(1)
  })

  it('does not serialize positions, edges or layout products', () => {
    const file = createEmptyFile('Test')
    file.mindmap.nodes[0]!.position = { x: 42, y: 43 }
    ;(file.mindmap.nodes[0]!.data as Record<string, unknown>).depth = 5
    ;(file.mindmap.nodes[0]!.data as Record<string, unknown>).branchIndex = 3
    ;(file.mindmap.nodes[0]!.data as Record<string, unknown>).side = 'right'
    file.mindmap.edges = [{ id: 'e1', source: 'root', target: 'ghost', type: 'mindmap' }]
    const xml = serializeMindLaneFile(file)

    expect(xml).not.toContain('position')
    expect(xml).not.toMatch(/x="42"|y="43"/)
    expect(xml).not.toContain('depth')
    expect(xml).not.toContain('branchIndex')
    expect(xml).not.toContain('side')
    expect(xml).not.toContain('"e1"')
  })

  it('escapes special characters in content and title', () => {
    const file = createEmptyFile('Title & "quotes"')
    file.metadata.title = 'a < b > c & "d" \'e\''
    ;(file.mindmap.nodes[0]!.data as { label: string }).label = 'x < y & z "q"'
    const xml = serializeMindLaneFile(file)
    expect(xml).toContain('a &lt; b &gt; c &amp; &quot;d&quot; &apos;e&apos;')
    expect(xml).toContain('x &lt; y &amp; z &quot;q&quot;')
  })

  it('serializes embedded image assets', () => {
    const file = createEmptyFile('Test')
    file.assets = [{ id: 'a1', mime: 'image/png', sha256: 'deadbeef', data: 'iVBORw0KGgo=' }]
    const xml = serializeMindLaneFile(file)
    expect(xml).toContain('<asset id="a1" mime="image/png" sha256="deadbeef">iVBORw0KGgo=</asset>')
  })

  it('roundtrips through deserializeMindLaneFile byte-identically', async () => {
    const file = createEmptyFile('Product plan')
    const nodes = makeNodes(
      { id: 'root', type: 'text', label: 'Central Topic' },
      { id: 'a1', type: 'text', label: 'Branch A' },
      { id: 'a2', type: 'text', label: 'Child node & special <chars>' },
      { id: 'b1', type: 'text', label: 'Branch B' },
    )
    const edges: MindmapXmlEdge[] = [
      { id: 'e-r-a1', source: 'root', target: 'a1', type: 'mindmap' },
      { id: 'e-a1-a2', source: 'a1', target: 'a2', type: 'mindmap' },
      { id: 'e-r-b1', source: 'root', target: 'b1', type: 'mindmap' },
    ]
    ;(nodes[1]!.data as Record<string, unknown>).collapsed = true
    ;(nodes[0]!.data as Record<string, unknown>).leftCollapsed = true
    ;(nodes[0]!.data as Record<string, unknown>).rightCollapsed = true
    file.mindmap.nodes = nodes as MindLaneFile['mindmap']['nodes']
    file.mindmap.edges = edges
    file.mindmap.viewport = { x: 12, y: -3, zoom: 0.7 }
    file.mindmap.style = {
      structureType: 'mindmap',
      visualVariant: 'minimal',
      colorScheme: 'ocean',
    }
    file.assets = [{ id: 'img1', mime: 'image/jpeg', sha256: 'h1', data: 'QUJD' }]

    const xml1 = serializeMindLaneFile(file)
    const parsed = await deserializeMindLaneFile(xml1)

    expect(parsed.metadata).toEqual(file.metadata)
    expect(parsed.mindmap.viewport).toEqual(file.mindmap.viewport)
    expect(parsed.mindmap.style).toEqual(file.mindmap.style)
    expect(parsed.assets).toEqual(file.assets)

    const labels = new Map(
      parsed.mindmap.nodes.map((n) => [n.id, (n.data as { label: string }).label]),
    )
    expect(labels.get('root')).toBe('Central Topic')
    expect(labels.get('a2')).toBe('Child node & special <chars>')
    expect(
      (parsed.mindmap.nodes.find((n) => n.id === 'a1')!.data as { collapsed?: boolean }).collapsed,
    ).toBe(true)
    const rootData = parsed.mindmap.nodes.find((n) => n.id === 'root')!.data as {
      leftCollapsed?: boolean
      rightCollapsed?: boolean
    }
    expect(rootData.leftCollapsed).toBe(true)
    expect(rootData.rightCollapsed).toBe(true)

    const parsedBack = await deserializeMindLaneFile(xml1)
    expect(serializeMindLaneFile(parsedBack)).toBe(xml1)
  })

  it('serializes image nodes with asset ref and no src/imageUrl', async () => {
    const file = createEmptyFile('Test')
    file.mindmap.nodes = [
      { id: 'root', type: 'text', position: { x: 0, y: 0 }, data: { label: 'root' } },
      {
        id: 'i1',
        type: 'image',
        position: { x: 0, y: 0 },
        data: { assetId: 'a1', alt: 'Architecture diagram', width: 400, height: 300 },
      },
    ]
    file.mindmap.edges = [{ id: 'e-r-i1', source: 'root', target: 'i1', type: 'mindmap' }]
    const xml = serializeMindLaneFile(file)
    expect(xml).toContain(
      '<node id="i1" type="image" asset="a1" alt="Architecture diagram" width="400" height="300" />',
    )
    expect(xml).not.toContain('src=')
    expect(xml).not.toContain('imageUrl')
  })
})

describe('visual sibling order (edge order may diverge)', () => {
  const nodes: MindmapXmlNode[] = [
    { id: 'root', type: 'text', position: { x: 0, y: 0 }, data: { label: 'Center' } },
    { id: 'a', type: 'text', position: { x: 200, y: 0 }, data: { label: 'a' } },
    { id: 'above', type: 'text', position: { x: 200, y: 50 }, data: { label: 'above' } },
    { id: 'b', type: 'text', position: { x: 200, y: 100 }, data: { label: 'b' } },
  ]
  const edges: MindmapXmlEdge[] = [
    { id: 'eA', source: 'root', target: 'a', type: 'mindmap' },
    { id: 'eB', source: 'root', target: 'b', type: 'mindmap' },
    { id: 'eAbove', source: 'root', target: 'above', type: 'mindmap' },
  ]

  it('save -> load round-trip keeps visual sibling order', async () => {
    const file = createEmptyFile('Test')
    file.mindmap.nodes = nodes as unknown as MindLaneFile['mindmap']['nodes']
    file.mindmap.edges = edges as unknown as MindLaneFile['mindmap']['edges']
    const xml = serializeMindLaneFile(file)
    const reloaded = await deserializeMindLaneFile(xml)
    const rootEdges = reloaded.mindmap.edges.filter((e) => e.source === 'root')
    expect(rootEdges.map((e) => e.target)).toEqual(['a', 'above', 'b'])
  })
})
