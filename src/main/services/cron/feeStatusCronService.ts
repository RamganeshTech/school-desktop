// // src/main/services/feeStatusCronService.ts
// import cron from 'node-cron'
// import { feeStructureConfigRepo } from "../../db/repositories/fee_structure/feeStructureConfigRepo"
// import { schoolRepo } from "../../db/repositories/schoolRepo"
// import { studentRecordRepo } from "../../db/repositories/studentRecordRepo"
// import { computeFeeStatus } from "../studentRecordService"

// const TERM_KEYS = ['firstTerm', 'secondTerm', 'thirdTerm'] as const

// function isSameCalendarDay(a: Date, b: Date): boolean {
//   return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
// }

// // Reuses the exact same computeFeeStatus already defined in the fee-collection
// // service — imported here, not duplicated, so the "paid/unpaid" rule stays
// // in exactly one place.

// interface TermStartMatch {
//   schoolId: string
//   academicYear: string
// }

// // Finds every (school, academicYear) pair where ANY term start date falls on
// // `targetDate` (date-only comparison). Called once per day for the normal
// // cron run, and once per day-in-range for the startup catch-up sweep.
// function findTermStartMatches(targetDate: Date): TermStartMatch[] {
//   const schools = schoolRepo.findAllWithTermDates()
//   const matches: TermStartMatch[] = []

//   for (const school of schools) {
//     for (const yearEntry of school.academicTermDates ?? []) {
//       const termDates = TERM_KEYS.map((k) => yearEntry[k]).filter(Boolean)
//       const matchesToday = termDates.some((d: string) => isSameCalendarDay(new Date(d), targetDate))
//       if (matchesToday) {
//         matches.push({ schoolId: school._id, academicYear: String(yearEntry.academicYear) })
//       }
//     }
//   }

//   return matches
// }

// function recomputeForSchoolYear(schoolId: string, academicYear: string): { matched: number; updated: number } {
//   const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
//   if (!feeConfig || !feeConfig.feeHeads?.length) {
//     console.warn(`[FeeStatus Cron] Skipping school ${schoolId} — no FeeStructureConfig found.`)
//     return { matched: 0, updated: 0 }
//   }

//   const school = schoolRepo.findById(schoolId)
//   if (!school) return { matched: 0, updated: 0 }

//   const records = studentRecordRepo.findActiveForFeeStatusRecompute(schoolId, academicYear)
//   if (records.length === 0) return { matched: 0, updated: 0 }

//   const updates: { _id: string; feeStatus: 'paid' | 'unpaid' }[] = []

//   for (const record of records) {
//     const newStatus = computeFeeStatus(
//       feeConfig.feeHeads,
//       record.dues,
//       (school as any).academicTermDates,
//       academicYear
//     )
//     // computeFeeStatus can return null (no term active yet) — only write
//     // when it resolved to an actual paid/unpaid value that differs from
//     // what's stored, matching the online "only write real changes" rule.
//     if (newStatus !== null && newStatus !== record.feeStatus) {
//       updates.push({ _id: record._id, feeStatus: newStatus })
//     }
//   }

//   const updatedCount = studentRecordRepo.bulkUpdateFeeStatus(updates)
//   return { matched: records.length, updated: updatedCount }
// }

// function runRecomputeForDate(targetDate: Date, label: string): void {
//   const jobStartedAt = Date.now()
//   console.log(`[FeeStatus Cron] Starting ${label} recompute for ${targetDate.toDateString()}...`)

//   try {
//     const matches = findTermStartMatches(targetDate)

//     if (matches.length === 0) {
//       console.log(`[FeeStatus Cron] No schools have a term starting on ${targetDate.toDateString()}. Nothing to do.`)
//       return
//     }

//     let totalMatched = 0
//     let totalUpdated = 0

//     for (const match of matches) {
//       const result = recomputeForSchoolYear(match.schoolId, match.academicYear)
//       totalMatched += result.matched
//       totalUpdated += result.updated
//       console.log(
//         `[FeeStatus Cron] School ${match.schoolId} / Year ${match.academicYear} — checked ${result.matched}, updated ${result.updated}`
//       )
//     }

//     console.log(
//       `[FeeStatus Cron] Completed (${label}). Matches: ${matches.length}, checked: ${totalMatched}, updated: ${totalUpdated}, took ${Date.now() - jobStartedAt}ms`
//     )
//   } catch (error: any) {
//     console.error(`[FeeStatus Cron] Job failed (${label}):`, error)
//   }
// }

// export const feeStatusCronService = {

//   runToday(): void {
//     runRecomputeForDate(new Date(), 'daily 2AM')
//   },

//   // Startup catch-up: since the app isn't always running at 2 AM, sweep the
//   // last N days so a missed overnight run doesn't leave stale statuses.
//   // Idempotent — re-running an already-correct day just finds zero diffs.
//   runStartupCatchUp(daysBack = 7): void {
//     const today = new Date()
//     for (let i = 0; i < daysBack; i++) {
//       const d = new Date(today)
//       d.setDate(d.getDate() - i)
//       runRecomputeForDate(d, `startup catch-up (day -${i})`)
//     }
//   },

