import { describe, expect, it } from 'vitest'
import { defaultNodeSize } from './nodeSize'

describe('defaultNodeSize', () => {
  it('returns the regular node size for text and unknown types', () => {
    expect(defaultNodeSize('text')).toEqual({ width: 160, height: 40 })
    expect(defaultNodeSize('image')).toEqual({ width: 160, height: 40 })
    expect(defaultNodeSize('unknown')).toEqual({ width: 160, height: 40 })
    expect(defaultNodeSize(undefined)).toEqual({ width: 160, height: 40 })
  })
})
