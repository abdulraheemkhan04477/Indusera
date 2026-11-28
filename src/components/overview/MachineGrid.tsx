import type { MachineAsset } from '../../types/telemetry'
import { MachineCard } from './MachineCard'

interface MachineGridProps {
  machines: MachineAsset[]
  onInspectMachine: (machine: MachineAsset) => void
}

export function MachineGrid({ machines, onInspectMachine }: MachineGridProps) {
  return (
    <section aria-label="Monitored Equipment">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            Monitored Equipment
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live sensory metrics updated in real-time
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-mono-tech text-[11px]">
            Continuous Polling
          </span>
        </div>
      </div>

      {machines.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No monitored equipment matches your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {machines.map((machine) => (
            <MachineCard
              key={machine.id}
              machine={machine}
              onInspect={onInspectMachine}
            />
          ))}
        </div>
      )}
    </section>
  )
}
