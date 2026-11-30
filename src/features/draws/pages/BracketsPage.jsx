import { useEffect, useMemo, useState } from "react";
import { getPublicCategoryDraw } from "../../matches/api/matchesApi";

const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "12px",
  padding: "18px",
};

function getCategoryLabel(category) {
  const name = category.categoryName || category.name || "Category";
  const code = category.categoryCode;
  return code ? `${name} (${code})` : name;
}

function getRoundName(round, index) {
  return (
    round?.name ||
    round?.roundName ||
    round?.title ||
    (round?.roundNumber != null ? `Round ${round.roundNumber}` : `Round ${index + 1}`)
  );
}

function getParticipantName(match, side) {
  const participant =
    match?.participants?.[side - 1] ??
    match?.slots?.[side - 1]?.participant ??
    match?.[`participant${side}`] ??
    match?.[`player${side}`] ??
    match?.[`registration${side}`];

  if (typeof participant === "string") return participant;
  if (typeof participant === "number") return `Registration #${participant}`;
  if (participant && typeof participant === "object") {
    const members = participant.members || participant.registration?.members;
    const memberNames = Array.isArray(members)
      ? members
          .map((member) =>
            typeof member === "string"
              ? member
              : member?.name || member?.playerName || member?.athleteName,
          )
          .filter(Boolean)
          .join(" / ")
      : "";
    return (
      participant.name ||
      participant.athleteName ||
      participant.playerName ||
      participant.registrationName ||
      participant.teamName ||
      participant.player?.name ||
      participant.user?.name ||
      participant.registration?.name ||
      memberNames ||
      "Awaiting player"
    );
  }
  return (
    match?.[`participant${side}Name`] ||
    match?.[`player${side}Name`] ||
    "Awaiting player"
  );
}

function getWinnerSide(match) {
  const winnerValue =
    match?.winnerSide ??
    match?.winnerParticipant ??
    match?.winnerPosition ??
    match?.result?.winnerSide;
  const normalizedWinner = String(winnerValue ?? "").toLowerCase();
  if (["1", "participant1", "player1", "a"].includes(normalizedWinner)) return 1;
  if (["2", "participant2", "player2", "b"].includes(normalizedWinner)) return 2;

  const winnerName =
    match?.winnerName ||
    match?.winner?.name ||
    match?.winner?.athleteName ||
    match?.winner?.player?.name ||
    match?.winner?.user?.name ||
    (typeof match?.winner === "string" ? match.winner : "");
  if (winnerName) {
    for (const side of [1, 2]) {
      if (getParticipantName(match, side) === winnerName) return side;
    }
  }
  return null;
}

function getScores(match) {
  const games = Array.isArray(match?.result?.games)
    ? match.result.games
    : Array.isArray(match?.games)
      ? match.games
      : Array.isArray(match?.scores)
        ? match.scores
        : [];
  return games
    .map((game, index) => {
      const score1 =
        game?.participant1Score ??
        game?.player1Score ??
        game?.score1 ??
        game?.scores?.[0];
      const score2 =
        game?.participant2Score ??
        game?.player2Score ??
        game?.score2 ??
        game?.scores?.[1];
      if (score1 == null && score2 == null) return null;
      return {
        game: game?.gameNumber ?? game?.setNumber ?? index + 1,
        score1: score1 ?? "–",
        score2: score2 ?? "–",
      };
    })
    .filter(Boolean);
}

function formatMatchDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function BracketsSchedule({ tournament }) {
  const categories = Array.isArray(tournament?.categories)
    ? tournament.categories.filter((category) => category?.id != null)
    : [];
  const [selectedCategoryId, setSelectedCategoryId] = useState(() =>
    String(categories[0]?.id ?? ""),
  );
  const [selectedRound, setSelectedRound] = useState("all");
  const [draw, setDraw] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!selectedCategoryId) return undefined;

    let cancelled = false;
    async function loadDraw() {
      setLoading(true);
      setError("");
      setDraw(null);
      try {
        const result = await getPublicCategoryDraw(selectedCategoryId);
        if (!cancelled) setDraw(result);
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load the published match draw.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDraw();
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, reloadKey]);

  const rounds = useMemo(
    () =>
      (Array.isArray(draw?.rounds) ? draw.rounds : [])
        .map((round, index) => ({
          id: String(index),
          name: getRoundName(round, index),
          matches: Array.isArray(round?.matches) ? round.matches : [],
        }))
        .filter((round) => round.matches.length > 0),
    [draw],
  );
  const visibleRounds =
    selectedRound === "all"
      ? rounds
      : rounds.filter((round) => round.id === selectedRound);

  function handleCategoryChange(event) {
    setSelectedCategoryId(event.target.value);
    setSelectedRound("all");
  }

  return (
    <section style={{ display: "grid", gap: "14px" }}>
      <div
        style={{
          ...cardStyle,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: "18px" }}>
            Tournament Matches
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>
            Published match results and fixtures for {tournament?.title || "this tournament"}.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <label style={{ color: "#475569", fontSize: "11px", fontWeight: 700 }}>
            Category
            <select
              value={selectedCategoryId}
              onChange={handleCategoryChange}
              disabled={categories.length === 0 || loading}
              style={{
                display: "block",
                minWidth: "200px",
                marginTop: "5px",
                padding: "9px 10px",
                border: "1px solid #cbd5e1",
                borderRadius: "7px",
                background: "#fff",
                color: "#172033",
                fontSize: "13px",
              }}
            >
              {categories.length === 0 && <option value="">No categories</option>}
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {getCategoryLabel(category)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={!selectedCategoryId || loading}
            style={{
              alignSelf: "flex-end",
              padding: "9px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: "7px",
              background: "#fff",
              color: "#334155",
              fontSize: "12px",
              fontWeight: 700,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <p role="status" style={{ ...cardStyle, color: "#64748b" }}>
          Loading published matches…
        </p>
      )}
      {error && (
        <div role="alert" style={{ ...cardStyle, color: "#b91c1c" }}>
          Unable to load tournament matches: {error}
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            style={{ marginLeft: "10px", cursor: "pointer" }}
          >
            Retry
          </button>
        </div>
      )}
      {!loading && !error && categories.length === 0 && (
        <p role="status" style={{ ...cardStyle, color: "#64748b" }}>
          No categories are available for this tournament.
        </p>
      )}
      {!loading && !error && selectedCategoryId && rounds.length === 0 && (
        <p role="status" style={{ ...cardStyle, color: "#64748b" }}>
          No published matches are available for this category yet.
        </p>
      )}

      {!loading && !error && rounds.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Filter matches by round"
            style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}
          >
            <button
              type="button"
              onClick={() => setSelectedRound("all")}
              aria-pressed={selectedRound === "all"}
              style={{
                border: `1px solid ${selectedRound === "all" ? "#ae1236" : "#cbd5e1"}`,
                borderRadius: "999px",
                padding: "7px 12px",
                background: selectedRound === "all" ? "#ae1236" : "#fff",
                color: selectedRound === "all" ? "#fff" : "#475569",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              All rounds
            </button>
            {rounds.map((round) => (
              <button
                key={round.id}
                type="button"
                onClick={() => setSelectedRound(round.id)}
                aria-pressed={selectedRound === round.id}
                style={{
                  border: `1px solid ${selectedRound === round.id ? "#ae1236" : "#cbd5e1"}`,
                  borderRadius: "999px",
                  padding: "7px 12px",
                  background: selectedRound === round.id ? "#ae1236" : "#fff",
                  color: selectedRound === round.id ? "#fff" : "#475569",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {round.name}
              </button>
            ))}
          </div>

          {visibleRounds.map((round) => (
            <section key={round.id} style={cardStyle}>
              <h3 style={{ margin: "0 0 12px", fontSize: "15px" }}>
                {round.name}
              </h3>
              <div style={{ display: "grid", gap: "10px" }}>
                {round.matches.map((match, index) => {
                  const winnerSide = getWinnerSide(match);
                  const scores = getScores(match);
                  const status = String(
                    match.status || match.matchStatus || "Scheduled",
                  ).replace(/[_-]+/g, " ");
                  const scheduledAt = formatMatchDate(
                    match.scheduledAt ||
                      match.matchDate ||
                      match.startTime ||
                      match.date,
                  );
                  const court =
                    match.courtName || match.court?.name || match.court || "";

                  return (
                    <article
                      key={match.id ?? match.matchId ?? `${round.id}-${index}`}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "9px",
                        padding: "12px",
                        background: "#f8fafc",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          gap: "6px",
                          marginBottom: "9px",
                          color: "#64748b",
                          fontSize: "11px",
                          fontWeight: 700,
                          textTransform: "capitalize",
                        }}
                      >
                        <span>Match {index + 1}</span>
                        <span>{[court, scheduledAt, status].filter(Boolean).join(" · ")}</span>
                      </div>
                      {[1, 2].map((side) => (
                        <div
                          key={side}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "8px",
                            padding: "7px 9px",
                            marginTop: side === 2 ? "4px" : 0,
                            borderRadius: "6px",
                            background: winnerSide === side ? "#dcfce7" : "#fff",
                            color: winnerSide === side ? "#166534" : "#334155",
                            fontSize: "13px",
                            fontWeight: winnerSide === side ? 800 : 600,
                          }}
                        >
                          <span>{getParticipantName(match, side)}</span>
                          {scores.length > 0 && (
                            <span
                              aria-label={`Game scores ${scores.map((score) => `${score.score1}-${score.score2}`).join(", ")}`}
                              style={{
                                display: "flex",
                                gap: "8px",
                                flexShrink: 0,
                                color: "#475569",
                                fontSize: "11px",
                                fontVariantNumeric: "tabular-nums",
                              }}
                            >
                              {scores.map((score) => (
                                <span key={score.game}>
                                  {side === 1 ? score.score1 : score.score2}
                                </span>
                              ))}
                            </span>
                          )}
                        </div>
                      ))}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
