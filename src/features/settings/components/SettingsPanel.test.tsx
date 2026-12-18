// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPanel } from './SettingsPanel'

const fileActions = {
  workspacePath: null,
  restoreLastWorkspaceOnLaunch: true,
  setRestoreLastWorkspaceOnLaunch: vi.fn(),
  openWorkspaceDirectory: vi.fn(),
  openFile: vi.fn(),
  saveActiveFile: vi.fn(),
  saveActiveFileAs: vi.fn(),
}

vi.mock('./ShortcutsList', () => ({ ShortcutsList: () => null }))

let container: HTMLDivElement
let root: Root

function renderSettings() {
  act(() => {
    root.render(<SettingsPanel fileActions={fileActions} />)
  })
  return container
}

function openTab(label: string) {
  const tab = Array.from(document.querySelectorAll('[role="tab"]')).find((element) =>
    element.textContent?.includes(label),
  ) as HTMLElement | undefined
  expect(tab).toBeTruthy()
  act(() => {
    tab!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
    tab!.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
    tab!.click()
  })
}

beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('SettingsPanel', () => {
  it('exposes only local workspace, editor and about sections', () => {
    renderSettings()
    const labels = Array.from(document.querySelectorAll('[role="tab"]')).map((tab) =>
      tab.textContent?.trim(),
    )
    const text = container.textContent ?? ''

    expect(labels.join(' ')).toContain('Files & Workspace')
    expect(labels.join(' ')).toContain('Editor')
    expect(text).not.toContain('API Key')
    expect(text).not.toContain('AI provider')
    expect(text).not.toContain('Integrations')
    expect(text).not.toContain('Memory palace')
  })

  it('offers local file actions and workspace restore settings', () => {
    renderSettings()
    openTab('Files & Workspace')

    const labels = Array.from(container.querySelectorAll('button')).map((button) =>
      button.textContent?.trim(),
    )
    const text = container.textContent ?? ''

    expect(labels).toEqual(expect.arrayContaining(['Open file', 'Save now', 'Save As']))
    expect(text).toContain('Open the last workspace and file')
    expect(container.querySelector('[role="switch"]')).toBeTruthy()
  })

  it('switches to the editor section with auto-save and shortcuts', () => {
    renderSettings()
    openTab('Editor')

    const text = container.textContent ?? ''
    expect(text).toContain('Auto save')
    expect(text).toContain('Shortcuts')
    expect(container.querySelector('[role="combobox"]')).toBeTruthy()
  })
})
