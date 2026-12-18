import fs from 'node:fs'
import path from 'node:path'
import { atomicWrite } from './atomicWrite.js'
import { isWithinWorkspace } from './paths.js'
import { fail } from './ipcResult.js'
import { isMindLaneFile } from './constants.js'
import type { IpcResult, WorkspaceState } from './types.js'

export const DEFAULT_WORKSPACE_STATE: WorkspaceState = {
  lastOpenedFilePath: null,
}

/** Coerce an untrusted value into a valid `lastOpenedFilePath` (string or null). */
export function coerceLastOpenedFilePath(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

const STATE_FILE = 'state.json'
const MINDLANE_DIR = '.mindlane'

export class Workspace {
  private writeQueue = new Map<string, Promise<void>>()

  private statePath(workspacePath: string): string {
    return path.join(workspacePath, MINDLANE_DIR, STATE_FILE)
  }

  async load(workspacePath: string): Promise<IpcResult<WorkspaceState>> {
    const pending = this.writeQueue.get(workspacePath)
    if (pending) await pending
    return this.loadFromDisk(workspacePath)
  }

  /** Record the last opened file. */
  async openFile(workspacePath: string, filePath: string): Promise<IpcResult<void>> {
    return this.saveState(workspacePath, async () => ({ lastOpenedFilePath: filePath }))
  }

  async clearLastOpenedFile(workspacePath: string): Promise<IpcResult<void>> {
    return this.saveState(workspacePath, async () => ({
      lastOpenedFilePath: null,
    }))
  }

  /**
   * One-time migration helper: write legacy workspace-scoped keys that were
   * previously stored in global settings.json. The written state is still
   * subject to the normal validation rules on the next load.
   */
  async migrateLegacyState(
    workspacePath: string,
    partial: Partial<WorkspaceState>,
  ): Promise<IpcResult<void>> {
    return this.saveState(workspacePath, async () => partial)
  }

  private async saveState(
    workspacePath: string,
    updater: () => Promise<Partial<WorkspaceState>>,
  ): Promise<IpcResult<void>> {
    const previous = this.writeQueue.get(workspacePath) ?? Promise.resolve()
    const operation = previous
      .catch(() => {})
      .then(async () => {
        const partial = await updater()
        const current = await this.loadFromDisk(workspacePath)
        const next: WorkspaceState = {
          ...(current.ok ? current.data : { ...DEFAULT_WORKSPACE_STATE }),
          ...partial,
        }
        const statePath = this.statePath(workspacePath)
        await fs.promises.mkdir(path.dirname(statePath), { recursive: true })
        await atomicWrite(statePath, JSON.stringify(next, null, 2))
      })
    this.writeQueue.set(workspacePath, operation)
    try {
      await operation
      return { ok: true, data: undefined }
    } catch (e) {
      return fail(e)
    } finally {
      if (this.writeQueue.get(workspacePath) === operation) {
        this.writeQueue.delete(workspacePath)
      }
    }
  }

  private async loadFromDisk(workspacePath: string): Promise<IpcResult<WorkspaceState>> {
    const statePath = this.statePath(workspacePath)
    try {
      if (fs.existsSync(statePath)) {
        const raw = await fs.promises.readFile(statePath, 'utf-8')
        const parsed = JSON.parse(raw) as Partial<WorkspaceState>
        const rawLastOpenedFilePath = coerceLastOpenedFilePath(parsed.lastOpenedFilePath)
        const lastOpenedFilePath = this.resolveLastOpenedFilePath(
          rawLastOpenedFilePath,
          workspacePath,
        )
        const corrected = lastOpenedFilePath !== rawLastOpenedFilePath
        const merged: WorkspaceState = {
          lastOpenedFilePath,
        }
        if (corrected) {
          await atomicWrite(statePath, JSON.stringify(merged, null, 2))
        }
        return { ok: true, data: { ...merged } }
      }
    } catch {
      // fall through to defaults
    }
    return { ok: true, data: { ...DEFAULT_WORKSPACE_STATE } }
  }

  private resolveLastOpenedFilePath(
    candidate: string | null,
    workspacePath: string,
  ): string | null {
    if (
      candidate &&
      this.pathExists(candidate) &&
      isMindLaneFile(candidate) &&
      isWithinWorkspace(candidate, workspacePath)
    ) {
      return candidate
    }
    return null
  }

  private pathExists(filePath: string): boolean {
    try {
      return fs.existsSync(filePath)
    } catch {
      return false
    }
  }
}