//   schedule(): void {
//     cron.schedule('0 2 * * *', () => {
//       this.runToday()
//     })
//     console.log('[FeeStatus Cron] Scheduled to run daily at 2:00 AM.')
//   }
// }



// src/main/services/feeStatusCronService.ts
import cron from 'node-cron'
import { feeStructureConfigRepo } from '../../db/repositories/fee_structure/feeStructureConfigRepo'
import { schoolRepo } from '../../db/repositories/schoolRepo'
import { studentRecordRepo } from '../../db/repositories/studentRecordRepo'
import { computeFeeStatus } from '../studentRecordService'

const TERM_KEYS = ['firstTerm', 'secondTerm', 'thirdTerm'] as const

interface SchoolYearMatch {
  schoolId: string
  academicYear: string
}

// Finds every (school, academicYear) pair where ANY term-start date falls
// strictly between that school's lastFeeStatusRecomputeAt and now. If never
// run before (null), treats it as "check everything up to today" — an open
// lower bound, so a brand-new school's past term dates are still caught.
function findSchoolYearsNeedingRecompute(): SchoolYearMatch[] {
  const schools = schoolRepo.findAllWithTermDatesAndRecomputeStamp()
  const now = Date.now()
  const matches: SchoolYearMatch[] = []

  for (const school of schools) {
    const since = school.lastFeeStatusRecomputeAt ?? 0

    for (const yearEntry of school.academicTermDates ?? []) {
      const termDates = TERM_KEYS
        .map((k) => yearEntry[k])
        .filter(Boolean)
        .map((d: string) => new Date(d).getTime())

      const anyTermCrossedSinceLastRun = termDates.some((t) => t > since && t <= now)

      if (anyTermCrossedSinceLastRun) {
        matches.push({ schoolId: school._id, academicYear: String(yearEntry.academicYear) })
      }
    }
  }

  return matches
}

function recomputeForSchoolYear(schoolId: string, academicYear: string): { matched: number; updated: number } {
  const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
  if (!feeConfig || !feeConfig.feeHeads?.length) {
    console.warn(`[FeeStatus Cron] Skipping school ${schoolId} — no FeeStructureConfig found.`)
    return { matched: 0, updated: 0 }
  }

  const school = schoolRepo.findById(schoolId)
  if (!school) return { matched: 0, updated: 0 }

  const records = studentRecordRepo.findActiveForFeeStatusRecompute(schoolId, academicYear)
  if (records.length === 0) return { matched: 0, updated: 0 }

  const updates: { _id: string; feeStatus: 'paid' | 'unpaid' }[] = []

  for (const record of records) {
    const newStatus = computeFeeStatus(
      feeConfig.feeHeads,
      record.dues,
      (school as any).academicTermDates,
      academicYear
    )
    if (newStatus !== null && newStatus !== record.feeStatus) {
      updates.push({ _id: record._id, feeStatus: newStatus })
    }
  }

  const updatedCount = studentRecordRepo.bulkUpdateFeeStatus(updates)
  return { matched: records.length, updated: updatedCount }
}

export const feeStatusCronService = {

  // Single entrypoint — used for BOTH the 2 AM schedule and the startup run.
  // Cheap on a normal day (no school-year has crossed a term boundary since
  // last run), correctly catches up after any gap (app closed for a day, a
  // week, or a month) since the check is "since last run," not "last N days."
  runCheck(): void {
    const jobStartedAt = Date.now()
    console.log('[FeeStatus Cron] Checking for school-years needing fee status recompute...')

    try {
      const matches = findSchoolYearsNeedingRecompute()

      if (matches.length === 0) {
        console.log('[FeeStatus Cron] No school-years have crossed a term boundary since last run.')
        return
      }

      const touchedSchoolIds = new Set<string>()
      let totalMatched = 0
      let totalUpdated = 0

      for (const match of matches) {
        const result = recomputeForSchoolYear(match.schoolId, match.academicYear)
        touchedSchoolIds.add(match.schoolId)
        totalMatched += result.matched
        totalUpdated += result.updated
        console.log(
          `[FeeStatus Cron] School ${match.schoolId} / Year ${match.academicYear} — checked ${result.matched}, updated ${result.updated}`
        )
      }

      // Stamp each touched school once, even if it matched multiple years this run
      for (const schoolId of touchedSchoolIds) {
        schoolRepo.updateLastFeeStatusRecomputeAt(schoolId, jobStartedAt)
      }

      console.log(
        `[FeeStatus Cron] Completed. School-years matched: ${matches.length}, records checked: ${totalMatched}, updated: ${totalUpdated}, took ${Date.now() - jobStartedAt}ms`
      )
    } catch (error: any) {
      console.error('[FeeStatus Cron] Job failed:', error)
    }
  },

  schedule(): void {
    cron.schedule('0 2 * * *', () => {
      this.runCheck()
    })
    console.log('[FeeStatus Cron] Scheduled to run daily at 2:00 AM.')
  }
}