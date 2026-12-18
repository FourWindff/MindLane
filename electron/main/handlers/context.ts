import type { BrowserWindow } from 'electron'
import type { FileSystemService } from '../../fs/index.js'

/**
 * The dependency carrier shared by all handler modules. Modules construct no services
 * themselves - they take the dependencies assembled by main.ts.
 */
export interface HandlerContext {
  fsService: FileSystemService
  getWindow: () => BrowserWindow | null
  userDataPath: string
  setForceClose: (value: boolean) => void
}
