import { idbGetAll, idbDeleteByIds, idbCount, idbAdd } from "./idb";
import { apiFetch } from "./api";
import { useSyncStore } from "../stores/useSyncStore";
import { useAppStore } from "../stores/useAppStore";
import { SyncResponseSchema, type SyncQueueItem } from "@shooptrax/shared";
import { v4 as uuidv4 } from "uuid";

let _isSyncing = false;

export async function flushSyncQueue(): Promise<void> {
  const { serverUrl, apiKey, clientId } = useAppStore.getState();
  if (!serverUrl || !apiKey || _isSyncing) return;

  _isSyncing = true;
  useSyncStore.getState().setIsSyncing(true);
  useSyncStore.getState().setSyncError(null);

  try {
    const pending = await idbGetAll();
    if (pending.length === 0) {
      useSyncStore.getState().setPendingCount(0);
      return;
    }

    const batch = pending.slice(0, 100);
    const result = SyncResponseSchema.parse(
      await apiFetch("/sync", {
        method: "POST",
        body: JSON.stringify({ operations: batch, client_id: clientId }),
      })
    );

    const errorRecordIds = new Set(result.errors.map((e) => e.record_id));
    const successIds = batch.filter((p) => !errorRecordIds.has(p.record_id)).map((p) => p.id);
    await idbDeleteByIds(successIds);

    useSyncStore.getState().setPendingCount(await idbCount());
    useSyncStore.getState().setLastSyncAt(new Date().toISOString());
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    useSyncStore.getState().setSyncError(message);
  } finally {
    _isSyncing = false;
    useSyncStore.getState().setIsSyncing(false);
  }
}

export async function refreshPendingCount(): Promise<void> {
  try {
    const count = await idbCount();
    useSyncStore.getState().setPendingCount(count);
  } catch {
    // ignore
  }
}

export function buildSyncItem(
  operation: "INSERT" | "UPDATE" | "DELETE",
  tableName: "collection" | "players" | "plays" | "play_participants",
  recordId: string,
  payload: Record<string, unknown>
): SyncQueueItem {
  return {
    id: uuidv4(),
    operation,
    table_name: tableName,
    record_id: recordId,
    payload,
    created_at: new Date().toISOString(),
    attempts: 0,
  };
}

export async function enqueueOp(
  operation: "INSERT" | "UPDATE" | "DELETE",
  tableName: "collection" | "players" | "plays" | "play_participants",
  recordId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const item = buildSyncItem(operation, tableName, recordId, payload);
  await idbAdd(item);
  useSyncStore.getState().setPendingCount(await idbCount());
}

export async function restoreFromServer(): Promise<void> {
  const backup = await apiFetch<{
    collection: Record<string, unknown>[];
    players: Record<string, unknown>[];
    plays: Record<string, unknown>[];
    play_participants: Record<string, unknown>[];
  }>("/backup");

  // Clear the local sync queue since we're doing a full restore
  const pending = await idbGetAll();
  await idbDeleteByIds(pending.map((p) => p.id));
  useSyncStore.getState().setPendingCount(0);

  return backup as unknown as void; // backup data returned for caller to use
}

// Re-export for use in Settings restore flow
export { restoreFromServer as fetchBackup };
export type BackupData = {
  collection: Record<string, unknown>[];
  players: Record<string, unknown>[];
  plays: Record<string, unknown>[];
  play_participants: Record<string, unknown>[];
};
