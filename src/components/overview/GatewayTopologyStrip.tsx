import { ArrowRight, Cpu, Laptop, Monitor } from 'lucide-react'
import { getGatewayPipelineNodes } from '../../services/telemetryService'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'

export function GatewayTopologyStrip() {
  const nodes = getGatewayPipelineNodes()
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            System Environment &amp; Central Gateway Topology
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Edge telemetry relayed through central Ubuntu Linux laptop gateway
          </p>
        </div>
        <Badge tone="healthy" dot>
          Gateway Operational
        </Badge>
      </div>

      <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-[1fr_auto_1.2fr_auto_1fr]">
        {/* Edge Layer */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-950/10 text-blue-900 dark:bg-blue-900/40 dark:text-blue-300">
              <Cpu className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {nodes.edgeLayer.title}
              </p>
              <p className="font-mono-tech truncate text-[10px] text-slate-500 dark:text-slate-400">
                {nodes.edgeLayer.subtitle}
              </p>
            </div>
          </div>
          <p className="font-mono-tech mt-2 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
            {nodes.edgeLayer.detail}
          </p>
        </div>

        {/* Arrow 1 */}
        <div className="hidden flex-col items-center justify-center text-center lg:flex">
          <span className="font-mono-tech rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {nodes.transport.protocol}
          </span>
          <ArrowRight className="my-1 h-4 w-4 text-slate-400" />
          <span className="text-[10px] text-slate-400">
            {nodes.transport.qos}
          </span>
        </div>

        {/* Central Gateway: Ubuntu Linux Laptop */}
        <div className="rounded-xl border border-blue-900/25 bg-blue-950/[0.03] p-3 ring-1 ring-blue-900/10 dark:border-blue-700/50 dark:bg-blue-950/30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] text-white">
                <Laptop className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {nodes.gatewayLayer.title}
                </p>
                <p className="font-mono-tech truncate text-[10px] text-slate-600 dark:text-slate-300">
                  {nodes.gatewayLayer.os}
                </p>
              </div>
            </div>
            <span className="font-mono-tech shrink-0 rounded bg-blue-900/10 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900 dark:bg-blue-800/40 dark:text-blue-200">
              {nodes.gatewayLayer.ip}
            </span>
          </div>
          <p className="font-mono-tech mt-2 text-[10px] text-slate-600 dark:text-slate-400">
            {nodes.gatewayLayer.services}
          </p>
        </div>

        {/* Arrow 2 */}
        <div className="hidden flex-col items-center justify-center text-center lg:flex">
          <span className="font-mono-tech rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {nodes.clientLink.protocol}
          </span>
          <ArrowRight className="my-1 h-4 w-4 text-slate-400" />
          <span className="text-[10px] text-slate-400">
            {nodes.clientLink.rate}
          </span>
        </div>

        {/* Presentation Layer */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <Monitor className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                INDUSERA SCADA Client
              </p>
              <p className="font-mono-tech truncate text-[10px] text-slate-500 dark:text-slate-400">
                React + TypeScript • Live UI
              </p>
            </div>
          </div>
          <p className="font-mono-tech mt-2 text-[10px] font-medium text-blue-800 dark:text-blue-300">
            Hub 01 Telemetry Sync
          </p>
        </div>
      </div>
    </Card>
  )
}
