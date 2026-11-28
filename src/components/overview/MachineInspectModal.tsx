import { Cpu, Radio, ShieldCheck, X } from 'lucide-react'
import type { MachineAsset } from '../../types/telemetry'
import { Badge } from '../ui/Badge'

interface MachineInspectModalProps {
  machine: MachineAsset | null
  onClose: () => void
}

export function MachineInspectModal({
  machine,
  onClose,
}: MachineInspectModalProps) {
  if (!machine) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-machine-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <img
              src={machine.imageUrl}
              alt={`${machine.name} (${machine.code})`}
              className="hidden h-14 w-22 shrink-0 rounded-lg border border-slate-200 object-cover sm:block dark:border-slate-700"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="inspect-machine-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  {machine.name} ({machine.code})
                </h3>
                <Badge
                  tone={machine.status === 'attention' ? 'attention' : 'healthy'}
                  dot
                >
                  {machine.status === 'attention' ? 'Attention' : 'Healthy'} •{' '}
                  {machine.healthScore}%
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {machine.model} • {machine.zone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close inspection dialog"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Edge Node & Ubuntu Gateway Connection Metadata */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-800 dark:text-blue-400" />
            <div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                ESP32 Endpoint
              </p>
              <p className="font-mono-tech font-semibold text-slate-800 dark:text-slate-200">
                {machine.nodeId} ({machine.nodeIp})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                MQTT Topic (Ubuntu Gateway)
              </p>
              <p className="font-mono-tech truncate font-semibold text-slate-800 dark:text-slate-200">
                {machine.mqttTopic}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />
            <div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Uptime / RSSI
              </p>
              <p className="font-mono-tech font-semibold text-slate-800 dark:text-slate-200">
                {machine.uptime} • {machine.rssiDbm} dBm
              </p>
            </div>
          </div>
        </div>

        {/* Machine-Specific Sensor Table */}
        <div className="px-6 py-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Machine-Specific Sensor Parameters
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {machine.sensors.map((sensor) => (
              <div
                key={sensor.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {sensor.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {sensor.sensorModel} • Safe: {sensor.safeRange}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono-tech text-base font-bold text-slate-900 dark:text-white">
                    {sensor.value}{' '}
                    <span className="text-xs font-medium text-slate-500">
                      {sensor.unit}
                    </span>
                  </p>
                  <p
                    className={`text-[11px] font-semibold ${
                      sensor.status === 'attention'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {sensor.statusText}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Relayed via Ubuntu Linux 22.04 LTS Gateway (192.168.1.10)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#1E3A8A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#172554]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
