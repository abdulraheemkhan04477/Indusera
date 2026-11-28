import type { ReactNode } from 'react'
import { Card } from './Card'

interface ChartCardProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
  ariaLabel?: string
}

export function ChartCard({
  title,
  subtitle,
  actions,
  children,
  footer,
  className = '',
  ariaLabel,
}: ChartCardProps) {
  return (
    <Card className={`flex flex-col justify-between p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <div className="mt-4 w-full min-w-0" role="region" aria-label={ariaLabel ?? title}>
        {children}
      </div>

      {footer && (
        <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {footer}
        </div>
      )}
    </Card>
  )
}
