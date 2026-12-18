import { createMindmapStore, type MindmapStore } from './store'
import { MindmapEditor } from './editor'
import type { MindLaneFile } from '@contracts/fileFormat'

/**
 * The view-side instance behind one open file: the projected store (fed by the
 * main-process document) and the editor facade that sends commands. The
 * authoritative document and its history live in the main-process document
 * service, keyed by fileUuid; the instance here lives as long as the file stays
 * open so switching the active file never rebuilds the view or the history.
 */
export class OpenFile {
  key: string
  readonly store: MindmapStore
  readonly editor: MindmapEditor

  constructor(key: string) {
    this.key = key
    this.store = createMindmapStore()
    this.editor = new MindmapEditor(this.store)
  }

  load(filePath: string, data: MindLaneFile, workspacePath: string | null): void {
    this.store.getState().loadFile(filePath, data, workspacePath)
  }

  dispose(): void {
    this.editor.cancelPendingDeletes()
    this.store.getState().dispose()
  }
}
