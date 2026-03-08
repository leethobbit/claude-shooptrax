import { useState } from "react";
import { v5 as uuidv5 } from "uuid";
import { useBggGameDetail } from "../hooks/useBgg";
import { usePlays } from "../hooks/usePlays";
import { useIsInCollection, useAddToCollection, useRemoveFromCollection } from "../hooks/useCollection";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import { PlayCard } from "../components/GameCard";
import type { CollectionStatus } from "@shooptrax/shared";
import dayjs from "dayjs";

const BGG_UUID_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

const STATUS_OPTIONS: Array<{ value: CollectionStatus; label: string }> = [
  { value: "owned", label: "Owned" },
  { value: "wishlist", label: "Wishlist" },
  { value: "played_only", label: "Played (not owned)" },
];

interface GameDetailProps {
  bggId: string;
  title: string;
  onClose: () => void;
  onLogPlay: (gameId: string, gameTitle: string) => void;
}

export function GameDetail({ bggId, title, onClose, onLogPlay }: GameDetailProps) {
  const { data: game, isLoading } = useBggGameDetail(bggId);
  const gameId = uuidv5(bggId, BGG_UUID_NAMESPACE);
  const { data: plays } = usePlays(gameId);
  const collectionEntry = useIsInCollection(gameId);
  const addToCollection = useAddToCollection();
  const removeFromCollection = useRemoveFromCollection();
  const [descExpanded, setDescExpanded] = useState(false);
  const [statusPicker, setStatusPicker] = useState(false);

  const recentPlays = plays?.slice(0, 5) ?? [];

  const handleAdd = (status: CollectionStatus) => {
    setStatusPicker(false);
    addToCollection.mutate({ bggId, gameId, status });
  };

  const handleRemove = () => {
    if (!collectionEntry) return;
    if (!confirm(`Remove "${title}" from your collection?`)) return;
    removeFromCollection.mutate(collectionEntry.id);
  };

  const displayTitle = game?.title ?? title;

  return (
    <Modal onClose={onClose} title={displayTitle}>
      {isLoading && (
        <div className="empty-state"><Spinner size={24} /></div>
      )}

      {game && (
        <>
          {/* Header info */}
          <div className="card" style={{ marginTop: 8 }}>
            {game.thumbnail_url && (
              <img
                src={game.thumbnail_url}
                alt=""
                style={{ width: "100%", borderRadius: 8, marginBottom: 12, maxHeight: 200, objectFit: "contain" }}
              />
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {game.year && <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>{game.year}</span>}
              {game.min_players != null && (
                <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  {game.min_players === game.max_players ? `${game.min_players}p` : `${game.min_players}–${game.max_players}p`}
                </span>
              )}
              {game.playing_time && (
                <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>{game.playing_time}min</span>
              )}
              {game.avg_rating != null && (
                <span style={{ fontSize: 13, color: "var(--color-amber)" }}>★ {game.avg_rating.toFixed(1)}</span>
              )}
              {game.bgg_rank != null && (
                <span className="badge badge-blue" style={{ fontSize: 12 }}>#{game.bgg_rank}</span>
              )}
            </div>
            {game.categories?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {game.categories.map((c) => (
                  <span key={c} className="badge badge-gray" style={{ fontSize: 11 }}>{c}</span>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          {game.description && (
            <div className="card" style={{ paddingTop: 10, paddingBottom: 10 }}>
              <p style={{
                fontSize: 13,
                color: "var(--color-text-muted)",
                lineHeight: 1.5,
                overflow: descExpanded ? "visible" : "hidden",
                display: descExpanded ? "block" : "-webkit-box",
                WebkitLineClamp: descExpanded ? undefined : 6,
                WebkitBoxOrient: "vertical",
              }}>
                {game.description}
              </p>
              {!descExpanded && (
                <button
                  onClick={() => setDescExpanded(true)}
                  style={{ fontSize: 13, color: "var(--color-primary-light)", marginTop: 4 }}
                >
                  Read more
                </button>
              )}
            </div>
          )}

          {/* Actions */}
          <div style={{ padding: "8px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
            {collectionEntry ? (
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{
                  flex: 1,
                  background: "rgba(5,150,105,0.15)",
                  borderRadius: 10,
                  padding: "11px 14px",
                  fontSize: 14,
                  color: "#34d399",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}>
                  ✓ {collectionEntry.status.replace("_", " ")}
                </div>
                <button
                  onClick={handleRemove}
                  disabled={removeFromCollection.isPending}
                  className="btn-danger"
                  style={{ flex: 0, width: "auto", padding: "11px 16px" }}
                >
                  Remove
                </button>
              </div>
            ) : statusPicker ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleAdd(opt.value)}
                    disabled={addToCollection.isPending}
                    className="btn-secondary"
                  >
                    {opt.label}
                  </button>
                ))}
                <button onClick={() => setStatusPicker(false)} className="btn-secondary">Cancel</button>
              </div>
            ) : (
              <button
                onClick={() => setStatusPicker(true)}
                className="btn-secondary"
                disabled={addToCollection.isPending}
              >
                + Add to Collection
              </button>
            )}

            <button
              onClick={() => onLogPlay(gameId, displayTitle)}
              className="btn-primary"
            >
              Log a Play
            </button>
          </div>

          {/* Recent plays for this game */}
          {recentPlays.length > 0 && (
            <>
              <div className="section-title">Your Plays</div>
              {recentPlays.map((play) => (
                <PlayCard
                  key={play.id}
                  gameTitle={dayjs(play.played_at).format("MMM D, YYYY")}
                  playedAt={play.played_at}
                  durationMinutes={play.duration_minutes}
                  participantCount={play.participants?.length}
                />
              ))}
            </>
          )}
        </>
      )}

      {/* Even if no BGG data loaded, offer Log Play */}
      {!isLoading && !game && (
        <div style={{ padding: 16 }}>
          <button onClick={() => onLogPlay(gameId, title)} className="btn-primary">Log a Play</button>
        </div>
      )}
    </Modal>
  );
}
