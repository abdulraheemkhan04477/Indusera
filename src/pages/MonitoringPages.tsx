import {
  Activity,
  CheckCircle2,
  Cpu,
  Download,
  Pause,
  Play,
  Sliders,
} from 'lucide-react'
import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MachineInspectModal } from '../components/overview/MachineInspectModal'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { RadialProgress } from '../components/ui/RadialProgress'
import { MACHINES_DATA, TELEMETRY_SERIES_24H } from '../data/demoData'
import { HEALTH_30D_SERIES, SENSOR_REGISTRY } from '../data/extraDemoData'
import type { MachineAsset } from '../types/telemetry'
import { openInduseraPdf } from '../utils/pdfReport'

export function MachinesPage() {
  const [selected, setSelected] = useState<MachineAsset | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FLEET ASSET DIRECTORY • HUB 01"
        title="Industrial Machines"
        subtitle="Complete asset registry and ESP32 node mapping across all 4 monitored machines."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {MACHINES_DATA.map((m) => (
          <Card key={m.id} hoverable className="overflow-hidden">
            {/* Machine Photo Banner */}
            <div className="relative h-48 w-full overflow-hidden border-b border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
              <img
                src={m.imageUrl}
                alt={`${m.name} (${m.code})`}
                className="h-full w-full object-cover"
              />
              <div className="font-mono-tech absolute bottom-3 left-3 rounded-md bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-white">
                {m.healthScore}% Health Score
              </div>
              <div className="absolute top-3 right-3">
                <Badge tone={m.status === 'attention' ? 'attention' : 'healthy'} dot>
                  {m.status === 'attention' ? 'Attention' : 'Healthy'}
                </Badge>
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {m.name}
                    </h2>
                    <span className="font-mono-tech rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {m.code}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {m.model} • {m.zone}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {m.sensors.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {s.label}
                    </p>
                    <p className="font-mono-tech mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {s.value} <span className="text-[10px] font-normal">{s.unit}</span>
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
                  {m.nodeId} ({m.nodeIp}) • Uptime {m.uptime}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(m)}
                  className="font-semibold text-blue-800 hover:underline dark:text-blue-400"
                >
                  Inspect Details →
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <MachineInspectModal machine={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

export function LiveMonitoringPage({ isDark }: { isDark: boolean }) {
  const [selectedId, setSelectedId] = useState(MACHINES_DATA[0].id)
  const [paused, setPaused] = useState(false)
  const machine =
    MACHINES_DATA.find((m) => m.id === selectedId) ?? MACHINES_DATA[0]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FACTORY FLOOR ALPHA • LIVE TELEMETRY STREAM"
        title="Machine Telemetry & Diagnostics"
        subtitle="High-frequency sensor parameters and active interlock diagnostics."
        actions={
          <>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? 'Resume Feed' : 'Pause Feed'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openInduseraPdf({
                  title: `${machine.name} (${machine.code}) Telemetry Report`,
                  sections: [
                    {
                      heading: `${machine.model} | ${machine.zone} | Node ${machine.nodeId} (${machine.nodeIp})`,
                      lines: [
                        `  * Status: ${machine.status.toUpperCase()} (${machine.healthScore}% Health) | Uptime: ${machine.uptime}`,
                        `  * MQTT Topic: ${machine.mqttTopic}`,
                        ...machine.sensors.map(
                          (s) =>
                            `  * ${s.label} (${s.sensorModel}): ${s.value} ${s.unit} [${s.statusText}] (Safe: ${s.safeRange})`,
                        ),
                      ],
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Open PDF Report</span>
            </button>
          </>
        }
      />

      {/* Machine Tabs (Matches Stitch Screen 2) */}
      <div className="flex flex-wrap gap-2">
        {MACHINES_DATA.map((m) => {
          const active = m.id === selectedId
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span>{m.name}</span>
              <span className="font-mono-tech text-[10px] opacity-80">
                ({m.code})
              </span>
              {m.status === 'attention' && (
                <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                  1 Warning
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Selected Asset Identity Card */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {machine.model}
              </h2>
              <Badge tone={machine.status === 'attention' ? 'attention' : 'healthy'}>
                {machine.status === 'attention' ? 'Advisory Active' : 'Online & Stable'}
              </Badge>
            </div>
            <p className="font-mono-tech mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              ID: {machine.code} • IP: {machine.nodeIp} • TOPIC: {machine.mqttTopic}
            </p>
          </div>
        </div>
        <div className="flex gap-6 text-right">
          <div>
            <p className="text-[10px] text-slate-500">Telemetry Heartbeat</p>
            <p className="font-mono-tech text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ● 100 ms refresh
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Uptime Run</p>
            <p className="font-mono-tech text-xs font-bold text-slate-900 dark:text-white">
              {machine.uptime}
            </p>
          </div>
        </div>
      </Card>

      {/* 4 Sensor Cards for Selected Machine */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {machine.sensors.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {s.label}
              </p>
              <Badge tone={s.status === 'attention' ? 'attention' : 'healthy'}>
                {s.statusText}
              </Badge>
            </div>
            <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {s.value}{' '}
              <span className="text-xs font-medium text-slate-500">{s.unit}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {s.sensorModel} • Safe: {s.safeRange}
            </p>
          </Card>
        ))}
      </div>

      {/* Continuous Telemetry Chart */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Continuous Thermal Curve — {machine.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              24-hour synchronized sensor profile via Ubuntu Gateway
            </p>
          </div>
          <Badge tone={paused ? 'neutral' : 'healthy'} dot>
            {paused ? 'Paused' : 'Streaming'}
          </Badge>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={TELEMETRY_SERIES_24H}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1e293b' : '#e2e8f0'}
              />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis domain={[30, 60]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit="°C" />
              <Tooltip />
              <Area
                type="monotone"
                dataKey={
                  machine.category === 'pump'
                    ? 'pumpTemp'
                    : machine.category === 'compressor'
                      ? 'compressorTemp'
                      : machine.category === 'gearbox'
                        ? 'gearboxTemp'
                        : 'motorTemp'
                }
                name="Temperature (°C)"
                stroke="#0d9488"
                fill="#0d9488"
                fillOpacity={0.14}
                strokeWidth={2.2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Bottom 3 Diagnostics Cards (Matches Stitch Screen 2) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Asset Physical State
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Enclosure Cluster</span>
              <span className="font-mono-tech font-semibold">Cluster A2</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ambient Delta</span>
              <span className="font-mono-tech font-semibold">+14.2°C</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cooling Airflow</span>
              <span className="font-mono-tech font-semibold text-emerald-600">4.8 m/s (Optimal)</span>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Electrical Diagnostics
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Phase L1 / L2 / L3</span>
              <span className="font-mono-tech font-semibold">14.2 / 14.1 / 14.3 A</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Phase Imbalance</span>
              <span className="font-mono-tech font-semibold">0.8% (&lt; 2% spec)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Harmonic THD</span>
              <span className="font-mono-tech font-semibold text-emerald-600">1.4% (Clean)</span>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Active Interlocks
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Emergency Stop E-01</span>
              <span className="font-semibold text-emerald-600">Engaged / Armed</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Thermal Trip Cutoff</span>
              <span className="font-mono-tech font-semibold">Active (75°C)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ground Fault Monitor</span>
              <span className="font-semibold text-emerald-600">Continuity Verified</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export function MachineHealthPage({ isDark }: { isDark: boolean }) {
  const [testedCode, setTestedCode] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FLEET RELIABILITY HUB • TELEMETRY CYCLE #8849"
        title="Machine Health & Diagnostics"
        subtitle="Continuous condition evaluation and wear assessment across all 4 units."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Overall Fleet Health</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            94% <span className="text-xs text-emerald-600">+1.2%</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Nominal Condition</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Action Required</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-amber-600">
            1 <span className="text-xs font-normal text-slate-500">of 4 units</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Water Pump (PMP-01)</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Next Inspection</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            14 <span className="text-xs font-normal text-slate-500">days</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Field Team Bravo</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Sensor Integrity</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-emerald-600">
            99.8%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">16/16 Channels • 0 Dropouts</p>
        </Card>
      </div>

      {/* 4 Condition Cards with Radial Progress */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MACHINES_DATA.map((m) => (
          <Card key={m.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono-tech text-[10px] text-slate-400">{m.code}</p>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {m.name}
                </h3>
              </div>
              <RadialProgress
                value={m.healthScore}
                size={46}
                tone={m.status}
                showLabel
              />
            </div>

            <div className="mt-3 space-y-2">
              {m.sensors.slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800/60"
                >
                  <span className="text-slate-500 dark:text-slate-400">{s.label}</span>
                  <span className="font-mono-tech font-semibold text-slate-900 dark:text-white">
                    {s.value} {s.unit}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* 30-Day Fleet Health Curve */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          30-Day Fleet Health Stability Curve
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Glanceable degradation trending against 85% advisory limit
        </p>
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={HEALTH_30D_SERIES}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#e2e8f0'} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis domain={[75, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip />
              <Area type="monotone" dataKey="health" name="Fleet Health (%)" stroke="#1e3a8a" fill="#1e3a8a" fillOpacity={0.14} strokeWidth={2.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Action Urgency Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Action Urgency &amp; Diagnostics Log
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5">Equipment</th>
                <th className="px-5 py-2.5">Health</th>
                <th className="px-5 py-2.5">Recommended Action</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MACHINES_DATA.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                    {m.name} ({m.code})
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={m.status === 'attention' ? 'attention' : 'healthy'}>
                      {m.healthScore}%
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                    {m.status === 'attention'
                      ? 'Flush coolant sleeve & recalibrate thermistor'
                      : 'No immediate action • Routine scheduled check'}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setTestedCode(m.code)}
                      className="rounded-lg bg-[#1E3A8A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#172554]"
                    >
                      {testedCode === m.code ? 'Test Passed ✓' : 'Run Test'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export function SensorAnalyticsPage({ isDark }: { isDark: boolean }) {
  const [showMotor, setShowMotor] = useState(true)
  const [showPump, setShowPump] = useState(true)
  const [showGearbox, setShowGearbox] = useState(true)

  return (
    <div className="space-y-6">
      <PageHeader
        overline="ANALYTICS • SENSOR TELEMETRY & TRENDS"
        title="Sensor Analytics & Insights"
        subtitle="Multi-parameter correlation, historical thermal trends, and sensor registry."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Sampling Throughput</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            124 <span className="text-xs font-normal text-slate-500">msgs/s</span>
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Sensor Ecosystem</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            16 <span className="text-xs font-normal text-emerald-600">Active</span>
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Baseline Drift</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            0.4%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Peak Fleet Reading</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-amber-600">
            48.6°C
          </p>
        </Card>
      </div>

      {/* Multi-Sensor Trend Comparison */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Multi-Sensor Thermal Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Synchronized 24-hour temperature streams across machines
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showMotor} onChange={(e) => setShowMotor(e.target.checked)} />
              <span>Motor (MTR-01)</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showPump} onChange={(e) => setShowPump(e.target.checked)} />
              <span>Pump (PMP-01)</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showGearbox} onChange={(e) => setShowGearbox(e.target.checked)} />
              <span>Gearbox (GBX-01)</span>
            </label>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={TELEMETRY_SERIES_24H}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#e2e8f0'} />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis domain={[34, 58]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit="°C" />
              <Tooltip />
              {showMotor && <Line type="monotone" dataKey="motorTemp" name="Motor Temp" stroke="#1e3a8a" strokeWidth={2} dot={false} />}
              {showPump && <Line type="monotone" dataKey="pumpTemp" name="Pump Temp" stroke="#d97706" strokeWidth={2} dot={false} />}
              {showGearbox && <Line type="monotone" dataKey="gearboxTemp" name="Gearbox Temp" stroke="#0d9488" strokeWidth={2} dot={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Comprehensive Sensor Registry Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Comprehensive Sensor Registry
          </h3>
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <Sliders className="h-3.5 w-3.5" /> 16 Channels Monitored
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5">Sensor ID</th>
                <th className="px-5 py-2.5">Assigned Machine</th>
                <th className="px-5 py-2.5">Hardware Model</th>
                <th className="px-5 py-2.5">Current</th>
                <th className="px-5 py-2.5">24h Mean</th>
                <th className="px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {SENSOR_REGISTRY.map((row) => (
                <tr key={row.id}>
                  <td className="font-mono-tech px-5 py-3 font-semibold text-slate-900 dark:text-white">
                    {row.id}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.machine}</td>
                  <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{row.hardwareModel}</td>
                  <td className="font-mono-tech px-5 py-3 font-bold text-slate-900 dark:text-white">
                    {row.currentReading}
                  </td>
                  <td className="font-mono-tech px-5 py-3 text-slate-500">{row.mean24h}</td>
                  <td className="px-5 py-3">
                    <Badge tone={row.status === 'Attention' ? 'attention' : 'healthy'} dot>
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Footer note */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Activity className="h-4 w-4 text-emerald-600" />
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span>All 16 sensor channels monitored via Ubuntu Linux Gateway.</span>
      </div>
    </div>
  )
}
