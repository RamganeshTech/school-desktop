// src/main/ipc/dialogIpc.ts
import { ipcMain, dialog, BrowserWindow } from 'electron'

export function registerDialogIpc(): void {
  ipcMain.handle('dialog:selectFile', async (event, filters?: { name: string; extensions: string[] }[]) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return null

    const result = await dialog.showOpenDialog(window, {
      properties: ['openFile'],
      filters: filters ?? [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
    })

    if (result.canceled || result.filePaths.length === 0) return null

    const filePath = result.filePaths[0]
    const fileName = filePath.split(/[/\\]/).pop() ?? 'file'

    return { path: filePath, name: fileName }
  })
}