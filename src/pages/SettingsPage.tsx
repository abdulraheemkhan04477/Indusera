import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Lock,
  Network,
  Radio,
  RotateCcw,
  Save,
  Server,
  Shield,
  Sliders,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { ROLE_PERMISSION_MATRIX, SCADA_MACHINES_META, getSensorsForMachine } from '../demo/demoData'
import {
  IS_DEMO_MODE,
  createApiKey,
  getApiKeysList,
  getPlatformSettings,
  getUsersList,
  resetPlatformSettings,
  revokeApiKey,
  savePlatformSettings,
  testMqttConnection,
  toggleUserActive,
  upsertUser,
} from '../services/telemetryService'
import type {
  ApiKeyEntry,
  PlatformSettingsState,
  PlatformUser,
  ScadaMachineId,
  SensorKey,
  SettingsSectionId,
  UserRole,
} from '../types/telemetry'

interface SettingsPageProps {
  initialSection?: SettingsSectionId
}

const SETTINGS_SECTIONS: Array<{
  id: SettingsSectionId
  label: string
  description: string
  sensitive: boolean
  icon: typeof Sliders
}> = [
  {
    id: 'general',
    label: 'General & Preferences',
    description: 'Language, timezone, units, theme, refresh and stale-data timeout.',
    sensitive: false,
    icon: Sliders,
  },
  {
    id: 'system',
    label: 'System Configuration',
    description: 'System/site identity, retention, logging level, backup, and build info.',
    sensitive: false,
    icon: Server,
  },
  {
    id: 'users',
    label: 'User & Access Management',
    description: 'Manage users, roles, and view the role-based permission matrix.',
    sensitive: true,
    icon: Users,
  },
  {
    id: 'security',
    label: 'Security Settings',
    description: 'Password policy, session timeout, masked API keys, and CORS origins.',
    sensitive: true,
    icon: Shield,
  },
  {
    id: 'notifications',
    label: 'Notification Preferences',
    description: 'In-app/email channels, severity filter, machine toggles, and quiet hours.',
    sensitive: false,
    icon: Bell,
  },
  {
    id: 'gateway',
    label: 'Gateway Configuration',
    description: 'Ubuntu gateway host name, processing rules, alert engine, and WAL storage.',
    sensitive: true,
    icon: Cpu,
  },
  {
    id: 'network',
    label: 'Network Configuration',
    description: 'Gateway IP/port, expected Wi-Fi SSID, reachability timeout, and reconnect policy.',
    sensitive: true,
    icon: Network,
  },
  {
    id: 'mqtt',
    label: 'MQTT Configuration',
    description: 'Mosquitto host, port, topic prefix, QoS, TLS, and live backend connection test.',
    sensitive: true,
    icon: Radio,
  },
  {
    id: 'esp32',
    label: 'ESP32 Device Configuration',
    description: 'Per-node machine assignment, publish/sampling intervals, sensors, and firmware.',
    sensitive: false,
    icon: Globe,
  },
  {
    id: 'integrations',
    label: 'Data & Integrations',
    description: 'Database status, CSV export defaults, REST/WS endpoints, and optional Supabase.',
    sensitive: false,
    icon: Database,
  },
]

