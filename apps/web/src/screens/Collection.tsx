import { useState } from "react";
import { useCollection } from "../hooks/useCollection";
import { useServerGameSearch } from "../hooks/useGames";
import { GameCard } from "../components/GameCard";
import { Spinner } from "../components/Spinner";

interface CollectionProps {
  onOpenGame: (bggId: string, title: string) => void;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  owned: { label: "Owned", cls: "badge-green" },
  wishlist: { label: "Wishlist", cls: "badge-blue" },
  played_only: { label: "Played", cls: "badge-gray" },
};

export function Collection({ onOpenGame }: CollectionProps) {
  const [query, setQuery] = useState("");
  const { data: collection, isLoading } = useCollection();
  const { data: searchResults, isFetching: searching } = useServerGameSearch(query);

  const isSearching = query.length >= 2;
  const results = isSearching ? searchResults : undefined;

  return (
    <div className="screen">
      <div className="screen-header">Collection</div>

      <div className="search-wrapper">
        <input
          className="search-input"
          type="search"
          placeholder="Search games…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {isSearching && searching && (
        <div className="empty-state"><Spinner /></div>
      )}

      {isSearching && !searching && results && results.length === 0 && (
        <div className="empty-state">No results for "{query}"</div>
      )}

      {isSearching && results && results.map((g) => (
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

      {!isSearching && isLoading && (
        <div className="empty-state"><Spinner size={24} /></div>
      )}

      {!isSearching && !isLoading && (collection?.length ?? 0) === 0 && (
        <div className="empty-state">
          Your collection is empty. Search for a game to add it!
        </div>
      )}

      {!isSearching && collection?.map((entry) => {
        const sb = STATUS_BADGE[entry.status];
        return (
          <GameCard
            key={entry.id}
            title={entry.game_title}
            year={entry.game_year}
            avgRating={entry.game_avg_rating}
            bggRank={entry.game_bgg_rank}
            thumbnailUrl={entry.game_thumbnail_url}
            badge={sb ? <span className={`badge ${sb.cls}`}>{sb.label}</span> : undefined}
            onClick={() => onOpenGame(entry.game_bgg_id, entry.game_title)}
          />
        );
      })}
    </div>
  );
}
