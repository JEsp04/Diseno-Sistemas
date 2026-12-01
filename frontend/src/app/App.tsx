import { useState } from 'react'
import { LoginScreen } from '../features/access/LoginScreen'
import { Dashboard } from '../features/dashboard/Dashboard'
import { EmployeesPage } from '../features/employees/EmployeesPage'
import { ExchangesPage } from '../features/exchanges/ExchangesPage'
import { NoveltiesPage } from '../features/novelties/NoveltiesPage'
import { PayrollPage } from '../features/payroll/PayrollPage'
import { RulesPage } from '../features/rules/RulesPage'
import { SchedulePage } from '../features/schedule/SchedulePage'
import { Icon, type IconName } from '../shared/components/Icon'
import { useAppController } from './useAppController'
import type { PageKey, SessionUser, SystemRole } from './types'
import '../shared/styles/App.css'

const ROLE_LABELS: Record<SystemRole, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  employee: 'Colaborador',
}

const NAV_ITEMS: { key: PageKey; label: string; icon: IconName }[] = [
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

function App() {
  const { data, storageError, notice, setNotice, actions } = useAppController()
  const [session, setSession] = useState<SessionUser | null>(null)
  const [page, setPage] = useState<PageKey>('dashboard')
  const [todayLabel, setTodayLabel] = useState('')

  const allowedPages = session ? ALLOWED_PAGES[session.role] : []
  const visibleNav = NAV_ITEMS.filter((item) => allowedPages.includes(item.key))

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
              <button type="button" className="notice-close" aria-label="Cerrar aviso" onClick={() => { setNotice(null); actions.clearStorageError() }}>×</button>
            </div>
          )}

          {page === 'dashboard' && <Dashboard data={data} session={session} onNavigate={goTo} />}
          {page === 'employees' && (
            <EmployeesPage
              data={data}
              canEdit={session.role === 'admin'}
              onAdd={actions.addEmployee}
              onToggle={actions.toggleEmployee}
            />
          )}
          {page === 'rules' && <RulesPage rules={data.rules} onSave={actions.saveRules} />}
          {page === 'schedule' && (
            <SchedulePage
              data={data}
              session={session}
              onGenerate={actions.generateSchedule}
              onManualAssign={actions.assignManually}
            />
          )}
          {page === 'exchanges' && (
            <ExchangesPage
              data={data}
              session={session}
              onRequest={actions.createExchange}
              onDecision={actions.decideExchange}
            />
          )}
          {page === 'novelties' && (
            <NoveltiesPage
              data={data}
              onRegister={actions.registerNovelty}
              onCover={actions.coverNovelty}
            />
          )}
          {page === 'payroll' && <PayrollPage data={data} />}
        </section>
        <footer className="app-footer">SAT · Prototipo frontend · La información permanece en este navegador</footer>
      </main>
    </div>
  )
}

export default App
