import { useQuery } from "@tanstack/react-query";
import type { BggSearchResult, BggGameDetail } from "@shooptrax/shared";
import { apiFetch } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

export function useBggSearch(query: string) {
  const { serverUrl } = useAppStore();
  return useQuery<BggSearchResult[]>({
    queryKey: ["bgg", "search", query],
    queryFn: async () => {
      const data = await apiFetch<{ results: BggSearchResult[] }>(
        `/bgg/search?q=${encodeURIComponent(query)}`
      );
      return data.results;
    },
    enabled: !!serverUrl && query.length >= 2,
    staleTime: 24 * 60 * 60_000,
  });
}

export function useBggGameDetail(bggId: string | null | undefined) {
  const { serverUrl } = useAppStore();
  return useQuery<BggGameDetail>({
    queryKey: ["bgg", "game", bggId],
    queryFn: () => apiFetch<BggGameDetail>(`/bgg/game/${bggId}`),
    enabled: !!serverUrl && !!bggId,
    staleTime: 7 * 24 * 60 * 60_000,
  });
}
