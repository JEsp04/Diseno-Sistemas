import { workerForShift } from '../../domain/scheduling'
import type { AppData } from '../../domain/types'
import type { PageKey, SessionUser } from '../../app/types'
import { EmptyState } from '../../shared/components/EmptyState'
import { Icon } from '../../shared/components/Icon'
import { MetricCard } from '../../shared/components/MetricCard'
import { QuickAction } from '../../shared/components/QuickAction'
import { ShiftListRow } from '../../shared/components/ShiftListRow'

export function Dashboard({ data, session, onNavigate }: { data: AppData; session: SessionUser; onNavigate: (page: PageKey) => void }) {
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
