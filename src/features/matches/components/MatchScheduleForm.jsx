const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  backgroundColor: "#ffffff",
  fontSize: "13px",
};

export default function MatchScheduleForm({
  match,
  date,
  time,
  location,
  reason,
  error,
  saving,
  onDateChange,
  onTimeChange,
  onLocationChange,
  onReasonChange,
  onClose,
  onSubmit,
}) {
  const isReschedule = Boolean(match?.scheduledAt);

  return (
    <>
      <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: "12px" }}>
        Match #{match?.id ?? match?.matchId}. Choose the date, start time, and
        location. No venue or court selection is required.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
        }}
      >
        <label style={{ fontSize: "12px" }}>
          Match date
          <input
            type="date"
            value={date}
            onChange={(event) => onDateChange(event.target.value)}
            style={{ ...inputStyle, marginTop: "5px" }}
          />
        </label>
        <label style={{ fontSize: "12px" }}>
          Start time
          <input
            type="time"
            value={time}
            onChange={(event) => onTimeChange(event.target.value)}
            style={{ ...inputStyle, marginTop: "5px" }}
          />
        </label>
      </div>
      <label style={{ display: "block", marginTop: "12px", fontSize: "12px" }}>
        Match location
        <input
          type="text"
          maxLength={255}
          value={location}
          onChange={(event) => onLocationChange(event.target.value)}
          placeholder="Yangon Sports Club, Indoor Court 2"
          style={{ ...inputStyle, marginTop: "5px" }}
        />
      </label>
      {isReschedule && (
        <label
          style={{ display: "block", marginTop: "12px", fontSize: "12px" }}
        >
          Reason for rescheduling
          <textarea
            maxLength={500}
            rows={2}
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            style={{ ...inputStyle, marginTop: "5px", resize: "vertical" }}
          />
        </label>
      )}
      {error && (
        <p role="alert" style={{ color: "#b91c1c", fontSize: "12px" }}>
          {error}
        </p>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "10px",
          marginTop: "20px",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          style={{
            border: "none",
            borderRadius: "8px",
            padding: "10px 14px",
            backgroundColor: "#f1f5f9",
            color: "#334155",
            cursor: saving ? "not-allowed" : "pointer",
            fontWeight: 700,
            fontSize: "12px",
          }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={saving}
          style={{
            border: "none",
            borderRadius: "8px",
            padding: "10px 14px",
            backgroundColor: "#0f172a",
            color: "#fff",
            cursor: saving ? "not-allowed" : "pointer",
            fontWeight: 700,
            fontSize: "12px",
          }}
        >
          {saving ? "Saving…" : "Save schedule"}
        </button>
      </div>
    </>
  );
}
