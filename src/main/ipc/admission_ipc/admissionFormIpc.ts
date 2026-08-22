// src/main/ipc/admissionFormIpc.ts
import { ipcMain } from 'electron'
import { admissionFormService } from '../../services/admission_service/admissionFormService';
import { AdmissionFormFilter,
AdmissionFormOutput,
AdmissionFormStatus } from '../../db/repositories/admission_repo/admissionFormRepo';

export function registerAdmissionFormIpc(): void {
  ipcMain.handle('admissionForm:generateLink', (_event, schoolId: string) => {
    return admissionFormService.generateAdmissionLink(schoolId)
  })

  ipcMain.handle(
    'admissionForm:submitPublic',
    (_event, { id, formData }: { id: string; formData: Record<string, any> }) => {
      return admissionFormService.submitPublicAdmissionForm(id, formData)
    }
  )

  ipcMain.handle(
    'admissionForm:getAllFiltered',
    (_event, filter: AdmissionFormFilter) => {
      return admissionFormService.getAllAdmissionForms(filter)
    }
  )

  ipcMain.handle(
    'admissionForm:getDropdown',
    (_event, payload: { schoolId: string; academicYear?: string; search?: string }) => {
      return admissionFormService.getAdmissionFormsForDropdown(
        payload.schoolId,
        payload.academicYear,
        payload.search
      )
    }
  )

  ipcMain.handle(
    'admissionForm:getSingle',
    (_event, payload: { id?: string; studentId?: string }) => {
      return admissionFormService.getSingleAdmissionForm(payload.id, payload.studentId)
    }
  )

  ipcMain.handle(
    'admissionForm:updateDetails',
    (
      _event,
      payload: {
        identifier: { id?: string; studentId?: string }
        updates: Partial<AdmissionFormOutput>
      }
    ) => {
      return admissionFormService.updateAdmissionFormDetails(payload.identifier, payload.updates)
    }
  )

  ipcMain.handle(
    'admissionForm:updateStatus',
    (
      _event,
      payload: {
        identifier: { id?: string; studentId?: string }
        status: AdmissionFormStatus
      }
    ) => {
      return admissionFormService.updateAdmissionFormStatus(payload.identifier, payload.status)
    }
  )

  ipcMain.handle(
    'admissionForm:linkStudent',
    (_event, payload: { formId: string; studentId: string }) => {
      return admissionFormService.linkStudentToAdmissionForm(payload.formId, payload.studentId)
    }
  )

  ipcMain.handle('admissionForm:delete', (_event, id: string) => {
    return admissionFormService.delete(id)
  })
}