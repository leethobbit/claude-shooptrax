import { useState } from "react";
import { useStats } from "../hooks/useStats";
import { useCollection } from "../hooks/useCollection";
import { usePlays } from "../hooks/usePlays";
import { Spinner } from "../components/Spinner";

type Period = "all" | "year" | "30d";

function getSince(period: Period): string | undefined {
  if (period === "all") return undefined;
  const d = new Date();
  if (period === "year") d.setMonth(0, 1);
  if (period === "30d") d.setDate(d.getDate() - 30);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

const PERIOD_LABELS: Record<Period, string> = {
  all: "All time",
  year: "This year",
  "30d": "Last 30 days",
};

export function Stats() {
  const [period, setPeriod] = useState<Period>("all");
  const since = getSince(period);
  const { data, isLoading } = useStats(since);
  const { data: collection } = useCollection();
  const { data: allPlays } = usePlays();

  // Per-game breakdown: aggregate plays client-side for owned games
  const perGameStats = (() => {
    if (!collection || !allPlays) return [];
    const ownedIds = new Set(collection.filter((c) => c.status === "owned").map((c) => c.game_id));
    const filteredPlays = since
      ? allPlays.filter((p) => p.played_at >= since)
      : allPlays;
    const map = new Map<string, { title: string; play_count: number; last_played: string }>();
    for (const play of filteredPlays) {
      if (!ownedIds.has(play.game_id)) continue;
      const existing = map.get(play.game_id);
      if (existing) {
        existing.play_count++;
        if (play.played_at > existing.last_played) existing.last_played = play.played_at;
      } else {
        map.set(play.game_id, { title: play.game_title ?? play.game_id, play_count: 1, last_played: play.played_at });
      }
    }
    return [...map.entries()]
      .map(([game_id, stats]) => ({ game_id, ...stats }))
      .sort((a, b) => b.play_count - a.play_count);
  })();

  return (
    <div className="screen">
      <div className="screen-header">Stats</div>

      {/* Period selector */}
      <div style={{ display: "flex", gap: 8, padding: "8px 16px 0" }}>
        {(["all", "year", "30d"] as Period[]).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            style={{
              flex: 1,
              padding: "6px 0",
              borderRadius: 8,
              border: "1px solid var(--color-border)",
              background: period === p ? "var(--color-accent)" : "var(--color-surface)",
              color: period === p ? "#fff" : "var(--color-text)",
              fontWeight: period === p ? 600 : 400,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            {PERIOD_LABELS[p]}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="empty-state">
          <Spinner size={24} />
        </div>
      )}

      {data && (
        <>
          <div style={{ padding: "24px 16px", textAlign: "center" }}>
            <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1 }}>{data.total_plays}</div>
            <div style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>
              {period === "all" ? "Total Plays" : `Plays — ${PERIOD_LABELS[period]}`}
            </div>
          </div>

          {data.player_stats.length > 0 && (
            <>
              <div className="section-title">Players</div>
              {data.player_stats.map((p) => (
                <div key={p.player_id} className="card card-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
                      {p.play_count} plays · {p.win_count} wins
                    </div>
                  </div>
                  {p.play_count > 0 && (
                    <span className="badge badge-green">{p.win_rate}%</span>
                  )}
                </div>
              ))}
            </>
          )}

          {data.top_games.length > 0 && (
            <>
              <div className="section-title">Most Played</div>
              {data.top_games.map((g, i) => (
                <div key={g.game_id} className="card card-row">
                  <div style={{ fontSize: 18, fontWeight: 700, color: "var(--color-text-muted)", width: 28, flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{g.title}</div>
                    <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
                      {g.play_count} plays
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {perGameStats.length > 0 && (
            <>
              <div className="section-title">By Game (Owned)</div>
              {perGameStats.map((g) => (
                <div key={g.game_id} className="card card-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{g.title}</div>
                    <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
                      {g.play_count} play{g.play_count !== 1 ? "s" : ""} · last{" "}
                      {new Date(g.last_played).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {data.total_plays === 0 && (
            <div className="empty-state">No plays logged yet. Start by logging a play!</div>
          )}
        </>
      )}
    </div>
  );
}
