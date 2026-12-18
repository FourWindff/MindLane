import type { IpcResult, WorkspaceTreeEntry } from '../ipc.js'

// Boundary DTOs and the result envelope are declared once in the contracts module; the main-process fs domain re-exports and reuses the same types.
export type { IpcResult, WorkspaceTreeEntry }

export interface AppSettings {
  editor: {
    autoSaveIntervalMs: number
  }
  /** Upper bound on the recent workspace path list (name kept for history; it applies to workspaces, not files). */
  recentFilesMax: number
  lastWorkspacePath: string | null
  recentWorkspacePaths: string[]
  restoreLastWorkspaceOnLaunch: boolean
  filePathsByUuid: Record<string, string>
}

export interface WorkspaceState {
  lastOpenedFilePath: string | null
}

export const DEFAULT_SETTINGS: AppSettings = {
  editor: {
    autoSaveIntervalMs: 30_000,
  },
  recentFilesMax: 10,
  lastWorkspacePath: null,
  recentWorkspacePaths: [],
  restoreLastWorkspaceOnLaunch: true,
  filePathsByUuid: {},
}