export function SettingsPage({ initialSection = 'general' }: SettingsPageProps) {
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>(initialSection)
  const [currentRole, setCurrentRole] = useState<UserRole>('Administrator')

  const [savedSnapshot, setSavedSnapshot] = useState<PlatformSettingsState>(
    () => getPlatformSettings().data,
  )
  const [draft, setDraft] = useState<PlatformSettingsState>(() =>
    getPlatformSettings().data,
  )

  const [users, setUsers] = useState<PlatformUser[]>(() => getUsersList().data)
  const [apiKeys, setApiKeys] = useState<ApiKeyEntry[]>(
    () => getApiKeysList().data,
  )

  // User Add/Edit inline state
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserRole, setNewUserRole] = useState<UserRole>('Operator')
  const [userFormError, setUserFormError] = useState<string | null>(null)

  // API key creation state (copy once)
  const [newKeyLabel, setNewKeyLabel] = useState('')
  const [createdKeyPlaintext, setCreatedKeyPlaintext] = useState<string | null>(
    null,
  )
  const [copiedKey, setCopiedKey] = useState(false)

  // Save & MQTT test feedback
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [mqttTesting, setMqttTesting] = useState(false)
  const [mqttTestResult, setMqttTestResult] = useState<{
    ok: boolean
    message: string
  } | null>(null)
  const [unsavedWarning, setUnsavedWarning] = useState<SettingsSectionId | null>(
    null,
  )

  const isAdmin = currentRole === 'Administrator'
  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSnapshot),
    [draft, savedSnapshot],
  )

  // Inline validation errors across forms
  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {}
    if (draft.general.dashboardRefreshSec < 1) {
      errs.dashboardRefreshSec = 'Refresh interval must be >= 1s.'
    }
    if (draft.general.staleTimeoutSec < 5) {
      errs.staleTimeoutSec = 'Stale timeout must be >= 5s.'
    }
    if (!draft.system.systemName.trim()) {
      errs.systemName = 'System name is required.'
    }
    if (draft.system.retentionDays < 1 || draft.system.retentionDays > 3650) {
      errs.retentionDays = 'Retention must be between 1 and 3650 days.'
    }
    if (draft.security.minPasswordLength < 8) {
      errs.minPasswordLength = 'Minimum password length must be >= 8.'
    }
    if (draft.security.sessionTimeoutMinutes < 5) {
      errs.sessionTimeoutMinutes = 'Session timeout must be >= 5 minutes.'
    }
    if (!draft.network.gatewayHostIp.trim()) {
      errs.gatewayHostIp = 'Gateway IP is required.'
    }
    if (draft.network.apiPort < 1 || draft.network.apiPort > 65535) {
      errs.apiPort = 'API port must be 1–65535.'
    }
    if (!draft.mqtt.brokerHost.trim()) {
      errs.brokerHost = 'MQTT broker host is required.'
    }
    if (draft.mqtt.port < 1 || draft.mqtt.port > 65535) {
      errs.mqttPort = 'MQTT port must be 1–65535.'
    }
    if (!draft.mqtt.topicPrefix.trim()) {
      errs.topicPrefix = 'Topic prefix is required.'
    }

    // Validate ESP32 uniqueness
    const seenNodes = new Set<string>()
    const seenMachines = new Set<string>()
    draft.esp32Devices.forEach((d, idx) => {
      const nid = d.nodeId.trim().toUpperCase()
      if (!nid) {
        errs[`esp32-${idx}`] = 'Node ID is required.'
      } else if (seenNodes.has(nid)) {
        errs[`esp32-${idx}`] = `Duplicate Node ID "${nid}".`
      } else if (seenMachines.has(d.machineId)) {
        errs[`esp32-${idx}`] = `Machine "${d.machineId}" already assigned to another node.`
      }
      seenNodes.add(nid)
      seenMachines.add(d.machineId)
    })

    return errs
  }, [draft])

  const hasValidationErrors = Object.keys(validationErrors).length > 0
  const activeSectionMeta =
    SETTINGS_SECTIONS.find((s) => s.id === activeSection) ??
    SETTINGS_SECTIONS[0]
  const sectionReadOnly = activeSectionMeta.sensitive && !isAdmin

  const handleSelectSection = (id: SettingsSectionId) => {
    if (isDirty && id !== activeSection) {
      setUnsavedWarning(id)
      return
    }
    setUnsavedWarning(null)
    setActiveSection(id)
  }

  const handleSave = () => {
    if (hasValidationErrors) {
      setSaveError('Please resolve inline validation errors before saving.')
      return
    }
    const res = savePlatformSettings(draft)
    if (!res.ok) {
      setSaveError(res.error)
      return
    }
    setSavedSnapshot(res.data)
    setDraft(res.data)
    setSaveError(null)
    setSaveNotice('Configuration updated successfully.')
  }

  const handleReset = () => {
    const reset = resetPlatformSettings()
    setSavedSnapshot(reset)
    setDraft(reset)
    setSaveError(null)
    setSaveNotice('Settings reset to factory defaults.')
    setUnsavedWarning(null)
  }

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAdmin) return
    const res = upsertUser({
      name: newUserName,
      email: newUserEmail,
      role: newUserRole,
    })
    if (!res.ok) {
      setUserFormError(res.error)
      return
    }
    setUsers(res.data)
    setNewUserName('')
    setNewUserEmail('')
    setUserFormError(null)
  }

  const handleCreateApiKey = () => {
    if (!isAdmin) return
    const created = createApiKey(newKeyLabel)
    setApiKeys([...getApiKeysList().data])
    setCreatedKeyPlaintext(created.plaintextOnce)
    setNewKeyLabel('')
    setCopiedKey(false)
  }

  const handleCopyOnce = async () => {
    if (!createdKeyPlaintext) return
    await navigator.clipboard?.writeText(createdKeyPlaintext)
    setCopiedKey(true)
  }

  const handleTestMqtt = async () => {
    setMqttTesting(true)
    setMqttTestResult(null)
    const res = await testMqttConnection(draft.network.apiBaseUrl, draft.mqtt)
    setMqttTesting(false)
    setMqttTestResult(res)
  }

  const handleExportConfigJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'indusera-system-config.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleEspSensor = (deviceIndex: number, key: SensorKey) => {
    setDraft((prev) => {
      const nextDevices = prev.esp32Devices.map((d, idx) => {
        if (idx !== deviceIndex) return d
        const exists = d.enabledSensors.includes(key)
        return {
          ...d,
          enabledSensors: exists
            ? d.enabledSensors.filter((s) => s !== key)
            : [...d.enabledSensors, key],
        }
      })
      return { ...prev, esp32Devices: nextDevices }
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        overline="CONFIGURATION & PREFERENCES • SYSTEM SETTINGS"
        title="Settings"
        subtitle="Centralized platform configuration across preferences, access control, Ubuntu gateway, MQTT, and ESP32 nodes."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
              <span className="text-slate-500">Role View:</span>
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as UserRole)}
                aria-label="Preview permissions by user role"
                className="bg-transparent font-semibold text-slate-900 focus:outline-none dark:text-white"
              >
                <option value="Administrator">Administrator</option>
                <option value="Engineer">Engineer</option>
                <option value="Operator">Operator</option>
                <option value="Viewer">Viewer</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              disabled={!isDirty || hasValidationErrors || sectionReadOnly}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isDirty ? 'Save Changes*' : 'Saved'}</span>
            </button>
          </div>
        }
      />

      {/* Dirty State / Unsaved Changes Warning */}
      {isDirty && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <span className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            You have unsaved configuration changes.
          </span>
          {unsavedWarning && (
            <div className="flex items-center gap-2">
              <span>Discard edits and switch section?</span>
              <button
                type="button"
                onClick={() => {
                  setDraft(savedSnapshot)
                  setActiveSection(unsavedWarning)
                  setUnsavedWarning(null)
                }}
                className="rounded bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Discard &amp; Switch
              </button>
              <button
                type="button"
                onClick={() => setUnsavedWarning(null)}
                className="rounded border border-amber-400 px-2.5 py-1 text-[11px] font-semibold"
              >
                Stay
              </button>
            </div>
          )}
        </div>
      )}

      {saveError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {saveError}
        </div>
      )}
      {saveNotice && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
          {saveNotice}
        </div>
      )}

      {/* Vertical Sub-Navigation + Active Section Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit p-2">
          <nav aria-label="Settings sections">
            <ul className="space-y-0.5">
              {SETTINGS_SECTIONS.map((section) => {
                const Icon = section.icon
                const active = section.id === activeSection
                const locked = section.sensitive && !isAdmin
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSection(section.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#1E3A8A] text-white'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{section.label}</span>
                      </span>
                      {locked && (
                        <Lock
                          className="h-3 w-3 shrink-0 opacity-70"
                          aria-label="Administrator only"
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {activeSectionMeta.label}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {activeSectionMeta.description}
              </p>
            </div>
            {sectionReadOnly && (
              <Badge tone="attention">
                Read-Only ({currentRole}) — Administrator required
              </Badge>
            )}
          </div>

          {/* 1. GENERAL & SYSTEM PREFERENCES */}
          {activeSection === 'general' && (
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Language
                </span>
                <select
                  value={draft.general.language}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        language: e.target.value as PlatformSettingsState['general']['language'],
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="hi-IN">Hindi / English</option>
                </select>
              </label>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Timezone
                </span>
                <input
                  type="text"
                  value={draft.general.timezone}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      general: { ...p.general, timezone: e.target.value },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Date / Time Format
                </span>
                <select
                  value={draft.general.dateFormat}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        dateFormat: e.target.value as PlatformSettingsState['general']['dateFormat'],
                      },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="YYYY-MM-DD HH:mm">YYYY-MM-DD HH:mm</option>
                  <option value="DD/MM/YYYY hh:mm A">DD/MM/YYYY hh:mm A</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Temperature Unit
                  </span>
                  <select
                    value={draft.general.tempUnit}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          tempUnit: e.target.value as 'C' | 'F',
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="C">°C (Celsius)</option>
                    <option value="F">°F (Fahrenheit)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Pressure Unit
                  </span>
                  <select
                    value={draft.general.pressureUnit}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          pressureUnit: e.target.value as 'bar' | 'psi',
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="bar">bar</option>
                    <option value="psi">psi</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Theme Preference
                </span>
                <select
                  value={draft.general.themePreference}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        themePreference: e.target.value as 'system' | 'light' | 'dark',
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="light">Light Workspace + Dark Sidebar</option>
                  <option value="dark">Full Dark SCADA</option>
                  <option value="system">System Default</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Refresh Interval (s)
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={draft.general.dashboardRefreshSec}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          dashboardRefreshSec: Number(e.target.value),
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                  {validationErrors.dashboardRefreshSec && (
                    <span className="text-[11px] text-rose-600">
                      {validationErrors.dashboardRefreshSec}
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Stale Timeout (s)
                  </span>
                  <input
                    type="number"
                    min={5}
                    value={draft.general.staleTimeoutSec}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          staleTimeoutSec: Number(e.target.value),
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                  {validationErrors.staleTimeoutSec && (
                    <span className="text-[11px] text-rose-600">
                      {validationErrors.staleTimeoutSec}
                    </span>
                  )}
                </label>
              </div>
            </div>
          )}

          {/* 2. SYSTEM CONFIGURATION */}
          {activeSection === 'system' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    System Name *
                  </span>
                  <input
                    type="text"
                    value={draft.system.systemName}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        system: { ...p.system, systemName: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                  {validationErrors.systemName && (
                    <span className="text-[11px] text-rose-600">
                      {validationErrors.systemName}
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Site / Plant Name
                  </span>
                  <input
                    type="text"
                    value={draft.system.plantName}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        system: { ...p.system, plantName: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Data Retention Period (Days)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={draft.system.retentionDays}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        system: {
                          ...p.system,
                          retentionDays: Number(e.target.value),
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                  {validationErrors.retentionDays && (
                    <span className="text-[11px] text-rose-600">
                      {validationErrors.retentionDays}
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Logging Level
                  </span>
                  <select
                    value={draft.system.loggingLevel}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        system: {
                          ...p.system,
                          loggingLevel: e.target.value as PlatformSettingsState['system']['loggingLevel'],
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="DEBUG">DEBUG</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    System Information &amp; Config Backup
                  </p>
                  <p className="font-mono-tech mt-0.5 text-[11px] text-slate-500">
                    Version {draft.system.version} • Build {draft.system.build}
                  </p>
                  {IS_DEMO_MODE && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Simulated data source
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleExportConfigJson}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Export Config JSON
                </button>
              </div>
            </div>
          )}

          {/* 3. USER & ACCESS MANAGEMENT */}
          {activeSection === 'users' && (
            <div className="space-y-5 text-xs">
              {isAdmin && (
                <form
                  onSubmit={handleCreateUser}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <input
                    type="text"
                    placeholder="Full name"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    aria-label="New user name"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="email"
                    placeholder="user@plant.local"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    aria-label="New user email"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    aria-label="New user role"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="Administrator">Administrator</option>
                    <option value="Engineer">Engineer</option>
                    <option value="Operator">Operator</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1E3A8A] px-3 py-1.5 font-semibold text-white hover:bg-[#172554]"
                  >
                    Add User
                  </button>
                  {userFormError && (
                    <p className="col-span-full text-[11px] font-semibold text-rose-600">
                      {userFormError}
                    </p>
                  )}
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60">
                    <tr>
                      <th className="px-4 py-2.5">User</th>
                      <th className="px-4 py-2.5">Role</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {u.name}
                          </p>
                          <p className="font-mono-tech text-[10px] text-slate-500">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone="info">{u.role}</Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone={u.active ? 'healthy' : 'neutral'} dot>
                            {u.active ? 'Active' : 'Deactivated'}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            disabled={!isAdmin}
                            onClick={() => setUsers(toggleUserActive(u.id))}
                            className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40 dark:border-slate-700"
                          >
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Permission Matrix */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase dark:bg-slate-800/60">
                    <tr>
                      <th className="px-4 py-2">Permission Matrix</th>
                      <th className="px-3 py-2 text-center">Admin</th>
                      <th className="px-3 py-2 text-center">Engineer</th>
                      <th className="px-3 py-2 text-center">Operator</th>
                      <th className="px-3 py-2 text-center">Viewer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ROLE_PERMISSION_MATRIX.map((row) => (
                      <tr key={row.capability}>
                        <td className="px-4 py-2 font-medium text-slate-800 dark:text-slate-200">
                          {row.capability}
                        </td>
                        {(['Administrator', 'Engineer', 'Operator', 'Viewer'] as const).map(
                          (role) => (
                            <td key={role} className="px-3 py-2 text-center">
                              {row[role] ? (
                                <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. SECURITY SETTINGS */}
          {activeSection === 'security' && (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Min Password Length
                  </span>
                  <input
                    type="number"
                    disabled={!isAdmin}
                    value={draft.security.minPasswordLength}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        security: {
                          ...p.security,
                          minPasswordLength: Number(e.target.value),
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                  {validationErrors.minPasswordLength && (
                    <span className="text-[11px] text-rose-600">
                      {validationErrors.minPasswordLength}
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Session Timeout (Minutes)
                  </span>
                  <input
                    type="number"
                    disabled={!isAdmin}
                    value={draft.security.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        security: {
                          ...p.security,
                          sessionTimeoutMinutes: Number(e.target.value),
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Allowed CORS Origins
                </span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={draft.security.allowedOrigins}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      security: { ...p.security, allowedOrigins: e.target.value },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              {/* Masked API Keys (Copy once on creation) */}
              <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <KeyRound className="h-4 w-4 text-blue-800" />
                    API Key Management (Masked)
                  </span>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Key label..."
                        value={newKeyLabel}
                        onChange={(e) => setNewKeyLabel(e.target.value)}
                        aria-label="New API key label"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={handleCreateApiKey}
                        className="rounded-lg bg-[#1E3A8A] px-3 py-1 font-semibold text-white"
                      >
                        Generate Key
                      </button>
                    </div>
                  )}
                </div>

                {createdKeyPlaintext && isAdmin && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-950/30">
                    <span className="font-mono-tech text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                      Copy once (not shown again): {createdKeyPlaintext}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyOnce}
                      className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[10px] font-semibold text-white"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                <ul className="space-y-2">
                  {apiKeys.map((k) => (
                    <li
                      key={k.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {k.label}
                        </p>
                        <p className="font-mono-tech text-[11px] text-slate-500">
                          {k.maskedKey} • Created {k.createdAt}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={k.active ? 'healthy' : 'neutral'}>
                          {k.active ? 'Active' : 'Revoked'}
                        </Badge>
                        {isAdmin && k.active && (
                          <button
                            type="button"
                            onClick={() => setApiKeys(revokeApiKey(k.id))}
                            className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:border-slate-700"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* 5. NOTIFICATION PREFERENCES */}
          {activeSection === 'notifications' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <span className="font-semibold">In-App SCADA Alerts</span>
                  <input
                    type="checkbox"
                    checked={draft.notifications.inAppEnabled}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          inAppEnabled: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div>
                    <p className="font-semibold">Email Delivery</p>
                    <p className="text-[11px] text-slate-500">
                      {draft.notifications.emailConfigured
                        ? `SMTP / Backend sender: ${draft.notifications.emailSender ?? 'alerts@plant-hub01.local'}`
                        : 'SMTP / Backend sender: Not configured'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={draft.notifications.emailConfigured ? 'healthy' : 'neutral'}
                      dot={draft.notifications.emailConfigured}
                    >
                      {draft.notifications.emailConfigured ? 'Configured' : 'Not configured'}
                    </Badge>
                    {draft.notifications.emailConfigured && (
                      <input
                        type="checkbox"
                        aria-label="Enable email notifications"
                        checked={draft.notifications.emailEnabled}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            notifications: {
                              ...p.notifications,
                              emailEnabled: e.target.checked,
                            },
                          }))
                        }
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Minimum Severity
                  </span>
                  <select
                    value={draft.notifications.severityFilter}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          severityFilter: e.target.value as 'INFO' | 'WARNING' | 'CRITICAL',
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="INFO">INFO</option>
                    <option value="WARNING">WARNING</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Quiet Hours Start
                  </span>
                  <input
                    type="time"
                    value={draft.notifications.quietHoursStart}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          quietHoursStart: e.target.value,
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Quiet Hours End
                  </span>
                  <input
                    type="time"
                    value={draft.notifications.quietHoursEnd}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          quietHoursEnd: e.target.value,
                        },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="mb-2 font-semibold text-slate-700 dark:text-slate-200">
                  Per-Machine Alert Toggles
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SCADA_MACHINES_META.map((m) => (
                    <label key={m.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={draft.notifications.perMachineEnabled[m.id]}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            notifications: {
                              ...p.notifications,
                              perMachineEnabled: {
                                ...p.notifications.perMachineEnabled,
                                [m.id]: e.target.checked,
                              },
                            },
                          }))
                        }
                      />
                      <span>
                        {m.name} ({m.code})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. GATEWAY CONFIGURATION */}
          {activeSection === 'gateway' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Gateway Hostname
                  </span>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={draft.gateway.gatewayName}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        gateway: { ...p.gateway, gatewayName: e.target.value },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Storage Path (Ubuntu Laptop)
                  </span>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={draft.gateway.storagePath}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        gateway: { ...p.gateway, storagePath: e.target.value },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <label className="flex items-center justify-between">
                  <span>Enable Gateway Alert Engine</span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={draft.gateway.alertEngineEnabled}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        gateway: { ...p.gateway, alertEngineEnabled: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Strict JSON Payload Schema Validation</span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={draft.gateway.strictSchemaValidation}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        gateway: { ...p.gateway, strictSchemaValidation: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Deduplicate Out-of-Order MQTT Packets</span>
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={draft.gateway.deduplicatePackets}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        gateway: { ...p.gateway, deduplicatePackets: e.target.checked },
                      }))
                    }
                  />
                </label>
              </div>
            </div>
          )}

          {/* 7. NETWORK CONFIGURATION */}
          {activeSection === 'network' && (
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Ubuntu Gateway LAN IP *
                </span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={draft.network.gatewayHostIp}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      network: { ...p.network, gatewayHostIp: e.target.value },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                />
                {validationErrors.gatewayHostIp && (
                  <span className="text-[11px] text-rose-600">
                    {validationErrors.gatewayHostIp}
                  </span>
                )}
              </label>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Gateway API Port
                </span>
                <input
                  type="number"
                  disabled={!isAdmin}
                  value={draft.network.apiPort}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      network: { ...p.network, apiPort: Number(e.target.value) },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Expected Node Wi-Fi SSID
                </span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={draft.network.expectedWifiSsid}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      network: { ...p.network, expectedWifiSsid: e.target.value },
                    }))
                  }
                  className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Reconnect Policy
                </span>
                <select
                  disabled={!isAdmin}
                  value={draft.network.reconnectPolicy}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      network: {
                        ...p.network,
                        reconnectPolicy: e.target.value as PlatformSettingsState['network']['reconnectPolicy'],
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="exponential-backoff">Exponential Backoff</option>
                  <option value="fixed-5s">Fixed 5s Retry</option>
                  <option value="manual">Manual Reconnect</option>
                </select>
              </label>
            </div>
          )}

          {/* 8. MQTT CONFIGURATION */}
          {activeSection === 'mqtt' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Broker Host *
                  </span>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={draft.mqtt.brokerHost}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, brokerHost: e.target.value },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Port
                  </span>
                  <input
                    type="number"
                    disabled={!isAdmin}
                    value={draft.mqtt.port}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, port: Number(e.target.value) },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Topic Prefix
                  </span>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={draft.mqtt.topicPrefix}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, topicPrefix: e.target.value },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    QoS
                  </span>
                  <select
                    disabled={!isAdmin}
                    value={draft.mqtt.qos}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, qos: Number(e.target.value) as 0 | 1 | 2 },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value={0}>QoS 0</option>
                    <option value={1}>QoS 1</option>
                    <option value={2}>QoS 2</option>
                  </select>
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Keepalive (s)
                  </span>
                  <input
                    type="number"
                    disabled={!isAdmin}
                    value={draft.mqtt.keepaliveSec}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, keepaliveSec: Number(e.target.value) },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Username
                  </span>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={draft.mqtt.username}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mqtt: { ...p.mqtt, username: e.target.value },
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Password (Masked)
                  </span>
                  <input
                    type="password"
                    readOnly
                    value={draft.mqtt.passwordMasked}
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="mb-2 font-semibold text-slate-700 dark:text-slate-200">
                  Subscribed Telemetry Topics
                </p>
                <div className="flex flex-wrap gap-2">
                  {SCADA_MACHINES_META.map((m) => (
                    <span
                      key={m.id}
                      className="font-mono-tech rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                    >
                      {draft.mqtt.topicPrefix || 'industrix'}/{m.id}/telemetry
                    </span>
                  ))}
                </div>
              </div>

              {/* Real Backend Test Connection Button */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={mqttTesting || !isAdmin}
                  onClick={handleTestMqtt}
                  className="rounded-lg bg-[#1E3A8A] px-4 py-2 font-semibold text-white hover:bg-[#172554] disabled:opacity-50"
                >
                  {mqttTesting ? 'Testing Connection...' : 'Test connection'}
                </button>
                {mqttTestResult && (
                  <span
                    className={`font-mono-tech text-[11px] font-semibold ${
                      mqttTestResult.ok ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {mqttTestResult.message}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 9. ESP32 DEVICE CONFIGURATION */}
          {activeSection === 'esp32' && (
            <div className="space-y-4 text-xs">
              {draft.esp32Devices.map((dev, idx) => {
                const machineSensors = getSensorsForMachine(dev.machineId)
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                      <label className="block">
                        <span className="text-[11px] text-slate-500">Node ID</span>
                        <input
                          type="text"
                          value={dev.nodeId}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              esp32Devices: p.esp32Devices.map((d, i) =>
                                i === idx ? { ...d, nodeId: e.target.value } : d,
                              ),
                            }))
                          }
                          className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold uppercase dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] text-slate-500">Machine</span>
                        <select
                          value={dev.machineId}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              esp32Devices: p.esp32Devices.map((d, i) =>
                                i === idx
                                  ? {
                                      ...d,
                                      machineId: e.target.value as ScadaMachineId,
                                    }
                                  : d,
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                        >
                          {SCADA_MACHINES_META.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.code} ({m.name})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block">
                        <span className="text-[11px] text-slate-500">Publish (s)</span>
                        <input
                          type="number"
                          min={1}
                          value={dev.publishIntervalSec}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              esp32Devices: p.esp32Devices.map((d, i) =>
                                i === idx
                                  ? {
                                      ...d,
                                      publishIntervalSec: Number(e.target.value),
                                    }
                                  : d,
                              ),
                            }))
                          }
                          className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] text-slate-500">Sampling (ms)</span>
                        <input
                          type="number"
                          min={100}
                          step={50}
                          value={dev.samplingIntervalMs}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              esp32Devices: p.esp32Devices.map((d, i) =>
                                i === idx
                                  ? {
                                      ...d,
                                      samplingIntervalMs: Number(e.target.value),
                                    }
                                  : d,
                              ),
                            }))
                          }
                          className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] text-slate-500">Target FW</span>
                        <input
                          type="text"
                          value={dev.targetFirmware}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              esp32Devices: p.esp32Devices.map((d, i) =>
                                i === idx
                                  ? { ...d, targetFirmware: e.target.value }
                                  : d,
                              ),
                            }))
                          }
                          className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Sensors:
                      </span>
                      {machineSensors.map((s) => (
                        <label key={s} className="inline-flex items-center gap-1 text-[11px]">
                          <input
                            type="checkbox"
                            checked={dev.enabledSensors.includes(s)}
                            onChange={() => toggleEspSensor(idx, s)}
                          />
                          <span className="font-mono-tech">{s}</span>
                        </label>
                      ))}
                    </div>

                    {validationErrors[`esp32-${idx}`] && (
                      <p className="mt-2 text-[11px] font-semibold text-rose-600">
                        {validationErrors[`esp32-${idx}`]}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* 10. DATA & INTEGRATION SETTINGS */}
          {activeSection === 'integrations' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Gateway Database Status
                  </p>
                  <p className="mt-1 text-slate-500">
                    Engine: {draft.integrations.databaseEngine}
                  </p>
                  <div className="mt-2">
                    <Badge
                      tone={
                        draft.integrations.databaseStatus === 'Not connected'
                          ? 'neutral'
                          : 'healthy'
                      }
                      dot={draft.integrations.databaseStatus !== 'Not connected'}
                    >
                      {draft.integrations.databaseStatus}
                    </Badge>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Optional Supabase Cloud Sync
                    </p>
                    <input
                      type="checkbox"
                      checked={draft.integrations.supabaseEnabled}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          integrations: {
                            ...p.integrations,
                            supabaseEnabled: e.target.checked,
                          },
                        }))
                      }
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Disabled by default. Client uses publishable key from .env.local only (never service-role keys).
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">REST API Base Endpoint</span>
                  <span className="font-mono-tech font-semibold">
                    {draft.integrations.restEndpointInfo}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">WebSocket Telemetry Endpoint</span>
                  <span className="font-mono-tech font-semibold">
                    {draft.integrations.wsEndpointInfo}
                  </span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
