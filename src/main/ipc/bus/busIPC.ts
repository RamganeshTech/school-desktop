// src/main/ipc/busIPC.ts
import { ipcMain } from 'electron'
import type { BusFilters, BusUpdateInput, DocumentFileInput } from '../../types/bus.types'
import { busService } from '../../services/bus/busService'

export function registerBusIPC(): void {
  ipcMain.handle(
    'bus:create',
    (_event, payload: any, files: DocumentFileInput[]) => {
      try {
        const normalizedFiles = (files || []).map((f) => ({
          ...f,
          fileBuffer: f.fileBuffer ? Buffer.from(f.fileBuffer as any) : undefined
        }))
        return { ok: true, data: busService.create(payload, normalizedFiles) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('bus:getAll', (_event, filters: BusFilters) => {
    try {
      return { ok: true, data: busService.getAll(filters) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('bus:getDropdown', (_event, schoolId: string) => {
    try {
      return { ok: true, data: busService.getDropdown(schoolId) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('bus:getById', (_event, id: string) => {
    try {
      return { ok: true, data: busService.getById(id) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle(
    'bus:update',
    (_event, id: string, payload: BusUpdateInput, files: DocumentFileInput[]) => {
      try {
        const normalizedFiles = (files || []).map((f) => ({
          ...f,
          fileBuffer: f.fileBuffer ? Buffer.from(f.fileBuffer as any) : undefined
        }))
        return { ok: true, data: busService.update(id, payload, normalizedFiles) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('bus:delete', (_event, id: string) => {
    try {
      busService.delete(id)
      return { ok: true, message: 'Bus deleted' }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle(
    'bus:deleteDocumentAttachment',
    (_event, busId: string, documentId: string, fileKey: string) => {
      try {
        return { ok: true, data: busService.deleteDocumentAttachment(busId, documentId, fileKey) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )
}