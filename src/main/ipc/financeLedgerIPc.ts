
// src/main/ipc/feeReportIPC.ts
import { ipcMain } from 'electron'
import { financeLedgerService } from '../services/financeLedgerService'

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
}

