// src/main/ipc/schoolIpc.ts
import { ipcMain } from 'electron'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { schoolService } from '../services/schoolService'
import type { AcademicTermDate, SchoolInput } from '../db/repositories/schoolRepo'

export function registerSchoolIpc(): void {
  ipcMain.handle('school:getCurrent', () => {
    return schoolRepo.getCurrent()
  })

  ipcMain.handle('school:getById', (_event, id: string) => {
    return schoolRepo.findById(id)
  })

  ipcMain.handle('school:create', (_event, data: SchoolInput) => {
    return schoolService.create(data)
  })

  ipcMain.handle(
    'school:update',
    (_event, { id, data }: { id: string; data: Partial<SchoolInput> }) => {
      return schoolService.update(id, data)
    }
  )

  // add to schoolIpc.ts
  ipcMain.handle(
    'school:updateAcademicTermDates',
    (_event, { id, entry }: { id: string; entry: AcademicTermDate }) => {
      return schoolService.updateAcademicTermDates(id, entry)
    }
  )

  ipcMain.handle(
    'school:deleteAcademicTermDates',
    (_event, { id, academicYear }: { id: string; academicYear: string }) => {
      return schoolService.deleteAcademicTermDates(id, academicYear)
    }
  )

  ipcMain.handle(
    'school:updateLogo',
    (_event, { id, file }: { id: string; file: { path: string; originalName: string; mimeType: string } }) => {
      return schoolService.updateLogo(id, file)
    }
  )

  ipcMain.handle(
    'school:updateSocialPlatform',
    (_event, { id, platform, link }: { id: string; platform: string; link: string }) => {
      return schoolService.updateSocialPlatform(id, platform, link)
    }
  )

  ipcMain.handle('school:getSocialPlatforms', (_event, id: string) => {
    return schoolService.getSocialPlatforms(id)
  })


  ipcMain.handle('school:generateSigningKeys', (_event, payload: { schoolId: string; force?: boolean }) => {
    return schoolService.generateSigningKeys(payload.schoolId, payload.force ?? false)
  })

  ipcMain.handle('school:getSigningKeyInfo', (_event, schoolId: string) => {
    return schoolService.getSigningKeyInfo(schoolId)
  })

  ipcMain.handle('school:delete', (_event, id: string) => {
    return schoolService.delete(id)
  })
}