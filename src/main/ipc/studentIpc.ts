// src/main/ipc/handlers/studentHandlers.ts
import { ipcMain } from 'electron'
import { CreateStudentPayload, studentService } from '../services/studentService'
import { StudentFilters, StudentUpdateInput } from '../db/repositories/studentRepo'

export function registerStudentIPC(): void {
    ipcMain.handle('student:create', (_event, payload: CreateStudentPayload) => {
        return studentService.create(payload)
    })

    ipcMain.handle(
        'student:update',
        (
            _event,
            id: string,
            payload: StudentUpdateInput & {
                imagePath?: string
                imageOriginalName?: string
                imageMimeType?: string
            }
        ) => {
            return studentService.update(id, payload)
        }
    )

    ipcMain.handle('student:getById', (_event, id: string) => {
        return studentService.getById(id)
    })

    ipcMain.handle('student:delete', (_event, id: string) => {
        return studentService.delete(id)
    })

    ipcMain.handle(
        'student:uploadDocuments',
        (
            _event,
            studentId: string,
            files: { path: string; originalName: string; mimeType: string }[]
        ) => {
            return studentService.uploadDocuments(studentId, files)
        }
    )

    ipcMain.handle('student:deleteDocument', (_event, studentId: string, documentKey: string) => {
        return studentService.deleteDocument(studentId, documentKey)
    })

    ipcMain.handle(
        'student:uploadProfileImage',
        (
            _event,
            studentId: string,
            file: { path: string; originalName: string; mimeType: string }
        ) => {
            return studentService.uploadProfileImage(studentId, file)
        }
    )

    ipcMain.handle('student:getAll', (_event, filters: StudentFilters) => {
        return studentService.getAll(filters)
    })

    ipcMain.handle('student:removeProfileImage', (_event, studentId: string) => {
        return studentService.removeProfileImage(studentId)
    })

    ipcMain.handle('student:assignToParent', (_event, parentId: string, studentId: string) => {
        return studentService.assignToParent(parentId, studentId)
    })

    ipcMain.handle('student:removeFromParent', (_event, parentId: string, studentId: string) => {
        return studentService.removeFromParent(parentId, studentId)
    })
}