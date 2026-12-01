import { describe, expect, it } from 'vitest'
import { calculatePayroll } from '../domain/payroll'
import { getSubstituteCandidates, validateSwap } from '../domain/scheduling'
import { createSeedData, SEED_SCENARIOS } from './seeds'

describe('sustentation seeds', () => {
  it('provides a suitable dataset for every listed scenario', () => {
    for (const scenario of SEED_SCENARIOS) {
      expect(createSeedData(scenario).rules).toEqual({
        weeklyMaxHours: 47,
        minimumRestHours: 12,
        shiftHours: 8,
      })
    }

    expect(createSeedData('schedule').employees).toHaveLength(5)
    expect(createSeedData('schedule').shifts).toHaveLength(0)
    expect(createSeedData('understaffed').employees).toHaveLength(1)
  })

  it('seeds valid and rest-violating exchange cases', () => {
    const valid = createSeedData('exchange-valid')
    const invalid = createSeedData('exchange-invalid')
    const validErrors = validateSwap(
      valid.shifts[0],
      valid.shifts[1],
      valid.employees,
      valid.shifts,
      valid.rules,
    )
    const invalidErrors = validateSwap(
      invalid.shifts[0],
      invalid.shifts[2],
      invalid.employees,
      invalid.shifts,
      invalid.rules,
    )

    expect(validErrors).toEqual([])
    expect(invalidErrors).toContain('No cumple el descanso mínimo de 12 horas.')
  })

  it('seeds an open novelty with available substitute candidates', () => {
    const data = createSeedData('novelty-open')
    const target = data.shifts.find((shift) => shift.status === 'absent')
    if (!target) throw new Error('The novelty seed must include an absent shift.')

    const candidates = getSubstituteCandidates(target, data.employees, data.shifts, data.rules)
    expect(candidates.map((candidate) => candidate.id)).toContain('EMP-02')
  })

  it('seeds multi-week payroll totals and Sunday night hours', () => {
    const data = createSeedData('payroll')
    const rows = calculatePayroll(data)

    expect(rows.find((row) => row.employeeId === 'EMP-01')).toMatchObject({
      ordinaryHours: 55,
      overtimeHours: 1,
      totalHours: 56,
    })
    expect(rows.find((row) => row.employeeId === 'EMP-02')).toMatchObject({
      nightHours: 8,
      sundayHours: 2,
      totalHours: 8,
    })
  })
})
