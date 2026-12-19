// src/main/ipc/classIpc.ts
import { BrowserWindow, dialog, ipcMain } from 'electron'
import { classRepo } from '../db/repositories/classRepo'
import type { ClassCreateInput, ClassUpdateInput } from '../db/repositories/classRepo'

export function registerClassIpc(): void {
  ipcMain.handle('class:getAll', (_event, schoolId: string) => {
    return classRepo.findAll(schoolId)
  })

  ipcMain.handle('class:getById', (_event, id: string) => {
    return classRepo.findById(id)
  })

  ipcMain.handle('class:create', (_event, data: ClassCreateInput) => {
    return classRepo.create(data)
  })

  ipcMain.handle(
    'class:update',
    (_event, { id, data }: { id: string; data: ClassUpdateInput }) => {
      return classRepo.update(id, data)
    }
  )

  ipcMain.handle('class:delete', (_event, id: string) => {
    return classRepo.delete(id)
  })

  ipcMain.handle('class:deleteWithSections', (_event, id: string) => {
    return classRepo.deleteWithSections(id)
  })

  ipcMain.handle('class:deleteAll', (_event, schoolId: string) => {
    return classRepo.deleteAll(schoolId)
  })


  // 🛑 IMPORT EXCEL HANDLER
  ipcMain.handle('class:importExcel', async (event, schoolId: string) => {
    try {
      const win = BrowserWindow.fromWebContents(event.sender);

      const result = await dialog.showOpenDialog(win!, {
        title: 'Select Exported Classes & Sections Excel File',
        properties: ['openFile'],
        filters: [
          { name: 'Excel Files', extensions: ['xlsx', 'xls'] }
        ]
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { ok: false, canceled: true };
      }

      const filePath = result.filePaths[0];
      const stats = await classRepo.importClassesAndSectionsFromExcel(filePath, schoolId);

      return { ok: true, data: stats };
    } catch (error: any) {
      console.error('Failed to import classes and sections:', error);
      return { ok: false, message: error.message || 'An error occurred during import' };
    }
  });
}