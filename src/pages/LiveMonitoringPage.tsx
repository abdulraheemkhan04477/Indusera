import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileText,
  Info,
  Minus,
  Radio,
  TrendingDown,
  TrendingUp,
  Wifi,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { ChartCard } from '../components/ui/ChartCard'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  getLiveMonitoringSnapshots,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  LiveConnectionState,
  LiveRollingWindow,
  ScadaMachineId,
  SensorKey,
} from '../types/telemetry'
import { openInduseraPdf } from '../utils/pdfReport'

interface LiveMonitoringPageProps {
  isDark: boolean
}

type SelectorTab = 'all' | ScadaMachineId

const SERIES_COLORS: Record<SensorKey, string> = {
  temperature_c: '#1e3a8a',
  vibration_g: '#7c3aed',
  current_a: '#0d9488',
  rpm: '#2563eb',
  pressure_bar: '#0284c7',
  flow_lpm: '#059669',
  runtime_hours: '#4f46e5',
  oil_level_percent: '#d97706',
}

function formatRelativeSeconds(iso: string): string {
  const diffSec = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000),
  )
  if (diffSec >= 3600) {
    return `last updated ${Math.round(diffSec / 3600)}h ago`
  }
  if (diffSec >= 60) {
    return `last updated ${Math.round(diffSec / 60)}m ago`
  }
  return `last updated ${diffSec}s ago`
}

