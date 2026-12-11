// src/main/ipc/handlers/studentHandlers.ts
import { ipcMain } from 'electron'
import { CreateStudentPayload, studentService } from '../services/studentService'
import { StudentFilters, } from '../db/repositories/studentRepo'

export function registerStudentIPC(): void {
    ipcMain.handle('student:create', (_event, payload: CreateStudentPayload) => {
        return studentService.create(payload)
    })

    ipcMain.handle(
        'student:update',
        // (
        //     _event,
        //     id: string,
        //     payload: StudentUpdateInput & {
        //         imagePath?: string
        //         imageOriginalName?: string
        //         imageMimeType?: string
        //     }
        // ) => {
        //     return studentService.update(id, payload)
        // }

        (_event, id: string, payload: any) => {
            const normalizedPayload = {
                ...payload,
                imageBuffer: payload.imageBuffer ? Buffer.from(payload.imageBuffer) : undefined
            }
            return studentService.update(id, normalizedPayload)
        }
    )

    ipcMain.handle('student:getById', (_event, id: string) => {
        return studentService.getById(id)
    })

    ipcMain.handle('student:delete', (_event, id: string) => {
        return studentService.delete(id)
    })

    ipcMain.handle('student:deleteAll', (_event, schoolId: string) => {
        return studentService.deleteAll(schoolId)
    })

    ipcMain.handle(
        'student:uploadDocuments',
        (
            _event,
            studentId: string,
            files: { path: string; fileBuffer?: Uint8Array; originalName: string; mimeType: string }[]
        ) => {
            const normalizedFiles = files.map((f) => ({
                path: f.path || '',
                fileBuffer: f.fileBuffer ? Buffer.from(f.fileBuffer) : undefined,  // Converts to Node.js Buffer
                originalName: f.originalName,
                mimeType: f.mimeType
            }))
            return studentService.uploadDocuments(studentId, normalizedFiles)
        }
    )

    ipcMain.handle('student:deleteDocument', (_event, studentId: string, documentKey: string) => {
        return studentService.deleteDocument(studentId, documentKey)
    })

    // ipcMain.handle(
    //     'student:uploadProfileImage',
    //     (
    //         _event,
    //         studentId: string,
    //         file: { path: string; originalName: string; mimeType: string }
    //     ) => {
    //         return studentService.uploadProfileImage(studentId, file)
    //     }
    // )

    ipcMain.handle(
        'student:uploadProfileImage',
        (_event, studentId: string, file: { fileBuffer: Uint8Array; originalName: string; mimeType: string }) => {
            const normalizedFile = { ...file, fileBuffer: Buffer.from(file.fileBuffer) }
            return studentService.uploadProfileImage(studentId, normalizedFile)
        })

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


    ipcMain.handle('student:pickImportFile', async () => {
        const { dialog } = await import('electron')
        const result = await dialog.showOpenDialog({
            title: 'Select student import file',
            filters: [{ name: 'Excel Files', extensions: ['xlsx', 'xls'] }],
            properties: ['openFile']
        })
        if (result.canceled || result.filePaths.length === 0) return null
        return result.filePaths[0]
    })

    ipcMain.handle('student:import', (_event, payload: { schoolId: string; filePath: string }) => {
        return studentService.importStudentsFromFile(payload.schoolId, payload.filePath)
    })
}