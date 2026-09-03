// src/main/db/repositories/busRouteRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'
import type { BusRouteCreateInput, BusRouteUpdateInput, BusRouteOutput, BusRouteFilters, Stop, Assignment } from '../../../types/busRoute.types'

function parseRow(row: any): BusRouteOutput {
  return {
    ...row,
    stops: row.stops ? JSON.parse(row.stops) : [],
    assignments: row.assignments ? JSON.parse(row.assignments) : [],
    isActive: !!row.isActive
  }
}

function getNextRouteNo(schoolId: string, year: number): string {
  const prefix = `RU-${year}-`
  const lastRoute = db
    .prepare(
      `SELECT routeNo FROM bus_routes WHERE schoolId = ? AND routeNo LIKE ? ORDER BY routeNo DESC LIMIT 1`
    )
    .get(schoolId, `${prefix}%`) as { routeNo: string } | undefined

  let nextNumber = 0
  if (lastRoute?.routeNo) {
    const lastNumberStr = lastRoute.routeNo.split('-').pop()
    const lastNumber = parseInt(lastNumberStr || '', 10)
    if (!isNaN(lastNumber)) nextNumber = lastNumber + 1
  }

  return `${prefix}${String(nextNumber).padStart(3, '0')}`
}

export const busRouteRepo = {

  create(input: BusRouteCreateInput): BusRouteOutput {
    const _id = randomUUID()
    const now = Date.now()
    // const routeNo = getNextRouteNo(input.schoolId, new Date().getFullYear())
    const routeNo = input.routeNo?.trim() ? input.routeNo.trim() : getNextRouteNo(input.schoolId, new Date().getFullYear())

    const stopsWithIds: Stop[] = input.stops.map((s) => ({
      _id: randomUUID(),
      stopName: s.stopName,
      landmark: s.landmark ?? null,
      order: s.order,
      latitude: s.latitude ?? null,
      longitude: s.longitude ?? null,
      googlePlaceId: s.googlePlaceId ?? null
    }))

    db.prepare(
      `
      INSERT INTO bus_routes (
        _id, schoolId, routeNo, routeName, stops, assignments,
        feeAmount, feeFrequency, isActive, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @routeNo, @routeName, @stops, '[]',
        @feeAmount, @feeFrequency, 1, @createdAt, @updatedAt
      )
      `
    ).run({
      _id,
      schoolId: input.schoolId,
      routeNo,
      routeName: input.routeName,
      stops: JSON.stringify(stopsWithIds),
      feeAmount: input.feeAmount ?? null,
      feeFrequency: input.feeFrequency ?? 'term',
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as BusRouteOutput
  },

  findById(_id: string): BusRouteOutput | null {
    const row = db.prepare(`SELECT * FROM bus_routes WHERE _id = ?`).get(_id)
    return row ? parseRow(row) : null
  },

  findByIdAndSchool(_id: string, schoolId: string): BusRouteOutput | null {
    const row = db.prepare(`SELECT * FROM bus_routes WHERE _id = ? AND schoolId = ?`).get(_id, schoolId)
    return row ? parseRow(row) : null
  },

  findAll(filters: BusRouteFilters): { data: BusRouteOutput[]; total: number } {
    const page = filters.page ?? 1
    const limit = filters.limit ?? 20

    const where: string[] = ['schoolId = @schoolId']
    const params: Record<string, any> = { schoolId: filters.schoolId }

    if (filters.search) {
      where.push('(routeNo LIKE @search OR routeName LIKE @search)')
      params.search = `%${filters.search}%`
    }
    if (filters.minFee !== undefined) {
      where.push('feeAmount >= @minFee')
      params.minFee = filters.minFee
    }
    if (filters.maxFee !== undefined) {
      where.push('feeAmount <= @maxFee')
      params.maxFee = filters.maxFee
    }

    const whereClause = `WHERE ${where.join(' AND ')}`

    const total = (
      db.prepare(`SELECT COUNT(*) as count FROM bus_routes ${whereClause}`).get(params) as { count: number }
    ).count

    const offset = (page - 1) * limit
    const rows = db
      .prepare(`SELECT * FROM bus_routes ${whereClause} ORDER BY createdAt DESC LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit, offset })

    return { data: rows.map(parseRow), total }
  },

  findDropdown(schoolId: string): { _id: string; routeName: string; routeNo: string; schoolId: string; feeAmount: number | null }[] {
    const rows = db
      .prepare(`SELECT _id, routeName, routeNo, schoolId, feeAmount FROM bus_routes WHERE schoolId = ? ORDER BY createdAt DESC`)
      .all(schoolId) as any[]
    return rows
  },

  update(_id: string, input: BusRouteUpdateInput): BusRouteOutput | null {
    const existing = db.prepare('SELECT * FROM bus_routes WHERE _id = ?').get(_id) as any
    if (!existing) return null

    let stopsJson = existing.stops
    if (input.stops !== undefined) {
      const stopsWithIds: Stop[] = input.stops.map((s) => ({
        _id: randomUUID(),
        stopName: s.stopName,
        landmark: s.landmark ?? null,
        order: s.order,
        latitude: s.latitude ?? null,
        longitude: s.longitude ?? null,
        googlePlaceId: s.googlePlaceId ?? null
      }))
      stopsJson = JSON.stringify(stopsWithIds)
    }

    db.prepare(
      `
      UPDATE bus_routes SET
        routeName = @routeName,
        routeNo = @routeNo,
        stops = @stops,
        feeAmount = @feeAmount,
        feeFrequency = @feeFrequency,
        updatedAt = @updatedAt
      WHERE _id = @_id
      `
    ).run({
      _id,
      routeName: input.routeName !== undefined ? input.routeName : existing.routeName,
      routeNo: input.routeNo !== undefined ? input.routeNo : existing.routeNo, // <-- ADD THIS LINE
      stops: stopsJson,
      feeAmount: input.feeAmount !== undefined ? input.feeAmount : existing.feeAmount,
      feeFrequency: input.feeFrequency !== undefined ? input.feeFrequency : existing.feeFrequency,
      updatedAt: Date.now()
    })

    return this.findById(_id)
  },

  updateAssignments(_id: string, assignments: Assignment[]): BusRouteOutput | null {
    db.prepare(
      `UPDATE bus_routes SET assignments = @assignments, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({
      _id,
      assignments: JSON.stringify(assignments),
      updatedAt: Date.now()
    })
    return this.findById(_id)
  },

  delete(_id: string): BusRouteOutput | null {
    const route = this.findById(_id)
    if (!route) return null
    db.prepare('DELETE FROM bus_routes WHERE _id = ?').run(_id)
    return route
  }
}