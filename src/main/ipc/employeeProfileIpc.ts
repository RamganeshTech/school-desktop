import { ipcMain } from 'electron'
import { employeeProfileRepo } from '../db/repositories/employeeProfileRepo'
import { employeeProfileService } from '../services/employeeProfileService'

export function registerEmployeeProfileIpc(): void {
  ipcMain.handle('employeeProfile:upsert', async (_event, userId: string, data: any) => {
    try {
      // Rehydrate Buffers from frontend Uint8Arrays
      if (data.panFile) data.panFile.fileBuffer = Buffer.from(data.panFile.fileBuffer)
      if (data.aadhaarFile) data.aadhaarFile.fileBuffer = Buffer.from(data.aadhaarFile.fileBuffer)
      if (data.appointmentLetterFile) data.appointmentLetterFile.fileBuffer = Buffer.from(data.appointmentLetterFile.fileBuffer)
      if (data.salarySlipFile) data.salarySlipFile.fileBuffer = Buffer.from(data.salarySlipFile.fileBuffer)
      
      if (data.newDocuments) {
        data.newDocuments = data.newDocuments.map((f: any) => ({
          ...f, fileBuffer: Buffer.from(f.fileBuffer)
        }))
      }

      const result = await employeeProfileService.upsertProfile(userId, data)
      return { ok: true, data: result }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('employeeProfile:getByUserId', (_event, userId: string) => {
    try {
      const data = employeeProfileRepo.findByUserId(userId)
      return { ok: true, data }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('employeeProfile:getAll', (_event, schoolId: string, filters: any) => {
    try {
      const data = employeeProfileRepo.findAll(schoolId, filters)
      return { ok: true, data }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('employeeProfile:deleteDoc', (_event, userId: string, field: string) => {
    try {
      const data = employeeProfileService.deleteSpecificDocument(userId, field)
      return { ok: true, data }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('employeeProfile:deleteGeneralDoc', (_event, userId: string, docKey: string) => {
    try {
      const data = employeeProfileService.deleteGeneralDocument(userId, docKey)
      return { ok: true, data }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('employeeProfile:deleteSalarySlip', (_event, userId: string, slipId: string) => {
    try {
      const data = employeeProfileService.deleteSalarySlip(userId, slipId)
      return { ok: true, data }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}