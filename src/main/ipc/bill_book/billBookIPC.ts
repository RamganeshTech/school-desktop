// src/main/ipc/billBookIPC.ts
import { ipcMain } from 'electron'
import type {
  CreateBillBookPayload,
  UpdateBillBookPayload,
  EditBillNumberPayload,
  DeleteBillBookPayload
} from '../../types/billbook.types'
import { billBookService } from '../../services/bill_book/billBookService'

export function registerBillBookIPC(): void {
  ipcMain.handle('billBook:createBillBook', (_event, payload: CreateBillBookPayload) => {
    return billBookService.createBillBook(payload)
  })

  ipcMain.handle('billBook:getAllBillBooks', (_event, payload: { schoolId: string }) => {
    return billBookService.getAllBillBooks(payload)
  })

  ipcMain.handle('billBook:updateBillBook', (_event, payload: UpdateBillBookPayload) => {
    return billBookService.updateBillBook(payload)
  })

  ipcMain.handle('billBook:editBillNumber', (_event, payload: EditBillNumberPayload) => {
    return billBookService.editBillNumber(payload)
  })

  ipcMain.handle('billBook:deleteBillBook', (_event, payload: DeleteBillBookPayload) => {
    return billBookService.deleteBillBook(payload)
  })
}