// src/main/ipc/expenseIPC.ts
import { ipcMain } from 'electron'
import { expenseService } from '../services/expenseService'
import type { ExpenseCreateInput, ExpenseUpdateInput, ExpenseFilters, ExpenseFileInput } from '../types/expense.types'

function normalizeFiles(files: ExpenseFileInput[]): ExpenseFileInput[] {
  return (files || []).map((f) => ({
    ...f,
    fileBuffer: f.fileBuffer ? Buffer.from(f.fileBuffer as any) : undefined
  }))
}

export function registerExpenseIPC(): void {
  ipcMain.handle(
    'expense:create',
    (_event, payload: ExpenseCreateInput, files: ExpenseFileInput[], userRole: string | null) => {
      try {
        return { ok: true, data: expenseService.create(payload, normalizeFiles(files), userRole) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('expense:getById', (_event, id: string) => {
    try {
      return { ok: true, data: expenseService.getById(id) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('expense:getAll', (_event, filters: ExpenseFilters) => {
    try {
      const result = expenseService.getAll(filters)
      return { ok: true, ...result }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle(
    'expense:update',
    (
      _event,
      id: string,
      payload: ExpenseUpdateInput & { schoolId: string },
      files: ExpenseFileInput[],
      userRole: string | null,
      updatedBy: string | null
    ) => {
      try {
        return { ok: true, data: expenseService.update(id, payload, normalizeFiles(files), userRole, updatedBy) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('expense:updateStatus', (_event, id: string, status: 'pending' | 'verified') => {
    try {
      return { ok: true, data: expenseService.updateStatus(id, status) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle(
    'expense:deleteProof',
    (_event, expenseId: string, fileKey: string, type: 'bill' | 'workPhoto') => {
      try {
        return { ok: true, data: expenseService.deleteProof(expenseId, fileKey, type) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('expense:delete', (_event, id: string) => {
    try {
      expenseService.delete(id)
      return { ok: true, message: 'Expense deleted successfully' }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}