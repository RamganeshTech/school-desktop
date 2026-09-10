
// src/main/ipc/feeReportIPC.ts
import { ipcMain } from 'electron'
import { financeLedgerService } from '../services/financeLedgerService'
import {
  FinanceStatsPayload, FinanceTimelinePayload,
  CollectedFeesStatsPayload,
  RecentFeeActivityPayload,
  OutstandingStatsPayload
} from '../types/financeLedger.types'

export function registerFinanceLedgerIPC(): void {

  // inside your finance ledger handler file
  ipcMain.handle('financeLedger:getAll', (_event, filters) => {
    try {
      return { ok: true, ...financeLedgerService.getAll(filters) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('financeLedger:getById', (_event, id: string) => {
    try {
      return { ok: true, data: financeLedgerService.getById(id) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })


  ipcMain.handle('financeLedger:getStats', (_event, payload: FinanceStatsPayload) => {
    try {
      return { ok: true, ...financeLedgerService.getFinanceStats(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('financeLedger:getTimeline', (_event, payload: FinanceTimelinePayload) => {
    try {
      return { ok: true, data: financeLedgerService.getFinanceTimeline(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('financeLedger:getCollectedFeesStats', (_event, payload: CollectedFeesStatsPayload) => {
    try {
      return { ok: true, data: financeLedgerService.getCollectedFeesStats(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('financeLedger:getRecentActivity', (_event, payload: RecentFeeActivityPayload) => {
    try {
      return { ok: true, data: financeLedgerService.getRecentFeeActivity(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('financeLedger:getOutstandingStats', (_event, payload: OutstandingStatsPayload) => {
    try {
      return { ok: true, data: financeLedgerService.getOutstandingStats(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}

