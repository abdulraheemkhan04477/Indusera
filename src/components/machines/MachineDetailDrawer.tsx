import { AlertTriangle, Cpu, Save, Wrench, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '../ui/Badge'
import { StatusBadge } from '../ui/StatusBadge'
import { getMaintenanceData } from '../../services/telemetryService'
import type {
  MachineDirectoryRecord,
  ThresholdConfig,
} from '../../types/telemetry'

interface MachineDetailDrawerProps {
  machine: MachineDirectoryRecord | null
  onClose: () => void
  onSaveThresholds: (
    machineId: string,
    thresholds: ThresholdConfig[],
  ) => { ok: true } | { ok: false; error: string }
}

type DetailTab = 'overview' | 'sensors' | 'thresholds' | 'maintenance' | 'node'

export function MachineDetailDrawer({
  machine,
  onClose,
  onSaveThresholds,
}: MachineDetailDrawerProps) {
  const [tab, setTab] = useState<DetailTab>('overview')
  const [draftThresholds, setDraftThresholds] = useState<ThresholdConfig[]>(() =>
    machine ? machine.thresholds.map((t) => ({ ...t })) : [],
  )
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!machine) return
    closeBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [machine, onClose])

  if (!machine) return null

  const maintenanceRecords = getMaintenanceData().data.records.filter(
    (r) => r.machineId === machine.id,
  )

  const validateThresholds = (items: ThresholdConfig[]) => {
    const errors: Record<string, string> = {}
    for (const t of items) {
      if (t.criticalMin >= t.criticalMax) {
        errors[t.sensorKey] = 'Critical Min must be less than Critical Max.'
      } else if (t.warningMin >= t.warningMax) {
        errors[t.sensorKey] = 'Warning Min must be less than Warning Max.'
      } else if (t.warningMin < t.criticalMin || t.warningMax > t.criticalMax) {
        errors[t.sensorKey] =
          'Warning bounds must stay inside Critical bounds (criticalMin <= warningMin < warningMax <= criticalMax).'
      }
    }
    return errors
  }

  const updateField = (
    sensorKey: string,
    field: keyof Pick<
      ThresholdConfig,
      'criticalMin' | 'warningMin' | 'warningMax' | 'criticalMax'
    >,
    value: number,
  ) => {
    const next = draftThresholds.map((t) =>
      t.sensorKey === sensorKey ? { ...t, [field]: value } : t,
    )
    setDraftThresholds(next)
    setValidationErrors(validateThresholds(next))
    setSaveFeedback(null)
  }

  const handleSave = () => {
    const errs = validateThresholds(draftThresholds)
    if (Object.keys(errs).length > 0) {
      setValidationErrors(errs)
      return
    }
    const res = onSaveThresholds(machine.id, draftThresholds)
    if (res.ok) {
      setSaveFeedback('Thresholds updated for active monitoring session.')
    } else {
      setSaveFeedback(res.error)
    }
  }

  const hasThresholdErrors = Object.keys(validationErrors).length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="machine-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <img
              src={machine.imageUrl}
              alt={`${machine.name} (${machine.code})`}
              className="hidden h-14 w-22 shrink-0 rounded-lg border border-slate-200 object-cover sm:block dark:border-slate-700"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="machine-drawer-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  {machine.name} ({machine.code})
                </h2>
                <StatusBadge status={machine.active ? machine.status : 'Offline'} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {machine.model} • {machine.location}
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close machine details drawer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:ring-2 focus:ring-blue-700 focus:outline-none dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* 5 Tabs */}
        <div
          role="tablist"
          aria-label="Machine detail tabs"
          className="flex flex-wrap gap-1 border-b border-slate-100 px-6 py-2.5 dark:border-slate-800"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'sensors', label: `Sensors (${machine.sensors.length})` },
              { id: 'thresholds', label: 'Thresholds' },
              { id: 'maintenance', label: 'Maintenance' },
              { id: 'node', label: 'Node' },
            ] as Array<{ id: DetailTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="scada-scroll flex-1 space-y-5 overflow-y-auto p-6">
          {tab === 'overview' && (
            <>
              <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                {[
                  { label: 'Machine ID', value: machine.code },
                  { label: 'Node ID', value: machine.nodeId },
                  { label: 'Type', value: machine.machineType },
                  { label: 'Location', value: machine.location },
                  { label: 'Install Date', value: machine.installDate },
                  { label: 'Runtime Hours', value: `${machine.runtimeHours} hrs` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50"
                  >
                    <dt className="text-[10px] text-slate-500">{item.label}</dt>
                    <dd className="font-mono-tech mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div>
                <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Current Readings
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {machine.sensors.map((s) => (
                    <div
                      key={s.key}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {s.label}
                        </p>
                        <p className="font-mono-tech text-[10px] text-slate-400">
                          {s.key}
                        </p>
                      </div>
                      <span className="font-mono-tech text-sm font-bold text-slate-900 dark:text-white">
                        {s.currentValue === null ? '—' : `${s.currentValue} ${s.unit}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Recent Alerts ({machine.activeAlertsCount})
                </h3>
                {machine.activeAlertsCount === 0 ? (
                  <p className="rounded-lg bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    No active alerts on {machine.code}.
                  </p>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/20">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        ALT-1049: Bearing Temperature Advisory
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Observed 48.6°C vs 45.0°C warning threshold.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'sensors' && (
            <div className="space-y-2.5">
              {machine.sensors.map((s) => (
                <div
                  key={s.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {s.label}
                      </span>
                      <span className="font-mono-tech rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
                        {s.key}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Unit: {s.unit} • Availability:{' '}
                      {s.installed ? `${s.availabilityPercent}%` : 'Not installed'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tech text-sm font-bold text-slate-900 dark:text-white">
                      {s.currentValue === null ? '—' : `${s.currentValue} ${s.unit}`}
                    </span>
                    <StatusBadge status={s.status} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'thresholds' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Warning limits must remain strictly inside Critical limits (
                <span className="font-mono-tech">criticalMin ≤ warningMin &lt; warningMax ≤ criticalMax</span>
                ).
              </p>

              {draftThresholds.map((t) => (
                <div
                  key={t.sensorKey}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {t.label} ({t.unit})
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">
                      {t.sensorKey}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {(
                      [
                        { field: 'criticalMin', label: 'Crit Min' },
                        { field: 'warningMin', label: 'Warn Min' },
                        { field: 'warningMax', label: 'Warn Max' },
                        { field: 'criticalMax', label: 'Crit Max' },
                      ] as const
                    ).map((cfg) => (
                      <label key={cfg.field} className="text-[11px]">
                        <span className="text-slate-500">{cfg.label}</span>
                        <input
                          type="number"
                          step="0.1"
                          value={t[cfg.field]}
                          onChange={(e) =>
                            updateField(
                              t.sensorKey,
                              cfg.field,
                              Number(e.target.value),
                            )
                          }
                          className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                    ))}
                  </div>

                  {validationErrors[t.sensorKey] && (
                    <p className="mt-2 text-[11px] font-semibold text-rose-600">
                      {validationErrors[t.sensorKey]}
                    </p>
                  )}
                </div>
              ))}

              {saveFeedback && (
                <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                  {saveFeedback}
                </p>
              )}

              <button
                type="button"
                disabled={hasThresholdErrors}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Thresholds</span>
              </button>
            </div>
          )}

          {tab === 'maintenance' && (
            <div className="space-y-3">
              {maintenanceRecords.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No maintenance history recorded for this machine yet.
                </p>
              ) : (
                maintenanceRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <Wrench className="h-3.5 w-3.5 text-blue-800" />
                        {rec.id}: {rec.title}
                      </span>
                      <Badge tone={rec.status === 'Completed' ? 'healthy' : 'info'}>
                        {rec.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {rec.scheduledDate} • {rec.assignee} • {rec.runtimeHoursAtService} hrs
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'node' && (
            <dl className="space-y-2.5 text-xs">
              {[
                { label: 'Assigned ESP32 Node', value: machine.nodeId },
                { label: 'Connection State', value: machine.nodeOnline ? 'Online' : 'Offline' },
                { label: 'Firmware Version', value: machine.firmware },
                { label: 'Node LAN IP', value: machine.nodeIp },
                { label: 'Gateway Host', value: 'Ubuntu Linux 22.04 LTS (192.168.1.10)' },
                { label: 'Last Heartbeat', value: machine.lastHeartbeatIso.replace('T', ' ').replace('Z', '') },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/50"
                >
                  <dt className="flex items-center gap-1.5 text-slate-500">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>{row.label}</span>
                  </dt>
                  <dd className="font-mono-tech font-semibold text-slate-900 dark:text-white">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  )
}
