import { useMemo, useState, type FormEvent } from 'react'
import { formatDateTime, getWeekStart, shiftHours, workerForShift } from '../../domain/scheduling'
import type { AppData } from '../../domain/types'
import type { SessionUser } from '../../app/types'
import { EmptyState } from '../../shared/components/EmptyState'
import { Icon } from '../../shared/components/Icon'
import { MetricCard } from '../../shared/components/MetricCard'
import { ShiftStatus } from '../../shared/components/StatusBadges'
import { employeeName } from '../../shared/utils/employeeName'

export function SchedulePage({ data, session, onGenerate, onManualAssign }: {
  data: AppData
  session: SessionUser
  onGenerate: (weekStart: string) => void
  onManualAssign: (employeeId: string, startsAt: string, endsAt: string) => void
}) {
  const [weekStart, setWeekStart] = useState(getWeekStart())
  const [selectedEmployee, setSelectedEmployee] = useState(session.employeeId ?? '')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const canManage = session.role !== 'employee'
  const shifts = useMemo(() => [...data.shifts].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [data.shifts])
  const visibleShifts = session.role === 'employee' ? shifts.filter((shift) => workerForShift(shift) === session.employeeId) : shifts
  const assignedCount = data.shifts.filter((shift) => !!workerForShift(shift)).length
  const uncoveredCount = data.shifts.filter((shift) => !workerForShift(shift)).length

  function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedEmployee || !startsAt || !endsAt) return
    const start = new Date(startsAt)
    const end = new Date(endsAt)
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return
    onManualAssign(selectedEmployee, start.toISOString(), end.toISOString())
    setStartsAt('')
    setEndsAt('')
  }

  return <div className="content-stack">
    {canManage && <section className="schedule-toolbar panel">
      <div><h3>Generar malla semanal</h3><p>21 franjas consecutivas de 8 horas. Regenerar reemplaza turnos y solicitudes anteriores.</p></div>
      <form className="generate-form" onSubmit={(event) => {
        event.preventDefault()
        const monday = getWeekStart(new Date(`${weekStart}T12:00:00`))
        setWeekStart(monday)
        onGenerate(monday)
      }}>
        <label>Fecha de referencia<input type="date" value={weekStart} onChange={(event) => setWeekStart(event.target.value)} required /><small>Se usa el lunes de la semana seleccionada.</small></label>
        <button className="button button-primary" type="submit" disabled={!data.employees.some((employee) => employee.active)}><Icon name="sparkles" /> Generar malla</button>
      </form>
    </section>}
    <div className="metric-grid schedule-metrics">
      <MetricCard label="Turnos en malla" value={data.shifts.length} hint="Turnos guardados localmente" icon="calendar" />
      <MetricCard label="Turnos asignados" value={assignedCount} hint="Cumplen las reglas actuales" icon="check" />
      <MetricCard label="Sin cobertura" value={uncoveredCount} hint="Requieren acción del supervisor" icon="alert" />
    </div>
    {canManage && <section className="panel">
      <div className="panel-heading"><div><h3>Validar y asignar turno manual</h3><p>La asignación se registra solo si pasa todas las validaciones.</p></div><span className="subtle-tag">VALIDACIÓN ACTIVA</span></div>
      <form className="form-grid manual-form" onSubmit={assign}>
        <label>Colaborador<select required value={selectedEmployee} onChange={(event) => setSelectedEmployee(event.target.value)}><option value="">Selecciona una persona</option>{data.employees.filter((employee) => employee.active).map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.jobRole}</option>)}</select></label>
        <label>Inicio<input type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></label>
        <label>Fin<input type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></label>
        <div className="form-actions"><button className="button button-outline" type="submit" disabled={!data.employees.some((employee) => employee.active)}><Icon name="check" /> Validar y asignar</button></div>
      </form>
    </section>}
    <section className="panel">
      <div className="panel-heading"><div><h3>{session.role === 'employee' ? 'Mis turnos' : 'Turnos programados'}</h3><p>{data.shifts.length ? `${visibleShifts.length} turno(s) en la programación` : 'La programación aparecerá aquí después de generar una malla.'}</p></div><span className="subtle-tag">{data.shifts.length ? 'GUARDADO LOCAL' : 'SIN PROGRAMACIÓN'}</span></div>
      {visibleShifts.length ? <div className="table-wrap"><table><thead><tr><th>Colaborador</th><th>Inicio</th><th>Fin</th><th>Duración</th><th>Estado</th></tr></thead><tbody>
        {visibleShifts.map((shift) => <tr key={shift.id}><td><div className="person-cell"><span className="avatar avatar-soft">{employeeName(data.employees, workerForShift(shift)).charAt(0)}</span><span><strong>{employeeName(data.employees, workerForShift(shift))}</strong>{shift.substituteEmployeeId && <small>Reemplaza a {employeeName(data.employees, shift.employeeId)}</small>}</span></div></td><td>{formatDateTime(shift.startsAt)}</td><td>{formatDateTime(shift.endsAt)}</td><td>{shiftHours(shift)} h</td><td><ShiftStatus shift={shift} /></td></tr>)}
      </tbody></table></div> : <EmptyState title={data.employees.length ? 'No hay turnos programados' : 'Primero agrega colaboradores'} description={data.employees.length ? 'Genera la malla semanal o valida una asignación manual.' : 'Registra personas activas antes de crear la programación.'} />}
    </section>
    <div className="inline-info"><Icon name="info" /><span>La fecha de referencia se normaliza al lunes de esa semana; los turnos cubren 7 días consecutivos. Confirma la regeneración para reiniciar las solicitudes y novedades relacionadas con la malla anterior.</span></div>
  </div>
}
