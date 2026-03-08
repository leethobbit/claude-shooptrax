import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";
import type { PlayWithParticipants, Player, LogPlayInput } from "@shooptrax/shared";
import { apiFetch } from "../services/api";
import { enqueueOp, flushSyncQueue } from "../services/sync";
import { useAppStore } from "../stores/useAppStore";

function isOnline() {
  return navigator.onLine;
}

export function usePlays(gameId?: string) {
  const { serverUrl } = useAppStore();
  const path = gameId ? `/plays?game_id=${gameId}&limit=50` : "/plays?limit=50";
  return useQuery<PlayWithParticipants[]>({
    queryKey: ["plays", gameId ?? "all"],
    queryFn: async () => {
      const data = await apiFetch<{ plays: PlayWithParticipants[] }>(path);
      return data.plays;
    },
    enabled: !!serverUrl,
  });
}

export function usePlayers() {
  const { serverUrl } = useAppStore();
  return useQuery<Player[]>({
    queryKey: ["players"],
    queryFn: async () => {
      const data = await apiFetch<{ players: Player[] }>("/players");
      return data.players;
    },
    staleTime: 60_000,
    enabled: !!serverUrl,
  });
}

export function useCreatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const id = uuidv4();
      const now = new Date().toISOString();
      const player = { id, name, created_at: now, updated_at: now };

      if (isOnline()) {
        await apiFetch("/players", { method: "POST", body: JSON.stringify(player) });
        flushSyncQueue();
      } else {
        await enqueueOp("INSERT", "players", id, player);
      }
      return player;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["players"] });
    },
  });
}

export function useLogPlay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LogPlayInput) => {
      if (isOnline()) {
        const result = await apiFetch<{ id: string }>("/plays", {
          method: "POST",
          body: JSON.stringify(input),
        });
        flushSyncQueue();
        return result.id;
      } else {
        // Offline: enqueue play + participants
        const playId = uuidv4();
        const now = new Date().toISOString();
        const play = {
          id: playId,
          game_id: input.game_id,
          played_at: input.played_at,
          duration_minutes: input.duration_minutes,
          location: input.location,
          notes: input.notes,
          created_at: now,
          updated_at: now,
          synced_at: null,
        };
        await enqueueOp("INSERT", "plays", playId, play);

        for (const p of input.participants) {
          const ppId = uuidv4();
          await enqueueOp("INSERT", "play_participants", ppId, {
            id: ppId,
            play_id: playId,
            player_id: p.player_id,
            score: p.score,
            is_winner: p.is_winner,
          });
        }

        return playId;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plays"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
