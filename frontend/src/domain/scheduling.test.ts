import { describe, expect, it } from 'vitest'
import {
  generateWeeklyShifts,
  getSubstituteCandidates,
  getWeekStart,
  validateAssignment,
  validateSwap,
} from './scheduling'
import type { Employee, LaborRules, Shift } from './types'

const rules: LaborRules = { weeklyMaxHours: 47, minimumRestHours: 12, shiftHours: 8 }
const employees: Employee[] = ['A', 'B', 'C', 'D', 'E'].map((id, index) => ({
  id,
  name: `Persona ${index + 1}`,
  email: '',
  jobRole: 'Operador',
  active: true,
}))
const shift = (id: string, employeeId: string, start: number, end: number): Shift => ({
  id,
  employeeId,
  startsAt: new Date(Date.UTC(2026, 0, 5, start)).toISOString(),
  endsAt: new Date(Date.UTC(2026, 0, 5, end)).toISOString(),
  status: 'assigned',
})

const shiftOnDay = (id: string, employeeId: string, dayOffset: number, startHour: number): Shift => {
  const startsAt = new Date(2026, 0, 5 + dayOffset, startHour)
  const endsAt = new Date(startsAt.getTime() + 8 * 60 * 60 * 1000)
  return {
    id,
    employeeId,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    status: 'assigned',
  }
}

describe('schedule business rules', () => {
  it('normalizes a reference date to Monday for weekly scheduling', () => {
    expect(getWeekStart(new Date(2026, 0, 7))).toBe('2026-01-05')
  })

  it('rejects overlapping and short-rest assignments', () => {
    const previous = shift('s1', 'A', 6, 14)
    expect(validateAssignment('A', previous.startsAt, previous.endsAt, employees, [previous], rules)).toContain(
      'El turno se cruza con otra asignación.',
    )
    expect(
      validateAssignment(
        'A',
        new Date(Date.UTC(2026, 0, 5, 20)).toISOString(),
        new Date(Date.UTC(2026, 0, 6, 4)).toISOString(),
        employees,
        [previous],
        rules,
      ),
    ).toContain('No cumple el descanso mínimo de 12 horas.')
  })

  it('does not allow the same manual assignment to be approved twice', () => {
    const manual = shift('manual-1', 'A', 38, 46)
    const sameAssignmentErrors = validateAssignment(
      'A',
      manual.startsAt,
      manual.endsAt,
      employees,
      [manual],
      rules,
    )
    expect(sameAssignmentErrors).toContain('El turno se cruza con otra asignación.')
  })

  it('does not count previous-week hours against a new weekly assignment', () => {
    const previousWeek = Array.from({ length: 5 }, (_, day) =>
      shiftOnDay(`previous-${day}`, 'A', day, 6),
    )
    const nextWeekShift = shiftOnDay('next-week', 'A', 7, 6)

    expect(
      validateAssignment(
        'A',
        nextWeekShift.startsAt,
        nextWeekShift.endsAt,
        employees,
        previousWeek,
        rules,
      ),
    ).toEqual([])
  })

  it('ranks substitute candidates by hours in the target week only', () => {
    const target = { ...shiftOnDay('target', 'A', 7, 6), status: 'absent' as const }
    const previousWeekLoad = Array.from({ length: 5 }, (_, day) =>
      shiftOnDay(`previous-${day}`, 'B', day, 6),
    )
    const targetWeekLoad = [
      shiftOnDay('current-1', 'C', 8, 6),
      shiftOnDay('current-2', 'C', 10, 6),
    ]

    const candidates = getSubstituteCandidates(
      target,
      employees.slice(0, 3),
      [...previousWeekLoad, ...targetWeekLoad, target],
      rules,
    )

    expect(candidates.map((candidate) => candidate.id)).toEqual(['B', 'C'])
  })

  it('generates a continuous weekly schedule and marks uncovered work when no staff exists', () => {
    const week = generateWeeklyShifts(employees, rules, '2026-01-05')
    expect(week).toHaveLength(21)
    expect(week.every((item) => item.status === 'assigned')).toBe(true)
    expect(new Date(week[0].startsAt).getHours()).toBe(6)
    const assignmentsByEmployee = employees.map(
      (employee) => week.filter((item) => item.employeeId === employee.id).length,
    )
    expect(Math.max(...assignmentsByEmployee) - Math.min(...assignmentsByEmployee)).toBeLessThanOrEqual(1)

    const uncovered = generateWeeklyShifts([], rules, '2026-01-05')
    expect(uncovered).toHaveLength(21)
    expect(uncovered.every((item) => item.status === 'uncovered')).toBe(true)
  })

  it('rejects a swap between different operational roles', () => {
    const secondEmployee = { ...employees[1], jobRole: 'Supervisor' }
    const first = shift('s1', 'A', 6, 14)
    const second = shift('s2', 'B', 30, 38)
    expect(validateSwap(first, second, [employees[0], secondEmployee], [first, second], rules)).toContain(
      'Los colaboradores deben tener el mismo cargo operativo.',
    )
  })

  it('accepts a role-compatible swap when both schedules remain valid', () => {
    const first = shift('s1', 'A', 6, 14)
    const second = shift('s2', 'B', 14, 22)
    expect(validateSwap(first, second, employees, [first, second], rules)).toEqual([])
  })

})
