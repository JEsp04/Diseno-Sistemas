import { useState, type FormEvent } from 'react'
import { createId, formatDateTime, getSubstituteCandidates, shiftHours, workerForShift } from '../../domain/scheduling'
import type { AppData, Novelty } from '../../domain/types'
import { EmptyState } from '../../shared/components/EmptyState'
import { Icon } from '../../shared/components/Icon'
import { RequestStatus } from '../../shared/components/StatusBadges'
import { employeeName } from '../../shared/utils/employeeName'

export function NoveltiesPage({ data, onRegister, onCover }: {
  data: AppData
  onRegister: (novelty: Novelty) => void
  onCover: (noveltyId: string, substituteId: string) => void
}) {
  const [shiftId, setShiftId] = useState('')
  const [type, setType] = useState<Novelty['type']>('absence')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const shifts = data.shifts.filter((shift) => shift.status === 'assigned' && shift.employeeId)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const shift = shifts.find((item) => item.id === shiftId)
    if (!shift?.employeeId || !reason.trim()) {
      setError('Selecciona un turno asignado e indica el motivo de la novedad.')
      return
    }
    onRegister({
      id: createId('nov'),
      employeeId: shift.employeeId,
      shiftId: shift.id,
      type,
      reason: reason.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    })
    setShiftId('')
    setReason('')
    setError('')
  }

  return <div className="content-stack">
    <section className="panel">
      <div className="panel-heading"><div><h3>Registrar ausencia o incapacidad</h3><p>El turno se marca como novedad y se calcula la disponibilidad de reemplazo.</p></div><span className="subtle-tag">COBERTURA DINÁMICA</span></div>
      <form className="form-grid novelty-form" onSubmit={submit}>
        <label>Turno afectado<select required value={shiftId} onChange={(event) => setShiftId(event.target.value)}><option value="">Selecciona un turno</option>{shifts.map((shift) => <option key={shift.id} value={shift.id}>{employeeName(data.employees, shift.employeeId)} · {formatDateTime(shift.startsAt)}</option>)}</select></label>
        <label>Tipo de novedad<select value={type} onChange={(event) => setType(event.target.value as Novelty['type'])}><option value="absence">Ausencia</option><option value="medical">Incapacidad médica</option></select></label>
        <label className="form-full">Detalle<textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Describe brevemente el motivo" required /></label>
        {error && <p className="field-error form-full" role="alert">{error}</p>}
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={!shifts.length}><Icon name="plus" /> Registrar novedad</button></div>
      </form>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><h3>Novedades registradas</h3><p>Los reemplazos se ordenan por menor carga y se filtran por reglas.</p></div><span className="subtle-tag">{data.novelties.filter((item) => item.status === 'open').length} POR CUBRIR</span></div>
      {data.novelties.length ? <div className="novelty-list">{data.novelties.map((novelty) => {
        const shift = data.shifts.find((item) => item.id === novelty.shiftId)
        const candidates = shift ? getSubstituteCandidates(shift, data.employees, data.shifts, data.rules) : []
        return <article className="novelty-card" key={novelty.id}><div className="novelty-summary"><span className={`novelty-type ${novelty.type}`}>{novelty.type === 'medical' ? 'Incapacidad' : 'Ausencia'}</span><div><strong>{employeeName(data.employees, novelty.employeeId)} · {shift ? formatDateTime(shift.startsAt) : 'Turno eliminado'}</strong><p>{novelty.reason}</p></div><RequestStatus status={novelty.status === 'covered' ? 'approved' : 'pending'} /></div>
          {novelty.status === 'open' && <div className="candidate-row"><span className="candidate-label">Reemplazo sugerido</span>{candidates.length ? <><select aria-label={`Elegir reemplazo para ${employeeName(data.employees, novelty.employeeId)}`} defaultValue="" onChange={(event) => { if (event.target.value) onCover(novelty.id, event.target.value) }}><option value="">Elige una persona disponible ({candidates.length})</option>{candidates.map((candidate) => <option value={candidate.id} key={candidate.id}>{candidate.name} · {data.shifts.filter((shift) => workerForShift(shift) === candidate.id).reduce((sum, shift) => sum + shiftHours(shift), 0)} h acumuladas</option>)}</select><span className="candidate-hint">Mismo cargo, descanso y tope verificados</span></> : <span className="empty-candidate">No hay candidatos que cumplan las reglas.</span>}</div>}
          {novelty.status === 'covered' && <p className="covered-note"><Icon name="check" /> Cubierto por {employeeName(data.employees, novelty.substituteEmployeeId)}</p>}
        </article>
      })}</div> : <EmptyState title="Sin novedades registradas" description="Registra una ausencia para ver candidatos disponibles y asignar un reemplazo." />}
    </section>
  </div>
}
