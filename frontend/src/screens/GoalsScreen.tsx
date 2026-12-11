import React, { useMemo, useState } from 'react';
import { Plus, Check, ArrowLeft, ChevronRight, Trash2 } from 'lucide-react';
import { GoalHorizon, GoalItem } from '../types/execution';
import { formatOffsetDate } from '../utils/date';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ModalSheet,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { DatePickerField, SelectField } from '../components/ui/Pickers';

type GoalsTab = 'overview' | 'milestones' | 'progress' | 'reviews' | 'completed';

const HORIZONS: GoalHorizon[] = ['Short-term', 'Medium-term', 'Long-term'];

export const GoalsScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<GoalsTab>('overview');
  const [horizonFilter, setHorizonFilter] = useState<'All' | GoalHorizon>('All');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create Goal state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('Short-term');
  const [category, setCategory] = useState('Personal');
  const [targetDate, setTargetDate] = useState(formatOffsetDate(60));
  const [firstMilestone, setFirstMilestone] = useState('');

  // Detail interactive inputs
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [reviewSummary, setReviewSummary] = useState('');
  const [reviewAdjustments, setReviewAdjustments] = useState('');

  const selectedGoal = useMemo(
    () => data.goals.find((g) => g.id === selectedGoalId) || null,
    [data.goals, selectedGoalId]
  );

  const activeGoals = useMemo(
    () =>
      data.goals.filter(
        (g) => !g.completed && (horizonFilter === 'All' || g.horizon === horizonFilter)
      ),
    [data.goals, horizonFilter]
  );

  const completedGoals = useMemo(
    () => data.goals.filter((g) => g.completed),
    [data.goals]
  );

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newGoal: GoalItem = {
      id: `goal-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      horizon,
      category: category.trim() || 'Personal',
      targetDate,
      progress: 0,
      completed: false,
      milestones: firstMilestone.trim()
        ? [
            {
              id: `gm-${Date.now()}`,
              title: firstMilestone.trim(),
              dueDate: targetDate,
              completed: false,
            },
          ]
        : [],
      progressHistory: [
        {
          id: `gp-${Date.now()}`,
          date: formatOffsetDate(0),
          percentage: 0,
          note: 'Goal created',
        },
      ],
      reviews: [],
    };
    updateData((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
    setTitle('');
    setDescription('');
    setFirstMilestone('');
    setCreateOpen(false);
    showToast('Goal created');
  };

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const done = milestones.filter((m) => m.completed).length;
        const nextProgress = milestones.length ? Math.round((done / milestones.length) * 100) : g.progress;
        return {
          ...g,
          milestones,
          progress: nextProgress,
          completed: nextProgress === 100,
          completedDate: nextProgress === 100 ? formatOffsetDate(0) : undefined,
        };
      }),
    }));
  };

  const addMilestoneToGoal = (goalId: string) => {
    if (!newMilestoneTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...g.milestones,
                {
                  id: `gm-${Date.now()}`,
                  title: newMilestoneTitle.trim(),
                  dueDate: g.targetDate,
                  completed: false,
                },
              ],
            }
          : g
      ),
    }));
    setNewMilestoneTitle('');
    showToast('Milestone added');
  };

  const logProgressUpdate = (goalId: string, percentage: number) => {
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              progress: percentage,
              completed: percentage >= 100,
              completedDate: percentage >= 100 ? formatOffsetDate(0) : undefined,
              progressHistory: [
                {
                  id: `gp-${Date.now()}`,
                  date: formatOffsetDate(0),
                  percentage,
                  note: progressNote.trim() || `Updated progress to ${percentage}%`,
                },
                ...g.progressHistory,
              ],
            }
          : g
      ),
    }));
    setProgressNote('');
    showToast('Progress updated');
  };

  const addReview = (goalId: string) => {
    if (!reviewSummary.trim()) return;
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              reviews: [
                {
                  id: `gr-${Date.now()}`,
                  date: formatOffsetDate(0),
                  summary: reviewSummary.trim(),
                  adjustments: reviewAdjustments.trim() || 'Continue current pace.',
                },
                ...g.reviews,
              ],
            }
          : g
      ),
    }));
    setReviewSummary('');
    setReviewAdjustments('');
    showToast('Goal review saved');
  };

  const deleteGoal = (goal: GoalItem) => {
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goal.id),
    }));
    setSelectedGoalId(null);
    archiveToBin({
      domain: 'Goals',
      kind: 'goal',
      itemLabel: 'Goal',
      title: goal.title,
      summary: `${goal.horizon} · ${goal.category} · ${goal.progress}%`,
      payload: goal,
    });
  };

  // Dedicated Goal Details View
  if (selectedGoal) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedGoalId(null)}>
            <ArrowLeft className="w-4 h-4" /> Back to Goals
          </Button>
          <div className="flex items-center gap-2">
            {!selectedGoal.completed && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => logProgressUpdate(selectedGoal.id, 100)}
              >
                Mark completed
              </Button>
            )}
            <Button variant="danger" size="sm" onClick={() => deleteGoal(selectedGoal)}>
              <Trash2 className="w-3.5 h-3.5" /> Move to Bin
            </Button>
          </div>
        </div>

        <Card tone="focus" padding="lg" className="space-y-4">
          <p className="text-xs text-white/75">
            {selectedGoal.horizon} · {selectedGoal.category} · Target {selectedGoal.targetDate}
          </p>
          <h1 className="font-heading text-2xl font-semibold text-white">{selectedGoal.title}</h1>
          {selectedGoal.description && (
            <p className="text-sm text-white/85 leading-relaxed">{selectedGoal.description}</p>
          )}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between text-xs text-white/80 tabular-nums">
              <span>Current progress</span>
              <span className="font-semibold">{selectedGoal.progress}%</span>
            </div>
            <ProgressBar value={selectedGoal.progress} max={100} tone="onFocus" />
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Milestones */}
          <Card padding="md" className="space-y-4">
            <h2 className="font-heading text-base font-semibold">Milestones</h2>
            {(selectedGoal.milestones ?? []).length === 0 ? (
              <p className="text-sm text-[var(--ex-ink-muted)]">No milestones added yet.</p>
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {(selectedGoal.milestones ?? []).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMilestone(selectedGoal.id, m.id)}
                    className="w-full py-3 flex items-start gap-3 text-left cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        m.completed
                          ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                          : 'border-[var(--ex-border-strong)]'
                      }`}
                    >
                      {m.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          m.completed ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                        }`}
                      >
                        {m.title}
                      </p>
                      <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums mt-0.5">
                        Due {m.dueDate}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <input
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="Add new milestone"
                className={inputClass}
              />
              <Button variant="secondary" onClick={() => addMilestoneToGoal(selectedGoal.id)}>
                Add
              </Button>
            </div>
          </Card>

          {/* Progress History */}
          <Card tone="sage" padding="md" className="space-y-4">
            <h2 className="font-heading text-base font-semibold">Progress History</h2>
            <div className="space-y-2.5">
              <label className={labelClass} htmlFor="goal-progress-slider">
                Log updated percentage ({selectedGoal.progress}%)
              </label>
              <input
                id="goal-progress-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={selectedGoal.progress}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  updateData((prev) => ({
                    ...prev,
                    goals: prev.goals.map((g) =>
                      g.id === selectedGoal.id ? { ...g, progress: pct } : g
                    ),
                  }));
                }}
                className="w-full accent-[var(--ex-primary)]"
              />
              <div className="flex gap-2">
                <input
                  value={progressNote}
                  onChange={(e) => setProgressNote(e.target.value)}
                  placeholder="Note what moved forward"
                  className={inputClass}
                />
                <Button
                  size="sm"
                  onClick={() => logProgressUpdate(selectedGoal.id, selectedGoal.progress)}
                >
                  Log
                </Button>
              </div>
            </div>

            <div className="divide-y divide-[var(--ex-border)] pt-2">
              {(selectedGoal.progressHistory ?? []).map((entry) => (
                <div key={entry.id} className="py-2.5 first:pt-0">
                  <p className="text-xs font-medium text-[var(--ex-ink-muted)] tabular-nums">
                    {entry.date} · {entry.percentage}%
                  </p>
                  <p className="text-sm text-[var(--ex-ink)] mt-0.5">{entry.note}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Goal Reviews */}
        <Card padding="md" className="space-y-4">
          <h2 className="font-heading text-base font-semibold">Goal Reviews</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={reviewSummary}
              onChange={(e) => setReviewSummary(e.target.value)}
              placeholder="What worked well recently?"
              className={inputClass}
            />
            <div className="flex gap-2">
              <input
                value={reviewAdjustments}
                onChange={(e) => setReviewAdjustments(e.target.value)}
                placeholder="Next adjustment"
                className={inputClass}
              />
              <Button variant="secondary" onClick={() => addReview(selectedGoal.id)}>
                Save
              </Button>
            </div>
          </div>
          {(selectedGoal.reviews ?? []).length > 0 && (
            <div className="divide-y divide-[var(--ex-border)]">
              {(selectedGoal.reviews ?? []).map((rev) => (
                <div key={rev.id} className="py-3">
                  <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">{rev.date}</p>
                  <p className="text-sm font-medium text-[var(--ex-ink)] mt-1">{rev.summary}</p>
                  <p className="text-xs text-[var(--ex-ink-secondary)] mt-1">
                    Adjustment: {rev.adjustments}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Goals"
        subtitle="Track short-term, medium-term, and long-term outcomes with calm reviews."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> Create goal
          </Button>
        }
      />

      <SegmentedTabs<GoalsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'milestones', label: 'Milestones' },
          { value: 'progress', label: 'Progress History' },
          { value: 'reviews', label: 'Goal Reviews' },
          { value: 'completed', label: 'Completed' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['All', ...HORIZONS] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizonFilter(h)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  horizonFilter === h
                    ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                    : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)]'
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          {activeGoals.length === 0 ? (
            <EmptyState
              title="No active goals in this horizon"
              description="Define a clear goal with measurable milestones."
              action={<Button onClick={() => setCreateOpen(true)}>Create goal</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeGoals.map((goal, idx) => (
                <Card
                  key={goal.id}
                  tone={idx === 0 ? 'sage' : idx === 1 ? 'pale' : 'lavender'}
                  padding="md"
                  onClick={() => setSelectedGoalId(goal.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedGoalId(goal.id)}
                  className="space-y-3 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--ex-ink-secondary)]">
                        {goal.horizon} · {goal.category} · Target {goal.targetDate}
                      </p>
                      <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)] mt-1">
                        {goal.title}
                      </h2>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[var(--ex-ink-muted)] shrink-0" />
                  </div>
                  <p className="text-xs text-[var(--ex-ink-secondary)] line-clamp-2">
                    {goal.description}
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs tabular-nums text-[var(--ex-ink-secondary)]">
                      <span>
                        {goal.milestones.filter((m) => m.completed).length}/{goal.milestones.length}{' '}
                        milestones
                      </span>
                      <span className="font-semibold text-[var(--ex-ink)]">{goal.progress}%</span>
                    </div>
                    <ProgressBar value={goal.progress} max={100} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'milestones' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">All Active Milestones</h2>
          <div className="divide-y divide-[var(--ex-border)]">
            {data.goals
              .filter((g) => !g.completed)
              .flatMap((g) =>
                g.milestones.map((m) => ({
                  goalId: g.id,
                  goalTitle: g.title,
                  horizon: g.horizon,
                  ...m,
                }))
              )
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleMilestone(item.goalId, item.id)}
                  className="w-full py-3 flex items-start gap-3 text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      item.completed
                        ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                        : 'border-[var(--ex-border-strong)]'
                    }`}
                  >
                    {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        item.completed ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                      {item.goalTitle} · {item.horizon} · Due {item.dueDate}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </Card>
      )}

      {tab === 'progress' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">Progress History</h2>
          <div className="divide-y divide-[var(--ex-border)]">
            {data.goals
              .flatMap((g) =>
                g.progressHistory.map((p) => ({
                  ...p,
                  goalTitle: g.title,
                  horizon: g.horizon,
                }))
              )
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((entry) => (
                <div key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">
                    {entry.date} · {entry.horizon} · {entry.percentage}%
                  </p>
                  <p className="text-sm font-medium text-[var(--ex-ink)] mt-0.5">{entry.goalTitle}</p>
                  <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">{entry.note}</p>
                </div>
              ))}
          </div>
        </Card>
      )}

      {tab === 'reviews' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-4">Goal Reviews</h2>
          <div className="divide-y divide-[var(--ex-border)]">
            {data.goals
              .flatMap((g) =>
                g.reviews.map((r) => ({
                  ...r,
                  goalId: g.id,
                  goalTitle: g.title,
                }))
              )
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((rev) => (
                <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--ex-ink)]">{rev.goalTitle}</p>
                    <button
                      type="button"
                      onClick={() => setSelectedGoalId(rev.goalId)}
                      className="text-xs font-medium text-[var(--ex-primary)] cursor-pointer"
                    >
                      Open goal
                    </button>
                  </div>
                  <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">{rev.date}</p>
                  <p className="text-sm text-[var(--ex-ink-secondary)]">{rev.summary}</p>
                  <p className="text-xs text-[var(--ex-ink-muted)]">Adjustment: {rev.adjustments}</p>
                </div>
              ))}
          </div>
        </Card>
      )}

      {tab === 'completed' && (
        <div className="space-y-3.5">
          {completedGoals.length === 0 ? (
            <EmptyState
              title="No completed goals yet"
              description="Finished goals will be archived here with their milestones and final reviews."
            />
          ) : (
            completedGoals.map((goal) => (
              <Card
                key={goal.id}
                tone="sage"
                padding="md"
                onClick={() => setSelectedGoalId(goal.id)}
                className="cursor-pointer flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                    {goal.horizon} · Completed {goal.completedDate || goal.targetDate}
                  </p>
                  <h3 className="font-heading text-base font-semibold mt-0.5">{goal.title}</h3>
                </div>
                <ChevronRight className="w-5 h-5 text-[var(--ex-ink-muted)] shrink-0" />
              </Card>
            ))
          )}
        </div>
      )}

      <ModalSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Goal"
        subtitle="Define a short-term, medium-term, or long-term outcome."
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="goal-title">
              Goal title
            </label>
            <input
              id="goal-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship personal budgeting app"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="goal-desc">
              Why it matters
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clear outcome and standard of completion"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass} htmlFor="goal-horizon">
                Time horizon
              </label>
              <SelectField
                id="goal-horizon"
                value={horizon}
                onChange={(v) => setHorizon(v as GoalHorizon)}
                options={HORIZONS.map((h) => ({ value: h, label: h }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="goal-category">
                Category
              </label>
              <input
                id="goal-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Fitness, Coding, Trading..."
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="goal-target">
              Target date
            </label>
            <DatePickerField
              id="goal-target"
              value={targetDate}
              onChange={(d) => d && setTargetDate(d)}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="goal-ms">
              First milestone (optional)
            </label>
            <input
              id="goal-ms"
              value={firstMilestone}
              onChange={(e) => setFirstMilestone(e.target.value)}
              placeholder="e.g., Complete first 2 weeks consistently"
              className={inputClass}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create goal</Button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
