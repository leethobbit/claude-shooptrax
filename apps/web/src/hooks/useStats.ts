import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

export interface StatsData {
  total_plays: number;
  total_owned: number;
  top_games: Array<{ game_id: string; title: string; play_count: number; last_played: string }>;
  player_stats: Array<{ player_id: string; name: string; play_count: number; win_count: number; win_rate: number }>;
}

export function useStats(since?: string) {
  const { serverUrl } = useAppStore();
  return useQuery<StatsData>({
    queryKey: ["stats", since ?? "all"],
    queryFn: () => {
      const url = since ? `/stats?since=${encodeURIComponent(since)}` : "/stats";
      return apiFetch<StatsData>(url);
    },
    enabled: !!serverUrl,
    staleTime: 60_000,
  });
}
