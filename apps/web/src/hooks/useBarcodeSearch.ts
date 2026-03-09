import { useQuery } from "@tanstack/react-query";
import type { BggSearchResult } from "@shooptrax/shared";
import { apiFetch } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

export interface BarcodeSearchResult {
  results: BggSearchResult[];
  productName: string | null;
}

export function useBarcodeSearch(upc: string | null) {
  const { serverUrl } = useAppStore();
  return useQuery<BarcodeSearchResult>({
    queryKey: ["games", "barcode", upc],
    queryFn: () => apiFetch<BarcodeSearchResult>(`/games/barcode/${upc}`),
    enabled: !!serverUrl && !!upc,
    staleTime: 30 * 24 * 60 * 60_000, // 30 days
  });
}
