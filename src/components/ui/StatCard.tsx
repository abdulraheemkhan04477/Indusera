import type { ReactNode } from 'react'
import { Card } from './Card'

interface StatCardProps {
  label: string
  value: string
  unit?: string
  subtitle?: string
  accent?: 'default' | 'healthy' | 'warning' | 'critical' | 'analytics'
  icon?: ReactNode
  badge?: ReactNode
}

const VALUE_ACCENT: Record<NonNullable<StatCardProps['accent']>, string> = {
  default: 'text-slate-900 dark:text-white',
  healthy: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  critical: 'text-rose-600 dark:text-rose-400',
  analytics: 'text-purple-700 dark:text-purple-300',
}

export function StatCard({
  label,
  value,
  unit,
  subtitle,
  accent = 'default',
  icon,
  badge,
}: StatCardProps) {
  const valueSizeClass =
    value.length >= 14
      ? 'text-lg sm:text-xl'
      : value.length >= 10
        ? 'text-xl sm:text-2xl'
        : 'text-2xl'

  return (
    <Card
      hoverable
      className="flex min-w-0 flex-col justify-between overflow-hidden px-4 py-3.5"
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex min-w-0 flex-wrap items-baseline gap-1.5">
        <span
          className={`font-mono-tech min-w-0 break-all font-bold tracking-tight ${valueSizeClass} ${VALUE_ACCENT[accent]}`}
        >
          {value}
        </span>
        {unit && (
          <span className="font-mono-tech text-xs font-medium text-slate-500 dark:text-slate-400">
            {unit}
          </span>
        )}
        {badge}
      </div>

      {subtitle && (
        <p className="mt-2 min-w-0 truncate border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {subtitle}
        </p>
      )}
    </Card>
  )
}
