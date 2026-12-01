import type { AppData, Employee, Shift } from '../domain/types'

const STORAGE_KEY = 'sat.frontend.v1'
// Cambia a true antes de una sustentación para iniciar con perfiles y turnos de ejemplo.
const USE_SUSTENTACION_DEMO = false

export function createEmptyData(): AppData {
  return {
    employees: [],
    rules: { weeklyMaxHours: 47, minimumRestHours: 12, shiftHours: 8 },
    shifts: [],
    exchanges: [],
    novelties: [],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isTimestamp(value: unknown): value is string {
  return isString(value) && Number.isFinite(Date.parse(value))
}

function isEmployee(value: unknown): value is Employee {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.email) &&
    isString(value.jobRole) &&
    typeof value.active === 'boolean'
  )
}

function isShift(value: unknown): value is Shift {
  return (
    isRecord(value) &&
    isString(value.id) &&
    (isString(value.employeeId) || value.employeeId === null) &&
    isTimestamp(value.startsAt) &&
    isTimestamp(value.endsAt) &&
    ['assigned', 'uncovered', 'absent'].includes(String(value.status)) &&
    (!('substituteEmployeeId' in value) || isString(value.substituteEmployeeId)) &&
    (!('absenceReason' in value) || isString(value.absenceReason))
  )
}

function isExchangeRequest(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.requesterId) &&
    isString(value.partnerId) &&
    isString(value.requesterShiftId) &&
    isString(value.partnerShiftId) &&
    ['pending', 'approved', 'rejected'].includes(String(value.status)) &&
    isTimestamp(value.createdAt)
  )
}

function isNovelty(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.employeeId) &&
    isString(value.shiftId) &&
    ['absence', 'medical'].includes(String(value.type)) &&
    isString(value.reason) &&
    ['open', 'covered'].includes(String(value.status)) &&
    (!('substituteEmployeeId' in value) || isString(value.substituteEmployeeId)) &&
    isTimestamp(value.createdAt)
  )
}

function isLaborRules(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFiniteNumber(value.weeklyMaxHours) &&
    value.weeklyMaxHours > 0 &&
    isFiniteNumber(value.minimumRestHours) &&
    value.minimumRestHours >= 0 &&
    isFiniteNumber(value.shiftHours) &&
    value.shiftHours > 0
  )
}

function createSustentacionDemoData(): AppData {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  today.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const base = today.getTime()
  const makeShift = (id: string, employeeId: string, startHour: number): Shift => ({
    id,
    employeeId,
    startsAt: new Date(base + startHour * 3_600_000).toISOString(),
    endsAt: new Date(base + (startHour + 8) * 3_600_000).toISOString(),
    status: 'assigned',
  })
  const employees: Employee[] = [
    { id: 'EMP-01', name: 'Laura Restrepo', email: 'laura@sat.demo', jobRole: 'Operador 24/7', active: true },
    { id: 'EMP-02', name: 'Carlos Gómez', email: 'carlos@sat.demo', jobRole: 'Operador 24/7', active: true },
    { id: 'EMP-03', name: 'Sofía Martínez', email: 'sofia@sat.demo', jobRole: 'Operador 24/7', active: true },
    { id: 'EMP-04', name: 'Andrés Ramírez', email: 'andres@sat.demo', jobRole: 'Operador 24/7', active: true },
    { id: 'EMP-05', name: 'Valentina Rojas', email: 'valentina@sat.demo', jobRole: 'Operador 24/7', active: true },
  ]
  return {
    employees,
    rules: { weeklyMaxHours: 47, minimumRestHours: 12, shiftHours: 8 },
    shifts: [
      makeShift('DEMO-01', 'EMP-01', 6),
      makeShift('DEMO-02', 'EMP-02', 14),
      makeShift('DEMO-03', 'EMP-03', 22),
      makeShift('DEMO-04', 'EMP-04', 30),
      makeShift('DEMO-05', 'EMP-05', 38),
      makeShift('DEMO-06', 'EMP-01', 78),
      makeShift('DEMO-07', 'EMP-02', 94),
      makeShift('DEMO-08', 'EMP-03', 118),
      makeShift('DEMO-09', 'EMP-04', 134),
      makeShift('DEMO-10', 'EMP-05', 158),
    ],
    exchanges: [],
    novelties: [],
  }
}

function isAppData(value: unknown): value is AppData {
  return (
    isRecord(value) &&
    Array.isArray(value.employees) &&
    value.employees.every(isEmployee) &&
    Array.isArray(value.shifts) &&
    value.shifts.every(isShift) &&
    Array.isArray(value.exchanges) &&
    value.exchanges.every(isExchangeRequest) &&
    Array.isArray(value.novelties) &&
    value.novelties.every(isNovelty) &&
    isLaborRules(value.rules)
  )
}

export function loadData(): { data: AppData; error: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === null) {
      return {
        data: USE_SUSTENTACION_DEMO ? createSustentacionDemoData() : createEmptyData(),
        error: null,
      }
    }
    const parsed: unknown = JSON.parse(saved)
    if (!isAppData(parsed)) {
      return {
        data: createEmptyData(),
        error: 'Los datos guardados no tienen el formato esperado. Se conservaron en el navegador; revisa o limpia el almacenamiento local.',
      }
    }
    return { data: parsed, error: null }
  } catch (error) {
    console.error('No fue posible leer los datos locales del SAT.', error)
    return {
      data: createEmptyData(),
      error: 'No fue posible leer los datos locales. Revisa la configuración de almacenamiento del navegador.',
    }
  }
}

export function saveData(data: AppData): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return null
  } catch (error) {
    console.error('No fue posible guardar los datos locales del SAT.', error)
    return 'No fue posible guardar los cambios en el navegador. Revisa el espacio disponible y los permisos de almacenamiento.'
  }
}
