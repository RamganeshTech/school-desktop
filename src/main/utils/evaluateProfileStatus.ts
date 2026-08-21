// src/main/utils/evaluateProfileStatus.ts
import type { StudentMandatory, StudentNonMandatory } from '../db/repositories/studentRepo'

const EXCLUDED_FIELDS = ['gender', 'dob', 'mobileNumber', 'age']

export function evaluateProfileStatus(data: {
  mandatory?: Partial<StudentMandatory>
  nonMandatory?: Partial<StudentNonMandatory>
}): 'created' | 'profile_pending' | 'completed' {
  let hasEmptyFields = false
  let hasSomeData = false

  const checkCompleteness = (dataObj: Record<string, unknown> | undefined): void => {
    if (!dataObj) {
      hasEmptyFields = true
      return
    }
    for (const [key, value] of Object.entries(dataObj)) {
      if (EXCLUDED_FIELDS.includes(key)) continue
      if (value === null || value === undefined || value === '') {
        hasEmptyFields = true
      } else {
        hasSomeData = true
      }
    }
  }

  checkCompleteness(data.mandatory)
  checkCompleteness(data.nonMandatory)

  if (!hasSomeData) return 'created'
  if (hasEmptyFields) return 'profile_pending'
  return 'completed'
}