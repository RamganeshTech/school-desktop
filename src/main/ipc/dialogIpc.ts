// src/main/ipc/dialogIpc.ts
import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs' // 🌟 Added fs to allow copying files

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

  // 2. 🌟 NEW: Save File (used for downloading PDFs/Images)
  ipcMain.handle('dialog:saveFile', async (event, sourcePath: string, defaultName: string) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return null

    // Open the native OS "Save As" dialog
    const result = await dialog.showSaveDialog(window, {
      defaultPath: defaultName,
      title: 'Save File'
    })

    // If the user clicks "Cancel" on the dialog
    if (result.canceled || !result.filePath) return { success: false }

    // Copy the internal file to the user's chosen destination
    try {
      fs.copyFileSync(sourcePath, result.filePath)
      return { success: true, savedPath: result.filePath }
    } catch (error: any) {
      throw new Error('Failed to copy file: ' + error.message)
    }
  })
}