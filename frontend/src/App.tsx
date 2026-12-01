import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  calculatePayroll,
  createId,
  formatDateInput,
  formatDateTime,
  generateWeeklyShifts,
  getSubstituteCandidates,
  getWeekStart,
  payrollCsv,
  shiftHours,
  validateAssignment,
  validateSwap,
  workerForShift,
} from './domain'
import { loadData, saveData } from './storage'
import type {
  AppData,
  Employee,
  ExchangeRequest,
  LaborRules,
  Novelty,
  PageKey,
  SessionUser,
  Shift,
  SystemRole,
} from './types'
import './App.css'

const ROLE_LABELS: Record<SystemRole, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  employee: 'Colaborador',
}

const NAV_ITEMS: { key: PageKey; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Resumen', icon: 'grid' },
  { key: 'schedule', label: 'Programación', icon: 'calendar' },
  { key: 'employees', label: 'Colaboradores', icon: 'users' },
  { key: 'rules', label: 'Reglas laborales', icon: 'sliders' },
  { key: 'exchanges', label: 'Intercambios', icon: 'repeat' },
  { key: 'novelties', label: 'Novedades', icon: 'clipboard' },
  { key: 'payroll', label: 'Nómina', icon: 'receipt' },
]

const ALLOWED_PAGES: Record<SystemRole, PageKey[]> = {
  admin: ['dashboard', 'schedule', 'employees', 'rules', 'exchanges', 'novelties', 'payroll'],
  supervisor: ['dashboard', 'schedule', 'employees', 'exchanges', 'novelties'],
  employee: ['dashboard', 'schedule', 'exchanges'],
}

const PAGE_COPY: Record<PageKey, { title: string; description: string }> = {
  dashboard: { title: 'Resumen operativo', description: 'Estado general de la programación y el equipo.' },
  schedule: { title: 'Programación de turnos', description: 'Genera la cobertura semanal y valida asignaciones.' },
  employees: { title: 'Colaboradores', description: 'Administra la plantilla y los perfiles operativos.' },
  rules: { title: 'Reglas laborales', description: 'Define los límites que se aplican a la programación.' },
  exchanges: { title: 'Intercambio de turnos', description: 'Solicita o revisa permutas entre colaboradores del mismo cargo.' },
  novelties: { title: 'Novedades y reemplazos', description: 'Registra ausencias y gestiona la cobertura de los turnos afectados.' },
  payroll: { title: 'Consolidado de nómina', description: 'Consulta horas calculadas y descarga el consolidado CSV.' },
}

type Notice = { message: string; kind: 'success' | 'error' | 'info' }

