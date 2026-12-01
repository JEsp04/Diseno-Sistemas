import { useMemo } from 'react'
import { formatDateInput } from '../../domain/scheduling'
import type { AppData } from '../../domain/types'
import { calculatePayroll, payrollCsv } from '../../domain/payroll'
import { Icon } from '../../shared/components/Icon'
import { EmptyState } from '../../shared/components/EmptyState'
import { MetricCard } from '../../shared/components/MetricCard'

export function PayrollPage({ data }: { data: AppData }) {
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
