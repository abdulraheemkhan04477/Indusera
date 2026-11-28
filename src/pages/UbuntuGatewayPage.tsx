import {
  Copy,
  Cpu,
  Download,
  HardDrive,
  Laptop,
  Radio,
  RefreshCw,
  Settings as SettingsIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { ChartCard } from '../components/ui/ChartCard'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import {
  fetchGatewayLogs,
  getGatewayMonitoringData,
  getPlatformSettings,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  GatewayLogLine,
  GatewayServiceStatus,
  SettingsSectionId,
} from '../types/telemetry'

interface UbuntuGatewayPageProps {
  onConfigure: (section: SettingsSectionId) => void
}

export function UbuntuGatewayPage({ onConfigure }: UbuntuGatewayPageProps) {
  const syncRevision = useTelemetrySync()
  const gatewayResult = useMemo(() => {
    void syncRevision
    return getGatewayMonitoringData()
  }, [syncRevision])
  const settings = useMemo(() => {
    void syncRevision
    return getPlatformSettings().data
  }, [syncRevision])
  const gw = gatewayResult.data

  const [fetchedLogs, setFetchedLogs] = useState<GatewayLogLine[] | null>(null)
  const [logsLoading, setLogsLoading] = useState(false)
  const [logsFetchError, setLogsFetchError] = useState<string | null>(null)
  const [levelFilter, setLevelFilter] = useState<'ALL' | GatewayLogLine['level']>('ALL')
  const [serviceFilter, setServiceFilter] = useState<string>('ALL')
  const [logSearch, setLogSearch] = useState('')
  const [autoScroll, setAutoScroll] = useState(true)
  const [logPage, setLogPage] = useState(1)
  const logPageSize = 10

  const logs = useMemo(() => fetchedLogs ?? gw.logs ?? [], [fetchedLogs, gw.logs])
  const logsError =
    logsFetchError ??
    (logs.length === 0
      ? `Log endpoint not reachable (${settings.network.apiBaseUrl}/api/gateway/logs).`
      : null)

  const handleLoadLogs = async () => {
    setLogsLoading(true)
    setLogsFetchError(null)
    const res = await fetchGatewayLogs(settings.network.apiBaseUrl)
    setLogsLoading(false)
    if (!res.ok) {
      setFetchedLogs([])
      setLogsFetchError(res.error)
      return
    }
    setFetchedLogs(res.logs)
    setLogPage(1)
  }

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase()
    return logs.filter((l) => {
      if (levelFilter !== 'ALL' && l.level !== levelFilter) return false
      if (serviceFilter !== 'ALL' && l.service !== serviceFilter) return false
      if (!q) return true
      return (
        l.message.toLowerCase().includes(q) ||
        l.service.toLowerCase().includes(q)
      )
    })
  }, [logs, levelFilter, serviceFilter, logSearch])

  const totalLogPages = Math.max(1, Math.ceil(filteredLogs.length / logPageSize))
  const pagedLogs = filteredLogs.slice(
    (logPage - 1) * logPageSize,
    logPage * logPageSize,
  )

  const handleCopyLogs = async () => {
    if (filteredLogs.length === 0) return
    const text = filteredLogs
      .map((l) => `${l.timestamp} [${l.level}] (${l.service}) ${l.message}`)
      .join('\n')
    await navigator.clipboard?.writeText(text)
  }

  const handleDownloadLogs = () => {
    if (filteredLogs.length === 0) return
    const text = filteredLogs
      .map((l) => `${l.timestamp} [${l.level}] (${l.service}) ${l.message}`)
      .join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ubuntu-gateway-logs.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  const serviceColumns: DataTableColumn<GatewayServiceStatus>[] = [
    {
      key: 'name',
      header: 'Service',
      render: (s) => (
        <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
          {s.name}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <Badge
          tone={
            s.status === 'running'
              ? 'healthy'
              : s.status === 'stopped'
                ? 'critical'
                : 'neutral'
          }
          dot
        >
          {s.status === 'not-available' ? 'Not available' : s.status}
        </Badge>
      ),
    },
    {
      key: 'uptime',
      header: 'Uptime',
      render: (s) => (
        <span className="font-mono-tech text-slate-600 dark:text-slate-300">
          {s.uptime ?? 'Not available'}
        </span>
      ),
    },
    {
      key: 'restart',
      header: 'Last Restart',
      render: (s) => (
        <span className="font-mono-tech text-slate-500">
          {s.lastRestart ?? 'Not available'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="CENTRAL GATEWAY HOST • MONITORING"
        title="Ubuntu Gateway"
        subtitle={`Host: ${gw.hostname} • OS/Kernel: ${gw.osKernel ?? 'Not available'} • Last update: ${gw.lastUpdateIso.replace('T', ' ').replace('Z', '')}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                gw.status === 'Online'
                  ? 'healthy'
                  : gw.status === 'Degraded'
                    ? 'attention'
                    : 'neutral'
              }
              dot
            >
              Host Status: {gw.status}
            </Badge>
            <button
              type="button"
              onClick={() => onConfigure('gateway')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Configure</span>
            </button>
          </div>
        }
      />

      {/* 6-Metric KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="CPU %"
          value={gw.cpuPercent === null ? 'Not available' : `${gw.cpuPercent}%`}
          subtitle={gw.cpuPercent === null ? 'Requires system-metrics endpoint' : '4 vCPU • Load 0.42'}
          icon={<Cpu className="h-4 w-4" />}
        />
        <StatCard
          label="RAM %"
          value={gw.ramPercent === null ? 'Not available' : `${gw.ramPercent}%`}
          subtitle={gw.ramPercent === null ? 'Requires psutil endpoint' : '7.5 / 16.0 GB Used'}
          icon={<Laptop className="h-4 w-4" />}
        />
        <StatCard
          label="Disk Usage %"
          value={gw.diskPercent === null ? 'Not available' : `${gw.diskPercent}%`}
          subtitle={gw.diskPercent === null ? 'Requires psutil endpoint' : '82 / 256 GB NVMe'}
          icon={<HardDrive className="h-4 w-4" />}
        />
        <StatCard
          label="Host Uptime"
          value={gw.hostUptime ?? 'Not available'}
          subtitle={gw.hostUptime === null ? 'Requires OS uptime endpoint' : 'Continuous Host Runtime'}
        />
        <StatCard
          label="Connected Devices"
          value={`${gw.connectedDevicesCount}/${gw.totalDevicesCount}`}
          accent="healthy"
          subtitle="ESP32 edge nodes"
        />
        <StatCard
          label="MQTT Broker Status"
          value={gw.mqttBrokerState}
          accent={gw.mqttBrokerState === 'Active' ? 'healthy' : 'warning'}
          subtitle="Mosquitto :1883"
          icon={<Radio className="h-4 w-4" />}
        />
      </div>

      {/* System Metrics History Charts */}
      {gw.metricsHistoryAvailable && gw.metricsHistory && gw.metricsHistory.length > 0 ? (
        <ChartCard
          title="Host Telemetry History (CPU, RAM, Disk, Network Throughput)"
          subtitle="System resource utilization and ingress bandwidth sampled from Ubuntu Hub 01"
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gw.metricsHistory}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="pct" domain={[0, 100]} unit="%" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="net" orientation="right" unit=" Kbps" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line yAxisId="pct" type="monotone" dataKey="cpuPercent" name="CPU %" stroke="#1e3a8a" strokeWidth={2.2} isAnimationActive={false} />
                <Line yAxisId="pct" type="monotone" dataKey="ramPercent" name="RAM %" stroke="#0d9488" strokeWidth={2.2} isAnimationActive={false} />
                <Line yAxisId="pct" type="monotone" dataKey="diskPercent" name="Disk %" stroke="#64748b" strokeWidth={1.8} strokeDasharray="4 4" isAnimationActive={false} />
                <Line yAxisId="net" type="monotone" dataKey="networkKbps" name="Net (Kbps)" stroke="#7c3aed" strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      ) : (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Host Telemetry History (CPU, RAM, Disk, Network Throughput)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Time-series host metrics require a read-only backend endpoint (e.g. FastAPI + psutil).
              </p>
            </div>
            <Badge tone="neutral">Not available</Badge>
          </div>
          <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-400">
            CPU / RAM / Disk / Network throughput charts are unavailable until{' '}
            <span className="font-mono-tech font-semibold">GET /api/gateway/system-metrics</span>{' '}
            is implemented on the Ubuntu laptop backend.
          </div>
        </Card>
      )}

      {/* Service Status Table + Connected Devices & MQTT Summary */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <DataTable
          title="Gateway Services Status"
          subtitle="Mosquitto, MQTT receiver, alert engine, API service, and database"
          columns={serviceColumns}
          rows={gw.services}
          rowKey={(s) => s.name}
        />

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                MQTT Broker Summary
              </h2>
              <Badge tone="healthy" dot>
                {gw.mqttBrokerState}
              </Badge>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                <dt className="text-[10px] text-slate-500">Client Count</dt>
                <dd className="font-mono-tech mt-0.5 font-bold">
                  {gw.mqttClientCount ?? 'Not available'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                <dt className="text-[10px] text-slate-500">Message Rate</dt>
                <dd className="font-mono-tech mt-0.5 font-bold">
                  {gw.mqttMessageRatePerSec === null
                    ? 'Not available'
                    : `${gw.mqttMessageRatePerSec} msgs/s`}
                </dd>
              </div>
              <div className="col-span-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                <dt className="text-[10px] text-slate-500">Last Error</dt>
                <dd className="font-mono-tech mt-0.5 font-semibold text-slate-700 dark:text-slate-300">
                  {gw.mqttLastError ?? 'None'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Connected ESP32 Devices ({gw.connectedDevices.length})
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              {gw.connectedDevices.map((d) => (
                <li
                  key={d.nodeId}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50"
                >
                  <div>
                    <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
                      {d.nodeId}
                    </span>{' '}
                    <span className="text-slate-500">• {d.machineName}</span>
                  </div>
                  <span className="font-mono-tech text-[11px] text-slate-500">
                    {d.lastMessageIso.replace('T', ' ').replace('Z', '')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Gateway Logs Viewer */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Gateway Logs Viewer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daemon journal stream from <span className="font-mono-tech">{settings.network.apiBaseUrl}/api/gateway/logs</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleLoadLogs}
              disabled={logsLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 font-semibold text-white hover:bg-[#172554] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
              <span>{logsLoading ? 'Refreshing...' : 'Refresh Logs'}</span>
            </button>
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={handleCopyLogs}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={handleDownloadLogs}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'ALL' | GatewayLogLine['level'])}
            aria-label="Filter logs by level"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">Level: All</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
            <option value="DEBUG">DEBUG</option>
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter logs by service"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">Service: All</option>
            <option value="mosquitto">mosquitto</option>
            <option value="mqtt-receiver">mqtt-receiver</option>
            <option value="alert-engine">alert-engine</option>
            <option value="api-service">api-service</option>
            <option value="database">database</option>
          </select>

          <input
            type="search"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Search gateway logs..."
            aria-label="Search gateway logs"
            className="min-w-48 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
          />

          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            <span>Auto-scroll</span>
          </label>
        </div>

        <div className="mt-4">
          {logsError ? (
            <EmptyState
              variant="disconnected"
              title="Not available"
              description={logsError}
              action={
                <button
                  type="button"
                  onClick={handleLoadLogs}
                  className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Retry Endpoint
                </button>
              }
            />
          ) : pagedLogs.length === 0 ? (
            <EmptyState
              variant="empty"
              title="No Gateway Log Entries"
              description="No log lines matched the current filter."
            />
          ) : (
            <div className="space-y-2">
              <div className="font-mono-tech max-h-64 overflow-y-auto rounded-lg bg-slate-950 p-3 text-[11px] text-slate-200">
                {pagedLogs.map((l) => (
                  <div key={l.id} className="py-0.5">
                    <span className="text-slate-400">{l.timestamp}</span>{' '}
                    <span className="font-bold text-blue-300">[{l.level}]</span>{' '}
                    <span className="text-emerald-300">({l.service})</span>{' '}
                    <span>{l.message}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page {logPage} of {totalLogPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={logPage <= 1}
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    className="rounded border px-2 py-1 disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={logPage >= totalLogPages}
                    onClick={() => setLogPage((p) => Math.min(totalLogPages, p + 1))}
                    className="rounded border px-2 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
