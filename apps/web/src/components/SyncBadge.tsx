import { useSyncStore } from "../stores/useSyncStore";

export function SyncBadge() {
  const { pendingCount, isSyncing } = useSyncStore();

  if (isSyncing) {
    return (
      <span className="badge badge-blue" style={{ fontSize: 11 }}>
        Syncing…
      </span>
    );
  }

  if (pendingCount > 0) {
    return (
      <span className="badge badge-amber" style={{ fontSize: 11 }}>
        {pendingCount} pending
      </span>
    );
  }

  return null;
}
