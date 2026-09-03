// src/main/services/busRouteService.ts
import { randomUUID } from 'crypto'
import type {
    BusRouteCreateInput,
    BusRouteUpdateInput,
    BusRouteOutput,
    BusRouteFilters,
    AssignmentInput,
    Assignment
} from '../../types/busRoute.types'
import { busRouteRepo } from '../../db/repositories/bus/busRouteRepo'
import { busRepo } from '../../db/repositories/bus/busRepo'

export const busRouteService = {

    create(payload: BusRouteCreateInput): BusRouteOutput {
        if (!payload.schoolId) throw new Error('schoolId is required')
        if (!payload.routeName) throw new Error('routeName is required')
        if (!Array.isArray(payload.stops) || payload.stops.length === 0) {
            throw new Error('At least one stop is required')
        }
        for (const stop of payload.stops) {
            if (!stop.stopName) throw new Error('Each stop must have a stopName')
        }

        return busRouteRepo.create(payload)
    },

    addAssignments(routeId: string, schoolId: string, assignments: AssignmentInput[]): BusRouteOutput {
        if (!schoolId) throw new Error('schoolId is required')
        if (!routeId) throw new Error('routeId is required')
        if (!Array.isArray(assignments) || assignments.length === 0) {
            throw new Error('assignments array is required')
        }

        const route = busRouteRepo.findByIdAndSchool(routeId, schoolId)
        if (!route) throw new Error('Route not found')

        const stopMap = new Map(route.stops.map((s) => [s.stopName, s._id]))

        const unresolved: string[] = []
        const newAssignments: Assignment[] = []

        assignments.forEach((assignment, index) => {
            const { busId, driverId, shift, stopTimings } = assignment

            //   if (!busId || !driverId || !shift) {
            //     unresolved.push(`assignment[${index}]: busId, driverId and shift are required`)
            //     return
            //   }

            if (!busId || !shift) {
                unresolved.push(`assignment[${index}]: busId and shift are required`)
                return
            }

            if (!Array.isArray(stopTimings) || stopTimings.length === 0) {
                unresolved.push(`assignment[${index}]: stopTimings are required`)
                return
            }

            const resolvedTimings: { stopId: string; stopName: string; time: string }[] = []
            for (const entry of stopTimings) {
                const stopId = stopMap.get(entry.stopName)
                if (!stopId) {
                    unresolved.push(`assignment[${index}]: stop "${entry.stopName}" not found in this route`)
                    continue
                }
                resolvedTimings.push({ stopId, stopName: entry.stopName, time: entry.time })
            }

            newAssignments.push({
                _id: randomUUID(),
                busId,
                driverId: driverId || null,
                shift,
                stopTimings: resolvedTimings,
                isActive: true
            })
        })

        if (unresolved.length > 0) throw new Error(unresolved.join('; '))

        const updated = busRouteRepo.updateAssignments(routeId, [...route.assignments, ...newAssignments])
        return updated as BusRouteOutput
    },

    updateAssignment(
        routeId: string,
        schoolId: string,
        assignmentId: string,
        payload: { busId?: string; driverId?: string; shift?: 'pickup' | 'drop'; stopTimings?: { stopName: string; time: string }[] }
    ): BusRouteOutput {
        if (!schoolId) throw new Error('schoolId is required')
        if (!routeId) throw new Error('routeId is required')
        if (!assignmentId) throw new Error('assignmentId is required')

        const route = busRouteRepo.findByIdAndSchool(routeId, schoolId)
        if (!route) throw new Error('Route not found')

        const assignmentIndex = route.assignments.findIndex((a) => a._id === assignmentId)
        if (assignmentIndex === -1) throw new Error('Assignment not found in this route')

        const assignment = { ...route.assignments[assignmentIndex] }

        if (payload.busId !== undefined) assignment.busId = payload.busId
        // if (payload.driverId !== undefined) assignment.driverId = payload.driverId
        if (payload.driverId !== undefined) assignment.driverId = payload.driverId || null
        if (payload.shift !== undefined) assignment.shift = payload.shift

        if (payload.stopTimings !== undefined) {
            if (!Array.isArray(payload.stopTimings) || payload.stopTimings.length === 0) {
                throw new Error('stopTimings must be a non-empty array')
            }

            const stopMap = new Map(route.stops.map((s) => [s.stopName, s._id]))
            const unresolved: string[] = []
            const resolvedTimings: { stopId: string; stopName: string; time: string }[] = []

            for (const entry of payload.stopTimings) {
                const stopId = stopMap.get(entry.stopName)
                if (!stopId) {
                    unresolved.push(entry.stopName)
                    continue
                }
                resolvedTimings.push({ stopId, stopName: entry.stopName, time: entry.time })
            }

            if (unresolved.length > 0) {
                throw new Error(`Stops not found in this route: ${unresolved.join(', ')}`)
            }

            assignment.stopTimings = resolvedTimings
        }

        const updatedAssignments = [...route.assignments]
        updatedAssignments[assignmentIndex] = assignment

        const updated = busRouteRepo.updateAssignments(routeId, updatedAssignments)
        return updated as BusRouteOutput
    },

    removeAssignment(routeId: string, schoolId: string, assignmentId: string): BusRouteOutput {
        if (!schoolId) throw new Error('schoolId is required')
        if (!routeId) throw new Error('routeId is required')
        if (!assignmentId) throw new Error('assignmentId is required')

        const route = busRouteRepo.findByIdAndSchool(routeId, schoolId)
        if (!route) throw new Error('Route not found')

        const exists = route.assignments.some((a) => a._id === assignmentId)
        if (!exists) throw new Error('Assignment not found in this route')

        const filtered = route.assignments.filter((a) => a._id !== assignmentId)
        const updated = busRouteRepo.updateAssignments(routeId, filtered)
        return updated as BusRouteOutput
    },

    update(routeId: string, schoolId: string, payload: BusRouteUpdateInput): { route: BusRouteOutput; stopsReplaced: boolean } {
        if (!schoolId) throw new Error('schoolId is required')
        if (!routeId) throw new Error('routeId is required')

        const existing = busRouteRepo.findByIdAndSchool(routeId, schoolId)
        if (!existing) throw new Error('Route not found')

        if (payload.stops !== undefined) {
            if (!Array.isArray(payload.stops) || payload.stops.length === 0) {
                throw new Error('stops must be a non-empty array')
            }
            for (const stop of payload.stops) {
                if (!stop.stopName) throw new Error('Each stop must have a stopName')
            }
            // NOTE: same caveat as online — replacing stops invalidates existing
            // assignments' stopTimings.stopId references (they point at old stop
            // _ids). Not auto-repaired here, matching online's behavior exactly.
        }

        const updated = busRouteRepo.update(routeId, payload)
        return { route: updated as BusRouteOutput, stopsReplaced: payload.stops !== undefined }
    },

    getAll(filters: BusRouteFilters) {
        if (!filters.schoolId) throw new Error('schoolId is required')
        const page = filters.page ?? 1
        const limit = filters.limit ?? 20

        const { data, total } = busRouteRepo.findAll(filters)
        const hasMore = (page - 1) * limit + data.length < total

        return {
            data,
            pagination: {
                page,
                limit,
                total,
                hasMore,
                totalPages: Math.ceil(total / limit)
            }
        }
    },

    getDropdown(schoolId: string) {
        if (!schoolId) throw new Error('schoolId is required')
        return busRouteRepo.findDropdown(schoolId)
    },

    // Resolves assignments.busId into actual bus summaries — offline equivalent
    // of the online .populate("assignments.busId", ...). No driverId populate,
    // since there's no drivers table offline yet.
    getById(routeId: string) {
        if (!routeId) throw new Error('routeId is required')

        const route = busRouteRepo.findById(routeId)
        if (!route) throw new Error('Route not found')

        const enrichedAssignments = route.assignments.map((a) => {
            const bus = busRepo.findById(a.busId)
            return {
                ...a,
                busId: bus
                    ? { _id: bus._id, busNumber: bus.busNumber, registrationNo: bus.registrationNo }
                    : a.busId
            }
        })

        return { ...route, assignments: enrichedAssignments }
    },

    delete(routeId: string): BusRouteOutput {
        if (!routeId) throw new Error('routeId is required')
        const deleted = busRouteRepo.delete(routeId)
        if (!deleted) throw new Error('Route not found')
        return deleted
    }
}