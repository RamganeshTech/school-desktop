// src/main/ipc/studentRecordIPC.ts
import { ipcMain } from 'electron'
import { ImportStudentRecordsPayload, studentRecordService } from '../services/studentRecordService'
import { ApproveConcessionPayload, GetAllStudentRecordsPayload, GetStudentRecordPayload, RevertFeeTransactionPayload, UpdateConcessionDetailsPayload, UploadConcessionProofPayload } from '../types/studentrecord.types'
import { ApplyConcessionPayload, CollectFeePayload } from '../types/feeCollection.types'

export interface UpdateStudentRecordNewOldTypePayload {
    schoolId: string
    studentId: string
    academicYear: string
    newOld: 'new' | 'old'
}

export interface DeleteStudentRecordPayload {
    id: string
}

export interface ToggleStudentRecordStatusPayload {
    schoolId: string
    studentId: string
    academicYear: string
    isActive: boolean
}

export function registerStudentRecordIPC(): void {
    ipcMain.handle('studentRecord:getAll', (_event, payload: GetAllStudentRecordsPayload) => {
        return studentRecordService.getAll(payload)
    })

    ipcMain.handle('studentRecord:getById', (_event, payload: GetStudentRecordPayload) => {
        return studentRecordService.getByStudentId(payload)
    })

    ipcMain.handle(
        'studentRecord:updateNewOldType',
        (_event, payload: UpdateStudentRecordNewOldTypePayload) => {
            return studentRecordService.updateStudentRecordNewOldType(payload)
        }
    )

    ipcMain.handle('studentRecord:deleteStudentRecord', (_event, payload: DeleteStudentRecordPayload) => {
        return studentRecordService.deleteStudentRecord(payload)
    })

    ipcMain.handle('studentRecord:deleteAllStudentRecords', (_event, payload: { schoolId: string }) => {
        return studentRecordService.deleteAllStudentRecords(payload)
    })

    ipcMain.handle(
        'studentRecord:toggleStudentRecordStatus',
        (_event, payload: ToggleStudentRecordStatusPayload) => {
            return studentRecordService.toggleStudentRecordStatus(payload)
        }
    )

    ipcMain.handle('studentRecord:assignStudentToClass', (_event, payload) => {
        return studentRecordService.assignStudentToClass(payload)
    })

    ipcMain.handle('studentRecord:removeStudentFromClass', (_event, payload) => {
        return studentRecordService.removeStudentFromClass(payload)
    })

    ipcMain.handle('studentRecord:collectFee', (_event, payload: CollectFeePayload) => {
        return studentRecordService.collectFeeAndManageRecord(payload)
    })

    ipcMain.handle('studentRecord:revertFeeTransaction', (_event, payload: RevertFeeTransactionPayload) => {
        return studentRecordService.revertFeeTransaction(payload)
    })

    ipcMain.handle('studentRecord:applyConcession', (_event, payload: ApplyConcessionPayload) => {
        return studentRecordService.applyConcession(payload)
    })

    ipcMain.handle('studentRecord:updateConcessionDetails', (_event, payload: UpdateConcessionDetailsPayload) => {
        return studentRecordService.updateConcessionDetails(payload)
    })

    ipcMain.handle('studentRecord:uploadConcessionProof', (_event, payload: UploadConcessionProofPayload) => {
        return studentRecordService.uploadConcessionProof(payload)
    })

    ipcMain.handle('studentRecord:approveConcession', (_event, payload: ApproveConcessionPayload) => {
        return studentRecordService.approveConcession(payload)
    })


    ipcMain.handle('studentRecord:pickImportFile', async () => {
        const { dialog } = await import('electron')
        const result = await dialog.showOpenDialog({
            title: 'Select student records import file',
            filters: [{ name: 'Excel Files', extensions: ['xlsx', 'xls'] }],
            properties: ['openFile']
        })
        if (result.canceled || result.filePaths.length === 0) return null
        return result.filePaths[0]
    })

    ipcMain.handle('studentRecord:import', (_event, payload: ImportStudentRecordsPayload) => {
        return studentRecordService.importStudentRecordsFromFile(payload)
    })


    ipcMain.handle('studentRecord:generateUnlockCode', (_event, payload: { schoolId: string; recordId: string }) => {
        return studentRecordService.generateUnlockCode(payload)
    })

    ipcMain.handle('studentRecord:recomputeUnlockedModules', (_event, recordId: string) => {
        return studentRecordService.recomputeUnlockedModules(recordId)
    })
}