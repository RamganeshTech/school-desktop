import { ElectronAPI } from '@electron-toolkit/preload'
import { api } from './index'

declare global {
  interface Window {
    electron: ElectronAPI
    // api: unknown
    api: typeof api
  }
}
