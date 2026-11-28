import {
  Activity,
  AlertTriangle,
  Laptop,
  PlugZap,
  Radio,
  Zap,
} from 'lucide-react'
import type { SummaryMetric } from '../../types/telemetry'
import { Card } from '../ui/Card'
import { RadialProgress } from '../ui/RadialProgress'

interface SummaryMetricsGridProps {
  metrics: SummaryMetric[]
}

function MetricIcon({ metric }: { metric: SummaryMetric }) {
  if (metric.iconKey === 'health' && metric.progressValue !== undefined) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center">
        <RadialProgress value={metric.progressValue} size={40} strokeWidth={4} />
      </div>
    )
  }

  const baseClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg'

  switch (metric.iconKey) {
    case 'machines':
      return (
        <div
          className={`${baseClass} bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300`}
        >
          <PlugZap className="h-4 w-4" />
        </div>
      )
    case 'warnings':
      return (
        <div
          className={`${baseClass} bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
      )
    case 'power':
      return (
        <div
          className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300`}
        >
          <Zap className="h-4 w-4" />
        </div>
      )
    case 'gateway':
      return (
        <div
          className={`${baseClass} bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300`}
        >
          <Laptop className="h-4 w-4" />
        </div>
      )
    case 'mqtt':
      return (
        <div
          className={`${baseClass} bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300`}
        >
          <Radio className="h-4 w-4" />
        </div>
      )
    default:
      return (
        <div
          className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300`}
        >
          <Activity className="h-4 w-4" />
        </div>
      )
  }
}

export function SummaryMetricsGrid({ metrics }: SummaryMetricsGridProps) {
  return (
    <section aria-label="Summary Metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => {
          const highlightColor =
            metric.badgeTone === 'warning'
              ? 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/50'
              : metric.badgeTone === 'healthy'
                ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/50'
                : 'text-blue-800 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/50'

          return (
            <Card
              key={metric.id}
              hoverable
              className="flex min-w-0 flex-col justify-between overflow-hidden px-5 py-3.5"
            >
              <div className="flex min-w-0 items-center justify-between gap-3">
                <p className="min-w-0 flex-1 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {metric.label}
                </p>
                <MetricIcon metric={metric} />
              </div>

              <div className="mt-1.5 flex min-w-0 flex-wrap items-baseline gap-2">
                <span className="font-mono-tech text-[22px] leading-tight font-bold tracking-tight text-slate-900 dark:text-white">
                  {metric.value}
                </span>
                {metric.unit && (
                  <span className="font-mono-tech text-xs font-medium text-slate-500 dark:text-slate-400">
                    {metric.unit}
                  </span>
                )}
                {metric.deltaText && (
                  <span className="font-mono-tech text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    ↑ {metric.deltaText}
                  </span>
                )}
                {metric.badgeText && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${highlightColor}`}
                  >
                    {metric.badgeText}
                  </span>
                )}
              </div>

              <div className="mt-2 flex min-w-0 items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] dark:border-slate-800/80">
                <span className="min-w-0 flex-1 truncate text-slate-400 dark:text-slate-500">
                  {metric.footerLeft}
                </span>
                <span className="font-mono-tech shrink-0 font-semibold text-slate-700 dark:text-slate-300">
                  {metric.footerRight}
                </span>
              </div>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
