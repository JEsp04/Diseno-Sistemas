import { useState, type FormEvent } from 'react'
import { createId, shiftHours, workerForShift } from '../../domain/scheduling'
import type { AppData, Employee } from '../../domain/types'
import { EmptyState } from '../../shared/components/EmptyState'
import { Icon } from '../../shared/components/Icon'

export function EmployeesPage({ data, canEdit, onAdd, onToggle }: {
  data: AppData
  canEdit: boolean
  onAdd: (employee: Employee) => void
  onToggle: (employeeId: string) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [jobRole, setJobRole] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanRole = jobRole.trim()
    if (!cleanName || !cleanRole) {
      setError('Completa el nombre y el cargo operativo.')
      return
    }
    if (email && data.employees.some((employee) => employee.email.toLowerCase() === email.trim().toLowerCase())) {
      setError('Ya existe un colaborador con ese correo.')
      return
    }
    onAdd({
      id: createId('emp').toUpperCase(),
      name: cleanName,
      email: email.trim(),
      jobRole: cleanRole,
      active: true,
    })
    setName('')
    setEmail('')
    setJobRole('')
    setError('')
  }

  return (
    <div className="content-stack">
      {canEdit && <section className="panel">
        <div className="panel-heading"><div><h3>Agregar colaborador</h3><p>El perfil queda disponible para programación y solicitudes.</p></div><span className="subtle-tag">DATOS LOCALES</span></div>
        <form className="form-grid employee-form" onSubmit={submit}>
          <label>Nombre completo<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre del colaborador" /></label>
          <label>Correo electrónico <span className="optional-label">Opcional</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@empresa.com" /></label>
          <label>Cargo operativo<input value={jobRole} onChange={(event) => setJobRole(event.target.value)} placeholder="Ej. Operador 24/7" /></label>
          <div className="form-actions"><button className="button button-primary" type="submit"><Icon name="plus" /> Agregar persona</button></div>
          {error && <p className="field-error form-full" role="alert">{error}</p>}
        </form>
      </section>}
      <section className="panel">
        <div className="panel-heading"><div><h3>Plantilla operativa</h3><p>{data.employees.length} perfil(es) · {data.employees.filter((employee) => employee.active).length} activo(s)</p></div><span className="subtle-tag">{canEdit ? 'ADMINISTRABLE' : 'SOLO LECTURA'}</span></div>
        {data.employees.length ? <div className="table-wrap"><table><thead><tr><th>Colaborador</th><th>Cargo</th><th>Horas programadas</th><th>Estado</th>{canEdit && <th>Acción</th>}</tr></thead><tbody>
          {data.employees.map((employee) => {
            const hours = data.shifts.filter((shift) => workerForShift(shift) === employee.id).reduce((sum, shift) => sum + shiftHours(shift), 0)
            return <tr key={employee.id}><td><div className="person-cell"><span className="avatar avatar-soft">{employee.name.charAt(0).toUpperCase()}</span><span><strong>{employee.name}</strong><small>{employee.email || employee.id}</small></span></div></td><td>{employee.jobRole}</td><td>{hours} h</td><td><span className={`status-badge ${employee.active ? 'status-active' : 'status-inactive'}`}>{employee.active ? 'Activo' : 'Inactivo'}</span></td>{canEdit && <td><button className="button button-small button-outline" type="button" onClick={() => onToggle(employee.id)}>{employee.active ? 'Desactivar' : 'Activar'}</button></td>}</tr>
          })}
        </tbody></table></div> : <EmptyState title="La plantilla está vacía" description="Agrega perfiles para generar una malla o probar los flujos de intercambio y reemplazo." />}
      </section>
      {!canEdit && <p className="muted-copy">La administración de perfiles está disponible en la sesión de demostración de Administrador.</p>}
    </div>
  )
}
