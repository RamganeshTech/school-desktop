// src/main/ipc/feeTransactionIPC.ts
import { ipcMain } from 'electron'
import { feeTransactionService } from '../services/feeTransactionService'
import type { 
  GetFeeTransactionsPayload, 
  UpdateChequeStatusPayload 
} from '../types/feeTransaction.types'

export function registerFeeTransactionIPC(): void {
  ipcMain.handle('feeTransaction:getAll', (_event, payload: GetFeeTransactionsPayload) => {
    try {
      return { ok: true, data: feeTransactionService.getAllFeeTransactions(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('feeTransaction:getById', (_event, id: string) => {
    try {
      return { ok: true, data: feeTransactionService.getFeeTransactionById(id) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('feeTransaction:updateChequeStatus', (_event, payload: UpdateChequeStatusPayload) => {
    try {
      const updated = feeTransactionService.updateChequeStatus(payload)
      return { ok: true, data: updated, message: `Payment status updated to '${payload.status}' successfully.` }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}