function App() {
  const [boot] = useState(loadData)
  const [data, setData] = useState<AppData>(boot.data)
  const [storageError, setStorageError] = useState<string | null>(boot.error)
  const [session, setSession] = useState<SessionUser | null>(null)
  const [page, setPage] = useState<PageKey>('dashboard')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [todayLabel, setTodayLabel] = useState('')

  const allowedPages = session ? ALLOWED_PAGES[session.role] : []
  const visibleNav = NAV_ITEMS.filter((item) => allowedPages.includes(item.key))

  function updateData(updater: (current: AppData) => AppData) {
    const updated = updater(data)
    setStorageError(saveData(updated))
    setData(updated)
  }

  function goTo(nextPage: PageKey) {
    if (allowedPages.includes(nextPage)) {
      setPage(nextPage)
      setNotice(null)
    }
  }

  if (!session) {
    return (
      <LoginScreen
        employees={data.employees}
        onLogin={(nextSession) => {
          setSession(nextSession)
          setTodayLabel(new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date()))
          setPage('dashboard')
          setNotice({
            kind: 'info',
            message: 'Sesión de demostración iniciada. El rol solo controla esta interfaz; no es autenticación ni seguridad.',
          })
        }}
      />
    )
  }

  const pageCopy = PAGE_COPY[page]
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); goTo('dashboard') }}>
          <span className="brand-mark" aria-hidden="true">S</span>
          <span><strong>SAT</strong><small>Turnos laborales</small></span>
        </a>
        <div className="workspace-label">ESPACIO DE TRABAJO</div>
        <nav className="main-nav" aria-label="Navegación principal">
          {visibleNav.map((item) => (
            <button
              type="button"
              key={item.key}
              className={`nav-item ${page === item.key ? 'active' : ''}`}
              onClick={() => goTo(item.key)}
              aria-current={page === item.key ? 'page' : undefined}
              aria-label={item.label}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.key === 'exchanges' && data.exchanges.some((request) => request.status === 'pending') && (
                <span className="nav-count" aria-label="Solicitudes pendientes">
                  {data.exchanges.filter((request) => request.status === 'pending').length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="storage-status"><span className="status-dot" /> Datos guardados en este dispositivo</div>
          <div className="sidebar-note">Versión de demostración<br />Sin backend ni autenticación real</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>SAT</span><span className="crumb-separator">/</span><strong>{pageCopy.title}</strong></div>
          <div className="topbar-right">
            <span className="local-badge"><span className="status-dot" /> Solo local</span>
            <div className="user-chip">
              <span className="avatar">{session.name.trim().charAt(0).toUpperCase() || 'U'}</span>
              <span className="user-meta"><strong>{session.name}</strong><small>{ROLE_LABELS[session.role]}</small></span>
              <button type="button" className="text-button" onClick={() => { setSession(null); setNotice(null) }}>Salir</button>
            </div>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{ROLE_LABELS[session.role]} · MODO DEMOSTRACIÓN</p>
              <h1>{pageCopy.title}</h1>
              <p className="page-description">{pageCopy.description}</p>
            </div>
            {page === 'dashboard' && <span className="date-pill">{todayLabel}</span>}
          </div>

          {(notice || storageError) && (
            <div className={`notice ${storageError ? 'notice-error' : `notice-${notice?.kind ?? 'info'}`}`} role="status">
              <span>{storageError ?? notice?.message}</span>
              <button type="button" className="notice-close" aria-label="Cerrar aviso" onClick={() => { setNotice(null); setStorageError(null) }}>×</button>
            </div>
          )}

          {page === 'dashboard' && <Dashboard data={data} session={session} onNavigate={goTo} />}
          {page === 'employees' && (
            <EmployeesPage
              data={data}
              canEdit={session.role === 'admin'}
              onAdd={(employee) => updateData((current) => ({ ...current, employees: [...current.employees, employee] }))}
              onToggle={(employeeId) => updateData((current) => ({
                ...current,
                employees: current.employees.map((employee) =>
                  employee.id === employeeId ? { ...employee, active: !employee.active } : employee,
                ),
              }))}
            />
          )}
          {page === 'rules' && <RulesPage rules={data.rules} onSave={(rules) => updateData((current) => ({ ...current, rules }))} />}
          {page === 'schedule' && (
            <SchedulePage
              data={data}
              session={session}
              onGenerate={(weekStart) => {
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
              }}
              onManualAssign={(employeeId, startsAt, endsAt) => {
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
              }}
            />
          )}
          {page === 'exchanges' && (
            <ExchangesPage
              data={data}
              session={session}
              onRequest={(request) => updateData((current) => ({ ...current, exchanges: [...current.exchanges, request] }))}
              onDecision={(requestId, decision) => {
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
                    exchanges: current.exchanges.map((item) => item.id === requestId ? { ...item, status: decision } : item),
                  }))
                  setNotice({ kind: 'success', message: 'Intercambio aprobado y turnos actualizados.' })
                } else {
                  updateData((current) => ({
                    ...current,
                    exchanges: current.exchanges.map((item) => item.id === requestId ? { ...item, status: decision } : item),
                  }))
                  setNotice({ kind: 'info', message: 'Solicitud de intercambio rechazada.' })
                }
              }}
            />
          )}
          {page === 'novelties' && (
            <NoveltiesPage
              data={data}
              onRegister={(novelty) => updateData((current) => ({
                ...current,
                shifts: current.shifts.map((shift) => shift.id === novelty.shiftId
                  ? { ...shift, status: 'absent', absenceReason: novelty.reason }
                  : shift),
                novelties: [...current.novelties, novelty],
              }))}
              onCover={(noveltyId, substituteId) => {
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
              }}
            />
          )}
          {page === 'payroll' && <PayrollPage data={data} />}
        </section>
        <footer className="app-footer">SAT · Prototipo frontend · La información permanece en este navegador</footer>
      </main>
    </div>
  )
}

