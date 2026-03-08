import dayjs from "dayjs";

interface GameCardProps {
  title: string;
  year?: number | null;
  avgRating?: number | null;
  bggRank?: number | null;
  thumbnailUrl?: string | null;
  badge?: React.ReactNode;
  onClick?: () => void;
}

export function GameCard({ title, year, avgRating, bggRank, thumbnailUrl, badge, onClick }: GameCardProps) {
  return (
    <div className="card card-row" role={onClick ? "button" : undefined} onClick={onClick} tabIndex={onClick ? 0 : undefined} style={{ cursor: onClick ? "pointer" : "default" }}>
      {thumbnailUrl ? (
        <img src={thumbnailUrl} alt="" className="game-thumb" />
      ) : (
        <div className="game-thumb-placeholder" />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {title}
        </div>
        <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
          {[year, avgRating != null ? `★ ${avgRating.toFixed(1)}` : null, bggRank != null ? `#${bggRank}` : null]
            .filter(Boolean)
            .join(" · ")}
        </div>
        {badge && <div style={{ marginTop: 4 }}>{badge}</div>}
      </div>
    </div>
  );
}

export function PlayCard({
  gameTitle,
  playedAt,
  durationMinutes,
  participantCount,
  onClick,
}: {
  gameTitle: string;
  playedAt: string;
  durationMinutes?: number | null;
  participantCount?: number;
  onClick?: () => void;
}) {
  return (
    <div className="card card-row" role={onClick ? "button" : undefined} onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 15 }}>{gameTitle}</div>
        <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 2 }}>
          {dayjs(playedAt).format("MMM D, YYYY")}
          {durationMinutes ? ` · ${durationMinutes}min` : ""}
          {participantCount ? ` · ${participantCount} player${participantCount !== 1 ? "s" : ""}` : ""}
        </div>
      </div>
    </div>
  );
}
