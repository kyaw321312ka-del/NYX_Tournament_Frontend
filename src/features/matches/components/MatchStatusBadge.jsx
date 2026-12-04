import { getMatchStatusLabel, normalizeMatchStatus } from "../utils/matchStatus";

const STATUS_COLORS = {
  playing: { background: "#fee2e2", color: "#b91c1c" },
  completed: { background: "#dcfce7", color: "#166534" },
  scheduled: { background: "#dbeafe", color: "#1d4ed8" },
  cancelled: { background: "#f1f5f9", color: "#475569" },
  walkover: { background: "#fef3c7", color: "#92400e" },
};

export default function MatchStatusBadge({ match }) {
  const status = normalizeMatchStatus(match);
  const colors = STATUS_COLORS[status] || {
    background: "#f1f5f9",
    color: "#475569",
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: "999px",
        padding: "4px 9px",
        backgroundColor: colors.background,
        color: colors.color,
        fontSize: "11px",
        fontWeight: 700,
        textTransform: "capitalize",
        whiteSpace: "nowrap",
      }}
    >
      {getMatchStatusLabel(match)}
    </span>
  );
}
