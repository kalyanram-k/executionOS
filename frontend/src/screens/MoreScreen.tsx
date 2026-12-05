import React from 'react';
import {
  Dumbbell,
  Code2,
  TrendingUp,
  NotebookPen,
  BarChart3,
  Trash2,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { AppSection } from '../types/execution';
import { useExecution } from '../context/ExecutionContext';
import { Card, CardTone, SectionHeader } from '../components/ui/Primitives';

export const MoreScreen: React.FC = () => {
  const { data, setActiveSection } = useExecution();

  const todayRunning = data.gym.runningHistory[data.gym.runningHistory.length - 1];
  const activePair = data.trading.pairs.find((p) => p.active)?.symbol || 'None';
  const activeNotesCount = data.notepad.notes.filter((n) => !n.archived && !n.trashed).length;
  const weeklyCodingHrs = data.coding.dailyHours.reduce((acc, d) => acc + d.hours, 0).toFixed(1);

  const items: {
    section: AppSection;
    title: string;
    subtitle: string;
    meta: string;
    tone: CardTone;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      section: AppSection.Gym,
      title: 'Gym',
      subtitle: 'Running rounds, workouts, weight and manual nutrition',
      meta: `${todayRunning ? todayRunning.completedRounds : 0}/${data.gym.runningTargetRounds} rounds today`,
      tone: 'sage',
      icon: Dumbbell,
    },
    {
      section: AppSection.Coding,
      title: 'Coding',
      subtitle: 'Goals, learning topics, practice logs, projects and notes',
      meta: `${weeklyCodingHrs} hrs this week · ${data.coding.projects.length} projects`,
      tone: 'pale',
      icon: Code2,
    },
    {
      section: AppSection.Trading,
      title: 'Trading',
      subtitle: 'Single active pair, single strategy, journal and discipline',
      meta: `${activePair} active · ${data.trading.settings.defaultRR} default RR`,
      tone: 'lavender',
      icon: TrendingUp,
    },
    {
      section: AppSection.Notepad,
      title: 'Notepad',
      subtitle: 'Quick notes, folders, checklists, snippets and daily journal',
      meta: `${activeNotesCount} active notes`,
      tone: 'sand',
      icon: NotebookPen,
    },
    {
      section: AppSection.Analytics,
      title: 'Analytics',
      subtitle: 'Cross-domain activity reports and CSV/PDF export',
      meta: 'Daily · Weekly · Monthly · Yearly',
      tone: 'default',
      icon: BarChart3,
    },
    {
      section: AppSection.Bin,
      title: 'Recycle Bin',
      subtitle: 'Recover deleted tasks, goals, workouts, trades, events and notes',
      meta: `${data.recycleBin.length} ${data.recycleBin.length === 1 ? 'item' : 'items'} recoverable`,
      tone: 'sand',
      icon: Trash2,
    },
    {
      section: AppSection.Settings,
      title: 'Settings',
      subtitle: 'Profile, theme, accent color, widgets and data controls',
      meta: `${data.settings.appearance.theme} theme`,
      tone: 'default',
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-5">
      <SectionHeader
        title="More"
        subtitle="Disciplines, personal workspace tools, analytics, and system preferences."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.section}
              tone={item.tone}
              padding="md"
              onClick={() => setActiveSection(item.section)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveSection(item.section);
                }
              }}
              className="flex items-center justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--ex-primary)]"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[var(--ex-surface)]/80 border border-[var(--ex-border)] flex items-center justify-center shrink-0 text-[var(--ex-primary)]">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 leading-relaxed">
                    {item.subtitle}
                  </p>
                  <p className="text-xs font-medium text-[var(--ex-ink-muted)] mt-2 tabular-nums">
                    {item.meta}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[var(--ex-ink-muted)] shrink-0" />
            </Card>
          );
        })}
      </div>
    </div>
  );
};
