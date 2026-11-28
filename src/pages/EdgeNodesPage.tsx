import {
  CheckCircle2,
  Cpu,
  Radio,
  Settings as SettingsIcon,
  Wifi,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  getEdgeNodesDetail,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  EdgeSensorMappingRow,
  SettingsSectionId,
} from '../types/telemetry'

interface EdgeNodesPageProps {
  onConfigure: (section: SettingsSectionId) => void
}

function formatNodeUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`
}

export function EdgeNodesPage({ onConfigure }: EdgeNodesPageProps) {
  const syncRevision = useTelemetrySync()
  const nodes = useMemo(() => {
    void syncRevision
    return getEdgeNodesDetail().data
  }, [syncRevision])
  const [selectedNodeId, setSelectedNodeId] = useState(
    () => nodes[0]?.nodeId ?? 'ESP32-01',
  )

  const activeNode =
    nodes.find((n) => n.nodeId === selectedNodeId) ?? nodes[0]

  const sensorColumns: DataTableColumn<EdgeSensorMappingRow>[] = [
    {
      key: 'sensor',
      header: 'Sensor Name',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">
            {r.label}
          </p>
          <p className="font-mono-tech text-[10px] text-slate-400">
            {r.sensorKey}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => <span>{r.sensorType}</span>,
    },
    {
      key: 'gpio',
      header: 'GPIO Pin',
      render: (r) => (
        <span className="font-mono-tech text-slate-500">
          {r.gpioPin ?? (r.connectionStatus === 'Disconnected' ? 'Not installed' : '—')}
        </span>
      ),
    },
    {
      key: 'unit',
      header: 'Unit',
      render: (r) => <span className="font-mono-tech">{r.unit}</span>,
    },
    {
      key: 'status',
      header: 'Connection Status',
      render: (r) => (
        <Badge
          tone={
            r.connectionStatus === 'OK'
              ? 'healthy'
              : r.connectionStatus === 'Invalid'
                ? 'attention'
                : 'neutral'
          }
          dot
        >
          {r.connectionStatus}
        </Badge>
      ),
    },
    {
      key: 'value',
      header: 'Last Value',
      render: (r) => (
        <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
          {r.lastValue === null ? '—' : `${r.lastValue} ${r.unit}`}
        </span>
      ),
    },
    {
      key: 'readTime',
      header: 'Last Read Time',
      render: (r) => (
        <span className="font-mono-tech text-[11px] text-slate-500">
          {r.lastReadIso
            ? r.lastReadIso.replace('T', ' ').replace('Z', '')
            : '—'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="HARDWARE ENDPOINTS • 4x ESP32 MONITORING"
        title="Edge Nodes (ESP32)"
        subtitle="Per-node hardware telemetry, sensor pin mapping, health checks, and MQTT publish counters."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConfigure('esp32')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Configure ESP32 Nodes</span>
            </button>
          </div>
        }
      />

      {!activeNode ? (
        <EmptyState
          variant="disconnected"
          title="No Edge Node Telemetry"
          description="Waiting for ESP32 node health frames from Ubuntu Gateway."
        />
      ) : (
        <>

      {/* 4-Node Selector Grid */}
      <div
        role="tablist"
        aria-label="Select ESP32 edge node"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {nodes.map((node) => {
          const active = node.nodeId === selectedNodeId
          return (
            <button
              key={node.nodeId}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSelectedNodeId(node.nodeId)}
              className={`rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#1E3A8A] bg-blue-50/50 ring-2 ring-[#1E3A8A]/20 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Cpu className="h-4 w-4 text-blue-800 dark:text-blue-400" />
                  {node.nodeId}
                </span>
                <StatusBadge
                  status={
                    node.status === 'Online'
                      ? 'Healthy'
                      : node.status === 'Stale'
                        ? 'Warning'
                        : 'Offline'
                  }
                />
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {node.machineName}
              </p>
              <p className="font-mono-tech mt-1 text-[11px] text-slate-500">
                IP: {node.ip} • RSSI:{' '}
                {node.wifiRssiDbm === null ? '—' : `${node.wifiRssiDbm} dBm`}
              </p>
            </button>
          )
        })}
      </div>

      {/* Per-Node Detail KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Device ID / IP"
          value={activeNode.nodeId}
          subtitle={`IP: ${activeNode.ip}`}
        />
        <StatCard
          label="Firmware Version"
          value={activeNode.firmwareVersion ?? 'Not reported'}
          subtitle={activeNode.firmwareVersion ? 'ESP-IDF OTA Image' : 'Requires /health payload'}
        />
        <StatCard
          label="MAC Address"
          value={activeNode.macAddress ?? 'Not reported'}
          subtitle={activeNode.macAddress ? 'Station WLAN0' : 'Requires /health payload'}
        />
        <StatCard
          label="Wi-Fi RSSI"
          value={
            activeNode.wifiRssiDbm === null
              ? 'Not reported'
              : String(activeNode.wifiRssiDbm)
          }
          unit={activeNode.wifiRssiDbm === null ? undefined : 'dBm'}
          icon={<Wifi className="h-4 w-4" />}
        />
        <StatCard
          label="Node Uptime"
          value={
            activeNode.uptimeSec === null
              ? 'Not reported'
              : formatNodeUptime(activeNode.uptimeSec)
          }
          subtitle={activeNode.uptimeSec !== null ? 'Since last reboot' : 'Requires /health payload'}
        />
        <StatCard
          label="Free Heap / Memory"
          value={
            activeNode.freeHeapBytes === null
              ? 'Not reported'
              : `${Math.round(activeNode.freeHeapBytes / 1024)} KB`
          }
          subtitle={activeNode.freeHeapBytes !== null ? 'of 320 KB SRAM' : 'Requires /health payload'}
        />
      </div>

      {/* Rule-Based Health Summary & Publish Counts */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Rule-Based Device Health Summary — {activeNode.nodeId}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {activeNode.healthSummary}
            </p>
          </div>
          <div className="font-mono-tech flex gap-4 text-xs">
            <span>
              Last Data:{' '}
              <strong>
                {activeNode.lastDataReceivedIso.replace('T', ' ').replace('Z', '')}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Radio className="h-3.5 w-3.5 text-emerald-600" />
              OK: <strong>{activeNode.publishSuccessCount.toLocaleString()}</strong> / Fail:{' '}
              <strong className="text-amber-600">{activeNode.publishFailCount}</strong>
            </span>
          </div>
        </div>
      </Card>

      {/* Sensor Mapping Table */}
      <DataTable
        title={`Sensor Mapping — ${activeNode.nodeId}`}
        subtitle="Hardware bus interface and ESP32 GPIO pin allocation per sensor channel"
        columns={sensorColumns}
        rows={activeNode.sensorMappings}
        rowKey={(r) => `${activeNode.nodeId}-${r.sensorKey}`}
      />

      {/* Device Health Checks + Recent Device Events */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Device Health Checks
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs">
            {activeNode.healthChecks.map((chk) => (
              <li
                key={chk.category}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {chk.category}
                  </p>
                  <p className="text-[11px] text-slate-500">{chk.reason}</p>
                </div>
                <Badge
                  tone={
                    chk.status === 'Pass'
                      ? 'healthy'
                      : chk.status === 'Warn'
                        ? 'attention'
                        : chk.status === 'Fail'
                          ? 'critical'
                          : 'neutral'
                  }
                  dot
                >
                  {chk.status}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Device Events &amp; Diagnostics
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs">
            {activeNode.recentEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <span className="flex items-start gap-2">
                  <CheckCircle2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      ev.level === 'Warning' ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  />
                  <span>{ev.message}</span>
                </span>
                <span className="font-mono-tech shrink-0 text-[10px] text-slate-500">
                  {ev.timestamp}
                </span>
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
