import type { AppData, Employee, Shift } from '../domain/types'
import { createSeedData, isSeedScenario } from './seeds'

const STORAGE_KEY = 'sat.frontend.v1'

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
      const requestedSeed = typeof window === 'undefined'
        ? null
        : new URLSearchParams(window.location.search).get('seed')
      if (requestedSeed) {
        if (!isSeedScenario(requestedSeed)) {
          return {
            data: createEmptyData(),
            error: `El seed "${requestedSeed}" no existe. Revisa los escenarios disponibles en la guía de sustentación.`,
          }
        }
        return { data: createSeedData(requestedSeed), error: null }
      }
      return {
        data: createEmptyData(),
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
