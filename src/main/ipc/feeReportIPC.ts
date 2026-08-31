// src/main/ipc/feeReportIPC.ts
import { ipcMain } from 'electron'
import { feeReportService } from '../services/feeReportService'
import type { GetFeeReportPayload } from '../types/feeReport.types'

export function registerFeeReportIPC(): void {
  ipcMain.handle('feeReport:generate', (_event, payload: GetFeeReportPayload) => {
    try {
      return { ok: true, data: feeReportService.generateFeeCollectionReport(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}