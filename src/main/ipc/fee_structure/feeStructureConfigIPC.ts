// src/main/ipc/feeStructureConfigIPC.ts
import { ipcMain } from 'electron'
import type { UpsertFeeConfigPayload, GetFeeConfigPayload } from '../../types/feeStructureConfig.types'
import { feeStructureConfigService } from '../../services/fee_structure/feeStructureConfigService'

export function registerFeeStructureConfigIPC(): void {
  ipcMain.handle('feeStructureConfig:upsertFeeConfig', (_event, payload: UpsertFeeConfigPayload) => {
    return feeStructureConfigService.upsertFeeConfig(payload)
  })

  ipcMain.handle('feeStructureConfig:getFeeConfig', (_event, payload: GetFeeConfigPayload) => {
    return feeStructureConfigService.getFeeConfig(payload)
  })
}