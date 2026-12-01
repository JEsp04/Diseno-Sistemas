import type { AppData, PayrollRow, Shift } from './types'
import { getWeekStart, shiftHours, workerForShift } from './scheduling'

const HOUR_MS = 60 * 60 * 1000

export function calculatePayroll(data: AppData): PayrollRow[] {
  return data.employees.map((employee) => {
    const worked = data.shifts.filter((shift) => workerForShift(shift) === employee.id)
    const totalHours = worked.reduce((sum, shift) => sum + shiftHours(shift), 0)
    const nightHours = worked.reduce((sum, shift) => sum + nightOverlapHours(shift), 0)
    const sundayHours = worked.reduce((sum, shift) => sum + sundayOverlapHours(shift), 0)
    const hoursByWeek = new Map<string, number>()
    for (const shift of worked) {
      const weekStart = getWeekStart(new Date(shift.startsAt))
      hoursByWeek.set(weekStart, (hoursByWeek.get(weekStart) ?? 0) + shiftHours(shift))
    }
    const ordinaryHours = [...hoursByWeek.values()].reduce(
      (sum, hours) => sum + Math.min(hours, data.rules.weeklyMaxHours),
      0,
    )
    const overtimeHours = [...hoursByWeek.values()].reduce(
      (sum, hours) => sum + Math.max(0, hours - data.rules.weeklyMaxHours),
      0,
    )
    return {
      employeeId: employee.id,
      employeeName: employee.name,
      ordinaryHours,
      overtimeHours,
      nightHours,
      sundayHours,
      totalHours,
    }
  })
}

export function payrollCsv(rows: PayrollRow[]): string {
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`
  const header = ['Colaborador', 'ID', 'Horas ordinarias', 'Horas extra', 'Horas nocturnas', 'Horas domingo', 'Total horas']
  const body = rows.map((row) =>
    [
      row.employeeName,
      row.employeeId,
      row.ordinaryHours,
      row.overtimeHours,
      row.nightHours,
      row.sundayHours,
      row.totalHours,
    ]
      .map(quote)
      .join(','),
  )
  return `\uFEFF${[header.map(quote).join(','), ...body].join('\r\n')}`
}

function nightOverlapHours(shift: Shift): number {
  const start = new Date(shift.startsAt).getTime()
  const end = new Date(shift.endsAt).getTime()
  let total = 0
  const day = new Date(start)
  day.setHours(0, 0, 0, 0)
  for (let cursor = day.getTime(); cursor < end; cursor += 24 * HOUR_MS) {
    total += overlap(start, end, cursor, cursor + 6 * HOUR_MS)
    total += overlap(start, end, cursor + 22 * HOUR_MS, cursor + 24 * HOUR_MS)
  }
  return total
}

function sundayOverlapHours(shift: Shift): number {
  const start = new Date(shift.startsAt).getTime()
  const end = new Date(shift.endsAt).getTime()
  let total = 0
  const day = new Date(start)
  day.setHours(0, 0, 0, 0)
  for (let cursor = day.getTime(); cursor < end; cursor += 24 * HOUR_MS) {
    if (new Date(cursor).getDay() === 0) total += overlap(start, end, cursor, cursor + 24 * HOUR_MS)
  }
  return total
}

function overlap(start: number, end: number, rangeStart: number, rangeEnd: number): number {
  return Math.max(0, Math.min(end, rangeEnd) - Math.max(start, rangeStart)) / HOUR_MS
}
