import {
  Activity,
  Info,
  Radio,
  Server,
  Settings as SettingsIcon,
  Wifi,
} from 'lucide-react'
import { useMemo } from 'react'
import {
  Bar,
  BarChart,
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
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  getCommunicationMonitoringData,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  CommNodeMetrics,
  CommTopicMetrics,
  SettingsSectionId,
} from '../types/telemetry'

interface CommunicationNetworkPageProps {
  isDark: boolean
  onConfigure: (section: SettingsSectionId) => void
}

function SignalBars({ rssi }: { rssi: number | null }) {
  const bars =
    rssi === null
      ? 0
      : rssi >= -55
        ? 4
        : rssi >= -63
          ? 3
          : rssi >= -72
            ? 2
            : 1

  return (
    <span className="inline-flex items-end gap-0.5" aria-label={`RSSI ${rssi ?? 'unavailable'} dBm`}>
      {[1, 2, 3, 4].map((level) => (
        <span
          key={level}
          style={{ height: `${level * 3 + 3}px` }}
          className={`w-1 rounded-xs ${
            level <= bars
              ? 'bg-emerald-500'
              : 'bg-slate-200 dark:bg-slate-700'
          }`}
        />
      ))}
    </span>
  )
}

export function CommunicationNetworkPage({
  isDark,
  onConfigure,
}: CommunicationNetworkPageProps) {
  const syncRevision = useTelemetrySync()
  const commResult = useMemo(() => {
    void syncRevision
    return getCommunicationMonitoringData()
  }, [syncRevision])
  const data = commResult.data

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'
  const axisColor = isDark ? '#94a3b8' : '#64748b'

  const nodeColumns: DataTableColumn<CommNodeMetrics>[] = [
    {
      key: 'node',
      header: 'Node ID',
      render: (n) => (
        <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
          {n.nodeId}
        </span>
      ),
    },
    {
      key: 'machine',
      header: 'Machine',
      render: (n) => <span>{n.machineName}</span>,
    },
    {
      key: 'rssi',
      header: 'Wi-Fi RSSI',
      render: (n) => (
        <span className="font-mono-tech inline-flex items-center gap-2">
          <SignalBars rssi={n.rssiDbm} />
          <span>{n.rssiDbm === null ? '—' : `${n.rssiDbm} dBm`}</span>
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'IP',
      render: (n) => <span className="font-mono-tech text-slate-500">{n.ip}</span>,
    },
    {
      key: 'lastMsg',
      header: 'Last Message',
      render: (n) => (
        <span className="font-mono-tech text-[11px] text-slate-500">
          {n.lastMessageIso.replace('T', ' ').replace('Z', '')}
        </span>
      ),
    },
    {
      key: 'counts',
      header: 'Success / Fail',
      render: (n) => (
        <span className="font-mono-tech">
          {n.publishSuccess.toLocaleString()} /{' '}
          <span className="text-amber-600">{n.publishFail}</span>
        </span>
      ),
    },
    {
      key: 'loss',
      header: 'Msg Loss %',
      render: (n) => (
        <span
          className="font-mono-tech font-semibold"
          title={`Expected ${n.expectedPerHour}/hr vs Received ${n.receivedPerHour}/hr`}
        >
          {n.messageLossPercent === null ? '—' : `${n.messageLossPercent}%`}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (n) => (
        <StatusBadge
          status={
            n.status === 'Online'
              ? 'Healthy'
              : n.status === 'Stale'
                ? 'Warning'
                : 'Offline'
          }
        />
      ),
    },
  ]

  const topicColumns: DataTableColumn<CommTopicMetrics>[] = [
    {
      key: 'topic',
      header: 'MQTT Topic',
      render: (t) => (
        <span className="font-mono-tech font-semibold text-blue-800 dark:text-blue-300">
          {t.topic}
        </span>
      ),
    },
    {
      key: 'last',
      header: 'Last Payload Time',
      render: (t) => (
        <span className="font-mono-tech text-slate-500">
          {t.lastPayloadIso.replace('T', ' ').replace('Z', '')}
        </span>
      ),
    },
    {
      key: 'count',
      header: 'Message Count',
      render: (t) => (
        <span className="font-mono-tech font-semibold">
          {t.messageCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'rate',
      header: 'Rate',
      render: (t) => (
        <span className="font-mono-tech">
          {t.ratePerSec === null ? '—' : `${t.ratePerSec} msg/s`}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <Badge tone={t.status === 'Active' ? 'healthy' : 'neutral'} dot>
          {t.status}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="TOPOLOGY • INFRASTRUCTURE MONITORING"
        title="Communication & Network"
        subtitle="MQTT broker health, Wi-Fi RSSI per ESP32 node, transmission reliability, and connection history."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConfigure('network')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Configure Network</span>
            </button>
            <button
              type="button"
              onClick={() => onConfigure('mqtt')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <Radio className="h-3.5 w-3.5" />
              <span>Configure MQTT</span>
            </button>
          </div>
        }
      />

      {/* 7-KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard
          label="MQTT Status"
          value={data.mqttStatus}
          accent={data.mqttStatus === 'Connected' ? 'healthy' : 'critical'}
          icon={<Radio className="h-4 w-4" />}
        />
        <StatCard
          label="HTTP / API Status"
          value={data.httpApiStatus}
          accent={data.httpApiStatus === 'Healthy' ? 'healthy' : 'default'}
          icon={<Server className="h-4 w-4" />}
        />
        <StatCard
          label="Wi-Fi Nodes"
          value={`${data.nodesConnected}/${data.totalNodes}`}
          accent="healthy"
          icon={<Wifi className="h-4 w-4" />}
        />
        <StatCard
          label="Avg Latency"
          value={data.avgLatencyMs === null ? 'Not available' : String(data.avgLatencyMs)}
          unit={data.avgLatencyMs === null ? undefined : 'ms'}
        />
        <StatCard
          label="Avg RSSI"
          value={data.avgRssiDbm === null ? 'Not available' : String(data.avgRssiDbm)}
          unit={data.avgRssiDbm === null ? undefined : 'dBm'}
        />
        <StatCard
          label="Packet Loss %"
          value={
            data.packetLossPercent === null
              ? 'Not available'
              : `${data.packetLossPercent}%`
          }
          icon={
            <span
              title="Packet loss = (expected messages from configured publish interval - received messages) / expected messages"
              className="cursor-help"
            >
              <Info className="h-3.5 w-3.5" />
            </span>
          }
          subtitle="Expected vs received"
        />
        <StatCard
          label="Message Rate"
          value={
            data.messageRatePerSec === null
              ? 'Not available'
              : String(data.messageRatePerSec)
          }
          unit={data.messageRatePerSec === null ? undefined : 'msgs/s'}
          icon={<Activity className="h-4 w-4" />}
        />
      </div>

      {/* Per-Node Table */}
      <DataTable
        title="ESP32 Node Network Diagnostics"
        subtitle="Hover Msg Loss % for packet-loss calculation formula (expected vs received messages)"
        columns={nodeColumns}
        rows={data.nodes}
        rowKey={(n) => n.nodeId}
      />

      {/* 4 Monitoring Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Latency Over Time (ms)" subtitle="Missing interval shown as gap">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} unit="ms" />
                <Tooltip />
                <Line type="monotone" dataKey="latencyMs" name="Latency (ms)" stroke="#1e3a8a" strokeWidth={2.2} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Wi-Fi RSSI per Node (dBm)" subtitle="Closer to 0 indicates stronger signal">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.nodes}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="nodeId" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[-90, -30]} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="rssiDbm" name="RSSI (dBm)" fill="#0d9488" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Messages Per Minute" subtitle="Aggregated across 4 ESP32 publishers">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="msgsPerMin" name="Msgs / min" fill="#2563eb" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Successful vs Failed Transmissions" subtitle="QoS 1 ACKed vs retry/fail count">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="successCount" name="Success" fill="#059669" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="failCount" name="Failed" fill="#e11d48" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Topic Table + Data Transmission Summary & RS485 Card */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
        <DataTable
          title="MQTT Topic Table"
          columns={topicColumns}
          rows={data.topics}
          rowKey={(t) => t.topic}
        />

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Data Transmission Summary
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                <dt className="text-slate-500">Messages Received</dt>
                <dd className="font-mono-tech font-bold">
                  {data.totalMessagesReceived.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                <dt className="text-slate-500">Total Bytes Ingested</dt>
                <dd className="font-mono-tech font-bold">
                  {(data.totalBytesReceived / (1024 * 1024)).toFixed(1)} MB
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                <dt className="text-slate-500">Invalid-Payload Count</dt>
                <dd className="font-mono-tech font-bold text-amber-600">
                  {data.invalidPayloadCount}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                RS485 / Modbus RTU Interface
              </h2>
              <Badge tone={data.rs485Configured ? 'healthy' : 'neutral'} dot={data.rs485Configured}>
                {data.rs485Configured ? 'Configured' : 'Not configured'}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {data.rs485Configured
                ? data.rs485Detail ??
                  'Serial Modbus RTU polling active on Ubuntu Gateway Hub 01.'
                : 'Serial Modbus RTU polling is not configured on Ubuntu Gateway Hub 01. Nodes communicate over Wi-Fi MQTT.'}
            </p>
          </Card>
        </div>
      </div>

      {/* Connection History Timeline (from communication_logs) */}
      <Card className="p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Connection History Timeline (communication_logs)
        </h2>
        <ol className="mt-3 space-y-2.5 border-l-2 border-slate-200 pl-4 text-xs dark:border-slate-800">
          {data.connectionHistory.map((ev) => (
            <li
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center gap-2">
                <Badge
                  tone={
                    ev.eventType === 'disconnect'
                      ? 'attention'
                      : ev.eventType === 'reconnect'
                        ? 'info'
                        : 'healthy'
                  }
                >
                  {ev.eventType}
                </Badge>
                <span className="font-mono-tech font-bold">{ev.nodeId}</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {ev.reason}
                </span>
              </div>
              <span className="font-mono-tech text-[11px] text-slate-500">
                {ev.timestamp}
              </span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
