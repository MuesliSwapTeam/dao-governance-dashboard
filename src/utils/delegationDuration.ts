const MS_PER_MINUTE = 60 * 1000
const MS_PER_HOUR = 60 * MS_PER_MINUTE
const MS_PER_DAY = 24 * MS_PER_HOUR
const MS_PER_WEEK = 7 * MS_PER_DAY

export type DurationUnit = "minutes" | "hours" | "days" | "weeks"

const MIN_DURATION_MINUTES = 4

export const DURATION_UNIT_CONFIG: Record<
  DurationUnit,
  { label: string; min: number; max: number; msPerUnit: number }
> = {
  minutes: { label: "Minutes", min: MIN_DURATION_MINUTES, max: 43200, msPerUnit: MS_PER_MINUTE },
  hours: { label: "Hours", min: 1, max: 720, msPerUnit: MS_PER_HOUR },
  days: { label: "Days", min: 1, max: 364, msPerUnit: MS_PER_DAY },
  weeks: { label: "Weeks", min: 1, max: 52, msPerUnit: MS_PER_WEEK },
}

export function getDelegateUntil(
  durationValue: number,
  unit: DurationUnit,
): number {
  const config = DURATION_UNIT_CONFIG[unit]
  const clamped = Math.max(config.min, Math.min(config.max, durationValue))
  const durationMs = clamped * config.msPerUnit
  const minMs = MIN_DURATION_MINUTES * MS_PER_MINUTE
  return Date.now() + Math.max(minMs, durationMs)
}

/** Convert remaining milliseconds to the best unit and value for display */
export function msToDurationValueAndUnit(
  remainingMs: number,
): { value: number; unit: DurationUnit } {
  const remaining = Math.max(0, remainingMs)
  if (remaining >= MS_PER_WEEK) {
    const weeks = Math.round(remaining / MS_PER_WEEK)
    return { value: Math.max(1, Math.min(52, weeks)), unit: "weeks" }
  }
  if (remaining >= MS_PER_DAY) {
    const days = Math.round(remaining / MS_PER_DAY)
    return { value: Math.max(1, Math.min(364, days)), unit: "days" }
  }
  if (remaining >= MS_PER_HOUR) {
    const hours = Math.round(remaining / MS_PER_HOUR)
    return { value: Math.max(1, Math.min(720, hours)), unit: "hours" }
  }
  const minutes = Math.max(MIN_DURATION_MINUTES, Math.round(remaining / MS_PER_MINUTE))
  return { value: Math.min(43200, minutes), unit: "minutes" }
}
