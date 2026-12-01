import { useState } from 'react'
import {
  createId,
  generateWeeklyShifts,
  getSubstituteCandidates,
  validateAssignment,
  validateSwap,
} from '../domain/scheduling'
import { loadData, saveData } from '../infrastructure/localStorage'
import type { AppData, Employee, ExchangeRequest, LaborRules, Novelty, Shift } from '../domain/types'

type Notice = { message: string; kind: 'success' | 'error' | 'info' }

export function useAppController() {
  const [boot] = useState(loadData)
  const [data, setData] = useState<AppData>(boot.data)
  const [storageError, setStorageError] = useState<string | null>(boot.error)
  const [notice, setNotice] = useState<Notice | null>(null)

  function updateData(updater: (current: AppData) => AppData) {
    const updated = updater(data)
    setStorageError(saveData(updated))
    setData(updated)
  }

  function clearStorageError() {
    setStorageError(null)
  }

  function addEmployee(employee: Employee) {
    updateData((current) => ({ ...current, employees: [...current.employees, employee] }))
  }

  function toggleEmployee(employeeId: string) {
    updateData((current) => ({
      ...current,
      employees: current.employees.map((employee) =>
        employee.id === employeeId ? { ...employee, active: !employee.active } : employee,
      ),
    }))
  }

  function saveRules(rules: LaborRules) {
    updateData((current) => ({ ...current, rules }))
  }

  function generateSchedule(weekStart: string) {
    const hasPreviousData =
      data.shifts.length > 0 || data.exchanges.length > 0 || data.novelties.length > 0
    if (
      hasPreviousData &&
      !window.confirm('Regenerar reemplaza todos los turnos y elimina las solicitudes y novedades asociadas. ¿Continuar?')
    ) {
      return
    }

    const shifts = generateWeeklyShifts(data.employees, data.rules, weekStart)
    updateData((current) => ({ ...current, shifts, exchanges: [], novelties: [] }))
    const uncovered = shifts.filter((shift) => shift.status === 'uncovered').length
    setNotice({
      kind: uncovered ? 'error' : 'success',
      message: [
        uncovered
          ? `Malla generada con ${uncovered} franja(s) sin cobertura.`
          : `Malla semanal generada: ${shifts.length} turnos consecutivos, sin franjas descubiertas.`,
        hasPreviousData ? 'Las solicitudes y novedades anteriores se reiniciaron.' : '',
      ].filter(Boolean).join(' '),
    })
  }

  function assignManually(employeeId: string, startsAt: string, endsAt: string) {
    const errors = validateAssignment(employeeId, startsAt, endsAt, data.employees, data.shifts, data.rules)
    if (errors.length) {
      setNotice({ kind: 'error', message: errors.join(' ') })
      return
    }
    const manualShift: Shift = {
      id: createId('turno'),
      employeeId,
      startsAt,
      endsAt,
      status: 'assigned',
    }
    updateData((current) => ({ ...current, shifts: [...current.shifts, manualShift] }))
    setNotice({ kind: 'success', message: 'Turno manual asignado y guardado en este dispositivo.' })
  }

  function createExchange(request: ExchangeRequest) {
    updateData((current) => ({ ...current, exchanges: [...current.exchanges, request] }))
  }

  function decideExchange(requestId: string, decision: 'approved' | 'rejected') {
    const request = data.exchanges.find((item) => item.id === requestId)
    if (!request) return
    if (decision === 'approved') {
      const first = data.shifts.find((shift) => shift.id === request.requesterShiftId)
      const second = data.shifts.find((shift) => shift.id === request.partnerShiftId)
      if (!first || !second) {
        setNotice({ kind: 'error', message: 'No se encontraron ambos turnos para completar el intercambio.' })
        return
      }
      const errors = validateSwap(first, second, data.employees, data.shifts, data.rules)
      if (errors.length) {
        setNotice({ kind: 'error', message: errors.join(' ') })
        return
      }
      updateData((current) => ({
        ...current,
        shifts: current.shifts.map((shift) => {
          if (shift.id === first.id) return { ...shift, employeeId: second.employeeId }
          if (shift.id === second.id) return { ...shift, employeeId: first.employeeId }
          return shift
        }),
        exchanges: current.exchanges.map((item) =>
          item.id === requestId ? { ...item, status: decision } : item,
        ),
      }))
      setNotice({ kind: 'success', message: 'Intercambio aprobado y turnos actualizados.' })
      return
    }

    updateData((current) => ({
      ...current,
      exchanges: current.exchanges.map((item) =>
        item.id === requestId ? { ...item, status: decision } : item,
      ),
    }))
    setNotice({ kind: 'info', message: 'Solicitud de intercambio rechazada.' })
  }

  function registerNovelty(novelty: Novelty) {
    updateData((current) => ({
      ...current,
      shifts: current.shifts.map((shift) => shift.id === novelty.shiftId
        ? { ...shift, status: 'absent', absenceReason: novelty.reason }
        : shift),
      novelties: [...current.novelties, novelty],
    }))
  }

  function coverNovelty(noveltyId: string, substituteId: string) {
    const novelty = data.novelties.find((item) => item.id === noveltyId)
    if (!novelty) return
    const target = data.shifts.find((shift) => shift.id === novelty.shiftId)
    if (!target) return
    const candidates = getSubstituteCandidates(target, data.employees, data.shifts, data.rules)
    if (!candidates.some((employee) => employee.id === substituteId)) {
      setNotice({ kind: 'error', message: 'El colaborador ya no cumple las reglas de disponibilidad para este turno.' })
      return
    }
    updateData((current) => ({
      ...current,
      shifts: current.shifts.map((shift) => shift.id === target.id
        ? { ...shift, substituteEmployeeId: substituteId }
        : shift),
      novelties: current.novelties.map((item) => item.id === noveltyId
        ? { ...item, status: 'covered', substituteEmployeeId: substituteId }
        : item),
    }))
    setNotice({ kind: 'success', message: 'Reemplazo asignado; las horas se consolidarán a nombre del sustituto.' })
  }

  return {
    data,
    storageError,
    notice,
    setNotice,
    actions: {
      addEmployee,
      toggleEmployee,
      saveRules,
      generateSchedule,
      assignManually,
      createExchange,
      decideExchange,
      registerNovelty,
      coverNovelty,
      clearStorageError,
    },
  }
}
