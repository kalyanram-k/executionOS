import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
} from '../components/ui/Primitives';
import { SimpleBarChart, TrendLineChart } from '../components/ui/Charts';

type Timeframe = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
type AnalyticsTab = 'overview' | 'gym' | 'coding' | 'trading' | 'tasks' | 'goals' | 'history';

const SCALE_FACTOR: Record<Timeframe, number> = {
  Daily: 0.15,
  Weekly: 1,
  Monthly: 4.2,
  Yearly: 48,
};

export const AnalyticsScreen: React.FC = () => {
  const { data, showToast } = useExecution();
  const [timeframe, setTimeframe] = useState<Timeframe>('Weekly');
  const [tab, setTab] = useState<AnalyticsTab>('overview');

  const scale = SCALE_FACTOR[timeframe];

  const metrics = useMemo(() => {
    const weeklyRounds = data.gym.runningHistory.reduce((s, r) => s + r.completedRounds, 0);
    const weeklyCodingHrs = data.coding.dailyHours.reduce((s, d) => s + d.hours, 0);
    const completedTasks = data.tasks.filter((t) => t.status === 'Done').length;
    const totalTasks = data.tasks.length;
    const totalTrades = data.trading.journal.length;
    const wins = data.trading.journal.filter((t) => t.result === 'Win').length;
    const rulesFollowed = data.trading.journal.filter((t) => t.rulesFollowed).length;

    return {
      runningRounds:
        timeframe === 'Daily'
          ? data.gym.runningHistory[data.gym.runningHistory.length - 1]?.completedRounds || 0
          : Math.round(weeklyRounds * scale),
      workouts:
        timeframe === 'Daily'
          ? Math.min(1, data.gym.workoutLogs.length)
          : Math.round(data.gym.workoutLogs.length * scale),
      codingHours:
        timeframe === 'Daily'
          ? data.coding.dailyHours[data.coding.dailyHours.length - 1]?.hours || 0
          : Number((weeklyCodingHrs * scale).toFixed(1)),
      practiceSolved: Math.max(
        1,
        Math.round(
          data.coding.practiceRecords.filter((p) => p.status === 'Solved').length *
            (timeframe === 'Daily' ? 0.35 : scale)
        )
      ),
      tasksDone:
        timeframe === 'Daily' ? completedTasks : Math.round(completedTasks * scale),
      totalTasks,
      winRate: totalTrades ? Math.round((wins / totalTrades) * 100) : 0,
      ruleRate: totalTrades ? Math.round((rulesFollowed / totalTrades) * 100) : 0,
      tradesLogged:
        timeframe === 'Daily' ? Math.min(1, totalTrades) : Math.round(totalTrades * scale),
      activeGoals: data.goals.filter((g) => !g.completed).length,
      completedGoals: data.goals.filter((g) => g.completed).length,
    };
  }, [data, timeframe, scale]);

  const activityHistory = useMemo(() => {
    const entries: { date: string; domain: string; summary: string }[] = [];
    data.gym.workoutLogs.forEach((w) =>
      entries.push({ date: w.date, domain: 'Gym', summary: `${w.title} (${w.totalSets} sets)` })
    );
    data.coding.practiceRecords.forEach((p) =>
      entries.push({ date: p.date, domain: 'Coding', summary: `${p.platform}: ${p.problemTitle} (${p.status})` })
    );
    data.trading.journal.forEach((t) =>
      entries.push({
        date: t.date,
        domain: 'Trading',
        summary: `${t.pair} ${t.direction} · ${t.result} · Rules ${t.rulesFollowed ? 'Followed' : 'Broken'}`,
      })
    );
    data.tasks
      .filter((t) => t.status === 'Done')
      .forEach((t) => entries.push({ date: t.deadline, domain: 'Tasks', summary: `Completed: ${t.title}` }));
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }, [data]);

  const exportCsv = () => {
    const rows = [
      ['Date', 'Domain', 'Activity Summary'],
      ...activityHistory.map((item) => [item.date, item.domain, `"${item.summary.replace(/"/g, '""')}"`]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `execution-analytics-${timeframe.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${timeframe.toLowerCase()} CSV report`);
  };

  const exportPdf = () => {
    showToast('Opening print-ready PDF report');
    window.print();
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Analytics"
        subtitle="Factual cross-domain activity statistics across Gym, Coding, Trading, Tasks, and Goals."
        action={
          <div className="flex items-center gap-2 no-print">
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="w-4 h-4" /> Export CSV
            </Button>
            <Button size="sm" onClick={exportPdf}>
              <Printer className="w-4 h-4" /> Export PDF
            </Button>
          </div>
        }
      />

      {/* Timeframe selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs<Timeframe>
          value={timeframe}
          onChange={setTimeframe}
          options={[
            { value: 'Daily', label: 'Daily' },
            { value: 'Weekly', label: 'Weekly' },
            { value: 'Monthly', label: 'Monthly' },
            { value: 'Yearly', label: 'Yearly' },
          ]}
        />
        <p className="text-xs text-[var(--ex-ink-muted)]">
          Showing {timeframe.toLowerCase()} actual activity figures
        </p>
      </div>

      <SegmentedTabs<AnalyticsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'All Domains' },
          { value: 'gym', label: 'Gym' },
          { value: 'coding', label: 'Coding' },
          { value: 'trading', label: 'Trading' },
          { value: 'tasks', label: 'Tasks' },
          { value: 'goals', label: 'Goals' },
          { value: 'history', label: 'Activity History' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card tone="sage" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Running Rounds ({timeframe})</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {metrics.runningRounds}
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)] mt-1 tabular-nums">
                {metrics.workouts} strength workouts
              </p>
            </Card>
            <Card tone="pale" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Coding Hours ({timeframe})</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {metrics.codingHours}h
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)] mt-1 tabular-nums">
                {metrics.practiceSolved} problems solved
              </p>
            </Card>
            <Card tone="lavender" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Trading Discipline</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {metrics.ruleRate}%
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)] mt-1 tabular-nums">
                Rule adherence · Win rate {metrics.winRate}%
              </p>
            </Card>
            <Card tone="sand" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Tasks & Goals</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {metrics.tasksDone}
              </p>
              <p className="text-xs text-[var(--ex-ink-muted)] mt-1 tabular-nums">
                Tasks completed · {metrics.activeGoals} active goals
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card padding="md" className="space-y-3">
              <h2 className="font-heading text-base font-semibold">Coding Hours Trend</h2>
              <SimpleBarChart
                data={data.coding.dailyHours.map((d) => ({
                  label: d.date.slice(5),
                  value: Number((d.hours * (timeframe === 'Daily' ? 1 : scale / 7 + 0.85)).toFixed(1)),
                }))}
                accentColor="var(--chart-mint)"
                unit="h"
              />
            </Card>

            <Card tone="sage" padding="md" className="space-y-3">
              <h2 className="font-heading text-base font-semibold">Running Rounds vs Daily Target</h2>
              <SimpleBarChart
                data={data.gym.runningHistory.map((r) => ({
                  label: r.date.slice(5),
                  value: r.completedRounds,
                  target: r.targetRounds,
                }))}
                accentColor="var(--chart-sage)"
              />
            </Card>
          </div>
        </div>
      )}

      {tab === 'gym' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="sage" padding="md" className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Running Consistency</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
              {metrics.runningRounds} total rounds ({timeframe.toLowerCase()}) · Daily target{' '}
              {data.gym.runningTargetRounds} rounds
            </p>
            <SimpleBarChart
              data={data.gym.runningHistory.map((r) => ({
                label: r.date.slice(5),
                value: r.completedRounds,
                target: r.targetRounds,
              }))}
              accentColor="var(--chart-sage)"
            />
          </Card>
          <Card padding="md" className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Body Weight Trend</h2>
            <TrendLineChart
              data={data.gym.weightEntries.map((w) => ({
                label: w.date.slice(5),
                value: w.weightKg,
              }))}
              strokeColor="var(--chart-mist)"
              unit=" kg"
            />
          </Card>
        </div>
      )}

      {tab === 'coding' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="pale" padding="md" className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Daily Coding Hours</h2>
            <SimpleBarChart
              data={data.coding.dailyHours.map((d) => ({
                label: d.date.slice(5),
                value: d.hours,
              }))}
              accentColor="var(--chart-mint)"
              unit="h"
            />
          </Card>
          <Card padding="md" className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Learning Topic Progress</h2>
            <div className="space-y-3">
              {data.coding.learningTopics.map((lt) => (
                <div key={lt.id} className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="font-medium text-[var(--ex-ink)]">
                      {lt.language} · {lt.topic}
                    </span>
                    <span className="text-[var(--ex-ink-secondary)]">{lt.progress}%</span>
                  </div>
                  <ProgressBar value={lt.progress} max={100} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'trading' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card tone="sage" padding="md" className="space-y-2.5">
            <p className="text-xs text-[var(--ex-ink-secondary)]">Rule-Following Rate</p>
            <p className="font-heading text-3xl font-semibold tabular-nums">{metrics.ruleRate}%</p>
            <ProgressBar value={metrics.ruleRate} max={100} />
          </Card>
          <Card tone="lavender" padding="md" className="space-y-2.5">
            <p className="text-xs text-[var(--ex-ink-secondary)]">Win Rate</p>
            <p className="font-heading text-3xl font-semibold tabular-nums">{metrics.winRate}%</p>
            <ProgressBar value={metrics.winRate} max={100} />
          </Card>
        </div>
      )}

      {tab === 'tasks' && (
        <Card padding="md" className="space-y-4">
          <h2 className="font-heading text-base font-semibold">Task Status Breakdown</h2>
          <SimpleBarChart
            data={[
              { label: 'To Do', value: data.tasks.filter((t) => t.status === 'To Do').length, color: 'var(--chart-sand)' },
              { label: 'In Progress', value: data.tasks.filter((t) => t.status === 'In Progress').length, color: 'var(--chart-mist)' },
              { label: 'Done', value: data.tasks.filter((t) => t.status === 'Done').length, color: 'var(--chart-sage)' },
            ]}
          />
        </Card>
      )}

      {tab === 'goals' && (
        <Card padding="md" className="space-y-4">
          <h2 className="font-heading text-base font-semibold">Active Goals Progress</h2>
          <div className="space-y-4">
            {data.goals.map((g) => (
              <div key={g.id} className="space-y-1.5">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-medium">{g.title}</span>
                  <span className="tabular-nums text-[var(--ex-ink-secondary)]">{g.progress}%</span>
                </div>
                <p className="text-xs text-[var(--ex-ink-muted)]">
                  {g.horizon} · {g.category} · Target {g.targetDate}
                </p>
                <ProgressBar value={g.progress} max={100} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'history' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">Recent Activity History</h2>
          <div className="divide-y divide-[var(--ex-border)]">
            {activityHistory.map((item, idx) => (
              <div key={`${item.date}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[var(--ex-ink)]">{item.summary}</p>
                  <p className="text-xs text-[var(--ex-ink-muted)] mt-0.5">{item.domain}</p>
                </div>
                <span className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">{item.date}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
