import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import { AuthenticatedRequest, requireAuth } from './auth.js';

const router = Router();
router.use(requireAuth);

const ENTITY_MODEL_MAP = {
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
} as const;

type EntityType = keyof typeof ENTITY_MODEL_MAP;

const mutationSchema = z.object({
  clientMutationId: z.string().min(1).max(128),
  entityType: z.enum(Object.keys(ENTITY_MODEL_MAP) as [EntityType, ...EntityType[]]),
  entityId: z.string().min(1).max(128),
  action: z.enum(['upsert', 'delete']),
  payload: z.record(z.string(), z.unknown()).optional(),
  clientUpdatedAt: z.string().datetime().optional(),
  expectedVersion: z.number().int().nonnegative().optional(),
});

const pushSchema = z.object({
  mutations: z.array(mutationSchema).max(200),
});

router.post('/push', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const parsed = pushSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid sync payload', details: parsed.error.flatten() });
    return;
  }

  const results: Array<{
    clientMutationId: string;
    status: 'applied' | 'duplicate' | 'conflict' | 'error';
    serverVersion?: number;
    error?: string;
  }> = [];

  for (const mut of parsed.data.mutations) {
    try {
      const existingLog = await prisma.syncLog.findUnique({
        where: { clientMutationId: mut.clientMutationId },
      });

      if (existingLog) {
        results.push({ clientMutationId: mut.clientMutationId, status: 'duplicate' });
        continue;
      }

      const modelName = ENTITY_MODEL_MAP[mut.entityType];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const delegate = (prisma as any)[modelName];

      const existingRecord = await delegate.findFirst({
        where: { id: mut.entityId, userId },
      });

      if (
        existingRecord &&
        mut.expectedVersion !== undefined &&
        existingRecord.version > mut.expectedVersion
      ) {
        // Last-write-wins check: if client timestamp is older than server, report conflict
        const serverTime = new Date(existingRecord.updatedAt).getTime();
        const clientTime = mut.clientUpdatedAt ? new Date(mut.clientUpdatedAt).getTime() : 0;
        if (clientTime < serverTime) {
          results.push({
            clientMutationId: mut.clientMutationId,
            status: 'conflict',
            serverVersion: existingRecord.version,
          });
          continue;
        }
      }

      let nextVersion = existingRecord ? existingRecord.version + 1 : 1;

      if (mut.action === 'delete') {
        if (existingRecord) {
          await delegate.update({
            where: { id: mut.entityId },
            data: { deletedAt: new Date(), version: nextVersion },
          });
        }
      } else {
        const safePayload = { ...(mut.payload || {}) };
        delete safePayload.id;
        delete safePayload.userId;
        delete safePayload.version;
        delete safePayload.createdAt;
        delete safePayload.updatedAt;

        if (existingRecord) {
          await delegate.update({
            where: { id: mut.entityId },
            data: { ...safePayload, deletedAt: null, version: nextVersion },
          });
        } else {
          await delegate.create({
            data: { ...safePayload, id: mut.entityId, userId, version: 1 },
          });
          nextVersion = 1;
        }
      }

      await prisma.syncLog.create({
        data: {
          userId,
          clientMutationId: mut.clientMutationId,
          entityType: mut.entityType,
          entityId: mut.entityId,
          action: mut.action,
        },
      });

      results.push({
        clientMutationId: mut.clientMutationId,
        status: 'applied',
        serverVersion: nextVersion,
      });
    } catch (err) {
      results.push({
        clientMutationId: mut.clientMutationId,
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown sync error',
      });
    }
  }

  res.json({ serverTime: new Date().toISOString(), results });
});

router.get('/pull', async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const sinceParam = typeof req.query.since === 'string' ? req.query.since : undefined;
  const sinceDate = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam) : new Date(0);

  const where = { userId, updatedAt: { gt: sinceDate } };

  const [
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
    weeklyCodingBlocks,
    codingNotes,
    tradingPairs,
    tradingStrategies,
    tradeJournal,
    notes,
  ] = await Promise.all([
    prisma.task.findMany({ where }),
    prisma.goal.findMany({ where }),
    prisma.calendarEvent.findMany({ where }),
    prisma.gymRunningDay.findMany({ where }),
    prisma.workoutExercise.findMany({ where }),
    prisma.workoutLog.findMany({ where }),
    prisma.weightEntry.findMany({ where }),
    prisma.nutritionEntry.findMany({ where }),
    prisma.codingGoal.findMany({ where }),
    prisma.learningTopic.findMany({ where }),
    prisma.codingPractice.findMany({ where }),
    prisma.codingProject.findMany({ where }),
    prisma.weeklyCodingBlock.findMany({ where }),
    prisma.codingNote.findMany({ where }),
    prisma.tradingPair.findMany({ where }),
    prisma.tradingStrategy.findMany({ where }),
    prisma.tradeJournalEntry.findMany({ where }),
    prisma.note.findMany({ where }),
  ]);

  res.json({
    serverTime: new Date().toISOString(),
    changes: {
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
      weeklyCodingBlocks,
      codingNotes,
      tradingPairs,
      tradingStrategies,
      tradeJournal,
      notes,
    },
  });
});

export default router;
