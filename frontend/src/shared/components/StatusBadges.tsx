import type { Shift } from '../../domain/types'

export function ShiftStatus({ shift }: { shift: Shift }) {
  const label = shift.status === 'uncovered' ? 'Sin cobertura' : shift.substituteEmployeeId ? 'Con reemplazo' : shift.status === 'absent' ? 'Novedad' : 'Asignado'
  const className = shift.status === 'uncovered' ? 'status-uncovered' : shift.status === 'absent' && !shift.substituteEmployeeId ? 'status-pending' : 'status-active'
  return <span className={`status-badge ${className}`}>{label}</span>
}

export function RequestStatus({ status }: { status: 'pending' | 'approved' | 'rejected' }) {
  const label = status === 'pending' ? 'Pendiente' : status === 'approved' ? 'Aprobada' : 'Rechazada'
  const className = status === 'pending' ? 'status-pending' : status === 'approved' ? 'status-active' : 'status-inactive'
  return <span className={`status-badge ${className}`}>{label}</span>
}
