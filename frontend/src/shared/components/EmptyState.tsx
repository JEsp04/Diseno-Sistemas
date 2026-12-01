import { Icon } from './Icon'

export function EmptyState({ title, description, action, onClick }: { title: string; description: string; action?: string; onClick?: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name="inbox" /></span><strong>{title}</strong><p>{description}</p>{action && onClick && <button className="button button-outline" type="button" onClick={onClick}>{action}</button>}</div>
}
