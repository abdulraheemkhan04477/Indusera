import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Play,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { MACHINES_DATA } from '../data/demoData'
import {
  MAINTENANCE_HISTORY,
  MAINTENANCE_TASKS,
  REPORT_ARCHIVES,
  TECHNICIANS,
} from '../data/extraDemoData'
import {
  getAlertsList,
  useTelemetrySync,
} from '../services/telemetryService'
import { openInduseraPdf } from '../utils/pdfReport'

export function DiagnosticsPage() {
  const [lastRun, setLastRun] = useState('06:00 AM Baseline')

  const handleRunAudit = () => {
    setLastRun(`Completed at ${new Date().toLocaleTimeString()} (All 4 checks OK)`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        overline="OPERATIONS • FAULT ISOLATION & CALIBRATION"
        title="System Diagnostics"
        subtitle="Automated vibration FFT verification, thermal loop tests, and ESP32 node health checks."
        actions={
          <button
            type="button"
            onClick={handleRunAudit}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run Full Diagnostics</span>
          </button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
        <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Last Diagnostics Audit: <strong className="font-mono-tech">{lastRun}</strong>
        </span>
        <span className="font-mono-tech text-[11px] text-slate-500">
          Gateway: Ubuntu Linux 22.04 LTS
        </span>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MACHINES_DATA.map((m) => (
          <Card key={m.id} className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {m.name} ({m.code})
                </h3>
                <p className="text-xs text-slate-500">
                  {m.nodeId} • {m.nodeIp}
                </p>
              </div>
              <Badge tone={m.status === 'attention' ? 'attention' : 'healthy'} dot>
                {m.status === 'attention' ? 'Thermal Check' : 'Passed'}
              </Badge>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                <span className="text-slate-500">Sensor Drift Check</span>
                <span className="font-mono-tech font-semibold text-emerald-600">
                  ±0.2% OK
                </span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                <span className="text-slate-500">MQTT QoS 1 Loopback</span>
                <span className="font-mono-tech font-semibold text-emerald-600">
                  12 ms Verified
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function MaintenancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        overline="OPERATIONS • WORK ORDERS & SCHEDULES"
        title="Maintenance Management"
        subtitle="Track scheduled inspections, corrective work orders, and technician assignments."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Active Work Orders</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            3 Pending
          </p>
          <p className="mt-1 text-[11px] text-slate-500">1 urgent, 2 routine</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Preventative Compliance</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-emerald-600">
            96.4%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Surpassing 95% baseline</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Avg. Resolution Time</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            2.4 hrs
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Median warning response</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Next Scheduled Service</p>
          <p className="font-mono-tech mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            In 3 Days
          </p>
          <p className="mt-1 text-[11px] text-slate-500">CMP-01: 1,500h oil &amp; filter</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            High Priority &amp; Imminent Tasks
          </h2>
          <div className="mt-3 space-y-3">
            {MAINTENANCE_TASKS.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wrench className="h-3.5 w-3.5 text-blue-800 dark:text-blue-400" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {t.title}
                    </span>
                  </div>
                  <Badge
                    tone={
                      t.priority === 'HIGH'
                        ? 'critical'
                        : t.priority === 'MEDIUM'
                          ? 'attention'
                          : 'neutral'
                    }
                  >
                    {t.priority}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {t.description}
                </p>
                <p className="font-mono-tech mt-2 text-[11px] text-slate-500">
                  {t.machine} • {t.assignee} • Due: {t.due}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Technician Dispatch
          </h2>
          <div className="mt-3 space-y-3">
            {TECHNICIANS.map((tech) => (
              <div
                key={tech.name}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-900/10 text-xs font-bold text-blue-900 dark:bg-blue-900/40 dark:text-blue-200">
                    {tech.initials}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {tech.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{tech.role}</p>
                    <p className="font-mono-tech text-[10px] text-slate-400">
                      Assigned: {tech.assigned}
                    </p>
                  </div>
                </div>
                <Badge tone={tech.status === 'On Duty' ? 'healthy' : 'info'}>
                  {tech.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Maintenance History &amp; Completed Records
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60">
              <tr>
                <th className="px-5 py-2.5">Work Order</th>
                <th className="px-5 py-2.5">Machine Asset</th>
                <th className="px-5 py-2.5">Type</th>
                <th className="px-5 py-2.5">Technician</th>
                <th className="px-5 py-2.5">Parts Replaced</th>
                <th className="px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MAINTENANCE_HISTORY.map((row) => (
                <tr key={row.workOrder}>
                  <td className="font-mono-tech px-5 py-3 font-semibold text-blue-800 dark:text-blue-300">
                    {row.workOrder}
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                    {row.asset}
                  </td>
                  <td className="px-5 py-3 text-slate-500">{row.type}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                    {row.technician}
                  </td>
                  <td className="px-5 py-3 text-slate-500">{row.partsReplaced}</td>
                  <td className="px-5 py-3">
                    <Badge tone="healthy">{row.status}</Badge>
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

export function AlertsEventsPage() {
  const [acked, setAcked] = useState(false)
  const [filter, setFilter] = useState<'All' | 'Warning' | 'Resolved'>('All')
  const syncRevision = useTelemetrySync()

  const alertsList = useMemo(() => {
    void syncRevision
    return getAlertsList().data
  }, [syncRevision])

  const visibleAlerts = alertsList.filter(
    (a) => filter === 'All' || a.severity === filter,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        overline="MONITORING & INCIDENTS • EVENT LOG"
        title="Alerts & Events Center"
        subtitle="Threshold breaches, diagnostic triggers, and operator acknowledgement log."
        actions={
          <div className="flex gap-2">
            {(['All', 'Warning', 'Resolved'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  filter === tab
                    ? 'bg-[#1E3A8A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      />

      <Card className="border-amber-300 bg-amber-50/40 p-5 dark:border-amber-800 dark:bg-amber-950/20">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge tone="attention" dot>
                Warning Advisory
              </Badge>
              <span className="font-mono-tech text-xs text-slate-500">
                ALT-1049 • PMP-01 // Water Pump
              </span>
            </div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <AlertTriangle className="h-4.5 w-4.5 text-amber-600" />
              Elevated Bearing Temperature Threshold Exceeded (+3.6°C)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Node ESP32-02 reported DS18B20 reading of 48.6°C against calibrated advisory baseline of 45.0°C.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAcked(true)}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
          >
            {acked ? 'Acknowledged ✓' : 'Acknowledge Alert'}
          </button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60">
              <tr>
                <th className="px-5 py-2.5">Severity</th>
                <th className="px-5 py-2.5">Alert ID</th>
                <th className="px-5 py-2.5">Machine &amp; Node</th>
                <th className="px-5 py-2.5">Sensor Trigger</th>
                <th className="px-5 py-2.5">Value vs Limit</th>
                <th className="px-5 py-2.5">Status</th>
                <th className="px-5 py-2.5">Handled By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleAlerts.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3">
                    <Badge
                      tone={
                        a.severity === 'Warning'
                          ? 'attention'
                          : a.severity === 'Resolved'
                            ? 'healthy'
                            : 'info'
                      }
                      dot
                    >
                      {a.severity}
                    </Badge>
                  </td>
                  <td className="font-mono-tech px-5 py-3 font-semibold">{a.id}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900 dark:text-white">{a.machine}</p>
                    <p className="font-mono-tech text-[10px] text-slate-400">{a.node}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{a.sensorTrigger}</td>
                  <td className="font-mono-tech px-5 py-3">{a.valueVsLimit}</td>
                  <td className="px-5 py-3">{a.status}</td>
                  <td className="px-5 py-3 text-slate-500">{a.handledBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export function ReportsExportPage() {
  const openReportPdf = (title: string, subtitle?: string) => {
    openInduseraPdf({
      title,
      subtitle,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        overline="TELEMETRY ARCHIVES • ZONE A • HUB 01"
        title="Reports & PDF Export"
        subtitle="Generate and open machine telemetry PDF dossiers and verified archive reports."
        actions={
          <button
            type="button"
            onClick={() => openReportPdf('INDUSERA Fleet Telemetry PDF Report')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Open Fleet PDF</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { title: 'Fleet Health & Uptime Summary', tag: 'PDF', key: 'fleet-health' },
          { title: 'Sensor Performance & Anomalies', tag: 'PDF', key: 'sensor-anomalies' },
          { title: 'Maintenance & Inspection Log', tag: 'Signed PDF', key: 'maintenance-log' },
          { title: 'Energy & Operating Efficiency', tag: 'PDF', key: 'energy-efficiency' },
        ].map((tpl) => (
          <Card key={tpl.key} className="flex flex-col justify-between p-4">
            <div>
              <span className="font-mono-tech text-[10px] font-semibold text-blue-800 dark:text-blue-300">
                {tpl.tag}
              </span>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                {tpl.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => openReportPdf(tpl.title)}
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open PDF</span>
            </button>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recently Generated Telemetry Archives
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60">
              <tr>
                <th className="px-5 py-2.5">Report Identifier</th>
                <th className="px-5 py-2.5">Generated By</th>
                <th className="px-5 py-2.5">Date</th>
                <th className="px-5 py-2.5">Format / Size</th>
                <th className="px-5 py-2.5">Status</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {REPORT_ARCHIVES.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => openReportPdf(r.filename, `${r.description} • Generated by ${r.generatedBy}`)}
                  className="cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3">
                    <p className="font-semibold text-blue-800 hover:underline dark:text-blue-300">
                      {r.filename}
                    </p>
                    <p className="text-[11px] text-slate-500">{r.description}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{r.generatedBy}</td>
                  <td className="font-mono-tech px-5 py-3 text-slate-500">{r.date}</td>
                  <td className="font-mono-tech px-5 py-3">
                    {r.format} • {r.size}
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone="healthy" dot>
                      Verified
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openReportPdf(r.filename, `${r.description} • Generated by ${r.generatedBy}`)
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Open PDF</span>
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
