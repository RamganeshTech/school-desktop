// src/main/ipc/sectionIpc.ts
import { ipcMain } from 'electron'
import { sectionRepo } from '../db/repositories/sectionRepo'
import type { SectionCreateInput, SectionUpdateInput } from '../db/repositories/sectionRepo'

export function registerSectionIpc(): void {
  ipcMain.handle('section:getAllByClass', (_event, classId: string) => {
    return sectionRepo.findAllByClass(classId)
  })

  ipcMain.handle('section:getById', (_event, id: string) => {
    return sectionRepo.findById(id)
  })

  ipcMain.handle('section:create', (_event, data: SectionCreateInput) => {
    return sectionRepo.create(data)
  })

  ipcMain.handle(
    'section:update',
    (_event, { id, data }: { id: string; data: SectionUpdateInput }) => {
      return sectionRepo.update(id, data)
    }
  )

  ipcMain.handle('section:delete', (_event, id: string) => {
    return sectionRepo.delete(id)
  })
}