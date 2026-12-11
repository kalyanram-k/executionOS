import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from './db.ts';
import { AuthenticatedRequest, requireAuth } from './auth.js';

const router = Router();
router.use(requireAuth);

const ENTITY_MODEL_MAP: Record<string, string> = {
  task: 'task',
  goal: 'goal',
  calendarEvent: 'calendarEvent',
  gymRunningDay: 'gymRunningDay',
  workoutExercise: 'workoutExercise',
  workoutLog: 'workoutLog',
  weightEntry: 'weightEntry',
  nutritionEntry: 'nutritionEntry',
  codingGoal: 'codingGoal',
  learningTopic: 'learningTopic',
  codingPractice: 'codingPractice',
  codingProject: 'codingProject',
  weeklyCodingBlock: 'weeklyCodingBlock',
  codingNote: 'codingNote',
  tradingPair: 'tradingPair',
  tradingStrategy: 'tradingStrategy',
  tradeJournalEntry: 'tradeJournalEntry',
  note: 'note',
};

const ENTITY_ALLOWED_FIELDS: Record<string, Set<string>> = {
  task: new Set(['title', 'priority', 'status', 'deadline', 'category', 'subtasks',  'goalId']),
  goal: new Set(['title', 'horizon', 'category', 'priority', 'deadline', 'progress', 'milestones']),
  calendarEvent: new Set(['title', 'type', 'startAt', 'endAt',  'linkedEntityType', 'linkedEntityId']),
  gymRunningDay: new Set(['date', 'rounds', 'completed']),
  workoutExercise: new Set(['bodyPart', 'name', 'sets', 'reps', 'weightKg', 'completed']),
  workoutLog: new Set(['date', 'bodyPart', 'title', 'exercisesCompleted', 'totalSets', 'notes']),
  weightEntry: new Set(['date', 'weightKg']),
  nutritionEntry: new Set(['date', 'mealName', 'calories', 'proteinG', 'carbsG', 'fatsG']),
  codingGoal: new Set(['title', 'milestones', 'completed']),
  learningTopic: new Set(['title', 'category', 'progress', 'status', 'notes']),
  codingPractice: new Set(['platform', 'title', 'difficulty', 'topic', 'date']),
  codingProject: new Set(['name', 'stack', 'status', 'repoUrl', 'progress', 'notes']),
  weeklyCodingBlock: new Set(['dayOfWeek', 'title', 'isFixed', 'startTime', 'endTime']),
  codingNote: new Set(['title', 'content', 'tags']),
  tradingPair: new Set(['symbol', 'isActive']),
  tradingStrategy: new Set(['name', 'entryRules', 'exitRules', 'defaultRR', 'isActive', 'effectiveFrom', 'effectiveTo']),
  tradeJournalEntry: new Set(['pair', 'direction', 'rr', 'result', 'followedRules', 'notes', 'tradedAt']),
  note: new Set(['title', 'content', 'folder', 'tags', 'pinned']),
};

