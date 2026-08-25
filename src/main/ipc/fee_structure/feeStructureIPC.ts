// src/main/ipc/feeStructureIPC.ts
import { ipcMain } from 'electron'
import type {
  SetFeeStructurePayload,
  GetFeeStructureByClassPayload,
  DeleteFeeStructurePayload
} from '../../types/feeStructure.types'
import { feeStructureService } from '../../services/fee_structure/feeStructureService'

export function registerFeeStructureIPC(): void {
  ipcMain.handle('feeStructure:setFeeStructure', (_event, payload: SetFeeStructurePayload) => {
    return feeStructureService.setFeeStructure(payload)
  })

  ipcMain.handle('feeStructure:getFeeStructureByClass', (_event, payload: GetFeeStructureByClassPayload) => {
    return feeStructureService.getFeeStructureByClass(payload)
  })

  ipcMain.handle('feeStructure:deleteFeeStructure', (_event, payload: DeleteFeeStructurePayload) => {
    return feeStructureService.deleteFeeStructure(payload)
  })
}