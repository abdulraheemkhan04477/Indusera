import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  Sliders,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard } from '../components/ui/ChartCard'
import { EmptyState, LoadingSkeletonGrid } from '../components/ui/EmptyState'
import { GaugeCard } from '../components/ui/GaugeCard'
import { PageHeader } from '../components/ui/PageHeader'
import { SensorCard } from '../components/ui/SensorCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { Card } from '../components/ui/Card'
import {
  getMachineHealthProfiles,
  useTelemetrySync,
} from '../services/telemetryService'
import type { DataViewMode, ScadaMachineId } from '../types/telemetry'

interface MachineHealthPageProps {
  isDark: boolean
}

type TrendWindow = '24h' | '7d' | '30d'

export function MachineHealthPage({ isDark }: MachineHealthPageProps) {
  const syncRevision = useTelemetrySync()
  const result = useMemo(() => {
    void syncRevision
    return getMachineHealthProfiles()
  }, [syncRevision])
  const [viewMode, setViewMode] = useState<DataViewMode>(result.mode)
  const [selectedMachineId, setSelectedMachineId] =
    useState<ScadaMachineId>('pump-01')
  const [trendWindow, setTrendWindow] = useState<TrendWindow>('24h')
  const [formulaOpen, setFormulaOpen] = useState(false)
  const [weightOverrides, setWeightOverrides] = useState<
    Record<string, number>
  >({})

  const profiles = result.data
  const activeProfile =
    profiles.find((p) => p.machineId === selectedMachineId) ?? profiles[0]

  // Compute configurable Condition Index from sensor weights & penalties
  const { computedIndex, weightedRows } = useMemo(() => {
    if (!activeProfile) {
      return { computedIndex: 0, weightedRows: [] }
    }
    const rows = activeProfile.sensors.map((sensor) => {
      const key = `${activeProfile.machineId}:${sensor.key}`
      const configuredWeight = weightOverrides[key] ?? sensor.weightPercent
      return {
        sensor,
        weight: configuredWeight,
      }
    })
    const activeWeightSum = rows.reduce(
      (sum, r) => (r.sensor.installed ? sum + r.weight : sum),
      0,
    )
    const totalPenalty = rows.reduce((sum, r) => {
      if (!r.sensor.installed) return sum
      const normalizedFactor =
        activeWeightSum > 0
          ? r.weight / Math.max(1, r.sensor.weightPercent)
          : 1
      return sum + r.sensor.penaltyPoints * normalizedFactor
    }, 0)

    const score = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)))
    return { computedIndex: score, weightedRows: rows }
  }, [activeProfile, weightOverrides])

  const trendData = activeProfile?.trends[trendWindow] ?? []
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'
  const axisColor = isDark ? '#94a3b8' : '#64748b'

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FLEET RELIABILITY • CONDITION MONITORING"
        title="Machine Health"
        subtitle="Rule-based Condition Index, sensor-level health sparklines, availability gaps, and contributing factors."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="health-view-state">
              Data State Preview
            </label>
            <select
              id="health-view-state"
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as DataViewMode)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Preview data state"
            >
              <option value="ready">State: Active</option>
              <option value="loading">State: Loading</option>
              <option value="empty">State: Empty</option>
              <option value="error">State: Error</option>
              <option value="disconnected">State: Disconnected</option>
            </select>
          </div>
        }
      />

      {/* Machine Selector Chips with Status Dot */}
      <div
        role="tablist"
        aria-label="Select machine for health inspection"
        className="flex flex-wrap gap-2"
      >
        {profiles.map((machine) => {
          const isSelected = machine.machineId === selectedMachineId
          const dotColor =
            machine.status === 'Critical'
              ? 'bg-rose-500'
              : machine.status === 'Warning'
                ? 'bg-amber-500'
                : machine.status === 'Offline'
                  ? 'bg-slate-400'
                  : 'bg-emerald-500'

          return (
            <button
              key={machine.machineId}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => setSelectedMachineId(machine.machineId)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
              <span>{machine.name}</span>
              <span className="font-mono-tech text-[10px] opacity-80">
                ({machine.code})
              </span>
            </button>
          )
        })}
      </div>

      {viewMode === 'loading' && <LoadingSkeletonGrid />}
      {viewMode === 'empty' && (
        <EmptyState
          variant="empty"
          title="No Machine Health Telemetry Recorded"
          description="No condition index records were returned for the selected machine window."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Restore Snapshot
            </button>
          }
        />
      )}
      {viewMode === 'error' && (
        <EmptyState
          variant="error"
          title="Failed to Load Condition Index"
          description="Telemetry service returned an unexpected error while computing sensor weights."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          }
        />
      )}
      {viewMode === 'disconnected' && (
        <EmptyState
          variant="disconnected"
          title="Disconnected / No Live Data"
          description="Ubuntu Linux Gateway WebSocket is offline. Reconnect gateway to resume streaming."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Reconnect View
            </button>
          }
        />
      )}

      {viewMode === 'ready' && !activeProfile && (
        <EmptyState
          variant="disconnected"
          title="No Machine Health Telemetry"
          description="Waiting for condition telemetry from Ubuntu Linux Gateway."
        />
      )}

      {viewMode === 'ready' && activeProfile && (
        <>
          {/* Top Condition Index Gauge Row + Expandable Calculation Panel */}
          <div className="space-y-3">
            <GaugeCard
              title={`Condition Index — ${activeProfile.name} (${activeProfile.code})`}
              score={computedIndex}
              status={activeProfile.status}
              subtitle="Configurable weighted rule-based condition index across active machine sensors."
              metaLines={[
                { label: 'Last Update', value: activeProfile.lastUpdated },
                {
                  label: 'Node Status',
                  value: `${activeProfile.nodeId} (${
                    activeProfile.nodeOnline ? 'Online' : 'Offline'
                  })`,
                },
                { label: 'Runtime', value: `${activeProfile.runtimeHours} hrs` },
              ]}
              footer={
                <button
                  type="button"
                  onClick={() => setFormulaOpen((prev) => !prev)}
                  aria-expanded={formulaOpen}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>How is this score calculated?</span>
                  {formulaOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              }
            />

            {formulaOpen && (
              <Card className="border-blue-200/80 bg-blue-50/40 p-5 dark:border-blue-900/60 dark:bg-blue-950/20">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Weighted Condition Index Formula
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <Info className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                      Rule-based condition index. Not a scientifically validated failure probability.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeightOverrides({})}
                    className="text-xs font-semibold text-blue-800 hover:underline dark:text-blue-400"
                  >
                    Reset Default Weights
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {weightedRows.map(({ sensor, weight }) => {
                    const key = `${activeProfile.machineId}:${sensor.key}`
                    return (
                      <div
                        key={sensor.key}
                        className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {sensor.label}
                          </span>
                          <span className="font-mono-tech font-bold text-blue-800 dark:text-blue-300">
                            {weight}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={60}
                          step={5}
                          value={weight}
                          disabled={!sensor.installed}
                          aria-label={`${sensor.label} weight percentage`}
                          onChange={(e) =>
                            setWeightOverrides((prev) => ({
                              ...prev,
                              [key]: Number(e.target.value),
                            }))
                          }
                          className="mt-2 w-full accent-[#1E3A8A]"
                        />
                        <p className="font-mono-tech mt-1 text-[10px] text-slate-500">
                          {sensor.installed
                            ? `Current penalty: -${sensor.penaltyPoints} pts`
                            : 'Not installed (0 penalty)'}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </Card>
            )}
          </div>

          {/* Sensor-Level Health Cards */}
          <section aria-label="Machine sensor health cards">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Sensor-Level Health ({activeProfile.sensors.length} Channels)
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Missing/uninstalled values display as &ldquo;—&rdquo;
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {activeProfile.sensors.map((sensor) => (
                <SensorCard key={sensor.key} sensor={sensor} />
              ))}
            </div>
          </section>

          {/* Condition Trend Chart + Availability Timeline */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.7fr_1fr]">
            <ChartCard
              title="Condition Index Trend"
              subtitle="Warning band (70–85) & critical band (<70); missing telemetry shown as gaps"
              actions={
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(['24h', '7d', '30d'] as TrendWindow[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setTrendWindow(w)}
                      className={`font-mono-tech rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        trendWindow === w
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={gridStroke}
                    />
                    <ReferenceArea
                      y1={70}
                      y2={85}
                      fill="#f59e0b"
                      fillOpacity={0.08}
                    />
                    <ReferenceArea
                      y1={50}
                      y2={70}
                      fill="#e11d48"
                      fillOpacity={0.08}
                    />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[50, 100]}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="conditionIndex"
                      name="Condition Index"
                      stroke="#1e3a8a"
                      fill="#1e3a8a"
                      fillOpacity={0.14}
                      strokeWidth={2.4}
                      connectNulls={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Sensor Availability Timeline Strip + Contributing Factors */}
            <div className="space-y-4">
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sensor Availability Timeline
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Packet continuity strip (gaps indicate missing data, never zero)
                </p>

                <div className="mt-4 grid grid-cols-6 gap-2">
                  {activeProfile.availabilityTimeline.map((slot) => (
                    <div key={slot.slot} className="text-center">
                      <div
                        title={
                          slot.available
                            ? `${slot.slot}: ${slot.uptimePercent}% available`
                            : `${slot.slot}: Missing telemetry gap`
                        }
                        className={`h-8 rounded-md border ${
                          slot.available
                            ? 'border-emerald-300 bg-emerald-500/20 dark:border-emerald-700'
                            : 'border-dashed border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50'
                        }`}
                      />
                      <span className="font-mono-tech mt-1 block text-[10px] text-slate-500">
                        {slot.slot}
                      </span>
                      <span className="font-mono-tech block text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                        {slot.uptimePercent === null ? '—' : `${slot.uptimePercent}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Contributing Factors Breakdown
                </h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {activeProfile.sensors.map((s) => (
                    <li
                      key={s.key}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {s.label}
                      </span>
                      <span
                        className={`font-mono-tech font-bold ${
                          s.penaltyPoints > 5
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {s.installed
                          ? s.penaltyPoints === 0
                            ? '0 pts'
                            : `-${s.penaltyPoints} pts`
                          : '— (N/A)'}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>

          {/* Active Issues + Machine Metadata Card */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Active Issues ({activeProfile.activeIssues.length})
                </h3>
                <StatusBadge
                  status={
                    activeProfile.activeIssues.some((i) => i.severity === 'Warning')
                      ? 'Warning'
                      : 'Healthy'
                  }
                />
              </div>

              {activeProfile.activeIssues.length === 0 ? (
                <p className="mt-4 rounded-lg bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                  No active advisories or threshold breaches on {activeProfile.code}.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {activeProfile.activeIssues.map((issue) => (
                    <li
                      key={issue.id}
                      className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs dark:border-amber-800/60 dark:bg-amber-950/20"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          {issue.title}
                        </span>
                        <span className="font-mono-tech text-[10px] text-slate-500">
                          {issue.detectedAt}
                        </span>
                      </div>
                      <p className="font-mono-tech mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                        Observed: {issue.observed} • Threshold: {issue.threshold}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Machine Metadata &amp; Asset Info
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                {[
                  { label: 'Machine ID', value: activeProfile.machineId },
                  { label: 'Node ID', value: activeProfile.nodeId },
                  { label: 'Type', value: activeProfile.type },
                  { label: 'Location', value: activeProfile.location },
                  { label: 'Install Date', value: activeProfile.installDate },
                  { label: 'Runtime Hours', value: `${activeProfile.runtimeHours} hrs` },
                  {
                    label: 'Last Maintenance',
                    value: activeProfile.lastMaintenanceDate,
                  },
                  { label: 'Model', value: activeProfile.model },
                  {
                    label: 'Gateway Host',
                    value: 'Ubuntu 22.04 LTS',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50"
                  >
                    <dt className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.label}
                    </dt>
                    <dd className="font-mono-tech mt-0.5 truncate font-semibold text-slate-900 dark:text-white">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