function LoginScreen({ employees, onLogin }: { employees: Employee[]; onLogin: (session: SessionUser) => void }) {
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

function Dashboard({ data, session, onNavigate }: { data: AppData; session: SessionUser; onNavigate: (page: PageKey) => void }) {
  const assigned = data.shifts.filter((shift) => !!workerForShift(shift)).length
  const uncovered = data.shifts.filter((shift) => !workerForShift(shift)).length
  const pending = data.exchanges.filter((request) => request.status === 'pending').length
  const openNovelties = data.novelties.filter((novelty) => novelty.status === 'open').length
  const shiftRows = [...data.shifts]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .filter((shift) => session.role !== 'employee' || workerForShift(shift) === session.employeeId)
    .slice(0, 5)

  return (
    <div className="content-stack">
      <div className="welcome-panel">
        <div><p className="eyebrow">CENTRO DE CONTROL</p><h2>Hola, {session.name.split(' ')[0]}</h2><p>Este espacio muestra información local de programación. Los cambios se guardan automáticamente en el navegador.</p></div>
        <button className="button button-primary" type="button" onClick={() => onNavigate('schedule')}>Ver programación <Icon name="arrow" /></button>
      </div>
      <div className="metric-grid">
        <MetricCard label="Colaboradores activos" value={data.employees.filter((employee) => employee.active).length} hint="En la plantilla actual" icon="users" />
        <MetricCard label="Turnos asignados" value={assigned} hint={data.shifts.length ? 'En la malla guardada' : 'Aún no hay una malla'} icon="calendar" />
        <MetricCard label="Franjas descubiertas" value={uncovered} hint={uncovered ? 'Requieren atención' : 'Sin pendientes de cobertura'} icon="alert" />
        <MetricCard label="Solicitudes pendientes" value={pending + openNovelties} hint={`${pending} intercambios · ${openNovelties} novedades`} icon="clipboard" />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading"><div><h3>Turnos próximos</h3><p>Primeros turnos de la programación guardada</p></div><button className="button button-quiet" type="button" onClick={() => onNavigate('schedule')}>Ver todos <Icon name="arrow" /></button></div>
          {shiftRows.length ? (
            <div className="compact-list">
              {shiftRows.map((shift) => <ShiftListRow key={shift.id} shift={shift} employees={data.employees} />)}
            </div>
          ) : <EmptyState title="Aún no hay turnos" description="Agrega colaboradores y genera la primera malla semanal." action="Programar turnos" onClick={() => onNavigate('schedule')} />}
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading"><div><h3>Accesos rápidos</h3><p>Acciones disponibles para tu rol</p></div></div>
          <QuickAction icon="calendar" title={session.role === 'employee' ? 'Consultar mis turnos' : 'Generar malla'} description={session.role === 'employee' ? 'Revisar tu programación' : 'Crear cobertura semanal'} onClick={() => onNavigate('schedule')} />
          {session.role !== 'employee' && <QuickAction icon="users" title="Revisar equipo" description="Ver perfiles operativos" onClick={() => onNavigate('employees')} />}
          {(session.role === 'admin' || session.role === 'supervisor') && <QuickAction icon="clipboard" title="Gestionar novedades" description="Registrar y asignar reemplazos" onClick={() => onNavigate('novelties')} />}
          {session.role === 'admin' && <QuickAction icon="receipt" title="Consolidar nómina" description="Consultar y exportar horas" onClick={() => onNavigate('payroll')} />}
        </section>
      </div>
      <div className="inline-info"><Icon name="info" /><span>Las métricas reflejan solo los datos disponibles en este navegador; no se sincronizan entre dispositivos.</span></div>
    </div>
  )
}

function MetricCard({ label, value, hint, icon }: { label: string; value: number; hint: string; icon: string }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon} /></span></div><strong>{value}</strong><small>{hint}</small></article>
}

