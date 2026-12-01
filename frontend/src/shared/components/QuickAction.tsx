import { Icon, type IconName } from './Icon'

export function QuickAction({ icon, title, description, onClick }: { icon: IconName; title: string; description: string; onClick: () => void }) {
  return <button className="quick-action" type="button" onClick={onClick}><span className="quick-icon"><Icon name={icon} /></span><span><strong>{title}</strong><small>{description}</small></span><Icon name="arrow" /></button>
}
