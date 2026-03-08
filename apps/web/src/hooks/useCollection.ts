import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { v5 as uuidv5 } from "uuid";
import type { CollectionEntryWithGame, CollectionStatus } from "@shooptrax/shared";
import { apiFetch } from "../services/api";
import { enqueueOp, flushSyncQueue } from "../services/sync";
import { useAppStore } from "../stores/useAppStore";

const BGG_UUID_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

function isOnline() {
  return navigator.onLine;
}

export function useCollection() {
  const { serverUrl } = useAppStore();
  return useQuery<CollectionEntryWithGame[]>({
    queryKey: ["collection"],
    queryFn: async () => {
      const data = await apiFetch<{ entries: CollectionEntryWithGame[] }>("/collection");
      return data.entries;
    },
    staleTime: 30_000,
    enabled: !!serverUrl,
  });
}

export function useIsInCollection(gameId: string | undefined) {
  const { data } = useCollection();
  if (!gameId || !data) return null;
  return data.find((e) => e.game_id === gameId) ?? null;
}

export function useAddToCollection() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ bggId, gameId, status }: { bggId: string; gameId: string; status: CollectionStatus }) => {
      const id = uuidv5(bggId, BGG_UUID_NAMESPACE);
      const now = new Date().toISOString();
      const entry = { id, game_id: gameId, status, added_at: now, updated_at: now };

      if (isOnline()) {
        await apiFetch("/collection", { method: "POST", body: JSON.stringify(entry) });
        flushSyncQueue();
      } else {
        await enqueueOp("INSERT", "collection", id, entry);
      }
      return entry;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collection"] });
    },
  });
}

export function useRemoveFromCollection() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (isOnline()) {
        await apiFetch(`/collection/${id}`, { method: "DELETE" });
        flushSyncQueue();
      } else {
        await enqueueOp("DELETE", "collection", id, {});
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collection"] });
    },
  });
}
