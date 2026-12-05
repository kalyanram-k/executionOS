import React from 'react';
import {
  Home,
  CheckSquare,
  Target,
  Calendar,
  LayoutGrid,
  Dumbbell,
  Code2,
  TrendingUp,
  NotebookPen,
  BarChart3,
  Trash2,
  Settings,
  ArrowLeft,
} from 'lucide-react';
import { AppSection } from '../../types/execution';
import { useExecution } from '../../context/ExecutionContext';

const MORE_SUBSECTIONS: AppSection[] = [
  AppSection.Gym,
  AppSection.Coding,
  AppSection.Trading,
  AppSection.Notepad,
  AppSection.Analytics,
  AppSection.Bin,
  AppSection.Settings,
];

const SIDEBAR_GROUPS: {
  heading: string;
  items: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    heading: 'Core',
    items: [
      { id: AppSection.Dashboard, label: 'Dashboard', icon: Home },
      { id: AppSection.Tasks, label: 'Tasks', icon: CheckSquare },
      { id: AppSection.Goals, label: 'Goals', icon: Target },
      { id: AppSection.Calendar, label: 'Calendar', icon: Calendar },
    ],
  },
  {
    heading: 'Disciplines',
    items: [
      { id: AppSection.Gym, label: 'Gym', icon: Dumbbell },
      { id: AppSection.Coding, label: 'Coding', icon: Code2 },
      { id: AppSection.Trading, label: 'Trading', icon: TrendingUp },
      { id: AppSection.Notepad, label: 'Notepad', icon: NotebookPen },
    ],
  },
  {
    heading: 'Insights & System',
    items: [
      { id: AppSection.Analytics, label: 'Analytics', icon: BarChart3 },
      { id: AppSection.Bin, label: 'Recycle Bin', icon: Trash2 },
      { id: AppSection.Settings, label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_BOTTOM_TABS: {
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: AppSection.Dashboard, label: 'Home', icon: Home },
  { id: AppSection.Tasks, label: 'Tasks', icon: CheckSquare },
  { id: AppSection.Goals, label: 'Goals', icon: Target },
  { id: AppSection.Calendar, label: 'Calendar', icon: Calendar },
  { id: AppSection.More, label: 'More', icon: LayoutGrid },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeSection, setActiveSection, data, dataMode, toast } = useExecution();

  const isMoreChild = MORE_SUBSECTIONS.includes(activeSection);
  const initials = data.settings.profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'EX';

  return (
    <div className="min-h-screen bg-[var(--ex-canvas)] text-[var(--ex-ink)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--ex-surface)] border-r border-[var(--ex-border)] z-30 no-print">
        <div className="px-6 py-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveSection(AppSection.Dashboard)}
            className="font-heading text-lg font-bold tracking-[0.12em] text-[var(--ex-primary)] cursor-pointer text-left"
          >
            EXECUTION
          </button>
        </div>

        <nav className="flex-1 px-3.5 pb-6 space-y-6 overflow-y-auto" aria-label="Main navigation">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="px-3 mb-2 text-xs font-medium text-[var(--ex-ink-muted)]">
                {group.heading}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                          : 'text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] hover:text-[var(--ex-ink)]'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.id === AppSection.Bin && data.recycleBin.length > 0 && (
                        <span
                          className={`text-xs tabular-nums ${
                            active ? 'text-white/80' : 'text-[var(--ex-ink-muted)]'
                          }`}
                        >
                          {data.recycleBin.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[var(--ex-border)]">
          <button
            type="button"
            onClick={() => setActiveSection(AppSection.Settings)}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--ex-surface-subtle)] transition-colors cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded-full bg-[var(--ex-sage)] text-[var(--ex-primary)] font-heading text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--ex-ink)] truncate">
                {data.settings.profile.name}
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)] truncate">
                {dataMode === 'sample' ? 'Sample preview data' : 'Personal workspace'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact In-Flow Mobile Top Bar (non-sticky so mobile fixed chrome stays <= 8% of viewport) */}
        <header className="lg:hidden px-4 pt-4 pb-2 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2 min-w-0">
            {isMoreChild ? (
              <button
                type="button"
                onClick={() => setActiveSection(AppSection.More)}
                aria-label="Back to More menu"
                className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setActiveSection(AppSection.Dashboard)}
              className="font-heading text-base font-bold tracking-[0.12em] text-[var(--ex-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              EXECUTION
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection(AppSection.Settings)}
            aria-label="Open Settings"
            className="w-10 h-10 rounded-full bg-[var(--ex-sage)] border border-[var(--ex-border)] text-[var(--ex-primary)] font-heading text-xs font-semibold flex items-center justify-center shrink-0 cursor-pointer"
          >
            {initials}
          </button>
        </header>

        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 lg:pt-8 pb-28 lg:pb-12 ${
            data.settings.appearance.compactDensity ? 'space-y-4' : 'space-y-6'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--ex-surface)]/95 backdrop-blur-md border-t border-[var(--ex-border)] pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.id === AppSection.More
                ? activeSection === AppSection.More || isMoreChild
                : activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'text-[var(--ex-primary)]'
                    : 'text-[var(--ex-ink-muted)] hover:text-[var(--ex-ink)]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                    active ? 'bg-[var(--ex-primary-soft)]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[20px] h-[20px]" />
                </span>
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 px-4 py-2.5 rounded-xl bg-[var(--ex-primary)] text-[var(--ex-primary-ink)] text-sm font-medium shadow-lg no-print"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};
