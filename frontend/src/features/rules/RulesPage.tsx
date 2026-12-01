import { useState, type FormEvent } from 'react'
import type { LaborRules } from '../../domain/types'
import { Icon } from '../../shared/components/Icon'

export function RulesPage({ rules, onSave }: { rules: LaborRules; onSave: (rules: LaborRules) => void }) {
  const [weeklyMax, setWeeklyMax] = useState(String(rules.weeklyMaxHours))
  const [minimumRest, setMinimumRest] = useState(String(rules.minimumRestHours))
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const weeklyMaxHours = Number(weeklyMax)
    const minimumRestHours = Number(minimumRest)
    if (!Number.isInteger(weeklyMaxHours) || weeklyMaxHours < 1 || weeklyMaxHours > 168) {
      setError('Ingresa un máximo semanal entero entre 1 y 168 horas.')
      return
    }
    if (!Number.isInteger(minimumRestHours) || minimumRestHours < 1 || minimumRestHours > 48) {
      setError('Ingresa un descanso entero entre 1 y 48 horas.')
      return
    }
    onSave({ ...rules, weeklyMaxHours, minimumRestHours })
    setError('')
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return <div className="content-stack rules-layout">
    <section className="panel rules-panel">
      <div className="panel-heading"><div><h3>Parámetros de jornada</h3><p>Se aplican al validar asignaciones y generar turnos.</p></div><span className="subtle-tag">VERSIÓN MVP</span></div>
      <form className="form-stack rules-form" onSubmit={submit}>
        <label>Máximo de horas semanales<div className="input-suffix"><input type="number" min="1" max="168" step="1" required value={weeklyMax} onChange={(event) => setWeeklyMax(event.target.value)} /><span>horas</span></div><small>Tope total de horas programadas por colaborador.</small></label>
        <label>Descanso mínimo entre jornadas<div className="input-suffix"><input type="number" min="1" max="48" step="1" required value={minimumRest} onChange={(event) => setMinimumRest(event.target.value)} /><span>horas</span></div><small>Tiempo mínimo entre el fin de un turno y el inicio del siguiente.</small></label>
        <div className="rules-static"><span><Icon name="clock" /> Duración de turno</span><strong>{rules.shiftHours} horas</strong><small>Configuración fija para esta versión de la malla.</small></div>
        {error && <p className="field-error" role="alert">{error}</p>}
        {saved && <p className="success-copy" role="status">Reglas actualizadas correctamente.</p>}
        <button className="button button-primary" type="submit"><Icon name="save" /> Guardar reglas</button>
      </form>
    </section>
    <aside className="guidance-card"><span className="guidance-icon"><Icon name="info" /></span><h3>Validación en el navegador</h3><p>Los controles se aplican en esta interfaz y los valores se guardan en localStorage. No sustituyen la revisión de cumplimiento legal ni un sistema de producción.</p><div className="guidance-row"><span>Regla semanal</span><strong>{rules.weeklyMaxHours} h</strong></div><div className="guidance-row"><span>Descanso mínimo</span><strong>{rules.minimumRestHours} h</strong></div></aside>
  </div>
}
