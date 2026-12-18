import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import ReactDOMServer from 'react-dom/server'

let runEffect: (() => void | (() => void)) | undefined

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>()
  return {
    ...actual,
    useEffect: (effect: () => void | (() => void)) => {
      runEffect = effect
    },
  }
})

import { MindmapToolbar } from './Toolbar'

class TestElement {
  constructor(private readonly selector: string | null = null) {}

  closest(selector: string) {
    return selector === this.selector ? this : null
  }
}

const defaultProps = {
  onAddChild: vi.fn(),
  onAddSibling: vi.fn(),
  onRemove: vi.fn(),
  onUndo: vi.fn(),
  onRedo: vi.fn(),
  onOpenSettings: vi.fn(),
  onSwitchWorkspace: vi.fn(),
  onSave: vi.fn(),
  onCenterRoot: vi.fn(),
  onToggleStylePanel: vi.fn(),
  canAddChild: true,
  canAddSibling: true,
  canRemove: true,
  canUndo: true,
  canRedo: true,
  stylePanelOpen: false,
  stylePanel: null,
}

describe('MindmapToolbar style panel dismissal', () => {
  let pointerDown: ((event: { target: unknown }) => void) | undefined
  const addEventListener = vi.fn((type: string, listener: (event: { target: unknown }) => void) => {
    if (type === 'pointerdown') pointerDown = listener
  })
  const removeEventListener = vi.fn()

  beforeEach(() => {
    runEffect = undefined
    pointerDown = undefined
    addEventListener.mockClear()
    removeEventListener.mockClear()
    vi.stubGlobal('Element', TestElement)
    vi.stubGlobal('window', { addEventListener, removeEventListener })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function mount(open: boolean, onToggleStylePanel = vi.fn(), stylePanel?: ReactNode) {
    MindmapToolbar({
      ...defaultProps,
      onToggleStylePanel,
      stylePanelOpen: open,
      stylePanel,
    })
    return { cleanup: runEffect?.(), onToggleStylePanel }
  }

  it('closes the open style panel when another area is used', () => {
    const { cleanup, onToggleStylePanel } = mount(true)

    pointerDown?.({ target: new TestElement() })

    expect(onToggleStylePanel).toHaveBeenCalledOnce()
    cleanup?.()
    expect(removeEventListener).toHaveBeenCalledWith('pointerdown', pointerDown, true)
  })

  it.each(['[data-style-panel]', '[aria-label="Mindmap style"]'])(
    'keeps the style panel open for interactions matching %s',
    (selector) => {
      const { onToggleStylePanel } = mount(true)

      pointerDown?.({ target: new TestElement(selector) })

      expect(onToggleStylePanel).not.toHaveBeenCalled()
    },
  )

  it('does not register a listener while the style panel is closed', () => {
    mount(false)

    expect(addEventListener).not.toHaveBeenCalled()
  })

  it('renders the core actions without AI or linked-file entries', () => {
    const html = ReactDOMServer.renderToString(<MindmapToolbar {...defaultProps} />)

    expect(html).toContain('aria-label="Undo"')
    expect(html).toContain('aria-label="Save"')
    expect(html).toContain('aria-label="Mindmap style"')
    expect(html).not.toContain('Show chat')
    expect(html).not.toContain('Linked files')
  })
})
