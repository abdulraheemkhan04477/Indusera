import { Badge } from './Badge'

interface DemoBadgeProps {
  label?: string
  className?: string
}

export function DemoBadge({
  label = 'DEMO DATA',
  className = '',
}: DemoBadgeProps) {
  return (
    <Badge tone="demo" className={`font-mono-tech ${className}`}>
      {label}
    </Badge>
  )
}
