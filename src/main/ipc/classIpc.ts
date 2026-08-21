// src/main/ipc/classIpc.ts
import { ipcMain } from 'electron'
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
}