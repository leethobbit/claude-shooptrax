import { useState } from "react";
import { usePlayers, useCreatePlayer, useLogPlay } from "../hooks/usePlays";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import type { Player } from "@shooptrax/shared";
import dayjs from "dayjs";

interface LogPlayProps {
  gameId: string;
  gameTitle: string;
  onClose: () => void;
}

interface ParticipantState {
  player: Player;
  score: string;
  isWinner: boolean;
}

export function LogPlay({ gameId, gameTitle, onClose }: LogPlayProps) {
  const { data: players = [] } = usePlayers();
  const createPlayer = useCreatePlayer();
  const logPlay = useLogPlay();

  const [playedAt] = useState(() => new Date().toISOString());
  const [duration, setDuration] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [selected, setSelected] = useState<ParticipantState[]>([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [error, setError] = useState("");

  const isSelected = (id: string) => selected.some((s) => s.player.id === id);

  const togglePlayer = (player: Player) => {
    if (isSelected(player.id)) {
      setSelected((prev) => prev.filter((s) => s.player.id !== player.id));
    } else {
      setSelected((prev) => [...prev, { player, score: "", isWinner: false }]);
    }
  };

  const updateParticipant = (id: string, field: "score" | "isWinner", value: string | boolean) => {
    setSelected((prev) =>
      prev.map((s) => (s.player.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleAddPlayer = async () => {
    const name = newPlayerName.trim();
    if (!name) return;
    const player = await createPlayer.mutateAsync(name);
    const fullPlayer: Player = { ...player, synced_at: null };
    setNewPlayerName("");
    setSelected((prev) => [...prev, { player: fullPlayer, score: "", isWinner: false }]);
  };

  const handleSubmit = async () => {
    setError("");
    if (selected.length === 0) {
      setError("Add at least one player.");
      return;
    }

    await logPlay.mutateAsync({
      game_id: gameId,
      played_at: playedAt,
      duration_minutes: duration ? parseInt(duration, 10) : null,
      location: location || null,
      notes: notes || null,
      participants: selected.map((s) => ({
        player_id: s.player.id,
        score: s.score ? parseFloat(s.score) : null,
        is_winner: s.isWinner,
      })),
    });

    onClose();
  };

  return (
    <Modal onClose={onClose} title={`Log Play · ${gameTitle}`}>
      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Played at (read-only display) */}
        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>Played at</div>
          <div style={{ fontSize: 15, color: "var(--color-text)" }}>
            {dayjs(playedAt).format("MMM D, YYYY [at] h:mm a")}
          </div>
        </div>

        {/* Duration */}
        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>Duration (minutes, optional)</div>
          <input
            type="number"
            placeholder="e.g. 90"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            min="1"
            inputMode="numeric"
          />
        </div>

        {/* Location */}
        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>Location (optional)</div>
          <input
            type="text"
            placeholder="e.g. Home"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        {/* Notes */}
        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>Notes (optional)</div>
          <textarea
            placeholder="How did it go?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            style={{ resize: "none" }}
          />
        </div>

        {/* Player picker */}
        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 8 }}>Players</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            {players.map((player) => {
              const active = isSelected(player.id);
              return (
                <button
                  key={player.id}
                  onClick={() => togglePlayer(player)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    border: `1px solid ${active ? "var(--color-primary)" : "var(--color-border)"}`,
                    background: active ? "rgba(37,99,235,0.2)" : "var(--color-surface)",
                    color: active ? "var(--color-primary-light)" : "var(--color-text)",
                    fontSize: 14,
                    fontWeight: active ? 600 : 400,
                    transition: "all 0.15s",
                  }}
                >
                  {player.name}
                </button>
              );
            })}
          </div>

          {/* Add new player */}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              placeholder="New player name"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleAddPlayer(); }}
              style={{ flex: 1 }}
            />
            <button
              onClick={handleAddPlayer}
              disabled={!newPlayerName.trim() || createPlayer.isPending}
              className="btn-primary"
              style={{ width: "auto", padding: "10px 14px", fontSize: 14 }}
            >
              {createPlayer.isPending ? <Spinner size={14} /> : "Add"}
            </button>
          </div>
        </div>

        {/* Per-participant score / winner */}
        {selected.length > 0 && (
          <div>
            <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 8 }}>Scores & Winner</div>
            {selected.map((s) => (
              <div key={s.player.id} style={{
                display: "flex", alignItems: "center", gap: 10,
                background: "var(--color-surface)", borderRadius: 8,
                padding: "10px 12px", marginBottom: 8,
              }}>
                <span style={{ flex: 1, fontWeight: 500 }}>{s.player.name}</span>
                <input
                  type="number"
                  placeholder="Score"
                  value={s.score}
                  onChange={(e) => updateParticipant(s.player.id, "score", e.target.value)}
                  style={{ width: 80, textAlign: "right" }}
                  inputMode="decimal"
                />
                <label className="toggle-label" style={{ flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    className="toggle-input"
                    checked={s.isWinner}
                    onChange={(e) => updateParticipant(s.player.id, "isWinner", e.target.checked)}
                  />
                  <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>Won</span>
                </label>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div style={{ color: "var(--color-danger)", fontSize: 14 }}>{error}</div>
        )}

        <button
          onClick={handleSubmit}
          disabled={logPlay.isPending}
          className="btn-primary"
          style={{ marginBottom: 8 }}
        >
          {logPlay.isPending ? <Spinner size={18} /> : "Save Play"}
        </button>
      </div>
    </Modal>
  );
}
