import { create } from "zustand";

interface SyncStore {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncAt: string | null;
  syncError: string | null;
  setPendingCount: (count: number) => void;
  setIsSyncing: (val: boolean) => void;
  setLastSyncAt: (val: string) => void;
  setSyncError: (val: string | null) => void;
}

export const useSyncStore = create<SyncStore>()((set) => ({
  pendingCount: 0,
  isSyncing: false,
  lastSyncAt: null,
  syncError: null,
  setPendingCount: (count) => set({ pendingCount: count }),
  setIsSyncing: (val) => set({ isSyncing: val }),
  setLastSyncAt: (val) => set({ lastSyncAt: val }),
  setSyncError: (val) => set({ syncError: val }),
}));
