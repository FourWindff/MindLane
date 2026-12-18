import type { MindLaneFile } from '../contracts/fileFormat.js'
import type { WorkspaceTreeEntry } from '../contracts/ipc.js'
import type {
  MindmapDocumentCommandResult,
  MindmapDocumentIntent,
  MindmapDocumentState,
} from '../contracts/mindmapDocument/state.js'
import type { AppSettings } from './fs/types.js'

export enum IPC {
  AppBeforeClose = 'app:before-close',

  MindmapDocumentCommand = 'mindmap:document-command',
  MindmapDocumentState = 'mindmap:document-state',

  FileOpen = 'file:open',
  FileSave = 'file:save',
  FileSaveAs = 'file:save-as',
  FileSaveThumbnail = 'file:save-thumbnail',
  FileSettingsLoad = 'file:settings-load',
  FileSettingsUpdate = 'file:settings-update',

  WorkspaceOpenDirectory = 'workspace:open-directory',
  WorkspaceCreateDirectory = 'workspace:create-directory',
  WorkspaceCreateFile = 'workspace:create-file',
  WorkspaceOpenFilePath = 'workspace:open-file-path',
  WorkspaceGetSession = 'workspace:get-session',
  WorkspaceSwitch = 'workspace:switch',
  WorkspaceListTree = 'workspace:list-tree',
  WorkspaceCreateSubfolder = 'workspace:create-subfolder',
  WorkspaceDeleteItem = 'workspace:delete-item',
  WorkspaceRenameItem = 'workspace:rename-item',

  ShellOpenLogs = 'shell:open-logs',
  ShellOpenExternal = 'shell:open-external',
  ShellLogError = 'shell:log-error',
  ShellLogWarning = 'shell:log-warning',
  ShellLogDebug = 'shell:log-debug',

  WindowMinimize = 'window:minimize',
  WindowToggleMaximize = 'window:toggle-maximize',
  WindowClose = 'window:close',
  WindowCloseConfirmed = 'window:close-confirmed',
}

// ---- Result envelope ----
// The result envelope used across the process boundary: returned by operations that can fail;
// reads that cannot fail are not wrapped.

export type IpcResult<T = void> = { ok: true; data: T } | { ok: false; error: string }

// ---- Boundary DTOs ----

export interface WorkspaceSession {
  workspacePath: string | null
  recentWorkspacePaths: string[]
  lastOpenedFilePath: string | null
  restoreLastWorkspaceOnLaunch: boolean
}

// ---- Bridge contract ----
// The only gateway through which the renderer reaches main-process capabilities. The preload
// implementation and the renderer types reference the same declaration; the compiler guards
// that an implementation not satisfying the contract fails to compile.

export type { WorkspaceTreeEntry }

export interface MindLaneBridge {
  mindmap: {
    /** The one command channel into the authoritative document. */
    command: (intent: MindmapDocumentIntent) => Promise<MindmapDocumentCommandResult>
    /** Versioned document state subscription; stale versions are the renderer's to discard. */
    onDocumentState: (callback: (state: MindmapDocumentState) => void) => () => void
  }
  file: {
    open: () => Promise<IpcResult<{ filePath: string; data: MindLaneFile }>>
    save: (payload: {
      filePath: string | null
      data: unknown
    }) => Promise<IpcResult<{ filePath: string; data: MindLaneFile }>>
    saveAs: (payload: {
      data: unknown
    }) => Promise<IpcResult<{ filePath: string; data: MindLaneFile }>>
    saveThumbnail: (payload: {
      filePath: string
      imageData: string
    }) => Promise<IpcResult<{ previewUrl: string }>>
  }
  workspace: {
    openDirectory: () => Promise<IpcResult<{ workspacePath: string }>>
    createDirectory: (payload: { name: string }) => Promise<IpcResult<{ workspacePath: string }>>
    createFile: (payload: {
      workspacePath: string
      name: string
      data: unknown
    }) => Promise<IpcResult<{ filePath: string; data: unknown }>>
    openFilePath: (payload: {
      filePath: string
    }) => Promise<IpcResult<{ filePath: string; data: MindLaneFile }>>
    getSession: () => Promise<WorkspaceSession>
    switchDirectory: (payload: {
      workspacePath: string
    }) => Promise<IpcResult<{ workspacePath: string }>>
    listTree: (payload: { workspacePath: string }) => Promise<IpcResult<WorkspaceTreeEntry[]>>
    createSubfolder: (payload: {
      parentPath: string
      name: string
      workspacePath: string
    }) => Promise<IpcResult<{ path: string }>>
    deleteItem: (payload: {
      targetPath: string
      workspacePath: string
    }) => Promise<{ ok: true } | { ok: false; error: string }>
    renameItem: (payload: {
      oldPath: string
      newName: string
      workspacePath: string
    }) => Promise<IpcResult<{ newPath: string }>>
  }
  settings: {
    load: () => Promise<AppSettings>
    update: (partial: Record<string, unknown>) => Promise<void>
  }
  window: {
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<void>
    close: () => Promise<void>
    closeConfirmed: () => Promise<void>
    onBeforeClose: (callback: () => void) => () => void
  }
  shell: {
    openLogs: () => Promise<{ ok: true }>
    /** Open an external link in the system default browser (http/https only, prevents command injection) */
    openExternal: (url: string) => Promise<{ ok: true } | { ok: false; error: string }>
    /**
     * Fire-and-forget renderer error report: the main process writes it to the
     * diagnostic log under the `renderer` context. No result, the renderer never
     * awaits — renderer errors have no UI outlet (errors live in the log).
     */
    logError: (message: string) => void
    /** Fire-and-forget recoverable renderer warning written to the diagnostic log. */
    logWarning: (message: string) => void
    /** Fire-and-forget renderer debug line written to the diagnostic log. */
    logDebug: (message: string) => void
  }
}
