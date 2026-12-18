import { app, BrowserWindow, Menu, dialog } from 'electron'
import { DOMParser as LinkedomDOMParser } from 'linkedom'
import { registerXmlDomParser } from '../contracts/mindmapXml/parser.js'
import { FileSystemService } from './fs/index.js'
import {
  loadWindowBounds,
  resolveWindowBounds,
  saveWindowBounds,
  MIN_WIDTH,
  MIN_HEIGHT,
} from './windowState.js'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { IPC } from './ipc.js'
import { logger, RotatingFileSink } from './shared/logger.js'

// The XML parsing kernel is assembled per process: the main process uses linkedom,
// the renderer uses DOMParser; linkedom does not enter the renderer bundle (the
// optional canvas dependency cannot be statically resolved).
registerXmlDomParser(LinkedomDOMParser)

import { registerFsHandlers } from './main/handlers/fs.js'
import { registerSettingsHandlers } from './main/handlers/settings.js'
import { registerShellHandlers } from './main/handlers/shell.js'
import { registerWindowHandlers } from './main/handlers/window.js'
import { registerDocumentHandlers } from './main/handlers/document.js'
import { MindmapDocumentService } from './main/document/documentService.js'
import type { HandlerContext } from './main/handlers/context.js'

const appLog = logger.withContext('app')

let logFileSink: RotatingFileSink | null = null

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '..')

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST

let win: BrowserWindow | null
let forceClose = false

// Crash evidence must land in the log file; the sink attaches once app is ready.
process.on('uncaughtException', (err) => {
  appLog.error('uncaughtException:', err)
})
process.on('unhandledRejection', (reason) => {
  appLog.error('unhandledRejection:', reason)
})

let fsService: FileSystemService
// One document service for the whole app: per-file instances live inside it.
const documentService = new MindmapDocumentService()

function setupApplicationMenu() {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([{ label: app.name, submenu: [{ role: 'quit' }] }]),
    )
  } else {
    Menu.setApplicationMenu(null)
  }
}

function createWindow() {
  const bounds = resolveWindowBounds(loadWindowBounds())
  win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    frame: false,
    icon: path.join(process.env.VITE_PUBLIC, 'assets', 'mindlane-logo.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })

  const browserWindow = win
  browserWindow.on('close', (event) => {
    if (!browserWindow.isDestroyed()) {
      saveWindowBounds(browserWindow.getBounds())
    }
    if (!forceClose) {
      event.preventDefault()
      browserWindow.webContents.send(IPC.AppBeforeClose)
    }
  })

  // Native escape hatch when the renderer hangs or crashes: lets the user
  // force-close the app even if the renderer can't answer, instead of
  // hunting the process down in a terminal.
  let hangDialogOpen = false
  browserWindow.on('unresponsive', () => {
    if (hangDialogOpen || browserWindow.isDestroyed()) return
    hangDialogOpen = true
    void dialog
      .showMessageBox(browserWindow, {
        type: 'warning',
        title: 'MindLane not responding',
        message: 'The application window has stopped responding.',
        detail: 'You can wait for it to recover, or force quit the app.',
        buttons: ['Force quit', 'Wait'],
        defaultId: 1,
        cancelId: 1,
        noLink: true,
      })
      .then(({ response }) => {
        hangDialogOpen = false
        if (response === 0 && !browserWindow.isDestroyed()) {
          forceClose = true
          browserWindow.close()
        }
      })
  })
  browserWindow.on('responsive', () => {
    hangDialogOpen = false
  })
  browserWindow.webContents.on('render-process-gone', (_event, details) => {
    if (browserWindow.isDestroyed()) return
    void dialog
      .showMessageBox(browserWindow, {
        type: 'error',
        title: 'MindLane crashed',
        message: 'The renderer process has exited.',
        detail: `Reason: ${details.reason}. You can reload the page, or close the app.`,
        buttons: ['Close app', 'Reload'],
        defaultId: 1,
        cancelId: 0,
        noLink: true,
      })
      .then(({ response }) => {
        if (browserWindow.isDestroyed()) return
        if (response === 1) {
          browserWindow.webContents.reload()
        } else {
          forceClose = true
          browserWindow.close()
        }
      })
  })

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    if (input.key === 'F12') {
      win?.webContents.toggleDevTools()
      event.preventDefault()
      return
    }
    const ctrlOrCmd = process.platform === 'darwin' ? input.meta : input.control
    if (ctrlOrCmd && input.shift && (input.key === 'I' || input.key === 'i')) {
      win?.webContents.toggleDevTools()
      event.preventDefault()
    }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(async () => {
  const userDataPath = app.getPath('userData')

  // File sink first: every later log line (debug included) lands on disk.
  logFileSink = new RotatingFileSink(path.join(userDataPath, 'logs', 'mindlane.log'))
  logger.setSink(logFileSink)
  appLog.info(
    'Startup: version=%s, platform=%s, arch=%s',
    app.getVersion(),
    process.platform,
    process.arch,
  )

  fsService = new FileSystemService(userDataPath)
  await fsService.initialize()

  const ctx: HandlerContext = {
    fsService,
    getWindow: () => win,
    userDataPath,
    setForceClose: (value: boolean) => {
      forceClose = value
    },
  }

  registerFsHandlers(ctx)
  registerSettingsHandlers(ctx)
  registerShellHandlers(ctx)
  registerWindowHandlers(ctx)
  registerDocumentHandlers(ctx, documentService)

  setupApplicationMenu()
  createWindow()
})
