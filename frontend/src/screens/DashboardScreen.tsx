import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Check,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  ChevronRight,
  Pencil,
  Dumbbell,
  Code2,
  TrendingUp,
} from 'lucide-react';
import { AppSection, DashboardWidgetId } from '../types/execution';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  ModalSheet,
  ProgressBar,
  inputClass,
} from '../components/ui/Primitives';
import { SimpleBarChart } from '../components/ui/Charts';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedToday(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function shortDayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  return d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
}

export const DashboardScreen: React.FC = () => {
  const {
    data,
    updateData,
    setActiveSection,
    toggleWidgetVisibility,
    moveWidget,
    showToast,
  } = useExecution();

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [editingFocus, setEditingFocus] = useState(false);
  const [focusDraft, setFocusDraft] = useState(data.dailyFocus);

  const todayRunning = data.gym.runningHistory[data.gym.runningHistory.length - 1] || {
    completedRounds: 0,
    targetRounds: data.gym.runningTargetRounds,
  };

  const weeklyCodingHours = useMemo(
    () => data.coding.dailyHours.reduce((sum, item) => sum + item.hours, 0),
    [data.coding.dailyHours]
  );

  const todayCodingHours =
    data.coding.dailyHours[data.coding.dailyHours.length - 1]?.hours ?? 0;

  const workoutsThisWeek = data.gym.workoutLogs.length;

  const activePair = data.trading.pairs.find((p) => p.active);
  const activeStrategy = data.trading.strategies.find((s) => s.active);

  const tradingStats = useMemo(() => {
    const total = data.trading.journal.length;
    const wins = data.trading.journal.filter((t) => t.result === 'Win').length;
    const losses = data.trading.journal.filter((t) => t.result === 'Loss').length;
    const riskFree = data.trading.journal.filter((t) => t.result === 'Risk-free').length;
    const rulesFollowed = data.trading.journal.filter((t) => t.rulesFollowed).length;
    return {
      total,
      wins,
      losses,
      riskFree,
      winRate: total ? Math.round((wins / total) * 100) : 0,
      ruleRate: total ? Math.round((rulesFollowed / total) * 100) : 0,
    };
  }, [data.trading.journal]);

  const pendingTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.status !== 'Done')
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5),
    [data.tasks]
  );

  const activeProjects = useMemo(
    () => data.coding.projects.filter((p) => p.status === 'Active'),
    [data.coding.projects]
  );

  const togglePriority = (id: string) => {
    updateData((prev) => ({
      ...prev,
      topPriorities: prev.topPriorities.map((p) =>
        p.id === id ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const saveDailyFocus = () => {
    if (!focusDraft.trim()) return;
    updateData((prev) => ({ ...prev, dailyFocus: focusDraft.trim() }));
    setEditingFocus(false);
    showToast('Daily focus updated');
  };

  const toggleTaskDone = (id: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status: t.status === 'Done' ? 'To Do' : 'Done' } : t
      ),
    }));
  };

  const renderWidget = (id: DashboardWidgetId) => {
    switch (id) {
      case 'dailyFocus':
        return (
          <Card key={id} tone="focus" padding="lg" className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white/70">Daily Focus</p>
                {editingFocus ? (
                  <div className="mt-2 space-y-2.5">
                    <textarea
                      rows={2}
                      value={focusDraft}
                      onChange={(e) => setFocusDraft(e.target.value)}
                      className="w-full rounded-xl bg-white/10 border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white"
                    />
                    <div className="flex items-center gap-2">
                      <Button variant="onFocus" size="sm" onClick={saveDailyFocus}>
                        Save focus
                      </Button>
                      <Button
                        variant="onFocus"
                        size="sm"
                        onClick={() => {
                          setFocusDraft(data.dailyFocus);
                          setEditingFocus(false);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1.5 font-heading text-lg sm:text-xl font-semibold text-white leading-snug">
                    {data.dailyFocus}
                  </p>
                )}
              </div>
              {!editingFocus && (
                <button
                  type="button"
                  onClick={() => {
                    setFocusDraft(data.dailyFocus);
                    setEditingFocus(true);
                  }}
                  aria-label="Edit daily focus"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 shrink-0 cursor-pointer transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-white/15">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-white/75">Today’s Top Three Priorities</p>
                <span className="text-xs tabular-nums text-white/75">
                  {data.topPriorities.filter((p) => p.completed).length}/{data.topPriorities.length} done
                </span>
              </div>
              <div className="space-y-2">
                {data.topPriorities.map((priority, index) => (
                  <button
                    key={priority.id}
                    type="button"
                    onClick={() => togglePriority(priority.id)}
                    className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 transition-colors text-left cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        priority.completed
                          ? 'bg-white text-[var(--ex-primary)] border-white'
                          : 'border-white/40 bg-transparent'
                      }`}
                    >
                      {priority.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <span
                      className={`text-sm flex-1 ${
                        priority.completed ? 'line-through text-white/55' : 'text-white'
                      }`}
                    >
                      {index + 1}. {priority.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        );

      case 'activityOverview':
        return (
          <div key={id} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card
              tone="sage"
              padding="md"
              onClick={() => setActiveSection(AppSection.Gym)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveSection(AppSection.Gym)}
              className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ex-ink-secondary)]">Gym</span>
                <Dumbbell className="w-4 h-4 text-[var(--ex-primary)]" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold tabular-nums text-[var(--ex-ink)]">
                  {todayRunning.completedRounds} / {data.gym.runningTargetRounds}
                </p>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  Running rounds today · {workoutsThisWeek} workouts this week
                </p>
              </div>
              <ProgressBar value={todayRunning.completedRounds} max={data.gym.runningTargetRounds} />
            </Card>

            <Card
              tone="pale"
              padding="md"
              onClick={() => setActiveSection(AppSection.Coding)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveSection(AppSection.Coding)}
              className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ex-ink-secondary)]">Coding</span>
                <Code2 className="w-4 h-4 text-[var(--ex-primary)]" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold tabular-nums text-[var(--ex-ink)]">
                  {weeklyCodingHours.toFixed(1)} hrs
                </p>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  This week · {todayCodingHours.toFixed(1)} hrs today · {data.coding.practiceRecords.length} practice logs
                </p>
              </div>
              <ProgressBar value={weeklyCodingHours} max={18} />
            </Card>

            <Card
              tone="lavender"
              padding="md"
              onClick={() => setActiveSection(AppSection.Trading)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveSection(AppSection.Trading)}
              className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ex-ink-secondary)]">Trading</span>
                <TrendingUp className="w-4 h-4 text-[var(--ex-primary)]" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold tabular-nums text-[var(--ex-ink)]">
                  {activePair ? activePair.symbol : 'No active pair'}
                </p>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  Rule adherence {tradingStats.ruleRate}% · Win rate {tradingStats.winRate}%
                </p>
              </div>
              <ProgressBar value={tradingStats.ruleRate} max={100} />
            </Card>
          </div>
        );

      case 'pendingTasks':
        return (
          <Card key={id} tone="default" padding="md">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                  Pending Tasks & Deadlines
                </h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  {pendingTasks.length} open items ordered by due date
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(AppSection.Tasks)}>
                All tasks <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {pendingTasks.length === 0 ? (
              <p className="text-sm text-[var(--ex-ink-secondary)] py-4">
                All tasks are complete. Add a new task whenever you are ready.
              </p>
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {pendingTasks.map((task) => (
                  <div key={task.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskDone(task.id)}
                      aria-label={`Mark ${task.title} done`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[var(--ex-surface-subtle)] cursor-pointer shrink-0"
                    >
                      <span className="w-5 h-5 rounded-md border border-[var(--ex-border-strong)] flex items-center justify-center" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--ex-ink)] truncate">{task.title}</p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {task.category} · {task.priority} priority · Due {task.deadline}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );

      case 'dailyActivityChart':
        return (
          <Card key={id} tone="default" padding="md">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                  Daily Coding Hours
                </h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                  {weeklyCodingHours.toFixed(1)} hours logged across the past 7 days
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(AppSection.Coding)}>
                Coding <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <SimpleBarChart
              data={data.coding.dailyHours.map((d) => ({
                label: shortDayLabel(d.date),
                value: d.hours,
              }))}
              accentColor="var(--chart-mint)"
              unit="h"
            />
          </Card>
        );

      case 'weeklyConsistency':
        return (
          <Card key={id} tone="sage" padding="md">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                  Weekly Running Consistency & Workout Frequency
                </h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                  Target {data.gym.runningTargetRounds} rounds/day · {workoutsThisWeek} strength sessions logged
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(AppSection.Gym)}>
                Gym <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <SimpleBarChart
              data={data.gym.runningHistory.map((r) => ({
                label: shortDayLabel(r.date),
                value: r.completedRounds,
                target: r.targetRounds,
              }))}
              accentColor="var(--chart-sage)"
              unit=""
            />
          </Card>
        );

      case 'activeProjects':
        return (
          <Card key={id} tone="pale" padding="md">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                  Active Projects
                </h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  Milestone progress across ongoing builds
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(AppSection.Coding)}>
                View all <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            {activeProjects.length === 0 ? (
              <p className="text-sm text-[var(--ex-ink-secondary)]">No active projects right now.</p>
            ) : (
              <div className="space-y-4">
                {activeProjects.map((project) => {
                  const doneCount = project.milestones.filter((m) => m.completed).length;
                  const pct = project.milestones.length
                    ? Math.round((doneCount / project.milestones.length) * 100)
                    : 0;
                  return (
                    <div key={project.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-[var(--ex-ink)] truncate">
                          {project.name}
                        </p>
                        <span className="text-xs font-medium tabular-nums text-[var(--ex-ink-secondary)] shrink-0">
                          {doneCount}/{project.milestones.length} milestones · {pct}%
                        </span>
                      </div>
                      <p className="text-xs text-[var(--ex-ink-secondary)]">
                        {project.stack} · Target {project.targetDate}
                      </p>
                      <ProgressBar value={pct} max={100} />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        );

      case 'tradingStats':
        return (
          <Card key={id} tone="lavender" padding="md">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                  Trading Statistics
                </h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                  {activeStrategy ? activeStrategy.name : 'No active strategy'} · Default RR {data.trading.settings.defaultRR}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(AppSection.Trading)}>
                Journal <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <p className="text-xs text-[var(--ex-ink-secondary)]">Rule-Following Rate</p>
                <p
                  className={`font-heading text-2xl font-semibold tabular-nums mt-1 text-[var(--ex-ink)] ${
                    data.settings.security.blurTradingNumbers ? 'blur-sm select-none' : ''
                  }`}
                >
                  {tradingStats.ruleRate}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ex-ink-secondary)]">Win Rate</p>
                <p
                  className={`font-heading text-2xl font-semibold tabular-nums mt-1 text-[var(--ex-ink)] ${
                    data.settings.security.blurTradingNumbers ? 'blur-sm select-none' : ''
                  }`}
                >
                  {tradingStats.winRate}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ex-ink-secondary)]">Logged Trades</p>
                <p className="font-heading text-2xl font-semibold tabular-nums mt-1 text-[var(--ex-ink)]">
                  {tradingStats.total}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ex-ink-secondary)]">Outcomes</p>
                <p className="text-sm font-medium tabular-nums mt-2 text-[var(--ex-ink)]">
                  {tradingStats.wins}W · {tradingStats.losses}L · {tradingStats.riskFree}RF
                </p>
              </div>
            </div>
          </Card>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--ex-ink-muted)]">{getFormattedToday()}</p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ex-ink)] mt-1">
            {getGreeting()}, {data.settings.profile.name}
          </h1>
          <p className="text-sm text-[var(--ex-ink-secondary)] mt-1">
            {data.settings.profile.focusMotto}
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => setCustomizeOpen(true)}>
          <SlidersHorizontal className="w-4 h-4" />
          Customize widgets
        </Button>
      </div>

      {/* Render visible widgets in the user's custom order */}
      <div className="space-y-5">
        {data.dashboardWidgets
          .filter((w) => w.visible)
          .map((widget) => renderWidget(widget.id))}
      </div>

      {/* Dashboard Widget Customization Sheet */}
      <ModalSheet
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard"
        subtitle="Show, hide, or rearrange widgets in the exact order that fits your day."
      >
        <div className="divide-y divide-[var(--ex-border)]">
          {data.dashboardWidgets.map((widget, idx) => (
            <div key={widget.id} className="py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--ex-ink)]">{widget.label}</p>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">{widget.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveWidget(widget.id, 'up')}
                  aria-label={`Move ${widget.label} up`}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--ex-border)] flex items-center justify-center text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] disabled:opacity-35 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === data.dashboardWidgets.length - 1}
                  onClick={() => moveWidget(widget.id, 'down')}
                  aria-label={`Move ${widget.label} down`}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--ex-border)] flex items-center justify-center text-[var(--ex-ink-secondary)] hover:bg-[var(--ex-surface-subtle)] disabled:opacity-35 cursor-pointer"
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
                      : 'border-[var(--ex-border)] text-[var(--ex-ink-muted)] hover:bg-[var(--ex-surface-subtle)]'
                  }`}
                >
                  {widget.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => setCustomizeOpen(false)}>Done</Button>
        </div>
      </ModalSheet>
    </div>
  );
};
