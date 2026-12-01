import { useState, type FormEvent } from 'react'
import type { Employee } from '../../domain/types'
import type { SessionUser, SystemRole } from '../../app/types'
import { Icon } from '../../shared/components/Icon'

export function LoginScreen({ employees, onLogin }: { employees: Employee[]; onLogin: (session: SessionUser) => void }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState<SystemRole>('admin')
  const [employeeId, setEmployeeId] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      setError('Ingresa el nombre que se mostrará en la sesión.')
      return
    }
    if (role === 'employee' && employees.length && !employeeId) {
      setError('Selecciona el perfil de colaborador asociado a esta sesión.')
      return
    }
    onLogin({ name: cleanName, role, employeeId: role === 'employee' ? employeeId || undefined : undefined })
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <a className="brand login-brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark" aria-hidden="true">S</span>
          <span><strong>SAT</strong><small>Turnos laborales</small></span>
        </a>
        <p className="eyebrow">PROTOTIPO DE GESTIÓN OPERATIVA</p>
        <h1>Iniciar sesión de demostración</h1>
        <p className="login-intro">Selecciona un perfil para explorar las pantallas habilitadas por rol. No se solicitan credenciales.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>Nombre para mostrar<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Paula García" autoComplete="name" /></label>
          <label>Rol de demostración
            <select value={role} onChange={(event) => { setRole(event.target.value as SystemRole); setError('') }}>
              <option value="admin">Administrador</option>
              <option value="supervisor">Supervisor</option>
              <option value="employee">Colaborador</option>
            </select>
          </label>
          {role === 'employee' && employees.length > 0 && (
            <label>Perfil operativo
              <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
                <option value="">Selecciona un colaborador</option>
                {employees.filter((employee) => employee.active).map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.jobRole}</option>)}
              </select>
            </label>
          )}
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" type="submit">Entrar al espacio de trabajo <Icon name="arrow" /></button>
        </form>
        <div className="demo-disclaimer"><Icon name="shield" /><span><strong>Modo local.</strong> El rol es una simulación de interfaz. No hay autenticación, backend ni protección de datos.</span></div>
      </section>
      <p className="login-footnote">SAT · MVP académico de asignación de turnos</p>
    </main>
  )
}
