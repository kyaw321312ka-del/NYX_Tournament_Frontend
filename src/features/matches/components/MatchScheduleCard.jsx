import MatchStatusBadge from "./MatchStatusBadge";
import {
  formatMatchScheduleDate,
  getMatchParticipantName,
  getMatchRoundName,
} from "../utils/matchStatus";

export default function MatchScheduleCard({
  match,
  drawId,
  registrationsById,
  registrationsByPosition,
  onSchedule,
  onStart,
  starting = false,
  showScheduleButton = true,
  showStartButton = false,
}) {
  const matchId = match.id ?? match.matchId;
  const participant1 = getMatchParticipantName(
    match,
    1,
    registrationsById,
    registrationsByPosition,
  );
  const participant2 = getMatchParticipantName(
    match,
    2,
    registrationsById,
    registrationsByPosition,
  );

  return (
    <article
      className="nyx-match-card"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        padding: "16px",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        backgroundColor: "#fff",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "7px",
          }}
        >
          <strong style={{ color: "#0f172a", fontSize: "13px" }}>
            Match #{matchId} · {getMatchRoundName(match)}
          </strong>
          <MatchStatusBadge match={match} />
        </div>
        <div style={{ color: "#334155", fontSize: "13px", fontWeight: 600 }}>
          {participant1} <span style={{ color: "#94a3b8" }}>vs</span> {participant2}
        </div>
        <div style={{ marginTop: "5px", color: "#64748b", fontSize: "12px" }}>
          {formatMatchScheduleDate(match.scheduledAt)}
          {match.location ? ` · ${match.location}` : ""}
        </div>
      </div>
      {(showScheduleButton && onSchedule) || (showStartButton && onStart) ? (
        <div style={{ display: "flex", flexShrink: 0, flexWrap: "wrap", gap: "8px" }}>
          {showScheduleButton && onSchedule && (
            <button
              type="button"
              onClick={() => onSchedule(drawId, match)}
              style={{
                border: "none",
                borderRadius: "7px",
                padding: "9px 12px",
                backgroundColor: "#0f172a",
                color: "#fff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {match.scheduledAt ? "Reschedule" : "Schedule"}
            </button>
          )}
          {showStartButton && onStart && (
            <button
              type="button"
              onClick={() => onStart(drawId, match)}
              disabled={starting}
              style={{
                border: "none",
                borderRadius: "7px",
                padding: "9px 12px",
                backgroundColor: "#b91c1c",
                color: "#fff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: starting ? "wait" : "pointer",
                opacity: starting ? 0.7 : 1,
              }}
            >
              {starting ? "Starting…" : "Start Match"}
            </button>
          )}
        </div>
      ) : null}
    </article>
  );
}
