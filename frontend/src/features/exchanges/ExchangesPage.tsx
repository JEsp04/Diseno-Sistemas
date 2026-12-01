import { useState, type FormEvent } from 'react'
import { createId, formatDateTime, validateSwap, workerForShift } from '../../domain/scheduling'
import type { AppData, ExchangeRequest } from '../../domain/types'
import type { SessionUser } from '../../app/types'
import { EmptyState } from '../../shared/components/EmptyState'
import { Icon } from '../../shared/components/Icon'
import { RequestStatus } from '../../shared/components/StatusBadges'
import { employeeName } from '../../shared/utils/employeeName'

export function ExchangesPage({ data, session, onRequest, onDecision }: {
  data: AppData
  session: SessionUser
  onRequest: (request: ExchangeRequest) => void
  onDecision: (requestId: string, decision: 'approved' | 'rejected') => void
}) {
  const [ownShiftId, setOwnShiftId] = useState('')
  const [otherShiftId, setOtherShiftId] = useState('')
  const [error, setError] = useState('')
  const isEmployee = session.role === 'employee'
  const ownShifts = data.shifts.filter((shift) => workerForShift(shift) === session.employeeId && shift.status === 'assigned')
  const ownShift = data.shifts.find((shift) => shift.id === ownShiftId)
  const partners = data.shifts.filter((shift) => {
    if (!ownShift || shift.id === ownShift.id || shift.status !== 'assigned' || !shift.employeeId) return false
    const mine = data.employees.find((employee) => employee.id === ownShift.employeeId)
    const theirs = data.employees.find((employee) => employee.id === shift.employeeId)
    return !!mine && !!theirs && mine.id !== theirs.id && mine.jobRole === theirs.jobRole
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const first = data.shifts.find((shift) => shift.id === ownShiftId)
    const second = data.shifts.find((shift) => shift.id === otherShiftId)
    if (!first || !second || !first.employeeId || !second.employeeId) {
      setError('Selecciona los dos turnos que se desean intercambiar.')
      return
    }
    const errors = validateSwap(first, second, data.employees, data.shifts, data.rules)
    if (errors.length) {
      setError(errors.join(' '))
      return
    }
    onRequest({
      id: createId('swap'),
      requesterId: first.employeeId,
      partnerId: second.employeeId,
      requesterShiftId: first.id,
      partnerShiftId: second.id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    })
    setOwnShiftId('')
    setOtherShiftId('')
    setError('')
  }

  return <div className="content-stack">
    {isEmployee && <section className="panel">
      <div className="panel-heading"><div><h3>Nueva solicitud de intercambio</h3><p>Solo se muestran turnos propios y compañeros del mismo cargo.</p></div><span className="subtle-tag">VALIDACIÓN PREVIA</span></div>
      {session.employeeId ? <form className="form-grid exchange-form" onSubmit={submit}>
        <label>Mi turno<select required value={ownShiftId} onChange={(event) => { setOwnShiftId(event.target.value); setOtherShiftId(''); setError('') }}><option value="">Selecciona tu turno</option>{ownShifts.map((shift) => <option key={shift.id} value={shift.id}>{formatDateTime(shift.startsAt)} — {formatDateTime(shift.endsAt)}</option>)}</select></label>
        <label>Turno del compañero<select required value={otherShiftId} onChange={(event) => setOtherShiftId(event.target.value)} disabled={!ownShiftId}><option value="">Selecciona un turno compatible</option>{partners.map((shift) => <option key={shift.id} value={shift.id}>{employeeName(data.employees, shift.employeeId)} · {formatDateTime(shift.startsAt)}</option>)}</select></label>
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={!ownShiftId || !otherShiftId}><Icon name="repeat" /> Enviar solicitud</button></div>
        {error && <p className="field-error form-full" role="alert">{error}</p>}
      </form> : <EmptyState title="Asocia un perfil de colaborador" description="Cierra sesión y selecciona un perfil operativo existente para solicitar un intercambio." />}
    </section>}
    <section className="panel">
      <div className="panel-heading"><div><h3>{isEmployee ? 'Mis solicitudes' : 'Solicitudes de intercambio'}</h3><p>El supervisor puede aprobar o rechazar las solicitudes pendientes.</p></div><span className="subtle-tag">{data.exchanges.filter((item) => item.status === 'pending').length} PENDIENTES</span></div>
      {data.exchanges.length ? <div className="exchange-list">{data.exchanges.filter((request) => !isEmployee || request.requesterId === session.employeeId || request.partnerId === session.employeeId).map((request) => {
        const first = data.shifts.find((shift) => shift.id === request.requesterShiftId)
        const second = data.shifts.find((shift) => shift.id === request.partnerShiftId)
        return <article className="exchange-card" key={request.id}><div className="exchange-main"><span className="exchange-icon"><Icon name="repeat" /></span><div><strong>{employeeName(data.employees, request.requesterId)} <span className="muted-inline">⇄</span> {employeeName(data.employees, request.partnerId)}</strong><p>{first ? formatDateTime(first.startsAt) : 'Turno no disponible'} <span className="muted-inline">por</span> {second ? formatDateTime(second.startsAt) : 'Turno no disponible'}</p><small>Solicitada {formatDateTime(request.createdAt)}</small></div></div><div className="exchange-actions"><RequestStatus status={request.status} />{!isEmployee && request.status === 'pending' && <><button type="button" className="button button-small button-outline" onClick={() => onDecision(request.id, 'rejected')}>Rechazar</button><button type="button" className="button button-small button-primary" onClick={() => onDecision(request.id, 'approved')}>Aprobar</button></>}</div></article>
      })}</div> : <EmptyState title="No hay solicitudes" description={isEmployee ? 'Cuando envíes una solicitud de intercambio, podrás seguir su estado aquí.' : 'Las solicitudes nuevas aparecerán en este panel.'} />}
    </section>
    <div className="inline-info"><Icon name="info" /><span>La solicitud se valida antes de enviarse y se vuelve a validar al aprobarla. La notificación es solo interna a este prototipo.</span></div>
  </div>
}
