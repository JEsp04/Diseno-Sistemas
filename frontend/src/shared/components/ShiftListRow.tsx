import { formatDateTime, workerForShift } from '../../domain/scheduling'
import type { Employee, Shift } from '../../domain/types'
import { employeeName } from '../utils/employeeName'
import { ShiftStatus } from './StatusBadges'

export function ShiftListRow({ shift, employees }: { shift: Shift; employees: Employee[] }) {
  return <div className="compact-row"><div className="compact-date"><strong>{new Intl.DateTimeFormat('es-CO', { day: '2-digit' }).format(new Date(shift.startsAt))}</strong><small>{new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(new Date(shift.startsAt))}</small></div><div className="compact-main"><strong>{employeeName(employees, workerForShift(shift))}</strong><small>{formatDateTime(shift.startsAt)} — {formatDateTime(shift.endsAt)}</small></div><ShiftStatus shift={shift} /></div>
}
