import Dexie, { type Table } from 'dexie';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

export interface SyncQueueItem {
  id?: number;
  clientMutationId: string;
  entityType: string;
  entityId: string;
  action: 'upsert' | 'delete';
  payload?: Record<string, unknown>;
  clientUpdatedAt: string;
  expectedVersion?: number;
  status: 'pending' | 'failed';
  retryCount: number;
  lastError?: string;
}

export interface KeyValueRecord {
  key: string;
  value: string;
  updatedAt: string;
}

class ExecutionDexieDB extends Dexie {
  kv!: Table<KeyValueRecord, string>;
  syncQueue!: Table<SyncQueueItem, number>;

  constructor() {
    super('execution_local_v1');
    this.version(1).stores({
      kv: 'key, updatedAt',
      syncQueue: '++id, clientMutationId, entityType, entityId, status',
    });
  }
}

class LocalStoreService {
  private dexie: ExecutionDexieDB | null = null;
  private sqliteConn: SQLiteDBConnection | null = null;
  private initialized = false;

  private isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  async init(): Promise<void> {
    if (this.initialized) return;

    if (this.isNative()) {
      const sqlite = new SQLiteConnection(CapacitorSQLite);
      const ret = await sqlite.checkConnectionsConsistency();
      const isConn = (await sqlite.isConnection('execution_db', false)).result;
      if (ret.result && isConn) {
        this.sqliteConn = await sqlite.retrieveConnection('execution_db', false);
      } else {
        this.sqliteConn = await sqlite.createConnection('execution_db', false, 'no-encryption', 1, false);
      }
      await this.sqliteConn.open();
      await this.sqliteConn.execute(`
        CREATE TABLE IF NOT EXISTS kv (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sync_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          clientMutationId TEXT UNIQUE NOT NULL,
          entityType TEXT NOT NULL,
          entityId TEXT NOT NULL,
          action TEXT NOT NULL,
          payload TEXT,
          clientUpdatedAt TEXT NOT NULL,
          expectedVersion INTEGER,
          status TEXT NOT NULL DEFAULT 'pending',
          retryCount INTEGER NOT NULL DEFAULT 0,
          lastError TEXT
        );
      `);
    } else {
      this.dexie = new ExecutionDexieDB();
      await this.dexie.open();
    }

    this.initialized = true;
  }

  async getItem<T>(key: string): Promise<T | null> {
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      const res = await this.sqliteConn.query('SELECT value FROM kv WHERE key = ?', [key]);
      const row = res.values?.[0] as { value?: string } | undefined;
      return row?.value ? (JSON.parse(row.value) as T) : null;
    }
    const row = await this.dexie!.kv.get(key);
    return row?.value ? (JSON.parse(row.value) as T) : null;
  }

  async setItem<T>(key: string, value: T): Promise<void> {
    await this.init();
    const serialized = JSON.stringify(value);
    const now = new Date().toISOString();
    if (this.isNative() && this.sqliteConn) {
      await this.sqliteConn.run(
        'INSERT OR REPLACE INTO kv (key, value, updatedAt) VALUES (?, ?, ?)',
        [key, serialized, now]
      );
      return;
    }
    await this.dexie!.kv.put({ key, value: serialized, updatedAt: now });
  }

  async enqueueMutation(item: Omit<SyncQueueItem, 'id' | 'status' | 'retryCount'>): Promise<void> {
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      await this.sqliteConn.run(
        `INSERT OR IGNORE INTO sync_queue
          (clientMutationId, entityType, entityId, action, payload, clientUpdatedAt, expectedVersion, status, retryCount)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 0)`,
        [
          item.clientMutationId,
          item.entityType,
          item.entityId,
          item.action,
          item.payload ? JSON.stringify(item.payload) : null,
          item.clientUpdatedAt,
          item.expectedVersion ?? null,
        ]
      );
      return;
    }
    await this.dexie!.syncQueue.add({
      ...item,
      status: 'pending',
      retryCount: 0,
    });
  }

  async getPendingMutations(limit = 100): Promise<SyncQueueItem[]> {
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      const res = await this.sqliteConn.query(
        'SELECT * FROM sync_queue WHERE status = ? ORDER BY id ASC LIMIT ?',
        ['pending', limit]
      );
      return (res.values || []).map((row) => ({
        ...row,
        payload: row.payload ? JSON.parse(row.payload) : undefined,
      }));
    }
    return this.dexie!.syncQueue.where('status').equals('pending').limit(limit).toArray();
  }

  async removeMutations(clientMutationIds: string[]): Promise<void> {
    if (clientMutationIds.length === 0) return;
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      const placeholders = clientMutationIds.map(() => '?').join(',');
      await this.sqliteConn.run(
        `DELETE FROM sync_queue WHERE clientMutationId IN (${placeholders})`,
        clientMutationIds
      );
      return;
    }
    await this.dexie!.syncQueue.where('clientMutationId').anyOf(clientMutationIds).delete();
  }

  async markMutationFailed(clientMutationId: string, error: string): Promise<void> {
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      await this.sqliteConn.run(
        'UPDATE sync_queue SET retryCount = retryCount + 1, lastError = ? WHERE clientMutationId = ?',
        [error, clientMutationId]
      );
      return;
    }
    const existing = await this.dexie!.syncQueue.where('clientMutationId').equals(clientMutationId).first();
    if (existing?.id !== undefined) {
      await this.dexie!.syncQueue.update(existing.id, {
        retryCount: existing.retryCount + 1,
        lastError: error,
      });
    }
  }

  async getPendingCount(): Promise<number> {
    await this.init();
    if (this.isNative() && this.sqliteConn) {
      const res = await this.sqliteConn.query('SELECT COUNT(*) as cnt FROM sync_queue WHERE status = ?', ['pending']);
      return Number((res.values?.[0] as { cnt?: number } | undefined)?.cnt || 0);
    }
    return this.dexie!.syncQueue.where('status').equals('pending').count();
  }
}

export const localStore = new LocalStoreService();
