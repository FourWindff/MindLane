import { describe, it, expect } from 'vitest'
import { deserializeMindLaneFile } from './deserializer'

const fullXml = `<mindlane version="1.0">
  <metadata>
    <fileUuid>bb29af86-1ae4-4e53-ac4a-9d23113b123e</fileUuid>
    <title>Product plan</title>
    <createdAt>2026-08-07T03:31:41.477Z</createdAt>
    <updatedAt>2026-08-16T15:08:22.553Z</updatedAt>
    <viewport x="10" y="-5" zoom="0.8" />
    <style structureType="mindmap" visualVariant="card" colorScheme="rainbow" />
  </metadata>
  <mindmap>
    <node id="root" type="text" content="Central Topic">
      <node id="aherncoskp" type="text" content="Parent node" collapsed="true">
        <node id="eu_sdpop" type="text" content="Child node 1" />
      </node>
      <node id="123asd23" type="image" asset="a1" alt="Architecture diagram" width="400" height="300" />
    </node>
  </mindmap>
  <assets>
    <asset id="a1" mime="image/png" sha256="d2c…">iVBORw0KGgo=</asset>
  </assets>
</mindlane>`

describe('deserializeMindLaneFile', () => {
  it('parses metadata, mindmap, style, viewport and assets', async () => {
    const file = await deserializeMindLaneFile(fullXml)

    expect(file.version).toBe('1.0')
    expect(file.metadata).toMatchObject({
      fileUuid: 'bb29af86-1ae4-4e53-ac4a-9d23113b123e',
      title: 'Product plan',
      createdAt: '2026-08-07T03:31:41.477Z',
    })
    expect(file.mindmap.viewport).toEqual({ x: 10, y: -5, zoom: 0.8 })
    expect(file.mindmap.style).toEqual({
      structureType: 'mindmap',
      visualVariant: 'card',
      colorScheme: 'rainbow',
    })
    expect(file.mindmap.nodes).toHaveLength(4)
    expect(file.mindmap.edges).toHaveLength(3)
    expect(file.mindmap.nodes[0]!.id).toBe('root')
    expect(file.assets).toEqual([
      { id: 'a1', mime: 'image/png', sha256: 'd2c…', data: 'iVBORw0KGgo=' },
    ])
  })

  it('parses image nodes with asset reference', async () => {
    const file = await deserializeMindLaneFile(fullXml)
    const image = file.mindmap.nodes.find((node) => node.type === 'image')
    expect(image?.data).toMatchObject({ assetId: 'a1', width: 400, height: 300 })
  })

  it('positions are not persisted (all zero, layout recomputes)', async () => {
    const file = await deserializeMindLaneFile(fullXml)
    for (const node of file.mindmap.nodes) {
      expect(node.position).toEqual({ x: 0, y: 0 })
    }
  })

  it('rejects non-mindlane root', async () => {
    await expect(deserializeMindLaneFile('<foo />')).rejects.toMatchObject({
      code: 'xml_parse_error',
    })
  })

  it('rejects wrong version', async () => {
    await expect(
      deserializeMindLaneFile('<mindlane version="2.0"><mindmap /></mindlane>'),
    ).rejects.toMatchObject({ code: 'xml_parse_error' })
  })

  it('rejects multi-root mindmap', async () => {
    await expect(
      deserializeMindLaneFile(
        `<mindlane version="1.0"><mindmap><node id="root" type="text" content="a" /><node id="b" type="text" content="c" /></mindmap></mindlane>`,
      ),
    ).rejects.toMatchObject({ code: 'tree_invalid' })
  })

  it('rejects a mindmap whose root id is not root', async () => {
    await expect(
      deserializeMindLaneFile(
        `<mindlane version="1.0"><mindmap><node id="x" type="text" content="a" /></mindmap></mindlane>`,
      ),
    ).rejects.toMatchObject({ code: 'tree_invalid' })
  })

  it('rejects unknown node types', async () => {
    await expect(
      deserializeMindLaneFile(
        `<mindlane version="1.0"><mindmap><node id="root" type="palace" content="x" /></mindmap></mindlane>`,
      ),
    ).rejects.toMatchObject({ code: 'invalid_type' })
  })

  it('rejects image nodes without an asset', async () => {
    await expect(
      deserializeMindLaneFile(
        `<mindlane version="1.0"><mindmap><node id="root" type="image" /></mindmap></mindlane>`,
      ),
    ).rejects.toMatchObject({ code: 'asset_not_found' })
  })

  it('rejects duplicate ids', async () => {
    await expect(
      deserializeMindLaneFile(
        `<mindlane version="1.0"><mindmap><node id="root" type="text" content="a"><node id="x" type="text" content="b" /><node id="x" type="text" content="c" /></node></mindmap></mindlane>`,
      ),
    ).rejects.toMatchObject({ code: 'tree_invalid' })
  })

  it('rejects malformed XML and empty content', async () => {
    await expect(deserializeMindLaneFile('   ')).rejects.toMatchObject({ code: 'empty_xml' })
    await expect(deserializeMindLaneFile('<mindlane><mindmap>')).rejects.toMatchObject({
      code: 'xml_parse_error',
    })
  })

  it('ignores an old documents section instead of failing', async () => {
    const xml = fullXml.replace('</mindlane>', '  <documents />\n</mindlane>')
    const file = await deserializeMindLaneFile(xml)
    expect(file.metadata.title).toBe('Product plan')
    expect(file).not.toHaveProperty('documents')
  })
})
