import { ipcRenderer, contextBridge } from 'electron'
import { IPC, type MindLaneBridge } from './ipc.js'

const api: MindLaneBridge = {
  mindmap: {
    command: (intent) => ipcRenderer.invoke(IPC.MindmapDocumentCommand, intent),
    onDocumentState: (callback) => {
      const handler = (_event: unknown, state: Parameters<typeof callback>[0]) => callback(state)
      ipcRenderer.on(IPC.MindmapDocumentState, handler)
      return () => {
        ipcRenderer.off(IPC.MindmapDocumentState, handler)
      }
    },
  },
  file: {
    open: () => ipcRenderer.invoke(IPC.FileOpen),
    save: (payload) => ipcRenderer.invoke(IPC.FileSave, payload),
    saveAs: (payload) => ipcRenderer.invoke(IPC.FileSaveAs, payload),
    saveThumbnail: (payload) => ipcRenderer.invoke(IPC.FileSaveThumbnail, payload),
  },
  workspace: {
    openDirectory: () => ipcRenderer.invoke(IPC.WorkspaceOpenDirectory),
    createDirectory: (payload) => ipcRenderer.invoke(IPC.WorkspaceCreateDirectory, payload),
    createFile: (payload) => ipcRenderer.invoke(IPC.WorkspaceCreateFile, payload),
    openFilePath: (payload) => ipcRenderer.invoke(IPC.WorkspaceOpenFilePath, payload),
    getSession: () => ipcRenderer.invoke(IPC.WorkspaceGetSession),
    switchDirectory: (payload) => ipcRenderer.invoke(IPC.WorkspaceSwitch, payload),
    listTree: (payload) => ipcRenderer.invoke(IPC.WorkspaceListTree, payload),
    createSubfolder: (payload) => ipcRenderer.invoke(IPC.WorkspaceCreateSubfolder, payload),
    deleteItem: (payload) => ipcRenderer.invoke(IPC.WorkspaceDeleteItem, payload),
    renameItem: (payload) => ipcRenderer.invoke(IPC.WorkspaceRenameItem, payload),
  },
  settings: {
    load: () => ipcRenderer.invoke(IPC.FileSettingsLoad),
    update: (partial) => ipcRenderer.invoke(IPC.FileSettingsUpdate, partial),
  },
  window: {
    minimize: () => ipcRenderer.invoke(IPC.WindowMinimize),
    toggleMaximize: () => ipcRenderer.invoke(IPC.WindowToggleMaximize),
    close: () => ipcRenderer.invoke(IPC.WindowClose),
    closeConfirmed: () => ipcRenderer.invoke(IPC.WindowCloseConfirmed),
    onBeforeClose: (callback) => {
      const handler = () => callback()
      ipcRenderer.on(IPC.AppBeforeClose, handler)
      return () => {
        ipcRenderer.off(IPC.AppBeforeClose, handler)
      }
    },
  },
  shell: {
    openLogs: () => ipcRenderer.invoke(IPC.ShellOpenLogs),
    openExternal: (url) => ipcRenderer.invoke(IPC.ShellOpenExternal, { url }),
    logError: (message) => ipcRenderer.send(IPC.ShellLogError, message),
    logWarning: (message) => ipcRenderer.send(IPC.ShellLogWarning, message),
    logDebug: (message) => ipcRenderer.send(IPC.ShellLogDebug, message),
  },
}

contextBridge.exposeInMainWorld('mindlane', api)
