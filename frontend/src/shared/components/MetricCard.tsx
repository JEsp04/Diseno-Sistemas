import { Icon, type IconName } from './Icon'

export function MetricCard({ label, value, hint, icon }: { label: string; value: number; hint: string; icon: IconName }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon} /></span></div><strong>{value}</strong><small>{hint}</small></article>
}
