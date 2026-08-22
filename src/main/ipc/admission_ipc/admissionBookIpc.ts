// src/main/ipc/admissionBookIpc.ts
import { ipcMain } from 'electron'
import { admissionBookService } from '../../services/admission_service/admissionBookService';

export function registerAdmissionBookIpc(): void {
  ipcMain.handle(
    'admissionBook:create',
    (_event, payload: { schoolId: string; bookName: string; startingFormNumber: string; userId: string }) => {
      return admissionBookService.create(
        payload.schoolId,
        payload.bookName,
        payload.startingFormNumber,
        payload.userId
      )
    }
  )

  ipcMain.handle('admissionBook:getAllBySchool', (_event, schoolId: string) => {
    return admissionBookService.getAllBySchool(schoolId)
  })

  ipcMain.handle(
    'admissionBook:update',
    (_event, payload: { id: string; bookName?: string; isActive?: boolean }) => {
      return admissionBookService.update(payload.id, payload.bookName, payload.isActive)
    }
  )

  ipcMain.handle(
    'admissionBook:editFormNumber',
    (_event, payload: { id: string; newFormNumber: string }) => {
      return admissionBookService.editFormNumber(payload.id, payload.newFormNumber)
    }
  )

  ipcMain.handle('admissionBook:delete', (_event, id: string) => {
    return admissionBookService.delete(id)
  })
}