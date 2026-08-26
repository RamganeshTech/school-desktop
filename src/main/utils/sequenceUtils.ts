// src/main/utils/sequenceUtils.ts

export function getNextAlphanumericSequence(currentSequence: string): string {
  const trimmedSeq = currentSequence.trim()

  // Regex matches the prefix (anything) and the numbers at the very end
  const match = trimmedSeq.match(/(.*?)(\d+)$/)

  if (!match) {
    // No trailing numbers (e.g. just "REC") — append "1"
    return `${trimmedSeq}1`
  }

  const prefix = match[1]
  const numStr = match[2]

  const nextNum = parseInt(numStr, 10) + 1
  const paddedNum = String(nextNum).padStart(numStr.length, '0')

  return `${prefix}${paddedNum}`
}