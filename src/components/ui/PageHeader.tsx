import type { ReactNode } from 'react'

interface PageHeaderProps {
  overline: string
  title: string
  subtitle: string
  actions?: ReactNode
}

export function PageHeader({
  overline,
  title,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="font-mono-tech text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            {overline}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
