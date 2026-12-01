import type { Employee, LaborRules, Shift } from './types'

const HOUR_MS = 60 * 60 * 1000

export function getWeekStart(date = new Date()): string {
  const monday = new Date(date)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return formatDateInput(monday)
}

export function formatDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function makeWeekShiftDate(weekStart: string, hourOffset: number): Date {
  const [year, month, day] = weekStart.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return new Date(date.getTime() + hourOffset * HOUR_MS)
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function shiftHours(shift: Pick<Shift, 'startsAt' | 'endsAt'>): number {
  return (new Date(shift.endsAt).getTime() - new Date(shift.startsAt).getTime()) / HOUR_MS
}

export function workerForShift(shift: Shift): string | null {
  if (shift.substituteEmployeeId) return shift.substituteEmployeeId
  if (shift.status === 'assigned') return shift.employeeId
  return null
}

function assignedHoursForWeek(employeeId: string, shifts: Shift[], weekStart: string): number {
  return shifts
    .filter(
      (shift) =>
        workerForShift(shift) === employeeId &&
        getWeekStart(new Date(shift.startsAt)) === weekStart,
    )
    .reduce((sum, shift) => sum + shiftHours(shift), 0)
}

export function validateAssignment(
  employeeId: string,
  startsAt: string,
  endsAt: string,
  employees: Employee[],
  shifts: Shift[],
  rules: LaborRules,
  ignoreShiftIds: string[] = [],
): string[] {
  const employee = employees.find((candidate) => candidate.id === employeeId && candidate.active)
  if (!employee) return ['Selecciona un colaborador activo.']

  const start = new Date(startsAt).getTime()
  const end = new Date(endsAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return ['La hora final debe ser posterior a la hora inicial.']
  }

  const existing = shifts.filter(
    (shift) => workerForShift(shift) === employeeId && !ignoreShiftIds.includes(shift.id),
  )
  const errors: string[] = []
  for (const shift of existing) {
    const previousStart = new Date(shift.startsAt).getTime()
    const previousEnd = new Date(shift.endsAt).getTime()
    const overlaps = start < previousEnd && previousStart < end
    const restBefore = (start - previousEnd) / HOUR_MS
    const restAfter = (previousStart - end) / HOUR_MS
    if (overlaps) {
      errors.push('El turno se cruza con otra asignación.')
      break
    }
    if (start >= previousEnd && restBefore < rules.minimumRestHours) {
      errors.push(`No cumple el descanso mínimo de ${rules.minimumRestHours} horas.`)
      break
    }
    if (previousStart >= end && restAfter < rules.minimumRestHours) {
      errors.push(`No cumple el descanso mínimo de ${rules.minimumRestHours} horas.`)
      break
    }
  }

  const assignedHours = assignedHoursForWeek(employeeId, existing, getWeekStart(new Date(startsAt)))
  const proposedHours = (end - start) / HOUR_MS
  if (assignedHours + proposedHours > rules.weeklyMaxHours) {
    errors.push(`Supera el máximo semanal de ${rules.weeklyMaxHours} horas.`)
  }
  return errors
}

export function generateWeeklyShifts(
  employees: Employee[],
  rules: LaborRules,
  weekStart: string,
): Shift[] {
  const activeEmployees = employees.filter((employee) => employee.active)
  const shifts: Shift[] = []
  const hoursByEmployee = new Map<string, number>()
  for (const employee of activeEmployees) hoursByEmployee.set(employee.id, 0)

  for (let offset = 6; offset < 174; offset += rules.shiftHours) {
    const startsAt = makeWeekShiftDate(weekStart, offset).toISOString()
    const endsAt = makeWeekShiftDate(weekStart, offset + rules.shiftHours).toISOString()
    const ranked = [...activeEmployees].sort((a, b) => {
      const hoursA = hoursByEmployee.get(a.id) ?? 0
      const hoursB = hoursByEmployee.get(b.id) ?? 0
      return hoursA - hoursB || a.name.localeCompare(b.name)
    })
    const employee = ranked.find(
      (candidate) =>
        validateAssignment(candidate.id, startsAt, endsAt, activeEmployees, shifts, rules).length === 0,
    )
    const newShift: Shift = {
      id: createId('shift'),
      employeeId: employee?.id ?? null,
      startsAt,
      endsAt,
      status: employee ? 'assigned' : 'uncovered',
    }
    shifts.push(newShift)
    if (employee) {
      hoursByEmployee.set(employee.id, (hoursByEmployee.get(employee.id) ?? 0) + shiftHours(newShift))
    }
  }
  return shifts
}

export function validateSwap(
  first: Shift,
  second: Shift,
  employees: Employee[],
  shifts: Shift[],
  rules: LaborRules,
): string[] {
  if (!first.employeeId || !second.employeeId) return ['Ambos turnos deben estar asignados.']
  const firstEmployee = employees.find((employee) => employee.id === first.employeeId)
  const secondEmployee = employees.find((employee) => employee.id === second.employeeId)
  if (!firstEmployee || !secondEmployee || firstEmployee.jobRole !== secondEmployee.jobRole) {
    return ['Los colaboradores deben tener el mismo cargo operativo.']
  }

  const swapped = shifts.map((shift) => {
    if (shift.id === first.id) return { ...shift, employeeId: second.employeeId }
    if (shift.id === second.id) return { ...shift, employeeId: first.employeeId }
    return shift
  })
  return [
    ...validateAssignment(second.employeeId, first.startsAt, first.endsAt, employees, swapped, rules, [
      first.id,
    ]),
    ...validateAssignment(first.employeeId, second.startsAt, second.endsAt, employees, swapped, rules, [
      second.id,
    ]),
  ]
}

export function getSubstituteCandidates(
  target: Shift,
  employees: Employee[],
  shifts: Shift[],
  rules: LaborRules,
): Employee[] {
  const targetEmployee = employees.find((employee) => employee.id === target.employeeId)
  const targetWeekStart = getWeekStart(new Date(target.startsAt))
  const hoursByEmployee = new Map(
    employees.map((employee) => [
      employee.id,
      assignedHoursForWeek(employee.id, shifts, targetWeekStart),
    ]),
  )
  return employees
    .filter((employee) => employee.active && employee.id !== target.employeeId)
    .filter((employee) => !targetEmployee || employee.jobRole === targetEmployee.jobRole)
    .filter(
      (employee) =>
        validateAssignment(
          employee.id,
          target.startsAt,
          target.endsAt,
          employees,
          shifts,
          rules,
          [target.id],
        ).length === 0,
    )
    .sort((a, b) => (hoursByEmployee.get(a.id) ?? 0) - (hoursByEmployee.get(b.id) ?? 0) || a.name.localeCompare(b.name))
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
