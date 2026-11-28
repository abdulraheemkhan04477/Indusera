import type { ReactNode } from 'react'
import type { ScadaStatus } from '../../types/telemetry'
import { Card } from './Card'
import { RadialProgress } from './RadialProgress'
import { StatusBadge } from './StatusBadge'

interface GaugeCardProps {
  title: string
  score: number
  status: ScadaStatus
  subtitle: string
  metaLines: Array<{ label: string; value: string }>
  footer?: ReactNode
}

export function GaugeCard({
  title,
  score,
  status,
  subtitle,
  metaLines,
  footer,
}: GaugeCardProps) {
  const tone =
    status === 'Critical'
      ? 'critical'
      : status === 'Warning'
        ? 'attention'
        : 'healthy'

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <RadialProgress
            value={score}
            size={84}
            strokeWidth={7}
            tone={tone}
            showLabel
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {title}
              </h2>
              <StatusBadge status={status} />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs">
              {metaLines.map((m) => (
                <span key={m.label} className="text-slate-500 dark:text-slate-400">
                  {m.label}:{' '}
                  <strong className="font-mono-tech text-slate-800 dark:text-slate-200">
                    {m.value}
                  </strong>
                </span>
              ))}
            </div>
          </div>
        </div>
        {footer}
      </div>
    </Card>
  )
}
