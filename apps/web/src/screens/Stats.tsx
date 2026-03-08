import { useStats } from "../hooks/useStats";
import { Spinner } from "../components/Spinner";

export function Stats() {
  const { data, isLoading } = useStats();

  return (
    <div className="screen">
      <div className="screen-header">Stats</div>

      {isLoading && (
        <div className="empty-state">
          <Spinner size={24} />
        </div>
      )}

      {data && (
        <>
          <div style={{ padding: "24px 16px", textAlign: "center" }}>
            <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1 }}>{data.total_plays}</div>
            <div style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>Total Plays</div>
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

          {data.total_plays === 0 && (
            <div className="empty-state">No plays logged yet. Start by logging a play!</div>
          )}
        </>
      )}
    </div>
  );
}