function toDateOrNull(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (typeof val === 'string' || typeof val === 'number') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function normalizePayload(entityType: string, raw: Record<string, unknown>): Record<string, unknown> {
  const input = { ...raw };

  // Frontend-to-Prisma field mappings
  if (entityType === 'goal') {
    if (input.deadline === undefined && input.targetDate !== undefined) {
      input.deadline = input.targetDate;
    }
    if (input.deadline !== undefined) {
      input.deadline = toDateOrNull(input.deadline);
    }
  } else if (entityType === 'calendarEvent') {
    if (input.type === undefined && input.section !== undefined) {
      input.type = input.section;
    }
    if (input.startAt === undefined && typeof input.date === 'string') {
      const time = typeof input.startTime === 'string' ? input.startTime : '09:00';
      input.startAt = toDateOrNull(`${input.date}T${time}:00.000Z`) ?? new Date();
    } else if (input.startAt !== undefined) {
      input.startAt = toDateOrNull(input.startAt) ?? new Date();
    }
    if (input.endAt === undefined && typeof input.date === 'string' && typeof input.endTime === 'string') {
      input.endAt = toDateOrNull(`${input.date}T${input.endTime}:00.000Z`);
    } else if (input.endAt !== undefined) {
      input.endAt = toDateOrNull(input.endAt);
    }
  } else if (entityType === 'workoutExercise') {
    if (input.bodyPart === undefined) {
      input.bodyPart = typeof input.dayOfWeek === 'string' ? input.dayOfWeek : 'Full Body';
    }
    if (input.sets === undefined && input.targetSets !== undefined) {
      input.sets = Number(input.targetSets) || 3;
    }
    if (input.reps === undefined && input.targetReps !== undefined) {
      input.reps = parseInt(String(input.targetReps), 10) || 10;
    }
  } else if (entityType === 'workoutLog') {
    if (input.exercisesCompleted !== undefined) {
      input.exercisesCompleted = Number(input.exercisesCompleted) || 0;
    }
    if (input.totalSets !== undefined) {
      input.totalSets = Number(input.totalSets) || 0;
    }
  } else if (entityType === 'task' && input.deadline !== undefined) {
    input.deadline = toDateOrNull(input.deadline);
  } else if (entityType === 'codingPractice') {
    if (input.title === undefined && typeof input.problemTitle === 'string') {
      input.title = input.problemTitle;
    }
    if (input.date === undefined && typeof input.solvedAt === 'string') {
      input.date = input.solvedAt.slice(0, 10);
    }
  } else if (entityType === 'weeklyCodingBlock') {
    if (input.dayOfWeek === undefined && typeof input.day === 'string') {
      const dayMap: Record<string, number> = {
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
        Sun: 7,
      };
      input.dayOfWeek = dayMap[input.day] ?? 1;
    } else if (input.dayOfWeek !== undefined) {
      input.dayOfWeek = Number(input.dayOfWeek) || 1;
    }
    if (input.isFixed === undefined && input.scheduleType !== undefined) {
      input.isFixed = input.scheduleType === 'Fixed';
    }
    if ((input.startTime === undefined || input.endTime === undefined) && typeof input.timeLabel === 'string') {
      const parts = input.timeLabel.split('-').map((s) => s.trim());
      if (input.startTime === undefined) input.startTime = parts[0] || '09:00';
      if (input.endTime === undefined) input.endTime = parts[1] || '10:00';
    }
    if (input.startTime === undefined) input.startTime = '09:00';
    if (input.endTime === undefined) input.endTime = '10:00';
  } else if (entityType === 'tradingStrategy') {
    if (input.entryRules === undefined && input.rules !== undefined) {
      input.entryRules = Array.isArray(input.rules) ? input.rules.join('\n') : String(input.rules);
    }
    if (input.isActive === undefined && input.active !== undefined) {
      input.isActive = Boolean(input.active);
    }
    if (input.effectiveFrom !== undefined) {
      input.effectiveFrom = toDateOrNull(input.effectiveFrom) ?? new Date();
    }
    if (input.effectiveTo !== undefined) {
      input.effectiveTo = toDateOrNull(input.effectiveTo);
    }
  } else if (entityType === 'tradeJournalEntry') {
    if (input.followedRules === undefined && input.rulesFollowed !== undefined) {
      input.followedRules = Boolean(input.rulesFollowed);
    }
    if (input.tradedAt === undefined && typeof input.date === 'string') {
      input.tradedAt = toDateOrNull(input.date) ?? new Date();
    } else if (input.tradedAt !== undefined) {
      input.tradedAt = toDateOrNull(input.tradedAt) ?? new Date();
    }
  }

  const allowed = ENTITY_ALLOWED_FIELDS[entityType];
  if (!allowed) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (allowed.has(k) && v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

const upsertSchema = z.object({
  id: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
});

const settingsSchema = z.object({
  dashboardWidgets: z.array(z.unknown()).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

const DAY_OF_WEEK_LABELS: Record<number, 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

// GET /api/workspace - Load all user-owned records from Supabase PostgreSQL
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  try {
    const where = { userId, deletedAt: null };

    const tasks = await prisma.task.findMany({ where });
    const goals = await prisma.goal.findMany({ where });
    const calendarEvents = await prisma.calendarEvent.findMany({ where });
    const gymRunningDays = await prisma.gymRunningDay.findMany({ where });
    const workoutExercises = await prisma.workoutExercise.findMany({ where });
    const workoutLogs = await prisma.workoutLog.findMany({ where });
    const weightEntries = await prisma.weightEntry.findMany({ where });
    const nutritionEntries = await prisma.nutritionEntry.findMany({ where });
    const codingGoals = await prisma.codingGoal.findMany({ where });
    const learningTopics = await prisma.learningTopic.findMany({ where });
    const codingPractices = await prisma.codingPractice.findMany({ where });
    const codingProjects = await prisma.codingProject.findMany({ where });
    const weeklyCodingBlocks = await prisma.weeklyCodingBlock.findMany({ where });
    const codingNotes = await prisma.codingNote.findMany({ where });
    const tradingPairs = await prisma.tradingPair.findMany({ where });
    const tradingStrategies = await prisma.tradingStrategy.findMany({ where });
    const tradeJournal = await prisma.tradeJournalEntry.findMany({ where });
    const notes = await prisma.note.findMany({ where });
    const settings = await prisma.userSettings.findUnique({ where: { userId } });

    res.json({
      tasks,
      goals,
      calendarEvents,
      gymRunningDays,
      workoutExercises,
      workoutLogs,
      weightEntries,
      nutritionEntries,
      codingGoals,
      learningTopics,
      codingPractices,
      codingProjects,
      weeklyCodingBlocks: weeklyCodingBlocks.map((b) => ({
        ...b,
        day: DAY_OF_WEEK_LABELS[b.dayOfWeek] ?? 'Mon',
        scheduleType: b.isFixed ? 'Fixed' : 'Flexible',
        timeLabel: `${b.startTime} - ${b.endTime}`,
      })),
      codingNotes,
      tradingPairs,
      tradingStrategies,
      tradeJournal,
      notes,
      settings: settings
        ? {
            dashboardWidgets: settings.dashboardWidgets,
            preferences: settings.preferences,
          }
        : null,
    });
  } catch (err) {
    console.error('[Workspace] Failed to load workspace:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'Failed to load workspace data from database.' });
  }
});

// PUT /api/workspace/settings - Persist dashboardWidgets & user preferences
router.put('/settings', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload', details: parsed.error.flatten() });
    return;
  }

  try {
    const updated = await prisma.userSettings.upsert({
      where: { userId },
      create: {
        userId,
        dashboardWidgets: (parsed.data.dashboardWidgets ?? []) as object,
        preferences: (parsed.data.preferences ?? {}) as object,
      },
      update: {
        ...(parsed.data.dashboardWidgets !== undefined
          ? { dashboardWidgets: parsed.data.dashboardWidgets as object }
          : {}),
        ...(parsed.data.preferences !== undefined
          ? { preferences: parsed.data.preferences as object }
          : {}),
      },
    });
    res.json({ settings: updated });
  } catch (err) {
    console.error('[Workspace] Failed to save settings:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'Failed to save user settings.' });
  }
});

// POST /api/workspace/:entityType - Create or upsert a user-owned record
router.post('/:entityType', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const modelName = ENTITY_MODEL_MAP[req.params.entityType];
  if (!modelName) {
    res.status(400).json({ error: `Unsupported entity type: ${req.params.entityType}` });
    return;
  }

  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid entity payload', details: parsed.error.flatten() });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const delegate = (prisma as any)[modelName];
    const existing = await delegate.findFirst({ where: { id: parsed.data.id } });
    if (existing && existing.userId !== userId) {
      res.status(403).json({ error: 'Forbidden: record belongs to another user.' });
      return;
    }

    const dataFields = normalizePayload(req.params.entityType, parsed.data.payload);

    const record = await delegate.upsert({
      where: { id: parsed.data.id },
      create: {
        id: parsed.data.id,
        userId,
        ...dataFields,
        version: 1,
      },
      update: {
        ...dataFields,
        deletedAt: null,
        version: existing ? existing.version + 1 : 1,
      },
    });

    res.status(201).json({ record });
  } catch (err) {
    console.error(`[Workspace] Upsert ${modelName} failed:`, err instanceof Error ? err.message : err);
    res.status(500).json({ error: `Failed to save ${req.params.entityType}.` });
  }
});

// PUT /api/workspace/:entityType/:id - Update a user-owned record
router.put('/:entityType/:id', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const modelName = ENTITY_MODEL_MAP[req.params.entityType];
  if (!modelName) {
    res.status(400).json({ error: `Unsupported entity type: ${req.params.entityType}` });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const delegate = (prisma as any)[modelName];
    const existing = await delegate.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }

    const dataFields = normalizePayload(req.params.entityType, req.body as Record<string, unknown>);

    const record = await delegate.update({
      where: { id: req.params.id },
      data: {
        ...dataFields,
        version: existing.version + 1,
      },
    });

    res.json({ record });
  } catch (err) {
    console.error(`[Workspace] Update ${modelName} failed:`, err instanceof Error ? err.message : err);
    res.status(500).json({ error: `Failed to update ${req.params.entityType}.` });
  }
});

// DELETE /api/workspace/:entityType/:id - Soft-delete a user-owned record
router.delete('/:entityType/:id', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const modelName = ENTITY_MODEL_MAP[req.params.entityType];
  if (!modelName) {
    res.status(400).json({ error: `Unsupported entity type: ${req.params.entityType}` });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const delegate = (prisma as any)[modelName];
    const existing = await delegate.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }

    await delegate.update({
      where: { id: req.params.id },
      data: {
        deletedAt: new Date(),
        version: existing.version + 1,
      },
    });

    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error(`[Workspace] Delete ${modelName} failed:`, err instanceof Error ? err.message : err);
    res.status(500).json({ error: `Failed to delete ${req.params.entityType}.` });
  }
});

export default router;