function EmployeesPage({ data, canEdit, onAdd, onToggle }: {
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
      weeklyHours: 0,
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

function RulesPage({ rules, onSave }: { rules: LaborRules; onSave: (rules: LaborRules) => void }) {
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

function SchedulePage({ data, session, onGenerate, onManualAssign }: {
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

function ExchangesPage({ data, session, onRequest, onDecision }: {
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

function NoveltiesPage({ data, onRegister, onCover }: {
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

function PayrollPage({ data }: { data: AppData }) {
  const rows = useMemo(() => calculatePayroll(data), [data])
  const totals = rows.reduce((accumulator, row) => ({
    ordinary: accumulator.ordinary + row.ordinaryHours,
    overtime: accumulator.overtime + row.overtimeHours,
    night: accumulator.night + row.nightHours,
    sunday: accumulator.sunday + row.sundayHours,
  }), { ordinary: 0, overtime: 0, night: 0, sunday: 0 })

  function exportCsv() {
    const blob = new Blob([payrollCsv(rows)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sat-nomina-${formatDateInput(new Date())}.csv`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="content-stack">
    <div className="payroll-summary">
      <MetricCard label="Horas ordinarias" value={totals.ordinary} hint="Hasta el límite semanal configurado" icon="clock" />
      <MetricCard label="Horas extra" value={totals.overtime} hint={`Sobre ${data.rules.weeklyMaxHours} h por persona`} icon="alert" />
      <MetricCard label="Horas nocturnas" value={totals.night} hint="Franjas entre 22:00 y 06:00" icon="moon" />
      <MetricCard label="Horas domingo" value={totals.sunday} hint="Calculadas según calendario local" icon="calendar" />
    </div>
    <section className="panel">
      <div className="panel-heading"><div><h3>Consolidado por colaborador</h3><p>Estimación sobre los turnos guardados en este navegador.</p></div><button className="button button-primary" type="button" onClick={exportCsv} disabled={!rows.length}><Icon name="download" /> Exportar CSV</button></div>
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Colaborador</th><th>Ordinarias</th><th>Extras</th><th>Nocturnas</th><th>Domingo</th><th>Total</th></tr></thead><tbody>{rows.map((row) => <tr key={row.employeeId}><td><div className="person-cell"><span className="avatar avatar-soft">{row.employeeName.charAt(0)}</span><span><strong>{row.employeeName}</strong><small>{row.employeeId}</small></span></div></td><td>{row.ordinaryHours} h</td><td>{row.overtimeHours} h</td><td>{row.nightHours} h</td><td>{row.sundayHours} h</td><td><strong>{row.totalHours} h</strong></td></tr>)}</tbody></table></div> : <EmptyState title="No hay datos para consolidar" description="Agrega colaboradores y registra turnos para generar el reporte." />}
    </section>
    <div className="inline-info"><Icon name="info" /><span>Este cálculo didáctico no liquida valores monetarios ni identifica festivos nacionales. Valida las reglas de nómina con el área responsable antes de usarlo.</span></div>
  </div>
}

function ShiftListRow({ shift, employees }: { shift: Shift; employees: Employee[] }) {
  return <div className="compact-row"><div className="compact-date"><strong>{new Intl.DateTimeFormat('es-CO', { day: '2-digit' }).format(new Date(shift.startsAt))}</strong><small>{new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(new Date(shift.startsAt))}</small></div><div className="compact-main"><strong>{employeeName(employees, workerForShift(shift))}</strong><small>{formatDateTime(shift.startsAt)} — {formatDateTime(shift.endsAt)}</small></div><ShiftStatus shift={shift} /></div>
}

function QuickAction({ icon, title, description, onClick }: { icon: string; title: string; description: string; onClick: () => void }) {
  return <button className="quick-action" type="button" onClick={onClick}><span className="quick-icon"><Icon name={icon} /></span><span><strong>{title}</strong><small>{description}</small></span><Icon name="arrow" /></button>
}

function EmptyState({ title, description, action, onClick }: { title: string; description: string; action?: string; onClick?: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name="inbox" /></span><strong>{title}</strong><p>{description}</p>{action && onClick && <button className="button button-outline" type="button" onClick={onClick}>{action}</button>}</div>
}

function ShiftStatus({ shift }: { shift: Shift }) {
  const label = shift.status === 'uncovered' ? 'Sin cobertura' : shift.substituteEmployeeId ? 'Con reemplazo' : shift.status === 'absent' ? 'Novedad' : 'Asignado'
  const className = shift.status === 'uncovered' ? 'status-uncovered' : shift.status === 'absent' && !shift.substituteEmployeeId ? 'status-pending' : 'status-active'
  return <span className={`status-badge ${className}`}>{label}</span>
}

function RequestStatus({ status }: { status: 'pending' | 'approved' | 'rejected' }) {
  const label = status === 'pending' ? 'Pendiente' : status === 'approved' ? 'Aprobada' : 'Rechazada'
  const className = status === 'pending' ? 'status-pending' : status === 'approved' ? 'status-active' : 'status-inactive'
  return <span className={`status-badge ${className}`}>{label}</span>
}

function employeeName(employees: Employee[], employeeId: string | null | undefined): string {
  if (!employeeId) return 'Sin cobertura'
  return employees.find((employee) => employee.id === employeeId)?.name ?? 'Perfil no disponible'
}

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    sliders: <><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4" /></>,
    repeat: <><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3" /></>,
    clipboard: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2V6H9zM9 12h6M9 16h6" /></>,
    receipt: <><path d="M4 3v18l3-2 3 2 3-2 3 2 4-2V3l-4 2-3-2-3 2-3-2zM9 9h6M9 13h6" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>,
    sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    alert: <><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" /></>,
    inbox: <><path d="M4 4h16l2 11h-6l-2 3h-4l-2-3H2zM2 15h6" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></>,
    moon: <><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13z" /></>,
  }
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.info}</svg>
}

export default App
