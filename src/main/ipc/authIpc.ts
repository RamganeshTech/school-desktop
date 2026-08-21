// src/main/ipc/authIpc.ts
import { ipcMain } from 'electron'
import { authService } from '../services/authService'
import { sessionStorage } from '../services/sessionStorage'

export function registerAuthIpc(): void {
  ipcMain.handle(
    'auth:login',
    async (_event, { userName, password }: { userName: string; password: string }) => {
      const result = await authService.login(userName, password)
      if (result.success && result.token) {
        sessionStorage.save(result.token)
      }
      return result
    }
  )

  ipcMain.handle('auth:logout', (_event, token: string) => {
    authService.logout(token)
    sessionStorage.clear()
    return { success: true }
  })

  ipcMain.handle('auth:validateSession', (_event, token: string) => {
    const user = authService.validateSession(token)
    return { success: !!user, user }
  })

  // Called once on app startup to silently restore a previous session, if any
  ipcMain.handle('auth:restoreSession', () => {
    const token = sessionStorage.load()
    if (!token) return { success: false }

    const user = authService.validateSession(token)
    if (!user) {
      sessionStorage.clear()
      return { success: false }
    }

    return { success: true, user, token }
  })
}