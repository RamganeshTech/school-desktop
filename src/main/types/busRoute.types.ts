// src/main/types/busRoute.types.ts

export interface Stop {
  _id: string
  stopName: string
  landmark?: string | null
  order: number
  latitude: number | null
  longitude: number | null
  googlePlaceId: string | null
}

export interface StopTiming {
  stopId: string
  stopName: string
  time: string
}

export interface Assignment {
  _id: string
  busId: string
  driverId: string | null
  shift: 'pickup' | 'drop'
  stopTimings: StopTiming[]
  isActive: boolean
}

export interface BusRouteCreateInput {
  schoolId: string
  routeName: string
  routeNo?: string
  stops: Omit<Stop, '_id'>[]
  feeAmount?: number | null
  feeFrequency?: 'term' | 'monthly' | 'annual'
}

export interface BusRouteUpdateInput {
  routeName?: string
  routeNo?: string
  stops?: Omit<Stop, '_id'>[]
  feeAmount?: number | null
  feeFrequency?: 'term' | 'monthly' | 'annual'
}

export interface BusRouteOutput {
  _id: string
  schoolId: string
  routeNo: string
  routeName: string
  stops: Stop[]
  assignments: Assignment[]
  feeAmount: number | null
  feeFrequency: 'term' | 'monthly' | 'annual'
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export interface BusRouteFilters {
  schoolId: string
  search?: string
  minFee?: number
  maxFee?: number
  page?: number
  limit?: number
}

export interface AssignmentInput {
  busId: string
  driverId: string
  shift: 'pickup' | 'drop'
  stopTimings: { stopName: string; time: string }[]
}