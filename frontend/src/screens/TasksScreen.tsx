import React, { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Repeat,
  Bell,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import {
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
} from '../types/execution';
import { formatOffsetDate } from '../data/sampleData';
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
import { DatePickerField, SelectField, TimePickerField } from '../components/ui/Pickers';
import { SimpleBarChart } from '../components/ui/Charts';

type TasksTab = 'overview' | 'list' | 'kanban' | 'calendar' | 'upcoming' | 'recurring' | 'analytics';

const CATEGORIES: TaskCategory[] = ['Personal', 'Work', 'Gym', 'Coding', 'Trading'];
const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];
const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Done'];
const RECURRENCES: TaskRecurrence[] = ['None', 'Daily', 'Weekly', 'Monthly'];

export const TasksScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<TasksTab>('overview');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [kanbanMobileCol, setKanbanMobileCol] = useState<TaskStatus>('To Do');
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [deadline, setDeadline] = useState(formatOffsetDate(0));
  const [reminder, setReminder] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('None');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<string[]>([]);

  const today = formatOffsetDate(0);
  const tomorrow = formatOffsetDate(1);

  const filteredTasks = useMemo(
    () =>
      data.tasks.filter((t) => {
        if (filterCategory !== 'All' && t.category !== filterCategory) return false;
        if (filterPriority !== 'All' && t.priority !== filterPriority) return false;
        return true;
      }),
    [data.tasks, filterCategory, filterPriority]
  );

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      priority,
      status: 'To Do',
      category,
      deadline,
      reminder: reminder.trim() || undefined,
      recurrence,
      subtasks: subtasks.map((st, i) => ({
        id: `st-${Date.now()}-${i}`,
        title: st,
        completed: false,
      })),
    };
    updateData((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    setTitle('');
    setDescription('');
    setSubtasks([]);
    setSubtaskDraft('');
    setReminder('');
    setRecurrence('None');
    setCreateOpen(false);
    showToast('Task added');
  };

  const setTaskStatus = (id: string, status: TaskStatus) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  };

  const toggleSubtask = (taskId: string, subId: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((st) =>
                st.id === subId ? { ...st, completed: !st.completed } : st
              ),
            }
          : t
      ),
    }));
  };

  const deleteTask = (id: string) => {
    const target = data.tasks.find((t) => t.id === id);
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (target) {
      archiveToBin({
        domain: 'Tasks',
        kind: 'task',
        itemLabel: 'Task',
        title: target.title,
        summary: `${target.category} · ${target.priority} priority · Due ${target.deadline}`,
        payload: target,
      });
    }
  };

  const completedCount = data.tasks.filter((t) => t.status === 'Done').length;
  const openCount = data.tasks.length - completedCount;
  const recurringTasks = data.tasks.filter((t) => t.recurrence !== 'None');

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    [...data.tasks]
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .forEach((task) => {
        const list = map.get(task.deadline) || [];
        list.push(task);
        map.set(task.deadline, list);
      });
    return Array.from(map.entries());
  }, [data.tasks]);

  const categoryChartData = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        label: cat,
        value: data.tasks.filter((t) => t.category === cat).length,
      })),
    [data.tasks]
  );

  const renderTaskRow = (task: TaskItem) => {
    const isDone = task.status === 'Done';
    return (
      <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setTaskStatus(task.id, isDone ? 'To Do' : 'Done')}
            aria-label={`Toggle ${task.title}`}
            className="mt-0.5 min-h-[36px] min-w-[36px] -ml-1.5 flex items-center justify-center rounded-lg hover:bg-[var(--ex-surface-subtle)] cursor-pointer shrink-0"
          >
            <span
              className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                isDone
                  ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                  : 'border-[var(--ex-border-strong)]'
              }`}
            >
              {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <p
                className={`text-sm font-medium ${
                  isDone ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                }`}
              >
                {task.title}
              </p>
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                aria-label={`Delete ${task.title}`}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[var(--ex-ink-muted)] hover:text-[var(--ex-negative)] hover:bg-[var(--ex-surface-subtle)] cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            {task.description && (
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 leading-relaxed">
                {task.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-[var(--ex-ink-muted)] tabular-nums">
              <span
                className={
                  task.priority === 'High'
                    ? 'text-[var(--ex-negative)] font-medium'
                    : task.priority === 'Medium'
                    ? 'text-[var(--ex-warning)] font-medium'
                    : ''
                }
              >
                {task.priority} priority
              </span>
              <span>·</span>
              <span>{task.category}</span>
              <span>·</span>
              <span>Due {task.deadline}</span>
              <span>·</span>
              <span>{task.status}</span>
              {task.reminder && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Bell className="w-3 h-3" /> {task.reminder}
                  </span>
                </>
              )}
              {task.recurrence !== 'None' && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Repeat className="w-3 h-3" /> {task.recurrence}
                  </span>
                </>
              )}
            </div>

            {task.subtasks.length > 0 && (
              <div className="mt-2.5 pl-1 space-y-1.5">
                {task.subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSubtask(task.id, st.id)}
                    className="flex items-center gap-2 text-xs text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] cursor-pointer py-0.5"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        st.completed
                          ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                          : 'border-[var(--ex-border-strong)]'
                      }`}
                    >
                      {st.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span className={st.completed ? 'line-through text-[var(--ex-ink-muted)]' : ''}>
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Tasks"
        subtitle="Organize daily actions, deadlines, subtasks, and recurring routines."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> New task
          </Button>
        }
      />

      <SegmentedTabs<TasksTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'list', label: 'List' },
          { value: 'kanban', label: 'Kanban' },
          { value: 'calendar', label: 'Calendar' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'recurring', label: 'Recurring' },
          { value: 'analytics', label: 'Analytics' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card tone="focus" padding="md">
              <p className="text-xs text-white/75">Open Tasks</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1 text-white">
                {openCount}
              </p>
            </Card>
            <Card tone="sage" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Completed</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {completedCount}
              </p>
            </Card>
            <Card tone="sand" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Due Today</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {data.tasks.filter((t) => t.deadline === today && t.status !== 'Done').length}
              </p>
            </Card>
            <Card tone="lavender" padding="md">
              <p className="text-xs text-[var(--ex-ink-secondary)]">Recurring</p>
              <p className="font-heading text-3xl font-semibold tabular-nums mt-1">
                {recurringTasks.length}
              </p>
            </Card>
          </div>

          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-base font-semibold">Today & High Priority</h2>
              <Button variant="ghost" size="sm" onClick={() => setTab('list')}>
                Full list <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            {data.tasks.filter((t) => t.status !== 'Done').length === 0 ? (
              <EmptyState
                title="No pending tasks"
                description="Everything on your list is complete."
                action={<Button onClick={() => setCreateOpen(true)}>Create task</Button>}
              />
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {data.tasks
                  .filter((t) => t.status !== 'Done')
                  .slice(0, 5)
                  .map(renderTaskRow)}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <SelectField
              ariaLabel="Filter by category"
              value={filterCategory}
              onChange={setFilterCategory}
              compact
              className="w-44"
              options={[
                { value: 'All', label: 'All categories' },
                ...CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />
            <SelectField
              ariaLabel="Filter by priority"
              value={filterPriority}
              onChange={setFilterPriority}
              compact
              className="w-44"
              options={[
                { value: 'All', label: 'All priorities' },
                ...PRIORITIES.map((p) => ({ value: p, label: `${p} priority` })),
              ]}
            />
          </div>

          <Card padding="md">
            {filteredTasks.length === 0 ? (
              <EmptyState
                title="No matching tasks"
                description="Try another filter or add a new task."
                action={<Button onClick={() => setCreateOpen(true)}>New task</Button>}
              />
            ) : (
              <div className="divide-y divide-[var(--ex-border)]">
                {filteredTasks.map(renderTaskRow)}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'kanban' && (
        <div className="space-y-4">
          <div className="md:hidden">
            <SegmentedTabs<TaskStatus>
              value={kanbanMobileCol}
              onChange={setKanbanMobileCol}
              options={STATUSES.map((s) => ({
                value: s,
                label: `${s} (${data.tasks.filter((t) => t.status === s).length})`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STATUSES.map((status) => {
              const colTasks = data.tasks.filter((t) => t.status === status);
              const hiddenOnMobile = kanbanMobileCol !== status;
              return (
                <Card
                  key={status}
                  tone={status === 'Done' ? 'sage' : status === 'In Progress' ? 'sand' : 'default'}
                  padding="md"
                  className={`${hiddenOnMobile ? 'hidden md:block' : 'block'} space-y-3`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--ex-border)]">
                    <h2 className="font-heading text-sm font-semibold">{status}</h2>
                    <span className="text-xs font-medium tabular-nums text-[var(--ex-ink-secondary)]">
                      {colTasks.length}
                    </span>
                  </div>
                  {colTasks.length === 0 ? (
                    <p className="text-xs text-[var(--ex-ink-muted)] py-4">No tasks in {status}.</p>
                  ) : (
                    <div className="divide-y divide-[var(--ex-border)]">
                      {colTasks.map((task) => (
                        <div key={task.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                          <p className="text-sm font-medium text-[var(--ex-ink)]">{task.title}</p>
                          <p className="text-xs text-[var(--ex-ink-secondary)] tabular-nums">
                            {task.category} · {task.priority} · {task.deadline}
                          </p>
                          <div className="flex items-center gap-1.5 pt-1">
                            {STATUSES.filter((s) => s !== status).map((nextStatus) => (
                              <button
                                key={nextStatus}
                                type="button"
                                onClick={() => setTaskStatus(task.id, nextStatus)}
                                className="min-h-[32px] px-2.5 rounded-lg bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[11px] font-medium text-[var(--ex-ink-secondary)] hover:text-[var(--ex-ink)] cursor-pointer whitespace-nowrap"
                              >
                                Move to {nextStatus}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="space-y-4">
          {tasksByDate.length === 0 ? (
            <EmptyState
              title="No scheduled task deadlines"
              description="Tasks with deadlines will appear grouped by date here."
            />
          ) : (
            tasksByDate.map(([date, list]) => (
              <Card key={date} padding="md">
                <p className="font-heading text-sm font-semibold text-[var(--ex-primary)] mb-3 tabular-nums">
                  {date} {date === today ? '· Today' : date === tomorrow ? '· Tomorrow' : ''}
                </p>
                <div className="divide-y divide-[var(--ex-border)]">{list.map(renderTaskRow)}</div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'upcoming' && (
        <div className="space-y-4">
          {[
            { label: 'Today', items: data.tasks.filter((t) => t.deadline === today && t.status !== 'Done') },
            { label: 'Tomorrow', items: data.tasks.filter((t) => t.deadline === tomorrow && t.status !== 'Done') },
            { label: 'Later', items: data.tasks.filter((t) => t.deadline > tomorrow && t.status !== 'Done') },
          ].map((group) => (
            <Card key={group.label} padding="md">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-heading text-base font-semibold">{group.label}</h2>
                <span className="text-xs tabular-nums text-[var(--ex-ink-muted)]">
                  {group.items.length} tasks
                </span>
              </div>
              {group.items.length === 0 ? (
                <p className="text-sm text-[var(--ex-ink-muted)]">Nothing pending for {group.label.toLowerCase()}.</p>
              ) : (
                <div className="divide-y divide-[var(--ex-border)]">
                  {group.items.map(renderTaskRow)}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'recurring' && (
        <Card padding="md">
          <h2 className="font-heading text-base font-semibold mb-3">Recurring Routines</h2>
          {recurringTasks.length === 0 ? (
            <EmptyState
              title="No recurring tasks"
              description="Set a daily, weekly, or monthly schedule when creating a task."
              action={<Button onClick={() => setCreateOpen(true)}>Add recurring task</Button>}
            />
          ) : (
            <div className="divide-y divide-[var(--ex-border)]">
              {recurringTasks.map(renderTaskRow)}
            </div>
          )}
        </Card>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold">Completion Ratio</h2>
              <p className="text-xs text-[var(--ex-ink-secondary)] mt-0.5 tabular-nums">
                {completedCount} of {data.tasks.length} tasks completed
              </p>
            </div>
            <p className="font-heading text-3xl font-semibold tabular-nums">
              {data.tasks.length ? Math.round((completedCount / data.tasks.length) * 100) : 0}%
            </p>
            <ProgressBar value={completedCount} max={Math.max(data.tasks.length, 1)} />
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--ex-border)] text-xs">
              {PRIORITIES.map((p) => (
                <div key={p}>
                  <p className="text-[var(--ex-ink-muted)]">{p} priority</p>
                  <p className="font-heading text-lg font-semibold tabular-nums mt-0.5">
                    {data.tasks.filter((t) => t.priority === p).length}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card tone="sand" padding="md">
            <h2 className="font-heading text-base font-semibold mb-1">Tasks by Category</h2>
            <p className="text-xs text-[var(--ex-ink-secondary)] mb-4">
              Distribution across personal and discipline areas
            </p>
            <SimpleBarChart data={categoryChartData} multiColor />
          </Card>
        </div>
      )}

      {/* Task Creation Sheet */}
      <ModalSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Task"
        subtitle="Single-column mobile form for quick task capture."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="task-title">
              Task title
            </label>
            <input
              id="task-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Review weekly EUR/USD levels"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="task-desc">
              Notes
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context or steps"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass} htmlFor="task-priority">
                Priority
              </label>
              <SelectField
                id="task-priority"
                value={priority}
                onChange={(v) => setPriority(v as TaskPriority)}
                options={PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="task-category">
                Category
              </label>
              <SelectField
                id="task-category"
                value={category}
                onChange={(v) => setCategory(v as TaskCategory)}
                options={CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass} htmlFor="task-deadline">
                Deadline
              </label>
              <DatePickerField
                id="task-deadline"
                value={deadline}
                onChange={(d) => d && setDeadline(d)}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="task-reminder">
                Reminder time (optional)
              </label>
              <TimePickerField
                id="task-reminder"
                value={reminder}
                onChange={setReminder}
                placeholder="No reminder"
              />
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="task-recurrence">
              Recurrence
            </label>
            <SelectField
              id="task-recurrence"
              value={recurrence}
              onChange={(v) => setRecurrence(v as TaskRecurrence)}
              options={RECURRENCES.map((r) => ({ value: r, label: r }))}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="task-subtask">
              Subtasks
            </label>
            <div className="flex gap-2">
              <input
                id="task-subtask"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                placeholder="Add a subtask step"
                className={inputClass}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  if (!subtaskDraft.trim()) return;
                  setSubtasks((prev) => [...prev, subtaskDraft.trim()]);
                  setSubtaskDraft('');
                }}
              >
                Add
              </Button>
            </div>
            {subtasks.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-[var(--ex-ink-secondary)]">
                {subtasks.map((st, idx) => (
                  <li key={`${st}-${idx}`} className="flex items-center justify-between py-1">
                    <span>· {st}</span>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[var(--ex-negative)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save task</Button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
