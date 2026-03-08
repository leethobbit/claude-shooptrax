import dayjs from "dayjs";
import { usePlays } from "../hooks/usePlays";
import { useCollection } from "../hooks/useCollection";
import { useSyncStore } from "../stores/useSyncStore";
import { Spinner } from "../components/Spinner";
import { SyncBadge } from "../components/SyncBadge";

interface DashboardProps {
  onOpenGame: (bggId: string, title: string) => void;
  onOpenSettings: () => void;
}

export function Dashboard({ onOpenGame, onOpenSettings }: DashboardProps) {
  const { data: plays, isLoading: playsLoading } = usePlays();
  const { data: collection } = useCollection();
  const { pendingCount, lastSyncAt } = useSyncStore();

  const recentPlays = plays?.slice(0, 5) ?? [];
  const ownedCount = collection?.filter((e) => e.status === "owned").length ?? 0;

  return (
    <div className="screen">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 16px 8px" }}>
        <span style={{ fontSize: 22, fontWeight: 700 }}>Shooptrax</span>
        <button onClick={onOpenSettings} style={{ fontSize: 22, color: "var(--color-text-muted)" }} aria-label="Settings">⚙</button>
      </div>

      <div className="stat-row">
        <div className="stat-box">
          <div className="stat-number">{ownedCount}</div>
          <div className="stat-label">Games Owned</div>
        </div>
        <div className="stat-box">
          <div className="stat-number">{plays?.length ?? 0}</div>
          <div className="stat-label">Total Plays</div>
        </div>
        <div
          className="stat-box"
          style={pendingCount > 0 ? { border: "1px solid rgba(217,119,6,0.5)" } : {}}
        >
          <div className="stat-number" style={pendingCount > 0 ? { color: "var(--color-amber)" } : {}}>
            {pendingCount}
          </div>
          <div className="stat-label">Pending Sync</div>
        </div>
      </div>

      {lastSyncAt && (
        <div style={{ padding: "0 16px 8px", fontSize: 12, color: "var(--color-text-muted)" }}>
          Last synced {dayjs(lastSyncAt).format("MMM D [at] h:mm a")}
          {" "}<SyncBadge />
        </div>
      )}

      <div className="section-title">Recent Plays</div>

      {playsLoading && (
        <div className="empty-state"><Spinner /></div>
      )}

      {!playsLoading && recentPlays.length === 0 && (
        <div className="empty-state">No plays yet. Log your first play!</div>
      )}

      {recentPlays.map((play) => (
        <div
          key={play.id}
          className="card card-row"
          role="button"
          onClick={() => {
            // Navigate to game detail if we have game info
            // game_id is a UUID, we need bgg_id from collection — handled in GameDetail via a lookup
          }}
          style={{ cursor: "default" }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{(play as { game_title?: string }).game_title ?? "Unknown Game"}</div>
            <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
              {dayjs(play.played_at).format("MMM D, YYYY")}
              {play.duration_minutes ? ` · ${play.duration_minutes}min` : ""}
              {play.participants?.length ? ` · ${play.participants.length} player${play.participants.length !== 1 ? "s" : ""}` : ""}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
