// src/main/ipc/billRecordIPC.ts
import { ipcMain } from 'electron'
import { GetBillRecordsPayload } from '../../types/billRecord.types'
import { billRecordService } from '../../services/bill_book/billRecordService'

export function registerBillRecordIPC(): void {
  ipcMain.handle('billRecord:getBillRecords', (_event, payload: GetBillRecordsPayload) => {
    return billRecordService.getBillRecords(payload)
  })
}