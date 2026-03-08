import { useQuery } from "@tanstack/react-query";
import type { GameSearchResult } from "@shooptrax/shared";
import { apiFetch } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

export function useServerGameSearch(query: string) {
  const { serverUrl } = useAppStore();
  return useQuery<GameSearchResult[]>({
    queryKey: ["games", "search", query],
    queryFn: async () => {
      const data = await apiFetch<{ results: GameSearchResult[] }>(
        `/games/search?q=${encodeURIComponent(query)}&limit=30`
      );
      return data.results;
    },
    enabled: !!serverUrl && query.length >= 2,
    staleTime: 60_000,
  });
}

export function useTopGames(limit = 20, offset = 0) {
  const { serverUrl } = useAppStore();
  return useQuery<GameSearchResult[]>({
    queryKey: ["games", "browse", limit, offset],
    queryFn: async () => {
      const data = await apiFetch<{ results: GameSearchResult[] }>(
        `/games/browse?sort=rank&limit=${limit}&offset=${offset}`
      );
      return data.results;
    },
    enabled: !!serverUrl,
    staleTime: 5 * 60_000,
  });
}
