import { describe, expect, it } from 'vitest'
import { calculatePayroll, payrollCsv } from './payroll'
import type { AppData, Employee, LaborRules, PayrollRow, Shift } from './types'

const rules: LaborRules = { weeklyMaxHours: 47, minimumRestHours: 12, shiftHours: 8 }
const employee: Employee = {
  id: 'A',
  name: 'Laura',
  email: '',
  jobRole: 'Operador',
  active: true,
}

const shiftOnDay = (id: string, dayOffset: number): Shift => {
  const startsAt = new Date(2026, 0, 5 + dayOffset, 6)
  const endsAt = new Date(startsAt.getTime() + 8 * 60 * 60 * 1000)
  return {
    id,
    employeeId: employee.id,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    status: 'assigned',
  }
}

describe('payroll calculations and export', () => {
  it('calculates ordinary and overtime hours independently for each week', () => {
    const data: AppData = {
      employees: [employee],
      shifts: [
        ...Array.from({ length: 6 }, (_, day) => shiftOnDay(`week-one-${day}`, day)),
        shiftOnDay('week-two', 7),
      ],
      exchanges: [],
      novelties: [],
      rules,
    }

    expect(calculatePayroll(data)[0]).toMatchObject({
      ordinaryHours: 55,
      overtimeHours: 1,
      totalHours: 56,
    })
  })

  it('exports a quoted CSV header and escapes commas and quotes in names', () => {
    const row: PayrollRow = {
      employeeId: 'EMP-01',
      employeeName: 'Ana, "Luz"',
      ordinaryHours: 8,
      overtimeHours: 0,
      nightHours: 0,
      sundayHours: 0,
      totalHours: 8,
    }
    const csv = payrollCsv([row])
    expect(csv).toContain('"Colaborador","ID","Horas ordinarias"')
    expect(csv).toContain('"Ana, ""Luz"""')
    expect(csv.split('\r\n')).toHaveLength(2)
  })
})
