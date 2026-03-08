import { useState } from "react";
import { useServerGameSearch, useTopGames } from "../hooks/useGames";
import { useBggSearch } from "../hooks/useBgg";
import { GameCard } from "../components/GameCard";
import { Spinner } from "../components/Spinner";
import { useAppStore } from "../stores/useAppStore";

interface DiscoverProps {
  onOpenGame: (bggId: string, title: string) => void;
}

export function Discover({ onOpenGame }: DiscoverProps) {
  const [query, setQuery] = useState("");
  const { serverUrl } = useAppStore();
  const isSearching = query.length >= 2;

  const { data: topGames, isLoading: topLoading } = useTopGames(50);
  const { data: catalogResults, isFetching: catalogFetching } = useServerGameSearch(query);
  const { data: bggResults, isFetching: bggFetching } = useBggSearch(query);

  const isLoading = isSearching ? (catalogFetching || bggFetching) : topLoading;

  // Deduplicate catalog + bgg results by bgg_id
  const bggIds = new Set((catalogResults ?? []).map((g) => g.bgg_id));
  const extraBgg = (bggResults ?? []).filter((b) => !bggIds.has(b.bgg_id));

  return (
    <div className="screen">
      <div className="screen-header">Discover</div>

      <div className="search-wrapper">
        <input
          className="search-input"
          type="search"
          placeholder="Search 160K+ games…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {!serverUrl && (
        <div className="empty-state">Configure your server in Settings to browse and search games.</div>
      )}

      {serverUrl && isLoading && (
        <div className="empty-state"><Spinner size={24} /></div>
      )}

      {!isSearching && topGames && (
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

      {isSearching && !catalogFetching && (catalogResults ?? []).length > 0 && (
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

      {isSearching && !bggFetching && extraBgg.length > 0 && (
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

      {isSearching && !catalogFetching && !bggFetching &&
        (catalogResults ?? []).length === 0 && extraBgg.length === 0 && (
          <div className="empty-state">No results for "{query}"</div>
        )}
    </div>
  );
}
