
// src/main/ipc/feeReportIPC.ts
import { ipcMain } from 'electron'
import { globalSearchService } from '../services/globalSearchService';

export function registerGlobalSearchIPC(): void {
  // inside a globalSearchIPC.ts / or wherever you group misc handlers
ipcMain.handle('globalSearch:search', (_event, payload: { schoolId: string; q: string }) => {
    try {
        return { ok: true, data: globalSearchService.search(payload.schoolId, payload.q) }
    } catch (error: any) {
        return { ok: false, message: error.message }
    }
})
}

