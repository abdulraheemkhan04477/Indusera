import { Loader2, X } from 'lucide-react'
import { useState } from 'react'
import { buildSuggestedThresholdsForType } from '../../demo/demoData'
import type {
  MachineCategory,
  MachineDirectoryRecord,
  UpsertMachineInput,
} from '../../types/telemetry'

interface MachineFormModalProps {
  open: boolean
  editingMachine: MachineDirectoryRecord | null
  existingMachines: MachineDirectoryRecord[]
  onClose: () => void
  onSubmit: (
    input: UpsertMachineInput,
  ) => { ok: true } | { ok: false; error: string }
}

export function MachineFormModal({
  open,
  editingMachine,
  existingMachines,
  onClose,
  onSubmit,
}: MachineFormModalProps) {
  const [form, setForm] = useState<UpsertMachineInput>(() =>
    editingMachine
      ? {
          id: editingMachine.id,
          code: editingMachine.code,
          name: editingMachine.name,
          machineType: editingMachine.machineType,
          model: editingMachine.model,
          nodeId: editingMachine.nodeId,
          location: editingMachine.location,
          installDate: editingMachine.installDate,
        }
      : {
          code: '',
          name: '',
          machineType: 'motor',
          model: '',
          nodeId: '',
          location: '',
          installDate: '2026-11-28',
        },
  )
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  if (!open) return null

  const cleanCode = form.code.trim().toUpperCase()
  const cleanNode = form.nodeId.trim().toUpperCase()

  const inlineErrors: Record<string, string> = {}
  if (!form.name.trim()) inlineErrors.name = 'Machine name is required.'
  if (!cleanCode) {
    inlineErrors.code = 'Machine ID is required.'
  } else if (
    existingMachines.some(
      (m) => m.code.toUpperCase() === cleanCode && m.id !== editingMachine?.id,
    )
  ) {
    inlineErrors.code = `Machine ID "${cleanCode}" is already in use.`
  }

  if (!cleanNode) {
    inlineErrors.nodeId = 'Assigned ESP32 node ID is required.'
  } else if (
    existingMachines.some(
      (m) => m.nodeId.toUpperCase() === cleanNode && m.id !== editingMachine?.id,
    )
  ) {
    inlineErrors.nodeId = `Node ID "${cleanNode}" is already assigned.`
  }

  if (!form.location.trim()) inlineErrors.location = 'Location is required.'
  if (!form.installDate) inlineErrors.installDate = 'Install date is required.'

  const isInvalid = Object.keys(inlineErrors).length > 0
  const suggestedSensors = buildSuggestedThresholdsForType(form.machineType)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isInvalid) return
    setSubmitting(true)
    setSubmitError(null)
    const res = onSubmit(form)
    setSubmitting(false)
    if (!res.ok) {
      setSubmitError(res.error)
      return
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="machine-form-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h2
              id="machine-form-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              {editingMachine ? `Edit ${editingMachine.code}` : 'Add Machine'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close machine form"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Machine Name *
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Coolant Booster Pump"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              {inlineErrors.name && (
                <span className="text-[11px] text-rose-600">
                  {inlineErrors.name}
                </span>
              )}
            </label>

            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Machine ID (Unique) *
              </span>
              <input
                type="text"
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({ ...f, code: e.target.value }))
                }
                placeholder="e.g. PMP-02"
                className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 uppercase dark:border-slate-700 dark:bg-slate-800"
              />
              {inlineErrors.code && (
                <span className="text-[11px] text-rose-600">
                  {inlineErrors.code}
                </span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Machine Type *
              </span>
              <select
                value={form.machineType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    machineType: e.target.value as MachineCategory,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="motor">Motor</option>
                <option value="pump">Pump</option>
                <option value="compressor">Compressor</option>
                <option value="gearbox">Gearbox</option>
              </select>
            </label>

            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Assigned Node ID (Unique) *
              </span>
              <input
                type="text"
                value={form.nodeId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nodeId: e.target.value }))
                }
                placeholder="e.g. ESP32-05"
                className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 uppercase dark:border-slate-700 dark:bg-slate-800"
              />
              {inlineErrors.nodeId && (
                <span className="text-[11px] text-rose-600">
                  {inlineErrors.nodeId}
                </span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Location *
              </span>
              <input
                type="text"
                value={form.location}
                onChange={(e) =>
                  setForm((f) => ({ ...f, location: e.target.value }))
                }
                placeholder="e.g. Zone 2 • North Loop"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              {inlineErrors.location && (
                <span className="text-[11px] text-rose-600">
                  {inlineErrors.location}
                </span>
              )}
            </label>

            <label className="block">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Installation Date *
              </span>
              <input
                type="date"
                value={form.installDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, installDate: e.target.value }))
                }
                className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              {inlineErrors.installDate && (
                <span className="text-[11px] text-rose-600">
                  {inlineErrors.installDate}
                </span>
              )}
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Auto-Suggested Sensor Set for &ldquo;{form.machineType}&rdquo;:
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {suggestedSensors.map((s) => (
                <span
                  key={s.sensorKey}
                  className="font-mono-tech rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {s.sensorKey} ({s.unit})
                </span>
              ))}
            </div>
          </div>

          {submitError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {submitError}
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isInvalid || submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{editingMachine ? 'Update Machine' : 'Create Machine'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
