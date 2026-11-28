import {
  ChevronRight,
  Cog,
  Droplets,
  Search,
  Wind,
  Zap,
} from 'lucide-react'
import type { MachineAsset, MachineCategory } from '../../types/telemetry'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'

interface MachineCardProps {
  machine: MachineAsset
  onInspect: (machine: MachineAsset) => void
}

function CategoryIcon({ category }: { category: MachineCategory }) {
  switch (category) {
    case 'motor':
      return <Zap className="h-4 w-4 text-blue-800 dark:text-blue-300" />
    case 'pump':
      return <Droplets className="h-4 w-4 text-amber-700 dark:text-amber-300" />
    case 'compressor':
      return <Wind className="h-4 w-4 text-teal-700 dark:text-teal-300" />
    case 'gearbox':
      return <Cog className="h-4 w-4 text-indigo-700 dark:text-indigo-300" />
  }
}

export function MachineCard({ machine, onInspect }: MachineCardProps) {
  const isAttention = machine.status === 'attention'
  const primarySensors = machine.sensors.slice(0, 2)

  return (
    <Card
      hoverable
      className={`flex flex-col justify-between p-4 ${isAttention ? 'border-amber-300/90 dark:border-amber-700/70' : ''
        }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
              <CategoryIcon category={machine.category} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {machine.name}
              </h3>
              <p className="font-mono-tech truncate text-[11px] text-slate-400">
                {machine.code}
              </p>
            </div>
          </div>

          <Badge tone={isAttention ? 'attention' : 'healthy'} dot>
            {isAttention ? 'Attention' : 'Healthy'}
          </Badge>
        </div>

        {/* Real Machine Photograph + Score Pill (Stitch style) */}
        <div className="relative mt-3 h-28 overflow-hidden rounded-lg border border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
          <img
            src={machine.imageUrl}
            alt={`${machine.name} (${machine.code})`}
            className="h-full w-full object-cover"
          />
          <div className="font-mono-tech absolute bottom-2 left-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-slate-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-white">
            {machine.healthScore}% score
          </div>
        </div>

        {/* Clean 2-Column Machine-Specific Sensor Readings */}
        <div className="mt-4 grid grid-cols-2 gap-3 px-1">
          {primarySensors.map((sensor) => {
            const sensorAlert = sensor.status === 'attention'
            return (
              <div key={sensor.id} className="min-w-0">
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {sensor.label}
                </p>
                <p className="font-mono-tech mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                  {sensor.value}
                  <span className="ml-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {sensor.unit}
                  </span>
                </p>
                <p
                  className={`truncate text-[11px] font-medium ${sensorAlert
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                >
                  {sensor.statusText}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Action CTA */}
      <button
        type="button"
        onClick={() => onInspect(machine)}
        className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${isAttention
            ? 'bg-[#1E3A8A] text-white hover:bg-[#172554]'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
      >
        {isAttention ? (
          <>
            <Search className="h-3.5 w-3.5" />
            <span>Inspect Machine</span>
          </>
        ) : (
          <>
            <span>View Details</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
      </button>
    </Card>
  )
}
