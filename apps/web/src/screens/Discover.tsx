import { useState, useEffect } from "react";
import { useServerGameSearch, useTopGames } from "../hooks/useGames";
import { useBggSearch } from "../hooks/useBgg";
import { useBarcodeSearch } from "../hooks/useBarcodeSearch";
import { GameCard } from "../components/GameCard";
import { Spinner } from "../components/Spinner";
import { BarcodeScanner } from "../components/BarcodeScanner";
import { useAppStore } from "../stores/useAppStore";

interface DiscoverProps {
  onOpenGame: (bggId: string, title: string) => void;
}

export function Discover({ onOpenGame }: DiscoverProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedUpc, setScannedUpc] = useState<string | null>(null);
  const { serverUrl } = useAppStore();
  const isSearching = query.length >= 2;
  const isDebouncing = query !== debouncedQuery && query.length >= 2;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: topGames, isLoading: topLoading } = useTopGames(50);
  const { data: catalogResults, isFetching: catalogFetching } = useServerGameSearch(debouncedQuery);
  const { data: bggResults, isFetching: bggFetching } = useBggSearch(debouncedQuery);
  const { data: barcodeData, isFetching: barcodeFetching } = useBarcodeSearch(scannedUpc);

  const isLoading = scannedUpc
    ? barcodeFetching
    : isSearching
    ? isDebouncing || catalogFetching || bggFetching
    : topLoading;

  // Deduplicate catalog + bgg results by bgg_id
  const bggIds = new Set((catalogResults ?? []).map((g) => g.bgg_id));
  const extraBgg = (bggResults ?? []).filter((b) => !bggIds.has(b.bgg_id));

  function handleBarcodeDetected(upc: string) {
    setScannerOpen(false);
    setScannedUpc(upc);
    setQuery("");
  }

  function clearBarcode() {
    setScannedUpc(null);
  }

  return (
    <div className="screen">
      <div className="screen-header">Discover</div>

      <div className="search-wrapper">
        <div className="search-row">
          <input
            className="search-input"
            type="search"
            placeholder="Search 160K+ games…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (scannedUpc) setScannedUpc(null);
            }}
          />
          <button
            className="scan-button"
            onClick={() => setScannerOpen(true)}
            aria-label="Scan barcode"
            title="Scan barcode"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7V5a2 2 0 0 1 2-2h2" />
              <path d="M17 3h2a2 2 0 0 1 2 2v2" />
              <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
              <line x1="7" y1="8" x2="7" y2="16" />
              <line x1="10" y1="8" x2="10" y2="16" />
              <line x1="13" y1="8" x2="13" y2="16" />
              <line x1="16" y1="8" x2="16" y2="16" />
            </svg>
          </button>
        </div>
      </div>

      {!serverUrl && (
        <div className="empty-state">Configure your server in Settings to browse and search games.</div>
      )}

      {serverUrl && isLoading && (
        <div className="empty-state"><Spinner size={24} /></div>
      )}

      {scannedUpc && !barcodeFetching && (
        <>
          <div className="section-title section-title-row">
            <span>
              {barcodeData?.productName
                ? `Barcode — ${barcodeData.productName}`
                : "Barcode scan"}
            </span>
            <button className="clear-button" onClick={clearBarcode}>Clear</button>
          </div>
          {(barcodeData?.results ?? []).length === 0 && (
            <div className="empty-state">No games found for this barcode.</div>
          )}
          {(barcodeData?.results ?? []).map((g) => (
            <GameCard
              key={g.bgg_id}
              title={g.title}
              year={g.year}
              onClick={() => onOpenGame(g.bgg_id, g.title)}
            />
          ))}
        </>
      )}

      {!scannedUpc && !isSearching && topGames && (
        <>
          <div className="section-title">Top Ranked</div>
          {topGames.map((g) => (
            <GameCard
              key={g.id}
              title={g.title}
              year={g.year}
              avgRating={g.avg_rating}
              bggRank={g.bgg_rank}
              thumbnailUrl={g.thumbnail_url}
              onClick={() => onOpenGame(g.bgg_id, g.title)}
            />
          ))}
        </>
      )}

      {!scannedUpc && isSearching && !catalogFetching && (catalogResults ?? []).length > 0 && (
        <>
          <div className="section-title">Catalog</div>
          {catalogResults!.map((g) => (
            <GameCard
              key={g.id}
              title={g.title}
              year={g.year}
              avgRating={g.avg_rating}
              bggRank={g.bgg_rank}
              thumbnailUrl={g.thumbnail_url}
              onClick={() => onOpenGame(g.bgg_id, g.title)}
            />
          ))}
        </>
      )}

      {!scannedUpc && isSearching && !bggFetching && extraBgg.length > 0 && (
        <>
          <div className="section-title">BoardGameGeek</div>
          {extraBgg.map((g) => (
            <GameCard
              key={g.bgg_id}
              title={g.title}
              year={g.year}
              onClick={() => onOpenGame(g.bgg_id, g.title)}
            />
          ))}
        </>
      )}

      {!scannedUpc && isSearching && !isDebouncing && !catalogFetching && !bggFetching &&
        (catalogResults ?? []).length === 0 && extraBgg.length === 0 && (
          <div className="empty-state">No results for "{debouncedQuery}"</div>
        )}

      {scannerOpen && (
        <BarcodeScanner
          onDetected={handleBarcodeDetected}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
