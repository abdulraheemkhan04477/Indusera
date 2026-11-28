import type { ScadaStatus } from '../../types/telemetry'
import { Badge, type BadgeTone } from './Badge'

interface StatusBadgeProps {
  status: ScadaStatus | 'Info'
  className?: string
}

const STATUS_TONE_MAP: Record<ScadaStatus | 'Info', BadgeTone> = {
  Healthy: 'healthy',
  Warning: 'attention',
  Critical: 'critical',
  Offline: 'neutral',
  Info: 'info',
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  return (
    <Badge tone={STATUS_TONE_MAP[status]} dot className={className}>
      {status}
    </Badge>
  )
}
