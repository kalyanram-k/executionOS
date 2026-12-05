import { Network } from '@capacitor/network';
import { apiFetch, getAccessToken } from './apiClient';
import { localStore } from './localStore';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncStatusSnapshot {
  state: SyncState;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

type StatusListener = (status: SyncStatusSnapshot) => void;

const LAST_SYNC_KEY = 'exec_last_synced_at';

class SyncEngineService {
  private listeners = new Set<StatusListener>();
  private status: SyncStatusSnapshot = {
    state: 'idle',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  private started = false;
  private syncing = false;

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  private emit(partial: Partial<SyncStatusSnapshot>): void {
    this.status = { ...this.status, ...partial };
    for (const listener of this.listeners) {
      listener(this.status);
    }
  }

  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;

    const lastSyncedAt = await localStore.getItem<string>(LAST_SYNC_KEY);
    const pendingCount = await localStore.getPendingCount();
    const netStatus = await Network.getStatus();

    this.emit({
      lastSyncedAt,
      pendingCount,
      state: netStatus.connected ? 'idle' : 'offline',
    });

    Network.addListener('networkStatusChange', (s) => {
      if (s.connected) {
        this.emit({ state: 'idle' });
        void this.syncNow();
      } else {
        this.emit({ state: 'offline' });
      }
    });
  }

  async enqueue(
    entityType: string,
    entityId: string,
    action: 'upsert' | 'delete',
    payload?: Record<string, unknown>,
    expectedVersion?: number
  ): Promise<void> {
    await localStore.enqueueMutation({
      clientMutationId: crypto.randomUUID(),
      entityType,
      entityId,
      action,
      payload,
      clientUpdatedAt: new Date().toISOString(),
      expectedVersion,
    });
    const pendingCount = await localStore.getPendingCount();
    this.emit({ pendingCount });
    void this.syncNow();
  }

  async syncNow(): Promise<void> {
    if (this.syncing) return;
    const token = await getAccessToken();
    if (!token) return;

    const net = await Network.getStatus();
    if (!net.connected) {
      this.emit({ state: 'offline' });
      return;
    }

    this.syncing = true;
    this.emit({ state: 'syncing', lastError: null });

    try {
      const pending = await localStore.getPendingMutations(100);
      if (pending.length > 0) {
        const pushRes = await apiFetch('/api/sync/push', {
          method: 'POST',
          body: JSON.stringify({
            mutations: pending.map((m) => ({
              clientMutationId: m.clientMutationId,
              entityType: m.entityType,
              entityId: m.entityId,
              action: m.action,
              payload: m.payload,
              clientUpdatedAt: m.clientUpdatedAt,
              expectedVersion: m.expectedVersion,
            })),
          }),
        });

        if (!pushRes.ok) {
          throw new Error(`Push failed with status ${pushRes.status}`);
        }

        const pushData = (await pushRes.json()) as {
          results: Array<{ clientMutationId: string; status: string; error?: string }>;
        };

        const toRemove: string[] = [];
        for (const r of pushData.results) {
          if (r.status === 'applied' || r.status === 'duplicate' || r.status === 'conflict') {
            toRemove.push(r.clientMutationId);
          } else {
            await localStore.markMutationFailed(r.clientMutationId, r.error || 'Sync error');
          }
        }
        await localStore.removeMutations(toRemove);
      }

      const since = this.status.lastSyncedAt || new Date(0).toISOString();
      const pullRes = await apiFetch(`/api/sync/pull?since=${encodeURIComponent(since)}`);
      if (pullRes.ok) {
        const pullData = (await pullRes.json()) as { serverTime: string };
        await localStore.setItem(LAST_SYNC_KEY, pullData.serverTime);
        this.emit({ lastSyncedAt: pullData.serverTime });
      }

      const pendingCount = await localStore.getPendingCount();
      this.emit({ state: 'idle', pendingCount, lastError: null });
    } catch (err) {
      const pendingCount = await localStore.getPendingCount();
      this.emit({
        state: 'error',
        pendingCount,
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    } finally {
      this.syncing = false;
    }
  }
}

export const syncEngine = new SyncEngineService();
