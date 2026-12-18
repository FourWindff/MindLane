// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Modal } from './Modal'
import { TextPromptDialog } from '@/features/workspace/components/TextPromptDialog'

let container: HTMLDivElement
let root: Root

function render(element: ReactElement): HTMLDivElement {
  act(() => {
    root.render(element)
  })
  return container
}

const noop = () => {}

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

describe('Modal', () => {
  it('renders a labelled dialog with the expected modal semantics', () => {
    render(
      <Modal labelledBy="head" onCancel={noop} onSubmit={noop}>
        <h2 id="head">Title</h2>
      </Modal>,
    )

    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog).toBeTruthy()
    expect(dialog?.getAttribute('aria-labelledby')).toBe('head')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(document.getElementById('head')?.textContent).toBe('Title')
  })

  it('lets the caller add overlay and panel classes', () => {
    render(
      <Modal
        labelledBy="head"
        onCancel={noop}
        backdropClassName="test-backdrop"
        panelClassName="test-panel"
      >
        <h2 id="head">Title</h2>
      </Modal>,
    )

    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.className).toContain('test-panel')
    expect(document.querySelector('.test-backdrop')).toBeTruthy()
  })
})

describe('TextPromptDialog', () => {
  function renderPrompt(props: Partial<Parameters<typeof TextPromptDialog>[0]> = {}) {
    render(
      <TextPromptDialog
        label="New file"
        title="File name"
        onConfirm={noop}
        onCancel={noop}
        {...props}
      />,
    )
    const dialog = document.querySelector('[role="dialog"]')
    const buttons = Array.from(dialog?.querySelectorAll('button') ?? [])
    return { dialog, buttons, confirm: buttons[buttons.length - 1] }
  }

  it('labels the dialog by its title and forwards the prompt fields', () => {
    const { dialog, confirm } = renderPrompt({
      subtitle: 'Description',
      placeholder: "e.g. Today's summary",
      confirmLabel: 'Create file',
      initialValue: 'Initial value',
    })

    const title = dialog?.querySelector('h2')
    expect(dialog?.getAttribute('aria-labelledby')).toBe(title?.getAttribute('id'))
    expect(dialog?.textContent).toContain('New file')
    expect(title?.textContent).toBe('File name')
    expect(dialog?.textContent).toContain('Description')

    const input = dialog?.querySelector('input')
    expect(input?.getAttribute('placeholder')).toBe("e.g. Today's summary")
    expect(input?.value).toBe('Initial value')
    expect(confirm?.textContent).toBe('Create file')
    expect(confirm?.hasAttribute('disabled')).toBe(false)
  })

  it('disables confirm for an empty value, a rejected value or a busy dialog', () => {
    expect(renderPrompt({ initialValue: '  ' }).confirm?.hasAttribute('disabled')).toBe(true)
    act(() => root.unmount())

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    expect(
      renderPrompt({
        initialValue: 'duplicate',
        canSubmit: (value) => value !== 'duplicate',
      }).confirm?.hasAttribute('disabled'),
    ).toBe(true)
    act(() => root.unmount())

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    expect(
      renderPrompt({
        initialValue: 'new name',
        canSubmit: (value) => value !== 'duplicate',
      }).confirm?.hasAttribute('disabled'),
    ).toBe(false)
    act(() => root.unmount())

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    const busy = renderPrompt({ initialValue: 'new name', disabled: true })
    expect(busy.buttons.map((button) => button.hasAttribute('disabled'))).toEqual([true, true])
  })
})
