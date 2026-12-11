import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Download,
  LogOut,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { clearTokens } from '../services/apiClient';
import { AccentPreset, AppSection, ThemeMode } from '../types/execution';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  ModalSheet,
  SectionHeader,
  SegmentedTabs,
  ToggleSwitch,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { SelectField } from '../components/ui/Pickers';

type SettingsTab =
  | 'profile'
  | 'appearance'
  | 'dashboard'
  | 'notifications'
  | 'data'
  | 'security'
  | 'general';

const ACCENT_OPTIONS: { id: AccentPreset; label: string; swatch: string }[] = [
  { id: 'forest', label: 'Soft Forest', swatch: '#346657' },
  { id: 'pine', label: 'Sage Pine', swatch: '#3B6E5C' },
  { id: 'moss', label: 'Calm Moss', swatch: '#4A6A4B' },
  { id: 'slate', label: 'Mineral Slate', swatch: '#3F5A64' },
];

export const SettingsScreen: React.FC = () => {
  const {
    data,
    dataMode,
    setActiveSection,
    updateData,
    toggleWidgetVisibility,
    moveWidget,
    clearWorkspaceData,
    showToast,
  } = useExecution();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [downloadingSource, setDownloadingSource] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const downloadSourceFolder = async () => {
    setDownloadingSource(true);
    try {
      const res = await fetch('/api/export-source');
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'execution-app-source.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Downloaded execution-app-source.zip (30 files)');
    } catch {
      showToast('Could not download source archive');
    } finally {
      setDownloadingSource(false);
    }
  };

  const exportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'execution-workspace-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Workspace JSON exported');
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Settings"
        subtitle="Personalize profile, theme, accent color, dashboard widgets, privacy, and workspace data."
        action={
          <Button
            variant="secondary"
            size="sm"
            disabled={downloadingSource}
            onClick={downloadSourceFolder}
          >
            <Download className="w-4 h-4" />
            {downloadingSource ? 'Packaging...' : 'Download Code (.zip)'}
          </Button>
        }
      />

      <SegmentedTabs<SettingsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'profile', label: 'Profile' },
          { value: 'appearance', label: 'Appearance' },
          { value: 'dashboard', label: 'Dashboard' },
          { value: 'notifications', label: 'Notifications' },
          { value: 'data', label: 'Data' },
          { value: 'security', label: 'Security' },
          { value: 'general', label: 'General' },
        ]}
      />

      {tab === 'profile' && (
        <Card padding="lg" className="max-w-2xl space-y-4">
          <h2 className="font-heading text-base font-semibold">Profile Information</h2>
          <div className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="prof-name">
                Display name (used in Dashboard greeting)
              </label>
              <input
                id="prof-name"
                value={data.settings.profile.name}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      profile: { ...prev.settings.profile, name: e.target.value },
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="prof-role">
                Role or focus
              </label>
              <input
                id="prof-role"
                value={data.settings.profile.role}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      profile: { ...prev.settings.profile, role: e.target.value },
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="prof-motto">
                Personal motto
              </label>
              <input
                id="prof-motto"
                value={data.settings.profile.focusMotto}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      profile: { ...prev.settings.profile, focusMotto: e.target.value },
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="prof-tz">
                Timezone
              </label>
              <input
                id="prof-tz"
                value={data.settings.profile.timezone}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      profile: { ...prev.settings.profile, timezone: e.target.value },
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>
        </Card>
      )}

      {tab === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">Theme Selection</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Soft warm white for daylight clarity or deep forest dark mode at night.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    updateData((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        appearance: { ...prev.settings.appearance, theme: mode },
                      },
                    }));
                    showToast(`Theme set to ${mode}`);
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-medium capitalize border cursor-pointer transition-colors ${
                    data.settings.appearance.theme === mode
                      ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] border-[var(--ex-primary)]'
                      : 'bg-[var(--ex-surface)] border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--ex-border)]">
              <ToggleSwitch
                label="Compact vertical density"
                description="Reduce vertical spacing between cards for dense information views."
                checked={data.settings.appearance.compactDensity}
                onChange={(checked) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      appearance: { ...prev.settings.appearance, compactDensity: checked },
                    },
                  }))
                }
              />
            </div>
          </Card>

          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">Accent Color</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Deep forest green is the official default; pick another calm natural tone if preferred.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {ACCENT_OPTIONS.map((opt) => {
                const selected = data.settings.appearance.accent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateData((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          appearance: { ...prev.settings.appearance, accent: opt.id },
                        },
                      }));
                      showToast(`Accent changed to ${opt.label}`);
                    }}
                    className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'border-[var(--ex-primary)] bg-[var(--ex-primary-soft)]'
                        : 'border-[var(--ex-border)] bg-[var(--ex-surface)] hover:bg-[var(--ex-surface-subtle)]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="text-sm font-medium text-[var(--ex-ink)]">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === 'dashboard' && (
        <Card padding="md" className="max-w-2xl space-y-3">
          <div>
            <h2 className="font-heading text-base font-semibold">Dashboard Customization</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
              Changes apply immediately to your Home dashboard layout.
            </p>
          </div>
          <div className="divide-y divide-[var(--ex-border)]">
            {data.dashboardWidgets.map((widget, idx) => (
              <div key={widget.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{widget.label}</p>
                  <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                    {widget.description}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(widget.id, 'up')}
                    aria-label={`Move ${widget.label} up`}
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--ex-border)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === data.dashboardWidgets.length - 1}
                    onClick={() => moveWidget(widget.id, 'down')}
                    aria-label={`Move ${widget.label} down`}
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--ex-border)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWidgetVisibility(widget.id)}
                    aria-label={widget.visible ? `Hide ${widget.label}` : `Show ${widget.label}`}
                    className={`min-h-[38px] min-w-[38px] rounded-lg border flex items-center justify-center cursor-pointer ${
                      widget.visible
                        ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                        : 'border-[var(--ex-border)] text-[var(--ex-ink-muted)]'
                    }`}
                  >
                    {widget.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card padding="md" className="max-w-2xl divide-y divide-[var(--ex-border)]">
          <div className="pb-3">
            <h2 className="font-heading text-base font-semibold">Calm Reminder Preferences</h2>
          </div>
          <ToggleSwitch
            label="Task deadline reminders"
            description="Notify ahead of scheduled task times."
            checked={data.settings.notifications.taskReminders}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  notifications: { ...prev.settings.notifications, taskReminders: checked },
                },
              }))
            }
          />
          <ToggleSwitch
            label="Daily running target check-in"
            description="Gentle reminder if running rounds are incomplete by evening."
            checked={data.settings.notifications.runningTargetAlert}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  notifications: { ...prev.settings.notifications, runningTargetAlert: checked },
                },
              }))
            }
          />
          <ToggleSwitch
            label="Scheduled coding block alerts"
            description="Prompt before fixed weekly coding sessions begin."
            checked={data.settings.notifications.codingSessionAlert}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  notifications: { ...prev.settings.notifications, codingSessionAlert: checked },
                },
              }))
            }
          />
          <ToggleSwitch
            label="Trading journal review prompt"
            description="Post-session prompt to verify rules followed and record notes."
            checked={data.settings.notifications.tradingReviewAlert}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  notifications: { ...prev.settings.notifications, tradingReviewAlert: checked },
                },
              }))
            }
          />
          <ToggleSwitch
            label="Evening daily journal prompt"
            description="Quiet prompt to record daily reflection in Notepad."
            checked={data.settings.notifications.dailyJournalPrompt}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  notifications: { ...prev.settings.notifications, dailyJournalPrompt: checked },
                },
              }))
            }
          />
          <div className="pt-4">
            <label className={labelClass} htmlFor="quiet-hrs">
              Quiet hours window
            </label>
            <input
              id="quiet-hrs"
              value={data.settings.notifications.quietHours}
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    notifications: { ...prev.settings.notifications, quietHours: e.target.value },
                  },
                }))
              }
              className={inputClass}
            />
          </div>
        </Card>
      )}

      {tab === 'data' && (
        <div className="max-w-2xl space-y-4">
          <Card tone="sage" padding="md" className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--ex-ink-secondary)]">Active Data Source</p>
            <h2 className="font-heading text-lg font-semibold">
              {dataMode === 'sample'
                ? 'Sample Preview Dataset (Separated from Blank Workspace)'
                : 'Clean Personal Workspace'}
            </h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] leading-relaxed">
              Sample preview data is stored separately in code from your local state. Export your
              records as JSON, restore sample preview data, or clear everything to start blank.
            </p>
          </Card>

          <Card padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div>
                <p className="text-sm font-medium">Download complete source code folder (.zip)</p>
                <p className="text-xs text-[var(--ex-ink-secondary)]">
                  Packages the full organized execution-app/ folder (React, Tailwind, server, and configs).
                </p>
              </div>
              <Button
                size="sm"
                disabled={downloadingSource}
                onClick={downloadSourceFolder}
              >
                <Download className="w-4 h-4" />
                {downloadingSource ? 'Packaging...' : 'Download Source (.zip)'}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-[var(--ex-border)]">
              <div>
                <p className="text-sm font-medium">Export workspace backup (JSON)</p>
                <p className="text-xs text-[var(--ex-ink-secondary)]">
                  Download a complete local snapshot of all ten sections.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={exportJsonBackup}>
                <Download className="w-4 h-4" /> Export JSON
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-[var(--ex-border)]">
              <div>
                <p className="text-sm font-medium">Open Recycle Bin ({data.recycleBin.length})</p>
                <p className="text-xs text-[var(--ex-ink-secondary)]">
                  Inspect and restore deleted tasks, goals, workouts, trades, events, or notes.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setActiveSection(AppSection.Bin)}>
                <Trash2 className="w-4 h-4" /> Open Bin
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--ex-border)]">
              <div>
                <p className="text-sm font-medium text-[var(--ex-negative)]">
                  Clear workspace (start blank)
                </p>
                <p className="text-xs text-[var(--ex-ink-secondary)]">
                  Remove preview records and begin with a clean personal workspace.
                </p>
              </div>
              <Button variant="danger" size="sm" onClick={() => setConfirmClearOpen(true)}>
                <Trash2 className="w-4 h-4" /> Clear workspace
              </Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'security' && (
        <Card padding="md" className="max-w-2xl divide-y divide-[var(--ex-border)]">
          <div className="pb-3">
            <h2 className="font-heading text-base font-semibold">Privacy & Security Controls</h2>
          </div>
          <ToggleSwitch
            label="Blur trading statistics in public spaces"
            description="Applies a subtle privacy blur to win rate and rule-following percentages."
            checked={data.settings.security.blurTradingNumbers}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  security: { ...prev.settings.security, blurTradingNumbers: checked },
                },
              }))
            }
          />
          <ToggleSwitch
            label="Enable local PIN lock preference"
            description="UI prototype toggle representing device-level PIN protection."
            checked={data.settings.security.pinLockEnabled}
            onChange={(checked) =>
              updateData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  security: { ...prev.settings.security, pinLockEnabled: checked },
                },
              }))
            }
          />
          <div className="pt-4">
            <label className={labelClass} htmlFor="sec-timeout">
              Auto-lock timeout (minutes)
            </label>
            <SelectField
              id="sec-timeout"
              value={String(data.settings.security.sessionTimeoutMins)}
              onChange={(val) =>
                updateData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    security: {
                      ...prev.settings.security,
                      sessionTimeoutMins: Number(val),
                    },
                  },
                }))
              }
              options={[
                { value: '5', label: '5 minutes' },
                { value: '15', label: '15 minutes' },
                { value: '30', label: '30 minutes' },
                { value: '60', label: '60 minutes' },
              ]}
            />
          </div>
        </Card>
      )}

      {tab === 'general' && (
        <Card padding="md" className="max-w-2xl space-y-4">
          <h2 className="font-heading text-base font-semibold">General Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass} htmlFor="gen-week">
                Start of week
              </label>
              <SelectField
                id="gen-week"
                value={data.settings.general.startOfWeek}
                onChange={(val) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      general: {
                        ...prev.settings.general,
                        startOfWeek: val as 'Monday' | 'Sunday',
                      },
                    },
                  }))
                }
                options={[
                  { value: 'Monday', label: 'Monday' },
                  { value: 'Sunday', label: 'Sunday' },
                ]}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="gen-unit">
                Weight unit (Gym & Analytics)
              </label>
              <SelectField
                id="gen-unit"
                value={data.settings.general.weightUnit}
                onChange={(val) =>
                  updateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      general: {
                        ...prev.settings.general,
                        weightUnit: val as 'kg' | 'lb',
                      },
                    },
                  }))
                }
                options={[
                  { value: 'kg', label: 'Kilograms (kg)' },
                  { value: 'lb', label: 'Pounds (lb)' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="gen-landing">
              Default landing section
            </label>
            <SelectField
              id="gen-landing"
              value={data.settings.general.defaultLanding}
              onChange={(val) =>
                updateData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    general: {
                      ...prev.settings.general,
                      defaultLanding: val as AppSection,
                    },
                  },
                }))
              }
              options={[
                { value: AppSection.Dashboard, label: 'Dashboard' },
                { value: AppSection.Tasks, label: 'Tasks' },
                { value: AppSection.Goals, label: 'Goals' },
                { value: AppSection.Calendar, label: 'Calendar' },
              ]}
            />
          </div>
        </Card>
      )}

      <ModalSheet
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear Workspace Data?"
        subtitle="This replaces current preview entries with an empty personal workspace. You can restore sample data anytime."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setConfirmClearOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              clearWorkspaceData();
              setConfirmClearOpen(false);
            }}
          >
            Yes, start blank
          </Button>
        </div>
      </ModalSheet>

      {/* Account & Session */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">Account Session</h2>
          <p className="text-xs text-[var(--ex-ink-muted)] mt-0.5">
            Sign out of this device. Your saved workspace remains in Supabase.
          </p>
        </div>
        <Button variant="danger" onClick={() => setLogoutConfirmOpen(true)}>
          <LogOut className="w-4 h-4" /> Log out
        </Button>
      </Card>

      <ModalSheet
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Log out of EXECUTION.OS?"
        subtitle="This clears your local session tokens and returns to the sign-in screen without deleting any saved data."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="secondary"
            disabled={loggingOut}
            onClick={() => setLogoutConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              try {
                await clearTokens();
                clearWorkspaceData();
                setLogoutConfirmOpen(false);
                showToast('Logged out');
                window.dispatchEvent(new Event('exec-logout'));
              } catch {
                showToast('Failed to log out. Please try again.');
              } finally {
                setLoggingOut(false);
              }
            }}
          >
            {loggingOut ? 'Logging out...' : 'Yes, log out'}
          </Button>
        </div>
      </ModalSheet>
    </div>
  );
};
