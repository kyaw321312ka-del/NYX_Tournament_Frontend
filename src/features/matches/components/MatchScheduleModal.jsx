import MatchScheduleForm from "./MatchScheduleForm";
import { formatMatchScheduleDate } from "../utils/matchStatus";

export default function MatchScheduleModal({
  schedule,
  onClose,
  onSubmit,
}) {
  if (!schedule.match) return null;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !schedule.saving) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        padding: "20px",
        display: "grid",
        placeItems: "center",
        backgroundColor: "rgba(15, 23, 42, 0.6)",
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-dialog-title"
        style={{
          width: "100%",
          maxWidth: "540px",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "24px",
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          boxSizing: "border-box",
        }}
      >
        <h2
          id="schedule-dialog-title"
          style={{ margin: "0 0 6px", fontSize: "17px" }}
        >
          {schedule.match.scheduledAt ? "Reschedule match" : "Schedule match"}
        </h2>
        <MatchScheduleForm
          match={schedule.match}
          date={schedule.date}
          time={schedule.time}
          location={schedule.location}
          reason={schedule.reason}
          error={schedule.error}
          saving={schedule.saving}
          onDateChange={schedule.setDate}
          onTimeChange={schedule.setTime}
          onLocationChange={schedule.setLocation}
          onReasonChange={schedule.setReason}
          onClose={onClose}
          onSubmit={onSubmit}
        />
        <div style={{ marginTop: "18px" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: "13px" }}>
            Schedule history
          </h3>
          {schedule.historyLoading ? (
            <p style={{ color: "#64748b", fontSize: "12px" }}>
              Loading schedule history…
            </p>
          ) : schedule.historyError ? (
            <p role="alert" style={{ color: "#b91c1c", fontSize: "12px" }}>
              {schedule.historyError}
            </p>
          ) : schedule.history.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "12px" }}>
              No previous schedule changes.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "8px" }}>
              {schedule.history.map((entry) => (
                <article
                  key={entry.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "7px",
                    padding: "9px",
                    fontSize: "11px",
                  }}
                >
                  <strong>{formatMatchScheduleDate(entry.changedAt)}</strong>
                  <div style={{ marginTop: "3px", color: "#475569" }}>
                    {entry.previousScheduledAt
                      ? `${formatMatchScheduleDate(entry.previousScheduledAt)} · ${entry.previousLocation}`
                      : "First scheduled"}{" "}
                    → {formatMatchScheduleDate(entry.scheduledAt)} · {entry.location}
                  </div>
                  <div style={{ marginTop: "3px", color: "#64748b" }}>
                    Changed by {entry.admin?.name || "admin"}
                    {entry.changeReason ? ` · ${entry.changeReason}` : ""}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
