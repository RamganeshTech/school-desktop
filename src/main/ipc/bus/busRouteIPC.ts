// src/main/ipc/busRouteIPC.ts
import { ipcMain } from 'electron'
import type { BusRouteCreateInput, BusRouteUpdateInput, BusRouteFilters, AssignmentInput } from '../../types/busRoute.types'
import { busRouteService } from '../../services/bus/busRouteService'

export function registerBusRouteIPC(): void {
  ipcMain.handle('busRoute:create', (_event, payload: BusRouteCreateInput) => {
    try {
      return { ok: true, data: busRouteService.create(payload) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle(
    'busRoute:addAssignments',
    (_event, routeId: string, schoolId: string, assignments: AssignmentInput[]) => {
      try {
        return { ok: true, data: busRouteService.addAssignments(routeId, schoolId, assignments) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle(
    'busRoute:updateAssignment',
    (_event, routeId: string, schoolId: string, assignmentId: string, payload: any) => {
      try {
        return { ok: true, data: busRouteService.updateAssignment(routeId, schoolId, assignmentId, payload) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle(
    'busRoute:removeAssignment',
    (_event, routeId: string, schoolId: string, assignmentId: string) => {
      try {
        return { ok: true, data: busRouteService.removeAssignment(routeId, schoolId, assignmentId) }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle(
    'busRoute:update',
    (_event, routeId: string, schoolId: string, payload: BusRouteUpdateInput) => {
      try {
        const result = busRouteService.update(routeId, schoolId, payload)
        return { ok: true, data: result.route, stopsReplaced: result.stopsReplaced }
      } catch (error: any) {
        return { ok: false, message: error.message }
      }
    }
  )

  ipcMain.handle('busRoute:getAll', (_event, filters: BusRouteFilters) => {
    try {
      const result = busRouteService.getAll(filters)
      return { ok: true, ...result }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('busRoute:getDropdown', (_event, schoolId: string) => {
    try {
      return { ok: true, data: busRouteService.getDropdown(schoolId) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('busRoute:getById', (_event, routeId: string) => {
    try {
      return { ok: true, data: busRouteService.getById(routeId) }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })

  ipcMain.handle('busRoute:delete', (_event, routeId: string) => {
    try {
      busRouteService.delete(routeId)
      return { ok: true, message: 'Route deleted successfully' }
    } catch (error: any) {
      return { ok: false, message: error.message }
    }
  })
}