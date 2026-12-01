import type { AppData, Employee, Novelty, Shift } from '../domain/types'

export const SEED_SCENARIOS = [
  'schedule',
  'understaffed',
  'exchange-valid',
  'exchange-invalid',
  'novelty-open',
  'payroll',
] as const

export type SeedScenario = (typeof SEED_SCENARIOS)[number]

const DEFAULT_RULES = { weeklyMaxHours: 47, minimumRestHours: 12, shiftHours: 8 }

export function isSeedScenario(value: string): value is SeedScenario {
  return SEED_SCENARIOS.some((scenario) => scenario === value)
}

export function createSeedData(scenario: SeedScenario): AppData {
  switch (scenario) {
    case 'schedule':
      return createBaseData()
    case 'understaffed':
      return createBaseData(1)
    case 'exchange-valid':
      return createExchangeSeed(false)
    case 'exchange-invalid':
      return createExchangeSeed(true)
    case 'novelty-open':
      return createNoveltySeed()
    case 'payroll':
      return createPayrollSeed()
  }
}

function createBaseData(employeeCount = 5): AppData {
  return {
    employees: createEmployees(employeeCount),
    rules: { ...DEFAULT_RULES },
    shifts: [],
    exchanges: [],
    novelties: [],
  }
}

function createEmployees(count: number): Employee[] {
  const names = ['Ana Torres', 'Bruno Díaz', 'Camila Ruiz', 'Diego Mora', 'Elena Ríos']
  return names.slice(0, count).map((name, index) => ({
    id: `EMP-0${index + 1}`,
    name,
    email: `${name.toLowerCase().replaceAll(' ', '.')}@sat.demo`,
    jobRole: 'Operador 24/7',
    active: true,
  }))
}

function makeShift(
  id: string,
  employeeId: string,
  weekOffset: number,
  dayOffset: number,
  startHour: number,
  status: Shift['status'] = 'assigned',
): Shift {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + weekOffset * 7 + dayOffset)
  start.setHours(startHour)
  const end = new Date(start.getTime() + DEFAULT_RULES.shiftHours * 60 * 60 * 1000)
  return {
    id,
    employeeId,
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
    status,
  }
}

function createExchangeSeed(invalidRest: boolean): AppData {
  const data = createBaseData(2)
  if (invalidRest) {
    data.shifts = [
      makeShift('SEED-A-MON', 'EMP-01', 1, 0, 14),
      makeShift('SEED-B-TUE', 'EMP-02', 1, 1, 6),
      makeShift('SEED-B-WED', 'EMP-02', 1, 2, 6),
    ]
    return data
  }

  data.shifts = [
    makeShift('SEED-A-MON', 'EMP-01', 1, 0, 6),
    makeShift('SEED-B-WED', 'EMP-02', 1, 2, 6),
  ]
  return data
}

function createNoveltySeed(): AppData {
  const data = createBaseData()
  const target = makeShift('SEED-NOVELTY-TARGET', 'EMP-01', 1, 2, 6, 'absent')
  const novelty: Novelty = {
    id: 'SEED-NOVELTY-01',
    employeeId: 'EMP-01',
    shiftId: target.id,
    type: 'medical',
    reason: 'Incapacidad de demostración',
    status: 'open',
    createdAt: new Date().toISOString(),
  }
  data.shifts = [
    makeShift('SEED-CANDIDATE-B', 'EMP-02', 1, 0, 6),
    makeShift('SEED-CANDIDATE-C', 'EMP-03', 1, 1, 6),
    target,
  ]
  data.novelties = [novelty]
  return data
}

function createPayrollSeed(): AppData {
  const data = createBaseData()
  data.shifts = [
    ...Array.from({ length: 6 }, (_, day) =>
      makeShift(`SEED-PAYROLL-W1-${day + 1}`, 'EMP-01', 1, day, 6),
    ),
    makeShift('SEED-PAYROLL-W2-1', 'EMP-01', 2, 0, 6),
    makeShift('SEED-PAYROLL-SUNDAY-NIGHT', 'EMP-02', 1, 6, 22),
  ]
  return data
}
