import { useEffect, useMemo, useState } from "react";
import {
  KeyboardArrowDownRounded,
  RefreshRounded,
  FormatListNumberedOutlined,
} from "@mui/icons-material";
import { getPublicCategoryDraw } from "../../matches/api/matchesApi";
import NyxLoading from "../../../core/components/NyxLoading";
import PublicErrorState from "../../../core/components/PublicErrorState";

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
    (round?.roundNumber != null
      ? `Round ${round.roundNumber}`
      : `Round ${index + 1}`)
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
  if (["1", "participant1", "player1", "a"].includes(normalizedWinner))
    return 1;
  if (["2", "participant2", "player2", "b"].includes(normalizedWinner))
    return 2;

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
    <section className="td-brackets">
      <div className="td-card td-brackets-toolbar nyx-enter">
        <div className="td-card-head">
          <span className="td-card-icon" aria-hidden="true">
            <FormatListNumberedOutlined />
          </span>
          <div>
            <h2 className="td-card-title">Tournament Matches</h2>
            <p className="td-card-desc">
              Published match results and fixtures for{" "}
              {tournament?.title || "this tournament"}.
            </p>
          </div>
        </div>

        <div className="td-brackets-controls">
          <label className="nyx-field td-select-field" htmlFor="td-draw-category">
            <span className="nyx-field-label">Category</span>
            <span className="nyx-input-wrap td-select-wrap">
              <select
                id="td-draw-category"
                className="nyx-input"
                value={selectedCategoryId}
                onChange={handleCategoryChange}
                disabled={categories.length === 0 || loading}
              >
                {categories.length === 0 && (
                  <option value="">No categories</option>
                )}
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {getCategoryLabel(category)}
                  </option>
                ))}
              </select>
              <KeyboardArrowDownRounded
                className="td-select-caret"
                aria-hidden="true"
              />
            </span>
          </label>

          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={!selectedCategoryId || loading}
            className="nyx-pg-btn td-ghost-btn"
          >
            <RefreshRounded aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div className="td-card td-state-card">
          <NyxLoading label="Loading published matches..." />
        </div>
      )}

      {error && (
        <PublicErrorState
          compact
          className="nyx-inline-error"
          title="Tournament matches couldn't load"
          description={error}
          retryLabel="Reload matches"
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {!loading && !error && categories.length === 0 && (
        <p role="status" className="td-empty-card">
          No categories are available for this tournament.
        </p>
      )}

      {!loading && !error && selectedCategoryId && rounds.length === 0 && (
        <p role="status" className="td-empty-card">
          No published matches are available for this category yet.
        </p>
      )}

      {!loading && !error && rounds.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Filter matches by round"
            className="td-round-tabs"
          >
            <button
              type="button"
              onClick={() => setSelectedRound("all")}
              aria-pressed={selectedRound === "all"}
              className={`td-round-chip ${
                selectedRound === "all" ? "is-active" : ""
              }`}
            >
              All rounds
            </button>
            {rounds.map((round) => (
              <button
                key={round.id}
                type="button"
                onClick={() => setSelectedRound(round.id)}
                aria-pressed={selectedRound === round.id}
                className={`td-round-chip ${
                  selectedRound === round.id ? "is-active" : ""
                }`}
              >
                {round.name}
              </button>
            ))}
          </div>

          {visibleRounds.map((round) => (
            <section key={round.id} className="td-card td-round-section">
              <div className="td-round-head">
                <h3>{round.name}</h3>
                <span className="td-tag">
                  {round.matches.length}{" "}
                  {round.matches.length === 1 ? "match" : "matches"}
                </span>
              </div>

              <div className="td-match-grid">
                {round.matches.map((match, index) => {
                  const winnerSide = getWinnerSide(match);
                  const scores = getScores(match);
                  const status = String(
                    match.status || match.matchStatus || "Not scheduled",
                  ).replace(/[_-]+/g, " ");
                  const scheduledAt = formatMatchDate(match.scheduledAt);
                  const location = match.location || "";

                  return (
                    <article
                      key={
                        match.id ?? match.matchId ?? `${round.id}-${index}`
                      }
                      className="td-match-card"
                    >
                      <div className="td-match-head">
                        <span className="td-match-no">
                          Match {index + 1}
                        </span>
                        <span className="td-match-meta">
                          {[scheduledAt, location, status]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>

                      <div className="td-match-sides">
                        {[1, 2].map((side) => (
                          <div
                            key={side}
                            className={`td-match-side ${
                              winnerSide === side ? "is-winner" : ""
                            }`}
                          >
                            <span className="td-match-player">
                              {getParticipantName(match, side)}
                            </span>
                            {scores.length > 0 && (
                              <span
                                className="td-match-scores"
                                aria-label={`Game scores ${scores
                                  .map(
                                    (score) =>
                                      `${score.score1}-${score.score2}`,
                                  )
                                  .join(", ")}`}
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
                      </div>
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