export function LiveMonitoringPage({ isDark }: LiveMonitoringPageProps) {
  const syncRevision = useTelemetrySync()
  const snapshotResult = useMemo(() => {
    void syncRevision
    return getLiveMonitoringSnapshots()
  }, [syncRevision])
  const snapshots = snapshotResult.data

  const [selectedTab, setSelectedTab] = useState<SelectorTab>('pump-01')
  const [connectionState, setConnectionState] =
    useState<LiveConnectionState>('Live')
  const [rollingWindow, setRollingWindow] = useState<LiveRollingWindow>('15m')
  const [hiddenSensors, setHiddenSensors] = useState<Record<string, boolean>>({})

  const activeMachine =
    snapshots.find((m) => m.machineId === selectedTab) ?? snapshots[0]

  const isStale = connectionState === 'Stale'
  const isDisconnected = connectionState === 'Disconnected' || !activeMachine

  const toggleSensorSeries = (key: SensorKey) => {
    setHiddenSensors((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const visibleSensorsForChart = activeMachine
    ? activeMachine.sensors.filter(
        (s) => s.installed && !hiddenSensors[s.key] && s.key !== 'runtime_hours',
      )
    : []
  const primaryThresholdSensor =
    visibleSensorsForChart[0] ?? activeMachine?.sensors[0]

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'
  const axisColor = isDark ? '#94a3b8' : '#64748b'

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FACTORY FLOOR ALPHA • LIVE TELEMETRY STREAM"
        title="Live Monitoring"
        subtitle="Per-machine telemetry channels, rolling time-series windows, and ESP32 node health via Ubuntu Linux Gateway."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Connection Indicator (Live / Stale / Disconnected) */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
              <span
                className={`h-2 w-2 rounded-full ${
                  isDisconnected
                    ? 'bg-slate-400'
                    : isStale
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
              <label htmlFor="live-connection-state" className="sr-only">
                Gateway connection state
              </label>
              <select
                id="live-connection-state"
                value={connectionState}
                onChange={(e) =>
                  setConnectionState(e.target.value as LiveConnectionState)
                }
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
              >
                <option value="Live">Connection: Live</option>
                <option value="Stale">Connection: Stale (&gt;30s)</option>
                <option value="Disconnected">Connection: Disconnected</option>
              </select>
            </div>

            {activeMachine && (
              <span className="font-mono-tech hidden text-[11px] text-slate-500 sm:inline dark:text-slate-400">
                Last update: {activeMachine.lastMessageIso.replace('T', ' ').replace('Z', '')}
              </span>
            )}

            {selectedTab !== 'all' && activeMachine && (
              <button
                type="button"
                onClick={() =>
                  openInduseraPdf({
                    title: `Live Monitoring — ${activeMachine.name} (${activeMachine.code})`,
                    sections: [
                      {
                        heading: `Node ${activeMachine.nodeId} | State: ${connectionState} | RSSI: ${activeMachine.wifiRssiDbm} dBm`,
                        lines: activeMachine.sensors.map(
                          (s) =>
                            `  * ${s.label} (${s.key}): ${
                              isDisconnected || !s.installed || s.value === null
                                ? '—'
                                : `${s.value} ${s.unit}`
                            } [${s.status}]`,
                        ),
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Open PDF</span>
              </button>
            )}
          </div>
        }
      />

      {/* Machine Selector Chips + All Machines Mode */}
      <div
        role="tablist"
        aria-label="Live monitoring machine selector"
        className="flex flex-wrap gap-2"
      >
        <button
          role="tab"
          aria-selected={selectedTab === 'all'}
          type="button"
          onClick={() => setSelectedTab('all')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            selectedTab === 'all'
              ? 'bg-[#1E3A8A] text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <span>All Machines</span>
          <span className="font-mono-tech text-[10px] opacity-80">(4)</span>
        </button>

        {snapshots.map((m) => {
          const active = selectedTab === m.machineId
          const hasWarn = m.sensors.some((s) => s.status === 'Warning')
          const dotColor = isDisconnected
            ? 'bg-slate-400'
            : hasWarn
              ? 'bg-amber-500'
              : 'bg-emerald-500'

          return (
            <button
              key={m.machineId}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSelectedTab(m.machineId)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
              <span>{m.name}</span>
              <span className="font-mono-tech text-[10px] opacity-80">
                ({m.code})
              </span>
            </button>
          )
        })}
      </div>

      {/* Disconnected State Banner */}
      {isDisconnected && (
        <EmptyState
          variant="disconnected"
          title="OFFLINE — No Live Gateway Connection"
          description="Ubuntu Linux 22.04 LTS MQTT stream is disconnected. All live channels display '—' until telemetry resumes."
          action={
            <button
              type="button"
              onClick={() => setConnectionState('Live')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Reconnect Live View
            </button>
          }
        />
      )}

      {/* ALL MACHINES COMPACT 4-MACHINE GRID */}
      {selectedTab === 'all' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {snapshots.map((m) => {
            const offline = isDisconnected || !m.nodeOnline
            const hasWarning = m.sensors.some((s) => s.status === 'Warning')
            return (
              <Card
                key={m.machineId}
                hoverable
                className={`p-5 ${isStale ? 'opacity-75 grayscale-[35%]' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        {m.name} ({m.code})
                      </h2>
                      {isStale && <Badge tone="attention">STALE</Badge>}
                      {offline && <Badge tone="neutral">OFFLINE</Badge>}
                    </div>
                    <p className="font-mono-tech mt-0.5 text-[11px] text-slate-500">
                      {m.nodeId} • RSSI {offline ? '—' : `${m.wifiRssiDbm} dBm`} •{' '}
                      {formatRelativeSeconds(m.lastMessageIso)}
                    </p>
                  </div>
                  <StatusBadge
                    status={offline ? 'Offline' : hasWarning ? 'Warning' : 'Healthy'}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {m.sensors.map((s) => {
                    const displayVal =
                      offline || !s.installed || s.value === null
                        ? '—'
                        : String(s.value)
                    return (
                      <div
                        key={s.key}
                        className="rounded-lg border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <p className="truncate text-[10px] text-slate-500">
                          {s.label}
                        </p>
                        <p className="font-mono-tech mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                          {displayVal}{' '}
                          {displayVal !== '—' && (
                            <span className="text-[10px] font-normal text-slate-500">
                              {s.unit}
                            </span>
                          )}
                        </p>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedTab(m.machineId)}
                    className="text-xs font-semibold text-blue-800 hover:underline dark:text-blue-400"
                  >
                    Open Full Telemetry Stream →
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : !activeMachine ? (
        <EmptyState
          variant="disconnected"
          title="No Machine Telemetry Available"
          description="Waiting for live MQTT frames from Ubuntu Linux Gateway."
        />
      ) : (
        /* SINGLE MACHINE SCADA LIVE VIEW */
        <>
          {/* Large Live Reading Cards (one per sensor of THAT machine) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {activeMachine.sensors.map((s) => {
              const offline = isDisconnected || !activeMachine.nodeOnline
              const displayValue =
                offline || !s.installed || s.value === null
                  ? '—'
                  : String(s.value)

              const cardStatus = offline
                ? 'Offline'
                : !s.installed
                  ? 'Offline'
                  : s.status

              const sparkData = s.sparkline.map((v, i) => ({
                idx: i,
                val: offline ? null : v,
              }))

              const TrendIcon =
                s.trend === 'up'
                  ? TrendingUp
                  : s.trend === 'down'
                    ? TrendingDown
                    : Minus

              return (
                <Card
                  key={s.key}
                  className={`flex flex-col justify-between p-4 ${
                    isStale ? 'bg-slate-50/70 opacity-75 grayscale-[45%] dark:bg-slate-900/60' : ''
                  } ${
                    !offline && s.status === 'Warning'
                      ? 'border-amber-300 dark:border-amber-700'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {s.label}
                        </p>
                        <p className="font-mono-tech text-[10px] text-slate-400">
                          {s.key}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {isStale && <Badge tone="attention">STALE</Badge>}
                        <StatusBadge status={cardStatus} />
                      </div>
                    </div>

                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-mono-tech text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                          {displayValue}
                          {displayValue !== '—' && (
                            <span className="ml-1 text-xs font-medium text-slate-500">
                              {s.unit}
                            </span>
                          )}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                          <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {!s.installed
                              ? 'Not installed'
                              : offline
                                ? 'OFFLINE'
                                : formatRelativeSeconds(s.updatedAtIso)}
                          </span>
                        </p>
                      </div>

                      <div className="h-10 w-24 shrink-0" aria-label={`${s.label} mini sparkline`}>
                        {s.installed && !offline ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={sparkData}>
                              <Line
                                type="monotone"
                                dataKey="val"
                                stroke={SERIES_COLORS[s.key]}
                                strokeWidth={2}
                                dot={false}
                                connectNulls={false}
                                isAnimationActive={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="font-mono-tech mt-3 flex justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-500 dark:border-slate-800">
                    <span>Warn: {s.warningMax} {s.unit}</span>
                    <span>Crit: {s.criticalMax} {s.unit}</span>
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Main Live Chart + Sensor Toggle Chips + Rolling Window */}
          <ChartCard
            title={`Rolling Telemetry Stream — ${activeMachine.name} (${activeMachine.code})`}
            subtitle="Toggle channels below • Threshold lines shown for active primary channel • Missing packets appear as gaps"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(['5m', '15m', '1h'] as LiveRollingWindow[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setRollingWindow(w)}
                      className={`font-mono-tech rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        rollingWindow === w
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            }
            footer={
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  Channels:
                </span>
                {activeMachine.sensors
                  .filter((s) => s.installed && s.key !== 'runtime_hours')
                  .map((s) => {
                    const active = !hiddenSensors[s.key]
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => toggleSensorSeries(s.key)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                            : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: SERIES_COLORS[s.key] }}
                        />
                        <span>{s.label}</span>
                      </button>
                    )
                  })}
              </div>
            }
          >
            <div className="h-72 w-full">
              {isDisconnected ? (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-400 dark:border-slate-800">
                  Stream disconnected — no live points available
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={activeMachine.series[rollingWindow]}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={gridStroke}
                    />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    {primaryThresholdSensor && (
                      <>
                        <ReferenceLine
                          y={primaryThresholdSensor.warningMax}
                          stroke="#d97706"
                          strokeDasharray="4 4"
                        />
                        <ReferenceLine
                          y={primaryThresholdSensor.criticalMax}
                          stroke="#e11d48"
                          strokeDasharray="4 4"
                        />
                      </>
                    )}
                    {visibleSensorsForChart.map((s) => (
                      <Line
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={`${s.label} (${s.unit})`}
                        stroke={SERIES_COLORS[s.key]}
                        strokeWidth={2.2}
                        dot={{ r: 3 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </ChartCard>

          {/* Bottom Row: Machine-Specific Relationship Panel + Node Status + Live Event Feed */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {/* Machine-Specific Operational Relationship Panel */}
            <ChartCard
              title={
                activeMachine.category === 'pump'
                  ? 'Pressure vs Flow Relationship'
                  : activeMachine.category === 'compressor'
                    ? 'Pressure Build-Up & Runtime Counter'
                    : 'RPM & Vibration Envelope'
              }
              subtitle={
                activeMachine.category === 'pump'
                  ? 'Hydraulic head vs coolant flow correlation'
                  : activeMachine.category === 'compressor'
                    ? 'Manifold pressure progression & cumulative hours'
                    : 'Shaft speed stability against vibration RMS'
              }
            >
              {activeMachine.category === 'compressor' && (
                <div className="mb-3 flex items-center justify-between rounded-lg bg-blue-50/70 px-3 py-2 text-xs dark:bg-blue-950/30">
                  <span className="font-semibold text-blue-900 dark:text-blue-200">
                    Cumulative Runtime Counter
                  </span>
                  <span className="font-mono-tech text-sm font-bold text-blue-900 dark:text-blue-200">
                    {activeMachine.sensors.find((s) => s.key === 'runtime_hours')?.value ?? '—'} hrs
                  </span>
                </div>
              )}

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={activeMachine.series[rollingWindow]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="timestamp" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="l" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="r" orientation="right" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    {activeMachine.category === 'pump' && (
                      <>
                        <Line yAxisId="l" type="monotone" dataKey="pressure_bar" name="Pressure (bar)" stroke="#0284c7" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                        <Line yAxisId="r" type="monotone" dataKey="flow_lpm" name="Flow (L/m)" stroke="#059669" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                      </>
                    )}
                    {(activeMachine.category === 'motor' ||
                      activeMachine.category === 'gearbox') && (
                      <>
                        <Line yAxisId="l" type="monotone" dataKey="rpm" name="Speed (RPM)" stroke="#2563eb" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                        <Line yAxisId="r" type="monotone" dataKey="vibration_g" name="Vibration (g)" stroke="#7c3aed" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                      </>
                    )}
                    {activeMachine.category === 'compressor' && (
                      <>
                        <Line yAxisId="l" type="monotone" dataKey="pressure_bar" name="Pressure (bar)" stroke="#0284c7" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                        <Line yAxisId="r" type="monotone" dataKey="current_a" name="Current (A)" stroke="#0d9488" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                      </>
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Node Status Panel */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-blue-800 dark:text-blue-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Node &amp; Gateway Link Status
                  </h3>
                </div>
                <Badge
                  tone={
                    isDisconnected
                      ? 'neutral'
                      : isStale
                        ? 'attention'
                        : 'healthy'
                  }
                  dot
                >
                  {isDisconnected
                    ? 'OFFLINE'
                    : isStale
                      ? 'STALE'
                      : activeMachine.mqttState}
                </Badge>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                  <dt className="text-slate-500">Assigned Node ID</dt>
                  <dd className="font-mono-tech font-semibold text-slate-900 dark:text-white">
                    {activeMachine.nodeId}
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                  <dt className="text-slate-500">Wi-Fi RSSI</dt>
                  <dd className="font-mono-tech flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <Wifi className="h-3.5 w-3.5" />
                    {isDisconnected ? '—' : `${activeMachine.wifiRssiDbm} dBm`}
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                  <dt className="text-slate-500">MQTT Broker (Ubuntu Host)</dt>
                  <dd className="font-mono-tech flex items-center gap-1 font-semibold">
                    <Radio className="h-3.5 w-3.5 text-teal-600" />
                    {isDisconnected ? 'Disconnected' : '192.168.1.10:1883'}
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                  <dt className="text-slate-500">Publish Success / Fail</dt>
                  <dd className="font-mono-tech font-semibold">
                    {activeMachine.publishSuccessCount.toLocaleString()} /{' '}
                    <span className="text-amber-600">
                      {activeMachine.publishFailCount}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                  <dt className="text-slate-500">Last Message Time</dt>
                  <dd className="font-mono-tech font-semibold">
                    {isDisconnected
                      ? '—'
                      : activeMachine.lastMessageIso.replace('T', ' ').replace('Z', '')}
                  </dd>
                </div>
              </dl>
            </Card>

            {/* Live Event Feed */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Live Event Feed
                </h3>
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Activity className="h-3.5 w-3.5" /> {activeMachine.code}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {activeMachine.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    {ev.severity === 'Warning' || ev.severity === 'Critical' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : ev.severity === 'Healthy' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {ev.message}
                      </p>
                      <p className="font-mono-tech mt-0.5 text-[10px] text-slate-400">
                        {ev.timestamp}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
