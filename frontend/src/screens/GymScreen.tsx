import React, { useMemo, useState } from 'react';
import { Plus, Minus, Check, Droplets, Trash2 } from 'lucide-react';
import { BodyPartCategory, NutritionEntry, WorkoutExercise } from '../types/execution';
import { formatOffsetDate } from '../data/sampleData';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionHeader,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { SelectField } from '../components/ui/Pickers';
import { RingProgress, SimpleBarChart, TrendLineChart } from '../components/ui/Charts';

type GymTab = 'overview' | 'running' | 'planner' | 'log' | 'weight' | 'nutrition' | 'analytics';

const BODY_PARTS: BodyPartCategory[] = ['Push', 'Pull', 'Legs', 'Core', 'Upper', 'Full Body'];

export const GymScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<GymTab>('overview');
  const [selectedBodyPart, setSelectedBodyPart] = useState<'All' | BodyPartCategory>('All');

  // Add exercise form
  const [exName, setExName] = useState('');
  const [exBodyPart, setExBodyPart] = useState<BodyPartCategory>('Push');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10');
  const [exWeight, setExWeight] = useState('40');

  // Log workout session form
  const [logTitle, setLogTitle] = useState('');
  const [logBodyPart, setLogBodyPart] = useState<BodyPartCategory>('Push');
  const [logNotes, setLogNotes] = useState('');

  // Manual weight entry
  const [weightInput, setWeightInput] = useState('');

  // Manual nutrition entry
  const [mealName, setMealName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');

  const unit = data.settings.general.weightUnit;
  const formatWeight = (kg: number) =>
    unit === 'lb' ? `${(kg * 2.20462).toFixed(1)} lb` : `${kg.toFixed(1)} kg`;

  const today = formatOffsetDate(0);
  const todayRunning = data.gym.runningHistory[data.gym.runningHistory.length - 1] || {
    date: today,
    completedRounds: 0,
    targetRounds: data.gym.runningTargetRounds,
  };

  const latestWeight = data.gym.weightEntries[data.gym.weightEntries.length - 1];
  const firstWeight = data.gym.weightEntries[0];

  const todayNutritionTotals = useMemo(() => {
    const entries = data.gym.nutritionEntries.filter((n) => n.date === today);
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fats: acc.fats + e.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
  }, [data.gym.nutritionEntries, today]);

  const adjustTodayRounds = (delta: number) => {
    updateData((prev) => {
      const history = [...prev.gym.runningHistory];
      if (history.length === 0) {
        history.push({
          date: today,
          completedRounds: Math.max(0, delta),
          targetRounds: prev.gym.runningTargetRounds,
        });
      } else {
        const last = history[history.length - 1];
        history[history.length - 1] = {
          ...last,
          completedRounds: Math.max(0, last.completedRounds + delta),
          targetRounds: prev.gym.runningTargetRounds,
        };
      }
      return { ...prev, gym: { ...prev.gym, runningHistory: history } };
    });
  };

  const adjustTargetRounds = (delta: number) => {
    updateData((prev) => {
      const nextTarget = Math.max(1, prev.gym.runningTargetRounds + delta);
      const history = prev.gym.runningHistory.map((item, idx, arr) =>
        idx === arr.length - 1 ? { ...item, targetRounds: nextTarget } : item
      );
      return {
        ...prev,
        gym: { ...prev.gym, runningTargetRounds: nextTarget, runningHistory: history },
      };
    });
  };

  const toggleExercise = (id: string) => {
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        exercises: prev.gym.exercises.map((e) =>
          e.id === id ? { ...e, completed: !e.completed } : e
        ),
      },
    }));
  };

  const addExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    const item: WorkoutExercise = {
      id: `ex-${Date.now()}`,
      bodyPart: exBodyPart,
      name: exName.trim(),
      sets: Math.max(1, Number(exSets) || 3),
      reps: Math.max(1, Number(exReps) || 10),
      weightKg: Math.max(0, Number(exWeight) || 0),
      completed: false,
    };
    updateData((prev) => ({
      ...prev,
      gym: { ...prev.gym, exercises: [...prev.gym.exercises, item] },
    }));
    setExName('');
    showToast('Exercise added to planner');
  };

  const logWorkoutSession = (e: React.FormEvent) => {
    e.preventDefault();
    const completedForPart = data.gym.exercises.filter(
      (ex) => ex.bodyPart === logBodyPart && ex.completed
    );
    const totalSets = completedForPart.reduce((sum, ex) => sum + ex.sets, 0) || 12;
    const count = completedForPart.length || 4;
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        workoutLogs: [
          {
            id: `wl-${Date.now()}`,
            date: today,
            bodyPart: logBodyPart,
            title: logTitle.trim() || `${logBodyPart} Strength Session`,
            exercisesCompleted: count,
            totalSets,
            notes: logNotes.trim() || 'Completed planned working sets cleanly.',
          },
          ...prev.gym.workoutLogs,
        ],
      },
    }));
    setLogTitle('');
    setLogNotes('');
    showToast('Workout session logged');
  };

  const addWeightEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(weightInput);
    if (!numeric || numeric <= 0) return;
    const weightKg = unit === 'lb' ? Number((numeric / 2.20462).toFixed(1)) : numeric;
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        weightEntries: [
          ...prev.gym.weightEntries,
          { id: `wt-${Date.now()}`, date: today, weightKg },
        ],
      },
    }));
    setWeightInput('');
    showToast('Weight logged');
  };

  const addNutritionEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    const entry: NutritionEntry = {
      id: `nu-${Date.now()}`,
      date: today,
      mealName: mealName.trim(),
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fats: Math.max(0, Number(fats) || 0),
    };
    updateData((prev) => ({
      ...prev,
      gym: { ...prev.gym, nutritionEntries: [entry, ...prev.gym.nutritionEntries] },
    }));
    setMealName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFats('');
    showToast('Nutrition entry added');
  };

  const deleteNutritionEntry = (id: string) => {
    const target = data.gym.nutritionEntries.find((n) => n.id === id);
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        nutritionEntries: prev.gym.nutritionEntries.filter((n) => n.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Gym',
        kind: 'gym_nutrition',
        itemLabel: 'Nutrition Entry',
        title: target.mealName,
        summary: `${target.calories} kcal · P ${target.protein}g · C ${target.carbs}g · F ${target.fats}g`,
        payload: target,
      });
    }
  };

  const deleteExercise = (id: string) => {
    const target = data.gym.exercises.find((e) => e.id === id);
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        exercises: prev.gym.exercises.filter((e) => e.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Gym',
        kind: 'gym_exercise',
        itemLabel: 'Exercise',
        title: target.name,
        summary: `${target.bodyPart} · ${target.sets} × ${target.reps}`,
        payload: target,
      });
    }
  };

  const deleteWorkoutLog = (id: string) => {
    const target = data.gym.workoutLogs.find((w) => w.id === id);
    updateData((prev) => ({
      ...prev,
      gym: {
        ...prev.gym,
        workoutLogs: prev.gym.workoutLogs.filter((w) => w.id !== id),
      },
    }));
    if (target) {
      archiveToBin({
        domain: 'Gym',
        kind: 'gym_workout_log',
        itemLabel: 'Workout Log',
        title: target.title,
        summary: `${target.date} · ${target.bodyPart} · ${target.totalSets} sets`,
        payload: target,
      });
    }
  };

  const adjustWater = (deltaMl: number) => {
    updateData((prev) => ({
      ...prev,
      gym: { ...prev.gym, waterTodayMl: Math.max(0, prev.gym.waterTodayMl + deltaMl) },
    }));
  };

  const filteredExercises = useMemo(
    () =>
      data.gym.exercises.filter(
        (ex) => selectedBodyPart === 'All' || ex.bodyPart === selectedBodyPart
      ),
    [data.gym.exercises, selectedBodyPart]
  );

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Gym"
        subtitle="Track running rounds, structured strength plans, body weight, and manual nutrition."
      />

      <SegmentedTabs<GymTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'running', label: 'Running' },
          { value: 'planner', label: 'Workout Planner' },
          { value: 'log', label: 'Workout Log' },
          { value: 'weight', label: 'Weight' },
          { value: 'nutrition', label: 'Nutrition' },
          { value: 'analytics', label: 'Analytics' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card tone="focus" padding="md" className="space-y-2">
              <p className="text-xs text-white/75">Running Today</p>
              <p className="font-heading text-3xl font-semibold tabular-nums text-white">
                {todayRunning.completedRounds} / {data.gym.runningTargetRounds}
              </p>
              <p className="text-xs text-white/75">Completed rounds vs daily target</p>
              <ProgressBar
                value={todayRunning.completedRounds}
                max={data.gym.runningTargetRounds}
                tone="onFocus"
              />
            </Card>

            <Card tone="sage" padding="md" className="space-y-2">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Strength Planner</p>
              <p className="font-heading text-3xl font-semibold tabular-nums">
                {data.gym.exercises.filter((e) => e.completed).length}/{data.gym.exercises.length}
              </p>
              <p className="text-xs text-[var(--ex-ink-secondary)]">Exercises completed</p>
              <ProgressBar
                value={data.gym.exercises.filter((e) => e.completed).length}
                max={Math.max(1, data.gym.exercises.length)}
              />
            </Card>

            <Card tone="pale" padding="md" className="space-y-2">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Current Weight</p>
              <p className="font-heading text-3xl font-semibold tabular-nums">
                {latestWeight ? formatWeight(latestWeight.weightKg) : '—'}
              </p>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                Target {formatWeight(data.gym.targetWeightKg)}
              </p>
            </Card>

            <Card tone="sand" padding="md" className="space-y-2">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Manual Nutrition</p>
              <p className="font-heading text-3xl font-semibold tabular-nums">
                {todayNutritionTotals.calories} kcal
              </p>
              <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                {todayNutritionTotals.protein}g protein · {(data.gym.waterTodayMl / 1000).toFixed(2)} L water
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-semibold">Quick Running Rounds</h2>
                <Button variant="ghost" size="sm" onClick={() => setTab('running')}>
                  Open tracker
                </Button>
              </div>
              <div className="flex items-center justify-between gap-4">
                <RingProgress
                  value={todayRunning.completedRounds}
                  max={data.gym.runningTargetRounds}
                  label={`${todayRunning.completedRounds}/${data.gym.runningTargetRounds}`}
                  sublabel="rounds"
                />
                <div className="flex-1 space-y-2.5">
                  <p className="text-sm text-[var(--ex-ink-secondary)]">
                    Tap to increment completed rounds against your daily target.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => adjustTodayRounds(-1)}>
                      <Minus className="w-4 h-4" /> 1 Round
                    </Button>
                    <Button onClick={() => adjustTodayRounds(1)}>
                      <Plus className="w-4 h-4" /> 1 Round
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-semibold">Recent Workout Logs</h2>
                <Button variant="ghost" size="sm" onClick={() => setTab('log')}>
                  View all
                </Button>
              </div>
              {data.gym.workoutLogs.length === 0 ? (
                <p className="text-sm text-[var(--ex-ink-muted)]">No workouts logged yet.</p>
              ) : (
                <div className="divide-y divide-[var(--ex-border)]">
                  {data.gym.workoutLogs.slice(0, 3).map((wl) => (
                    <div key={wl.id} className="py-2.5 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium">{wl.title}</p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {wl.date} · {wl.bodyPart} · {wl.exercisesCompleted} exercises · {wl.totalSets} sets
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'running' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="sage" padding="lg" className="flex flex-col items-center text-center space-y-5">
            <div>
              <p className="text-xs font-medium text-[var(--ex-ink-secondary)]">Today’s Running Target</p>
              <h2 className="font-heading text-xl font-semibold mt-1">Completed Rounds vs Target</h2>
            </div>

            <RingProgress
              value={todayRunning.completedRounds}
              max={data.gym.runningTargetRounds}
              size={156}
              strokeWidth={9}
              strokeColor="var(--chart-sage)"
              label={`${todayRunning.completedRounds} / ${data.gym.runningTargetRounds}`}
              sublabel="rounds completed"
            />

            <div className="flex items-center justify-center gap-3 w-full">
              <Button variant="secondary" size="lg" onClick={() => adjustTodayRounds(-1)}>
                <Minus className="w-4 h-4" /> Remove round
              </Button>
              <Button size="lg" onClick={() => adjustTodayRounds(1)}>
                <Plus className="w-4 h-4" /> Complete round
              </Button>
            </div>

            <div className="w-full pt-4 border-t border-[var(--ex-border)] flex items-center justify-between">
              <span className="text-sm text-[var(--ex-ink-secondary)]">Daily rounds target</span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => adjustTargetRounds(-1)}>
                  <Minus className="w-3.5 h-3.5" />
                </Button>
                <span className="font-heading text-base font-semibold tabular-nums w-10 text-center">
                  {data.gym.runningTargetRounds}
                </span>
                <Button variant="secondary" size="sm" onClick={() => adjustTargetRounds(1)}>
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </Card>

          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">7-Day Rounds History</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5">
                Dashed line indicates your daily target rounds
              </p>
            </div>
            <SimpleBarChart
              data={data.gym.runningHistory.map((r) => ({
                label: r.date.slice(5),
                value: r.completedRounds,
                target: r.targetRounds,
              }))}
            />
            <div className="divide-y divide-[var(--ex-border)] pt-2">
              {[...data.gym.runningHistory].reverse().map((row) => (
                <div key={row.date} className="py-2 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[var(--ex-ink-secondary)]">{row.date}</span>
                  <span className="font-medium text-[var(--ex-ink)]">
                    {row.completedRounds} / {row.targetRounds} rounds ·{' '}
                    {row.completedRounds >= row.targetRounds ? 'Target met' : 'In progress'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'planner' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['All', ...BODY_PARTS] as const).map((part) => (
              <button
                key={part}
                type="button"
                onClick={() => setSelectedBodyPart(part)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedBodyPart === part
                    ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                    : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                }`}
              >
                {part}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card padding="md" className="lg:col-span-2">
              <h2 className="font-heading text-base font-semibold mb-4">Planned Exercises</h2>
              {filteredExercises.length === 0 ? (
                <EmptyState
                  title="No exercises in this category"
                  description="Add exercises with sets, reps, and working weights on the right."
                />
              ) : (
                <div className="divide-y divide-[var(--ex-border)]">
                  {filteredExercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExercise(ex.id)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            ex.completed
                              ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                              : 'border-[var(--ex-border-strong)]'
                          }`}
                        >
                          {ex.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium ${
                              ex.completed ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                            }`}
                          >
                            {ex.name}
                          </p>
                          <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                            {ex.bodyPart} · {ex.sets} sets × {ex.reps} reps ·{' '}
                            {ex.weightKg > 0 ? formatWeight(ex.weightKg) : 'Bodyweight'}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${ex.name}`}
                        onClick={() => deleteExercise(ex.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card tone="sage" padding="md">
              <h2 className="font-heading text-base font-semibold mb-4">Add Exercise</h2>
              <form onSubmit={addExercise} className="space-y-3.5">
                <div>
                  <label className={labelClass} htmlFor="ex-part">
                    Body part
                  </label>
                  <SelectField
                    id="ex-part"
                    value={exBodyPart}
                    onChange={(v) => setExBodyPart(v as BodyPartCategory)}
                    options={BODY_PARTS.map((bp) => ({ value: bp, label: bp }))}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="ex-name">
                    Exercise name
                  </label>
                  <input
                    id="ex-name"
                    required
                    value={exName}
                    onChange={(e) => setExName(e.target.value)}
                    placeholder="e.g., Bulgarian Split Squat"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className={labelClass} htmlFor="ex-sets">
                      Sets
                    </label>
                    <input
                      id="ex-sets"
                      type="number"
                      min={1}
                      value={exSets}
                      onChange={(e) => setExSets(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="ex-reps">
                      Reps
                    </label>
                    <input
                      id="ex-reps"
                      type="number"
                      min={1}
                      value={exReps}
                      onChange={(e) => setExReps(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="ex-wt">
                      Weight (kg)
                    </label>
                    <input
                      id="ex-wt"
                      type="number"
                      min={0}
                      step="0.5"
                      value={exWeight}
                      onChange={(e) => setExWeight(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Add to planner
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tab === 'log' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2">
            <h2 className="font-heading text-base font-semibold mb-4">Completed Sessions</h2>
            {data.gym.workoutLogs.length === 0 ? (
              <EmptyState
                title="No sessions logged"
                description="Record your completed workout session to track weekly frequency."
              />
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {data.gym.workoutLogs.map((wl) => (
                  <div key={wl.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--ex-ink)]">{wl.title}</p>
                      <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                        {wl.date} · {wl.bodyPart} · {wl.exercisesCompleted} exercises · {wl.totalSets} sets
                      </p>
                      {wl.notes && (
                        <p className="text-xs text-[var(--ex-ink-muted)] mt-1.5">{wl.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${wl.title}`}
                      onClick={() => deleteWorkoutLog(wl.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card tone="pale" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Log Workout</h2>
            <form onSubmit={logWorkoutSession} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="wl-part">
                  Body-part focus
                </label>
                <SelectField
                  id="wl-part"
                  value={logBodyPart}
                  onChange={(v) => setLogBodyPart(v as BodyPartCategory)}
                  options={BODY_PARTS.map((bp) => ({ value: bp, label: bp }))}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="wl-title">
                  Session title
                </label>
                <input
                  id="wl-title"
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="e.g., Upper Push Strength"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="wl-notes">
                  Notes
                </label>
                <textarea
                  id="wl-notes"
                  rows={3}
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Energy, tempo, or progression notes"
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Log session
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'weight' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="md" className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-base font-semibold">Weight Progress</h2>
                <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                  Current {latestWeight ? formatWeight(latestWeight.weightKg) : '—'} · Target{' '}
                  {formatWeight(data.gym.targetWeightKg)}
                  {latestWeight && firstWeight
                    ? ` · Change ${(latestWeight.weightKg - firstWeight.weightKg).toFixed(1)} kg`
                    : ''}
                </p>
              </div>
            </div>
            <TrendLineChart
              data={data.gym.weightEntries.map((w) => ({
                label: w.date.slice(5),
                value: unit === 'lb' ? Number((w.weightKg * 2.20462).toFixed(1)) : w.weightKg,
              }))}
              strokeColor="var(--chart-mist)"
              unit={` ${unit}`}
            />
          </Card>

          <Card tone="sage" padding="md" className="space-y-4">
            <h2 className="font-heading text-base font-semibold">Log Weight</h2>
            <form onSubmit={addWeightEntry} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="wt-val">
                  Morning weight ({unit})
                </label>
                <input
                  id="wt-val"
                  type="number"
                  step="0.1"
                  required
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={unit === 'lb' ? '164.5' : '74.8'}
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Save weight entry
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'nutrition' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              { label: 'Calories', val: todayNutritionTotals.calories, target: data.gym.nutritionTargets.calories, unit: 'kcal' },
              { label: 'Protein', val: todayNutritionTotals.protein, target: data.gym.nutritionTargets.protein, unit: 'g' },
              { label: 'Carbs', val: todayNutritionTotals.carbs, target: data.gym.nutritionTargets.carbs, unit: 'g' },
              { label: 'Fats', val: todayNutritionTotals.fats, target: data.gym.nutritionTargets.fats, unit: 'g' },
              { label: 'Water', val: data.gym.waterTodayMl, target: data.gym.nutritionTargets.waterMl, unit: 'ml' },
            ].map((m) => (
              <Card key={m.label} tone={m.label === 'Water' ? 'sage' : 'default'} padding="sm" className="space-y-2">
                <p className="text-xs text-[var(--ex-ink-secondary)]">{m.label}</p>
                <p className="font-heading text-lg font-semibold tabular-nums">
                  {m.val} <span className="text-xs font-normal text-[var(--ex-ink-muted)]">/ {m.target} {m.unit}</span>
                </p>
                <ProgressBar value={m.val} max={m.target} />
              </Card>
            ))}
          </div>

          <Card tone="sage" padding="md" className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Droplets className="w-5 h-5 text-[var(--ex-primary)]" />
              <div>
                <p className="text-sm font-semibold">Manual Hydration Tracker</p>
                <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                  {data.gym.waterTodayMl} ml of {data.gym.nutritionTargets.waterMl} ml daily goal
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => adjustWater(-250)}>
                -250 ml
              </Button>
              <Button size="sm" onClick={() => adjustWater(250)}>
                +250 ml
              </Button>
              <Button variant="secondary" size="sm" onClick={() => adjustWater(500)}>
                +500 ml
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card padding="md" className="lg:col-span-2">
              <h2 className="font-heading text-base font-semibold mb-4">Today’s Manual Entries</h2>
              {data.gym.nutritionEntries.filter((n) => n.date === today).length === 0 ? (
                <EmptyState
                  title="No meals entered today"
                  description="Enter calories and macronutrients manually using the form."
                />
              ) : (
                <div className="divide-y divide-[var(--ex-border)]">
                  {data.gym.nutritionEntries
                    .filter((n) => n.date === today)
                    .map((entry) => (
                      <div key={entry.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium">{entry.mealName}</p>
                          <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                            {entry.calories} kcal · P {entry.protein}g · C {entry.carbs}g · F {entry.fats}g
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete ${entry.mealName}`}
                          onClick={() => deleteNutritionEntry(entry.id)}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </Card>

            <Card tone="sand" padding="md">
              <h2 className="font-heading text-base font-semibold mb-1">Manual Nutrition Entry</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mb-4">
                Enter meal totals directly — no barcode or automatic food lookup.
              </p>
              <form onSubmit={addNutritionEntry} className="space-y-3">
                <div>
                  <label className={labelClass} htmlFor="nu-meal">
                    Meal description
                  </label>
                  <input
                    id="nu-meal"
                    required
                    value={mealName}
                    onChange={(e) => setMealName(e.target.value)}
                    placeholder="e.g., Salmon & sweet potato"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelClass} htmlFor="nu-cal">
                      Calories (kcal)
                    </label>
                    <input
                      id="nu-cal"
                      type="number"
                      min={0}
                      required
                      value={calories}
                      onChange={(e) => setCalories(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="nu-pro">
                      Protein (g)
                    </label>
                    <input
                      id="nu-pro"
                      type="number"
                      min={0}
                      value={protein}
                      onChange={(e) => setProtein(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="nu-carb">
                      Carbs (g)
                    </label>
                    <input
                      id="nu-carb"
                      type="number"
                      min={0}
                      value={carbs}
                      onChange={(e) => setCarbs(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="nu-fat">
                      Fats (g)
                    </label>
                    <input
                      id="nu-fat"
                      type="number"
                      min={0}
                      value={fats}
                      onChange={(e) => setFats(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Add manual entry
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="sage" padding="md" className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Running Rounds vs Target</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
              {data.gym.runningHistory.filter((r) => r.completedRounds >= r.targetRounds).length} of{' '}
              {data.gym.runningHistory.length} days met target rounds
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
            <h2 className="font-heading text-base font-semibold">Exercises by Body Part</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)]">
              Distribution across your strength planner
            </p>
            <SimpleBarChart
              data={BODY_PARTS.map((bp) => ({
                label: bp,
                value: data.gym.exercises.filter((ex) => ex.bodyPart === bp).length,
              }))}
              multiColor
            />
          </Card>
        </div>
      )}
    </div>
  );
};
