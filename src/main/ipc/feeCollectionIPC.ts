// src/main/ipc/feeCollectionIPC.ts
import { ipcMain } from 'electron'
import { feeCollectionService } from '../services/feeCollectionService'
import { CollectFeePayload } from '../types/feeCollection.types'

export function registerFeeCollectionIPC(): void {
  ipcMain.handle('feeCollection:collectFee', (_event, payload: CollectFeePayload) => {
    return feeCollectionService.collectFeeAndManageRecord(payload)
  })
}