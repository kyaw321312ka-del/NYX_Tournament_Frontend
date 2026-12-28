import { useEffect, useState, useRef } from "react";
import {
  CheckCircleRounded,
  EmojiEventsRounded,
  AccountTreeRounded,
  CloseRounded,
  KeyboardArrowDownRounded,
  ScoreboardRounded,
} from "@mui/icons-material";
import { getPublicCategoryDraw } from "../api/matchesApi";
import { getTournaments } from "../../tournaments/api/tournamentApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";
import MatchScheduleCard from "../components/MatchScheduleCard";
import { flattenDrawMatches, isMatchLive } from "../utils/matchStatus";
import NyxLoading from "../../../core/components/NyxLoading";
import PublicErrorState from "../../../core/components/PublicErrorState";
import {
  PageHero,
  PUBLIC_PAGE_CSS,
} from "../../../core/components/PublicPageKit";

const PUBLIC_BRACKET_COLUMN_WIDTH = 250;
const PUBLIC_BRACKET_COLUMN_GAP = 32;
const PUBLIC_BRACKET_TRACK_WIDTH =
  PUBLIC_BRACKET_COLUMN_WIDTH + PUBLIC_BRACKET_COLUMN_GAP;
const PUBLIC_BRACKET_MATCH_HEIGHT = 128;
const PUBLIC_BRACKET_BASE_GAP = 12;
const PUBLIC_BRACKET_BASE_PITCH =
  PUBLIC_BRACKET_MATCH_HEIGHT + PUBLIC_BRACKET_BASE_GAP;
const publicBracketControlStyle = {
  width: "32px",
  height: "32px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  backgroundColor: "#ffffff",
  color: "#334155",
  fontSize: "16px",
  cursor: "pointer",
};

const tournamentDatabase = {
  "Mandalay Open Cup 2026": {
    desc: "The Mandalay Open Cup 2026 is an official Tier 1 major operating under direct knockout single elimination. All matches are conducted in best-of-3 sets using the 21-point rally scoring system.",
    live: [
      {
        id: "moc-live-1",
        court: "COURT 1",
        tournament: "Mandalay Open Cup",
        category: "MS",
        categoryFull: "Men's Singles",
        round: "Quarter-final",
        setLabel: "SET 3",
        players: [
          {
            name: "Min Thant",
            region: "YGN",
            seed: "#1",
            scores: [21, 18],
            current: 14,
          },
          {
            name: "Zarni Tun",
            region: "MDY",
            seed: "#4",
            scores: [18, 21],
            current: 12,
          },
        ],
      },
      {
        id: "moc-live-2",
        court: "COURT 2",
        tournament: "Mandalay Open Cup",
        category: "MS",
        categoryFull: "Men's Singles",
        round: "Semi-final",
        setLabel: "SET 2",
        players: [
          {
            name: "Phone Pyae",
            region: "YGN",
            seed: "#2",
            scores: [21],
            current: 19,
          },
          {
            name: "Thura Zaw",
            region: "MDY",
            seed: "#3",
            scores: [17],
            current: 16,
          },
        ],
      },
    ],
    schedule: [
      {
        id: "moc-up-1",
        time: "02:30 PM MMT",
        court: "Court 2",
        tournament: "Mandalay Open Cup",
        category: "MEN'S SINGLES (MS) · SEMI-FINAL",
        teamA: "Aung Myo",
        teamACode: "YGN",
        teamB: "Zaw Lin",
        teamBCode: "SHN",
        estimate: "Scheduled (Est. 45 min)",
      },
      {
        id: "moc-up-2",
        time: "04:00 PM MMT",
        court: "Court 1",
        tournament: "Mandalay Open Cup",
        category: "MEN'S SINGLES (MS) · FINAL",
        teamA: "Winner SF 1",
        teamACode: "TBD",
        teamB: "Winner SF 2",
        teamBCode: "TBD",
        estimate: "Scheduled",
      },
    ],
    finished: [
      {
        id: "moc-fin-1",
        tournament: "Mandalay Open Cup",
        court: "Court 3",
        time: "Finished (11:45 AM)",
        category: "Men's Singles",
        winner: "Aung Myo",
        winnerCode: "YGN",
        runnerUp: "Zaw Lin",
        runnerUpCode: "SHN",
        scores: [
          [21, 21],
          [16, 14],
        ],
        matchId: "#MOC-2408",
      },
      {
        id: "moc-fin-2",
        tournament: "Mandalay Open Cup",
        court: "Court 1",
        time: "Finished (10:00 AM)",
        category: "Men's Singles",
        winner: "Min Thant",
        winnerCode: "YGN",
        runnerUp: "Kyaw Swar",
        runnerUpCode: "MDY",
        scores: [
          [21, 19, 21],
          [18, 21, 14],
        ],
        matchId: "#MOC-2405",
      },
    ],
  },
  "Yangon Masters 2026": {
    desc: "The Yangon Masters 2026 brings together elite regional champions in a high-intensity indoor tournament format across singles and doubles divisions.",
    live: [
      {
        id: "ym-live-1",
        court: "COURT 1",
        tournament: "Yangon Masters",
        category: "MS",
        categoryFull: "Men's Singles",
        round: "Quarter-final",
        setLabel: "SET 2",
        players: [
          {
            name: "Hein Htet",
            region: "MDY",
            seed: "#1",
            scores: [21],
            current: 18,
          },
          {
            name: "Sai Lu",
            region: "YGN",
            seed: "#5",
            scores: [14],
            current: 15,
          },
        ],
      },
    ],
    schedule: [
      {
        id: "ym-up-1",
        time: "01:00 PM MMT",
        court: "Court 1",
        tournament: "Yangon Masters",
        category: "MEN'S SINGLES (MS) · QUARTER-FINAL",
        teamA: "Lin Htut",
        teamACode: "BGO",
        teamB: "Myo Min",
        teamBCode: "MDY",
        estimate: "Scheduled",
      },
    ],
    finished: [
      {
        id: "ym-fin-1",
        tournament: "Yangon Masters",
        court: "Court 2",
        time: "Finished (10:15 AM)",
        category: "Men's Singles",
        winner: "Hein Htet",
        winnerCode: "MDY",
        runnerUp: "Sai Lu",
        runnerUpCode: "YGN",
        scores: [
          [21, 19, 21],
          [18, 21, 15],
        ],
        matchId: "#YGM-1092",
      },
    ],
  },
  "Myanmar National Series 2026": {
    desc: "The premier nationwide ranking circuit determining national team qualifications and championship standings for professional athletes.",
    live: [
      {
        id: "mns-live-1",
        court: "COURT 3",
        tournament: "Myanmar National Series",
        category: "MS",
        categoryFull: "Men's Singles",
        round: "Finals",
        setLabel: "SET 1",
        players: [
          {
            name: "Phone Pyae",
            region: "YGN",
            seed: "#1",
            scores: [],
            current: 11,
          },
          {
            name: "Thura Zaw",
            region: "MDY",
            seed: "#2",
            scores: [],
            current: 9,
          },
        ],
      },
    ],
    schedule: [
      {
        id: "mns-up-1",
        time: "02:00 PM MMT",
        court: "Court 1",
        tournament: "Myanmar National Series",
        category: "MEN'S SINGLES (MS) · FINAL",
        teamA: "Phone Pyae",
        teamACode: "YGN",
        teamB: "Min Thant",
        teamBCode: "YGN",
        estimate: "Scheduled",
      },
    ],
    finished: [
      {
        id: "mns-fin-1",
        tournament: "Myanmar National Series",
        court: "Court 1",
        time: "Finished (09:30 AM)",
        category: "Men's Singles",
        winner: "Phone Pyae",
        winnerCode: "YGN",
        runnerUp: "Kyaw Swar",
        runnerUpCode: "MDY",
        scores: [
          [21, 21],
          [14, 18],
        ],
        matchId: "#MNS-001",
      },
    ],
  },
};

const EMPTY_TOURNAMENT_DATA = {
  desc: "",
};

function getCategoryCode(category) {
  return String(category.categoryCode || category.code || category.id || "");
}

function getCategoryName(category) {
  return String(category.categoryName || category.name || getCategoryCode(category));
}

function getPublicMatchParticipant(match, side) {
  const participant =
    match?.participants?.[side - 1] ??
    match?.slots?.[side - 1]?.participant ??
    match?.[`participant${side}`] ??
    match?.[`player${side}`] ??
    match?.[`registration${side}`] ??
    null;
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

function getPublicMatchParticipantId(match, side) {
  const participant =
    match?.participants?.[side - 1] ??
    match?.slots?.[side - 1]?.participant ??
    match?.[`participant${side}`] ??
    match?.[`player${side}`] ??
    match?.[`registration${side}`] ??
    null;
  if (participant && typeof participant === "object") {
    return (
      participant.registrationId ??
      participant.registration?.id ??
      participant.registration?.registrationId ??
      participant.id ??
      null
    );
  }
  return (
    match?.[`participant${side}RegistrationId`] ??
    match?.[`registration${side}Id`] ??
    match?.[`participant${side}Id`] ??
    null
  );
}

function getPublicMatchWinnerSide(match) {
  const winnerValue =
    match?.winnerSide ??
    match?.winnerParticipant ??
    match?.winnerPosition ??
    match?.result?.winnerSide;
  const normalizedWinner = String(winnerValue ?? "").toLowerCase();
  if (["1", "participant1", "player1", "a"].includes(normalizedWinner)) {
    return 1;
  }
  if (["2", "participant2", "player2", "b"].includes(normalizedWinner)) {
    return 2;
  }

  const winner =
    match?.winnerName ||
    match?.winner?.name ||
    match?.winner?.athleteName ||
    match?.winner?.player?.name ||
    match?.winner?.user?.name ||
    (typeof match?.winner === "string" ? match.winner : "");
  if (winner) {
    for (const side of [1, 2]) {
      if (getPublicMatchParticipant(match, side) === winner) return side;
    }
  }
  const winnerId =
    match?.winnerRegistrationId ??
    match?.winnerId ??
    match?.winner?.registrationId ??
    match?.winner?.registration?.id ??
    match?.winner?.id;
  if (winnerId != null) {
    for (const side of [1, 2]) {
      if (
        String(getPublicMatchParticipantId(match, side)) === String(winnerId)
      ) {
        return side;
      }
    }
  }
  return null;
}

function getPublicMatchScores(match) {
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
      return `G${game?.gameNumber ?? game?.setNumber ?? index + 1} ${score1 ?? "–"}-${score2 ?? "–"}`;
    })
    .filter(Boolean);
}

function formatPublicMatchDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getPublicRoundName(round, index) {
  return (
    round?.name ||
    round?.roundName ||
    round?.title ||
    (round?.roundNumber != null
      ? `Round ${round.roundNumber}`
      : `Round ${index + 1}`)
  );
}

function getPublicBracketMatchGap(roundIndex) {
  return Math.max(
    PUBLIC_BRACKET_BASE_GAP,
    PUBLIC_BRACKET_BASE_PITCH * 2 ** roundIndex -
      PUBLIC_BRACKET_MATCH_HEIGHT,
  );
}

function getPublicBracketRoundPadding(roundIndex) {
  return (
    (PUBLIC_BRACKET_BASE_PITCH / 2) * (2 ** roundIndex - 1)
  );
}

function BracketModal({
  onClose,
  tournamentName,
  category,
  draw,
  loading,
  loadError,
  onRetry,
}) {
  const [selectedRound, setSelectedRound] = useState("All");
  const [bracketZoom, setBracketZoom] = useState(1);

  const rounds = Array.isArray(draw?.rounds) ? draw.rounds : [];
  const roundEntries = rounds
    .map((round, index) => ({
      index,
      name: getPublicRoundName(round, index),
      matches: Array.isArray(round.matches) ? round.matches : [],
    }))
    .filter((round) => round.matches.length > 0);
  const hasMatches = roundEntries.length > 0;
  const visibleRounds =
    selectedRound === "All"
      ? roundEntries
      : roundEntries.filter((round) => `round-${round.index}` === selectedRound);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <section
        className="bracket-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bracket-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">BRACKET ROUNDS</span>
            <h2 className="modal-title" id="bracket-title">
              {tournamentName}
            </h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: "13px" }}>
              {getCategoryCode(category)} · {getCategoryName(category)} ·{" "}
              {getAgeGroupLabel(category)}
            </p>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close bracket"
          >
            <CloseRounded />
          </button>
        </div>

        <div
          style={{
            overflow: "auto",
            maxHeight: "calc(80vh - 80px)",
            maxWidth: "100%",
            padding: "4px",
            boxSizing: "border-box",
          }}
        >
          {!loading && !loadError && hasMatches && (
            <>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  margin: "4px 4px 10px",
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: "0 0 4px",
                      color: "#0f172a",
                      fontSize: "16px",
                    }}
                  >
                    Bracket rounds
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      color: "#64748b",
                      fontSize: "12px",
                    }}
                  >
                    Bracket and match data loaded from the selected draw.
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() =>
                      setBracketZoom((zoom) =>
                        Math.max(0.75, Number((zoom - 0.1).toFixed(2))),
                      )
                    }
                    style={publicBracketControlStyle}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label="Reset bracket zoom"
                    onClick={() => setBracketZoom(1)}
                    style={{
                      ...publicBracketControlStyle,
                      width: "auto",
                      padding: "0 10px",
                    }}
                  >
                    {Math.round(bracketZoom * 100)}%
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() =>
                      setBracketZoom((zoom) =>
                        Math.min(1.25, Number((zoom + 0.1).toFixed(2))),
                      )
                    }
                    style={publicBracketControlStyle}
                  >
                    +
                  </button>
                </div>
              </div>
              <div
                role="group"
                aria-label="Filter bracket rounds"
                style={{
                  display: "flex",
                  gap: "7px",
                  overflowX: "auto",
                  padding: "2px 4px 8px",
                }}
              >
                {[
                  { value: "All", label: "All" },
                  ...roundEntries.map((round) => ({
                    value: `round-${round.index}`,
                    label: round.name,
                  })),
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSelectedRound(value)}
                    style={{
                      flex: "0 0 auto",
                      padding: "7px 12px",
                      border: `1px solid ${
                        selectedRound === value ? "#ef3340" : "#cbd5e1"
                      }`,
                      borderRadius: "999px",
                      backgroundColor:
                        selectedRound === value ? "#ef3340" : "#ffffff",
                      color: selectedRound === value ? "#ffffff" : "#475569",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          {loading ? (
            <NyxLoading label="Loading published bracket…" size={110} />
          ) : loadError ? (
            <PublicErrorState
              compact
              className="nyx-inline-error nyx-modal-error"
              title="Bracket couldn't load"
              description={loadError}
              retryLabel="Reload bracket"
              onRetry={onRetry}
            />
          ) : !draw || !hasMatches ? (
            <p role="status" style={{ color: "#64748b" }}>
              No published bracket is available for this category yet.
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "stretch",
                gap: 0,
                minWidth: `${visibleRounds.length * PUBLIC_BRACKET_TRACK_WIDTH}px`,
                padding: "28px 8px 12px",
                position: "relative",
                transform: `scale(${bracketZoom})`,
                transformOrigin: "top left",
                width: `${100 / bracketZoom}%`,
              }}
            >
              {selectedRound === "All" && visibleRounds.length > 1 && (
                <svg
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    overflow: "visible",
                    pointerEvents: "none",
                  }}
                >
                  {visibleRounds.map((round, roundIndex) => {
                    if (roundIndex >= visibleRounds.length - 1) return null;
                    const roundMatches = round.matches;
                    const nextRoundMatches =
                      visibleRounds[roundIndex + 1].matches;
                    const cardPitch =
                      PUBLIC_BRACKET_MATCH_HEIGHT +
                      getPublicBracketMatchGap(roundIndex);
                    const nextCardPitch =
                      PUBLIC_BRACKET_MATCH_HEIGHT +
                      getPublicBracketMatchGap(roundIndex + 1);
                    const roundPadding =
                      getPublicBracketRoundPadding(roundIndex);
                    const nextRoundPadding =
                      getPublicBracketRoundPadding(roundIndex + 1);
                    const sourceX =
                      8 +
                      roundIndex * PUBLIC_BRACKET_TRACK_WIDTH +
                      PUBLIC_BRACKET_COLUMN_WIDTH;
                    const targetX =
                      8 + (roundIndex + 1) * PUBLIC_BRACKET_TRACK_WIDTH;
                    const joinX = sourceX + 9;

                    return roundMatches
                      .filter((_, index) => index % 2 === 0)
                      .map((_, pairIndex) => {
                        const sourceIndex = pairIndex * 2;
                        const hasPairedMatch =
                          roundMatches[sourceIndex + 1] != null;
                        const firstY =
                          8 +
                          roundPadding +
                          sourceIndex * cardPitch +
                          PUBLIC_BRACKET_MATCH_HEIGHT / 2;
                        const secondY =
                          8 +
                          roundPadding +
                          (sourceIndex + 1) * cardPitch +
                          PUBLIC_BRACKET_MATCH_HEIGHT / 2;
                        const targetY =
                          8 +
                          nextRoundPadding +
                          pairIndex * nextCardPitch +
                          PUBLIC_BRACKET_MATCH_HEIGHT / 2;
                        const topY = Math.min(firstY, secondY);
                        const bottomY = hasPairedMatch ? secondY : firstY;
                        const targetYWithinNext =
                          pairIndex < nextRoundMatches.length
                            ? targetY
                            : (topY + bottomY) / 2;

                        return (
                          <g
                            key={`${roundIndex}-connector-${pairIndex}`}
                            fill="none"
                            stroke="#94a3b8"
                            strokeWidth="1.5"
                            strokeLinecap="square"
                            strokeLinejoin="round"
                          >
                            <path d={`M ${sourceX} ${firstY} H ${joinX}`} />
                            {hasPairedMatch && (
                              <>
                                <path
                                  d={`M ${sourceX} ${secondY} H ${joinX}`}
                                />
                                <path
                                  d={`M ${joinX} ${topY} V ${bottomY}`}
                                />
                              </>
                            )}
                            <path
                              d={`M ${joinX} ${targetYWithinNext} H ${targetX}`}
                            />
                          </g>
                        );
                      });
                  })}
                </svg>
              )}
              {visibleRounds.map((round, roundIndex) => {
                const matches = round.matches;
                const roundName = round.name;
                return (
                  <div
                    key={`${roundName}-${round.index}`}
                    style={{
                      display: "flex",
                      flex: `0 0 ${PUBLIC_BRACKET_TRACK_WIDTH}px`,
                      width: `${PUBLIC_BRACKET_TRACK_WIDTH}px`,
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        width: `${PUBLIC_BRACKET_COLUMN_WIDTH}px`,
                        display: "flex",
                        flexDirection: "column",
                        gap: `${getPublicBracketMatchGap(roundIndex)}px`,
                        paddingTop: `${getPublicBracketRoundPadding(roundIndex)}px`,
                      }}
                    >
                      <h3
                        style={{
                          height: "18px",
                          margin: 0,
                          color: "#475569",
                          fontSize: "11px",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          position: "absolute",
                          transform: "translateY(-22px)",
                        }}
                      >
                        {roundName}
                      </h3>
                      {matches.map((match, matchIndex) => {
                        const winnerSide = getPublicMatchWinnerSide(match);
                        const scores = getPublicMatchScores(match);
                        const status = String(
                          match.status || match.matchStatus || "Not scheduled",
                        ).replace(/[_-]+/g, " ");
                        const scheduledAt = formatPublicMatchDateTime(
                          match.scheduledAt,
                        );
                        const matchId =
                          match.id ??
                          match.matchId ??
                          `${roundIndex}-${matchIndex}`;

                        return (
                          <article
                            key={matchId}
                            style={{
                              height: `${PUBLIC_BRACKET_MATCH_HEIGHT}px`,
                              flex: `0 0 ${PUBLIC_BRACKET_MATCH_HEIGHT}px`,
                              boxSizing: "border-box",
                              padding: "6px",
                              border: "1px solid #dbe3eb",
                              borderRadius: "8px",
                              backgroundColor: "#ffffff",
                              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
                              position: "relative",
                              zIndex: 1,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: "8px",
                                height: "14px",
                                marginBottom: "4px",
                                color: "#64748b",
                                fontSize: "9px",
                                fontWeight: 700,
                                textTransform: "capitalize",
                              }}
                            >
                              <span>Match {matchIndex + 1}</span>
                              <span>{status}</span>
                            </div>
                            {[1, 2].map((side) => (
                              <div
                                key={side}
                                style={{
                                  height: "27px",
                                  display: "flex",
                                  alignItems: "center",
                                  padding: "0 7px",
                                  marginTop: side === 2 ? "3px" : 0,
                                  borderRadius: "4px",
                                  backgroundColor:
                                    winnerSide === side ? "#86efac" : "#536b7e",
                                  color:
                                    winnerSide === side ? "#14532d" : "#ffffff",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  overflow: "hidden",
                                }}
                              >
                                <span
                                  style={{
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {winnerSide === side ? "✓ " : ""}
                                  {getPublicMatchParticipant(match, side)}
                                </span>
                              </div>
                            ))}
                            {scores.length > 0 && (
                              <div
                                style={{
                                  height: "14px",
                                  overflow: "hidden",
                                  marginTop: "4px",
                                  color: "#475569",
                                  fontSize: "9px",
                                  fontWeight: 700,
                                  whiteSpace: "nowrap",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {scores.join(" · ")}
                              </div>
                            )}
                            {scheduledAt && (
                              <div
                                title={[scheduledAt, match.location]
                                  .filter(Boolean)
                                  .join(" · ")}
                                style={{
                                  height: "13px",
                                  overflow: "hidden",
                                  marginTop: "3px",
                                  color: "#334155",
                                  fontSize: "8px",
                                  whiteSpace: "nowrap",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {[scheduledAt, match.location]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const MATCHES_CSS = `
.nyx-matches-page .m-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.nyx-matches-page .m-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.nyx-matches-page .tourney-dropdown-wrap {
  position: relative;
  flex: 1;
  width: 100%;
  max-width: 420px;
  min-width: 0;
}

.nyx-matches-page .tournament-select-custom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 0 14px 0 16px;
  border: 1px solid #e1e7f0;
  border-radius: 12px;
  background: #f7f9fc;
  color: #172131;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.nyx-matches-page .tournament-select-custom:hover,
.nyx-matches-page .tournament-select-custom.control-active {
  border-color: #f0b9c5;
  background: #ffffff;
}

.nyx-matches-page .tournament-select-custom:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.3);
  outline-offset: 2px;
}

.nyx-matches-page .tournament-select-custom > span {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nyx-matches-page .tournament-select-custom > span svg {
  flex-shrink: 0;
  color: #e63950 !important;
}

.nyx-matches-page .tournament-select-custom > svg {
  flex-shrink: 0;
  color: #758196;
}

.nyx-matches-page .tourney-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  left: 0;
  z-index: 70;
  min-width: 240px;
  padding: 8px;
  border: 1px solid #e8ecf2;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 22px 50px -18px rgba(15, 23, 42, 0.35);
  transform-origin: top left;
}

.nyx-matches-page .tourney-option {
  display: block;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: #354052;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.nyx-matches-page .tourney-option:hover,
.nyx-matches-page .tourney-option-active {
  background: #fff0f3;
  color: #c11f3b;
}

.nyx-matches-page .bracket-button {
  min-height: 46px;
  padding: 0 18px;
  font-size: 13px;
}

.nyx-matches-page .category-tabs {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin-bottom: 16px;
  padding: 2px 2px 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.nyx-matches-page .category-tabs::-webkit-scrollbar {
  display: none;
}

.nyx-matches-page .category-tab {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  min-height: 52px;
  padding: 8px 15px 8px 10px;
  border: 1px solid #e4e9f1;
  border-radius: 15px;
  background: #ffffff;
  color: #4b586d;
  font: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 10px 24px -22px rgba(15, 23, 42, 0.4);
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.nyx-matches-page .category-code {
  display: grid;
  place-items: center;
  min-width: 34px;
  height: 34px;
  padding: 0 7px;
  border-radius: 10px;
  background: #f1f4f9;
  color: #5a667a;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
}

.nyx-matches-page .category-tab-labels {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.nyx-matches-page .category-full {
  color: #172131;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.25;
  white-space: nowrap;
}

.nyx-matches-page .category-age-group {
  color: #8792a5;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
}

.nyx-matches-page .category-tab:hover {
  border-color: #f0b9c5;
  background: #fffafb;
}

.nyx-matches-page .category-tab-active {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  box-shadow: 0 14px 28px -16px rgba(230, 57, 80, 0.85);
}

.nyx-matches-page .category-tab-active .category-code {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
}

.nyx-matches-page .category-tab-active .category-full {
  color: #ffffff;
}

.nyx-matches-page .category-tab-active .category-age-group {
  color: rgba(255, 255, 255, 0.82);
}

.nyx-matches-page .m-info-card {
  position: relative;
  margin-bottom: 16px;
  padding: 20px 24px 20px 28px;
  border: 1px solid #e8ecf2;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-matches-page .info-copy {
  min-width: 0;
}

.nyx-matches-page .info-heading-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.nyx-matches-page .tournament-title {
  margin: 0 0 6px;
  color: #172131;
  font-family: "Outfit", sans-serif;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.4px;
}

.nyx-matches-page .tournament-description {
  margin: 0;
  color: #647084;
  font-size: 13.5px;
  line-height: 1.65;
}

.nyx-matches-page .m-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.28fr);
  align-items: start;
  gap: 18px;
}

.nyx-matches-page .m-panel {
  min-width: 0;
  padding: 20px;
  border: 1px solid #e8ecf2;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-matches-page .m-live-panel {
  border-color: #f8d4dc;
}

.nyx-matches-page .m-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.nyx-matches-page .m-panel-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
}

.nyx-matches-page .nyx-live-ping {
  width: 9px;
  height: 9px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #e63950;
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.16);
}

.nyx-matches-page .m-panel-title {
  margin: 0;
  color: #172131;
  font-family: "Outfit", sans-serif;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-matches-page .m-panel-title-icon {
  flex-shrink: 0;
  color: #e63950;
  font-size: 21px !important;
}

.nyx-matches-page .m-panel-sub {
  margin: 4px 0 0;
  color: #647084;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.nyx-matches-page .m-auto-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid #f6d9df;
  border-radius: 999px;
  background: #fff0f3;
  color: #c11f3b;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.2;
  white-space: nowrap;
}

.nyx-matches-page .m-auto-pill::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #e63950;
  content: "";
}

.nyx-matches-page .m-live-list {
  display: grid;
  gap: 12px;
}

.nyx-matches-page .m-live-item {
  display: grid;
  gap: 7px;
  min-width: 0;
}

.nyx-matches-page .m-live-label {
  color: #4b586d;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.2px;
  line-height: 1.4;
}

.nyx-matches-page .nyx-match-card {
  padding: 14px !important;
  border: 1px solid #e4e9f1 !important;
  border-radius: 14px !important;
  background: #fbfcfe !important;
}

.nyx-matches-page .m-note {
  margin: 0;
  padding: 16px;
  border: 1px dashed #dfe6ef;
  border-radius: 14px;
  background: #fafbfd;
  color: #647084;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
  text-align: center;
}

.nyx-matches-page .empty-state {
  padding: 34px 20px;
  border: 1px dashed #d7dee9;
  border-radius: 20px;
  background: #ffffff;
  color: #647084;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.6;
  text-align: center;
}

.nyx-matches-page .m-row-list {
  display: grid;
  gap: 10px;
  max-height: min(60vh, 560px);
  padding-right: 6px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.nyx-matches-page .m-row-list::-webkit-scrollbar {
  width: 6px;
}

.nyx-matches-page .m-row-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: #dbe2ec;
}

.nyx-matches-page .m-row {
  min-width: 0;
  padding: 13px 14px;
  border: 1px solid #e7ecf3;
  border-radius: 14px;
  background: #fbfcfe;
}

.nyx-matches-page .m-row-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 10px;
  margin-bottom: 9px;
  color: #6a768a;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.3;
  text-transform: uppercase;
}

.nyx-matches-page .m-row-status {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border-radius: 999px;
  background: #eef2f7;
  color: #51607a;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.4px;
  line-height: 1.2;
  white-space: nowrap;
}

.nyx-matches-page .m-row-status.is-live {
  background: #fde9ee;
  color: #b31d42;
}

.nyx-matches-page .m-row-status.is-finished {
  background: #e7f8f2;
  color: #087b59;
}

.nyx-matches-page .m-side {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 9px;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

.nyx-matches-page .m-side + .m-side {
  margin-top: 4px;
}

.nyx-matches-page .m-side.is-winner {
  background: #e7f8f2;
  color: #0f6b52;
  font-weight: 800;
}

.nyx-matches-page .m-side-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-matches-page .m-winner-tag {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 3px 8px;
  border-radius: 999px;
  background: #c9f1e3;
  color: #087b59;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.4px;
  line-height: 1.2;
  text-transform: uppercase;
}

.nyx-matches-page .m-row-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 14px;
  margin-top: 9px;
  padding-top: 9px;
  border-top: 1px dashed #e6ebf3;
  color: #5b677c;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.45;
}

.nyx-matches-page .m-row-result {
  color: #172131;
  font-weight: 700;
}

/* ---------- Bracket modal & toast ---------- */

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  background: rgba(6, 12, 28, 0.66);
  backdrop-filter: blur(6px);
  box-sizing: border-box;
}

.bracket-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: min(980px, 100%);
  max-height: 88vh;
  margin: auto;
  padding: 22px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 22px;
  background: #ffffff;
  box-shadow: 0 40px 90px -30px rgba(3, 8, 20, 0.65);
  box-sizing: border-box;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-shrink: 0;
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid #e8ecf2;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #c11f3b;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

.modal-title {
  margin: 5px 0 0;
  color: #172131;
  font-family: "Outfit", sans-serif;
  font-size: 21px;
  font-weight: 800;
  line-height: 1.2;
}

.icon-button {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border: 1px solid #e4e9f1;
  border-radius: 11px;
  background: #f6f8fc;
  color: #354052;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.icon-button:hover {
  border-color: #f2c3ce;
  background: #fff0f3;
  color: #c11f3b;
}

.icon-button svg {
  font-size: 20px;
}

.bracket-scroll-area {
  width: 100%;
  max-height: calc(85vh - 90px);
  padding-bottom: 10px;
  overflow-x: auto;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.bracket-grid {
  display: flex;
  gap: 16px;
  min-width: 700px;
  padding: 4px;
}

.bracket-round {
  display: grid;
  flex: 1;
  gap: 10px;
  min-width: 170px;
  padding: 12px;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: #f8f9fb;
  box-sizing: border-box;
}

.bracket-round-title {
  color: #727987;
  font-size: 10px;
  font-weight: 900;
}

.bracket-team,
.bracket-champion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px;
  border: 1px solid #eef0f3;
  border-radius: 8px;
  background: #ffffff;
  font-size: 12.5px;
  font-weight: 700;
}

.bracket-team b {
  color: #ae1236;
}

.bracket-pending {
  border-style: dashed;
  color: #727987;
}

.bracket-champion {
  border-color: #faebd7;
  background: #fffdf4;
  color: #b8860b;
}

.toast-message {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1100;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border: 1px solid #bfe9dc;
  border-radius: 12px;
  background: #eafaf4;
  color: #087b59;
  box-shadow: 0 20px 44px -18px rgba(8, 60, 45, 0.35);
  font-size: 12.5px;
  font-weight: 700;
}

.toast-message svg {
  font-size: 18px;
}

@media (max-width: 1020px) {
  .nyx-matches-page .m-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .nyx-matches-page .m-toolbar-left {
    flex: 1 1 100%;
    flex-direction: column;
    align-items: stretch;
  }

  .nyx-matches-page .tourney-dropdown-wrap {
    max-width: none;
  }

  .nyx-matches-page .bracket-button {
    width: 100%;
  }

  .nyx-matches-page .m-panel {
    padding: 15px;
    border-radius: 18px;
  }

  .nyx-matches-page .m-info-card {
    padding: 16px 16px 16px 22px;
    border-radius: 18px;
  }

  .nyx-matches-page .tournament-title {
    font-size: 20px;
  }

  .bracket-modal {
    max-height: 90vh;
    padding: 16px;
    border-radius: 18px;
  }

  .modal-title {
    font-size: 18px;
  }

  .toast-message {
    right: 12px;
    bottom: 12px;
    left: 12px;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-matches-page .category-tab,
  .nyx-matches-page .tournament-select-custom,
  .nyx-matches-page .tourney-option,
  .icon-button {
    transition: none;
  }
}
`;

export default function WebMatches() {
  const [activeCategory, setActiveCategory] = useState("");
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [availableTournaments, setAvailableTournaments] = useState([]);
  const [tournamentLoadError, setTournamentLoadError] = useState("");
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [liveMatches, setLiveMatches] = useState([]);
  const [liveMatchesLoading, setLiveMatchesLoading] = useState(true);
  const [liveMatchesError, setLiveMatchesError] = useState("");
  const [publishedDraw, setPublishedDraw] = useState(null);
  const [drawLoading, setDrawLoading] = useState(false);
  const [drawLoadError, setDrawLoadError] = useState("");
  const [showBracket, setShowBracket] = useState(false);
  const [showTourneyDropdown, setShowTourneyDropdown] = useState(false);
  const [notice, setNotice] = useState("");
  const [tournamentReloadKey, setTournamentReloadKey] = useState(0);
  const [liveReloadKey, setLiveReloadKey] = useState(0);
  const [drawReloadKey, setDrawReloadKey] = useState(0);

  const tourneyDropdownRef = useRef(null);

  const selectedTournament = availableTournaments.find(
    (tournament) => String(tournament.id) === selectedTournamentId,
  );
  const categories = Array.isArray(selectedTournament?.categories)
    ? selectedTournament.categories.filter(
        (category) =>
          category.id != null &&
          getCategoryCode(category) &&
          getCategoryName(category),
      )
    : [];
  const selectedCategory = categories.find(
    (category) => String(category.id) === activeCategory,
  );
  const tournaments = availableTournaments;

  useEffect(() => {
    let cancelled = false;

    async function loadTournaments() {
      setLoadingTournaments(true);
      setTournamentLoadError("");
      try {
        const result = await getTournaments({ page: 1, pageSize: 100 });
        if (cancelled) return;
        const publishedTournaments = result.tournaments.filter(
          (tournament) =>
            String(tournament.publicationStatus || "").toLowerCase() ===
            "published",
        );
        setAvailableTournaments(publishedTournaments);
        const firstTournament = publishedTournaments[0];
        setSelectedTournamentId(String(firstTournament?.id ?? ""));
        const firstCategory = firstTournament?.categories?.find(
          (category) => category.id != null,
        );
        setActiveCategory(String(firstCategory?.id ?? ""));
      } catch (error) {
        if (!cancelled) {
          setAvailableTournaments([]);
          setSelectedTournamentId("");
          setActiveCategory("");
          setLiveMatches([]);
          setTournamentLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load tournaments.",
          );
        }
      } finally {
        if (!cancelled) setLoadingTournaments(false);
      }
    }

    loadTournaments();
    return () => {
      cancelled = true;
    };
  }, [tournamentReloadKey]);

  useEffect(() => {
    if (loadingTournaments || availableTournaments.length === 0) {
      return undefined;
    }
    let cancelled = false;
    let refreshTimer;

    async function refreshLiveMatches() {
      setLiveMatchesLoading(true);
      setLiveMatchesError("");
      try {
        const categoryRecords = availableTournaments.flatMap((tournament) =>
          (Array.isArray(tournament.categories) ? tournament.categories : [])
            .filter((category) => category.id != null)
            .map((category) => ({ tournament, category })),
        );
        const results = await Promise.allSettled(
          categoryRecords.map(async ({ tournament, category }) => {
            const draw = await getPublicCategoryDraw(category.id);
            if (!draw) return [];
            return flattenDrawMatches(draw)
              .filter(isMatchLive)
              .map((match) => ({ match, draw, tournament, category }));
          }),
        );
        if (cancelled) return;

        const failedRequests = results.filter(
          (result) => result.status === "rejected",
        ).length;
        setLiveMatches(
          results.flatMap((result) =>
            result.status === "fulfilled" ? result.value : [],
          ),
        );
        if (failedRequests > 0) {
          setLiveMatchesError(
            `We couldn't refresh live scores for ${failedRequests === 1 ? "one event category" : `${failedRequests} event categories`}. Please try again in a moment.`,
          );
        }
      } catch (error) {
        if (!cancelled) {
          setLiveMatches([]);
          setLiveMatchesError(
            error instanceof Error
              ? error.message
              : "Unable to load public live matches.",
          );
        }
      } finally {
        if (!cancelled) {
          setLiveMatchesLoading(false);
          refreshTimer = window.setTimeout(refreshLiveMatches, 30000);
        }
      }
    }

    refreshLiveMatches();
    return () => {
      cancelled = true;
      window.clearTimeout(refreshTimer);
    };
  }, [availableTournaments, loadingTournaments, liveReloadKey]);

  useEffect(() => {
    const categoryId = selectedCategory?.id;
    let cancelled = false;

    if (categoryId == null) {
      return undefined;
    }

    async function loadPublishedDraw() {
      setDrawLoading(true);
      setDrawLoadError("");
      setPublishedDraw(null);
      try {
        const result = await getPublicCategoryDraw(categoryId);
        if (!cancelled) setPublishedDraw(result);
      } catch (error) {
        if (!cancelled) {
          setDrawLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load public match results and schedules.",
          );
        }
      } finally {
        if (!cancelled) setDrawLoading(false);
      }
    }

    loadPublishedDraw();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory?.id, drawReloadKey]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        tourneyDropdownRef.current &&
        !tourneyDropdownRef.current.contains(event.target)
      ) {
        setShowTourneyDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedTournamentName = selectedTournament?.title || "";
  const currentData =
    tournamentDatabase[selectedTournamentName] || EMPTY_TOURNAMENT_DATA;
  const publicMatchRows = (publishedDraw?.rounds || []).flatMap(
    (round, roundIndex) =>
      (Array.isArray(round.matches) ? round.matches : [])
        .filter((match) => !["BYE", "EMPTY"].includes(String(match.status).toUpperCase()))
        .map((match, matchIndex) => ({
          match,
          matchIndex,
          roundName: getPublicRoundName(round, roundIndex),
        })),
  );

  return (
    <>
      <style>{`${PUBLIC_PAGE_CSS}\n${MATCHES_CSS}`}</style>

      <main className="nyx-pg nyx-matches-page">
        <div className="nyx-pg-container">
          <PageHero
            eyebrow="LIVE SCOREBOARD"
            tag={selectedTournamentName || "MATCH CENTRE"}
            title={
              <>
                Match <span className="nyx-pg-title-accent">Centre</span>
              </>
            }
            description="Follow live scores, published draws, and full match schedules across every NYX badminton category."
          >
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <ScoreboardRounded />
              </span>
              <span>
                <strong>{loadingTournaments ? "…" : liveMatches.length}</strong>
                <small>Live matches</small>
              </span>
            </div>
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <EmojiEventsRounded />
              </span>
              <span>
                <strong>{loadingTournaments ? "…" : categories.length}</strong>
                <small>Categories in draw</small>
              </span>
            </div>
          </PageHero>

          <section
            className="m-toolbar nyx-enter"
            style={{ "--nyx-enter-order": 1 }}
          >
            <div className="m-toolbar-left">
              <div className="tourney-dropdown-wrap" ref={tourneyDropdownRef}>
                <div
                  className={`tournament-select-custom ${showTourneyDropdown ? "control-active" : ""}`}
                  onClick={() => {
                    setShowTourneyDropdown((v) => !v);
                  }}
                >
                  <span>
                    <EmojiEventsRounded />
                    {selectedTournamentName || "Select tournament"}
                  </span>
                  <KeyboardArrowDownRounded />
                </div>

                {showTourneyDropdown && (
                  <div className="tourney-menu nyx-menu-enter">
                    {tournaments.map((tournament) => (
                      <button
                        key={tournament.id}
                        className={`tourney-option ${selectedTournamentId === String(tournament.id) ? "tourney-option-active" : ""}`}
                        onClick={() => {
                          setSelectedTournamentId(String(tournament.id));
                          const firstCategory = tournament.categories?.find(
                            (category) => category.id != null,
                          );
                          setActiveCategory(String(firstCategory?.id ?? ""));
                          setShowTourneyDropdown(false);
                          setNotice(`Switched to ${tournament.title}`);
                        }}
                      >
                        {tournament.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                className="bracket-button nyx-pg-btn nyx-pg-btn-red"
                disabled={!selectedCategory || loadingTournaments}
                onClick={() => setShowBracket(true)}
                title={
                  selectedCategory
                    ? "View the published draw for this category"
                    : "Select a tournament category first"
                }
              >
                <AccountTreeRounded />
                View Tournament Bracket Tree
              </button>
            </div>
          </section>

          {categories.length > 0 && (
            <nav className="category-tabs" aria-label="Match category">
              {categories.map((category) => (
                <button
                  key={category.id}
                  className={`category-tab ${activeCategory === String(category.id) ? "category-tab-active" : ""}`}
                  onClick={() => {
                    setActiveCategory(String(category.id));
                    setNotice(
                      `Filtered by ${getCategoryName(category)} · ${getAgeGroupLabel(category)}`,
                    );
                  }}
                >
                  <span className="category-code">
                    {getCategoryCode(category)}
                  </span>
                  <span className="category-tab-labels">
                    <span className="category-full">
                      {getCategoryName(category)}
                    </span>
                    <span className="category-age-group">
                      {getAgeGroupLabel(category)}
                    </span>
                  </span>
                </button>
              ))}
            </nav>
          )}

          {loadingTournaments ? (
            <NyxLoading label="Loading match centre..." size={160} />
          ) : tournamentLoadError ? (
            <PublicErrorState
              className="nyx-matches-error"
              title="Match centre couldn't load"
              description={tournamentLoadError}
              retryLabel="Reload match centre"
              onRetry={() => setTournamentReloadKey((key) => key + 1)}
            />
          ) : availableTournaments.length === 0 ? (
            <div className="empty-state" role="status">
              No published tournaments are available yet. Please check back
              soon.
            </div>
          ) : (
            <>
          <section
            className="m-info-card tournament-info nyx-enter"
            style={{ "--nyx-enter-order": 1 }}
          >
            <div className="info-copy">
              <div className="info-heading-row">
                <h1 className="tournament-title">{selectedTournamentName}</h1>
              </div>
              <p className="tournament-description">
                {currentData.desc || selectedTournament?.description || ""}
              </p>
            </div>
          </section>

          <div className="m-grid">
          <section
            className="nyx-live-panel m-panel m-live-panel nyx-enter"
            aria-labelledby="public-live-matches-heading"
            style={{ "--nyx-enter-order": 2 }}
          >
            <div className="m-panel-head">
              <div>
                <div className="m-panel-title-row">
                  <span aria-hidden="true" className="nyx-live-ping" />
                  <h2
                    id="public-live-matches-heading"
                    className="m-panel-title"
                  >
                    Live matches
                  </h2>
                </div>
                <p className="m-panel-sub">Updates automatically</p>
              </div>
              <span className="m-auto-pill">Auto refresh</span>
            </div>
            {liveMatchesLoading && liveMatches.length === 0 ? (
              <NyxLoading label="Loading live matches..." size={100} />
            ) : liveMatchesError && liveMatches.length === 0 ? (
              <PublicErrorState
                compact
                className="nyx-inline-error nyx-live-error"
                title="Live scores couldn't refresh"
                description={liveMatchesError}
                retryLabel="Refresh live scores"
                onRetry={() => setLiveReloadKey((key) => key + 1)}
              />
            ) : liveMatches.length === 0 ? (
              <p role="status" className="m-note">
                There are no live matches right now.
              </p>
            ) : (
              <>
                {liveMatchesError && (
                  <PublicErrorState
                    compact
                    className="nyx-inline-error nyx-live-error"
                    title="Some live scores couldn't refresh"
                    description={liveMatchesError}
                    retryLabel="Refresh live scores"
                    onRetry={() => setLiveReloadKey((key) => key + 1)}
                  />
                )}
                <div className="m-live-list">
                {liveMatches.map((record, index) => (
                  <div
                    key={`${record.category.id}-${record.match.id ?? record.match.matchId ?? index}`}
                    className="m-live-item nyx-stagger-item"
                    style={{
                      "--nyx-index": Math.min(index, 8),
                    }}
                  >
                    <strong className="m-live-label">
                      {record.tournament.title} · {getCategoryCode(record.category)}{" "}
                      {getCategoryName(record.category)} ·{" "}
                      {getAgeGroupLabel(record.category)}
                    </strong>
                    <MatchScheduleCard
                      match={record.match}
                      drawId={record.draw.id ?? record.draw.drawId}
                      showScheduleButton={false}
                    />
                  </div>
                ))}
                </div>
              </>
            )}
          </section>

          <section
            className="m-panel nyx-enter"
            aria-labelledby="public-match-schedule-heading"
            style={{ "--nyx-enter-order": 3 }}
          >
            <div className="m-panel-head">
              <div>
                <div className="m-panel-title-row">
                  <ScoreboardRounded className="m-panel-title-icon" />
                  <h2
                    id="public-match-schedule-heading"
                    className="m-panel-title"
                  >
                    Match results and schedules
                  </h2>
                </div>
                <p className="m-panel-sub">
                  {selectedCategory
                    ? `${getCategoryName(selectedCategory)} · ${getAgeGroupLabel(selectedCategory)} · ${selectedTournamentName}`
                    : "Select a tournament category to view its matches."}
                </p>
              </div>
            </div>

            {drawLoading ? (
              <NyxLoading
                label="Loading match results and schedules..."
                size={150}
              />
            ) : drawLoadError ? (
              <PublicErrorState
                compact
                className="nyx-inline-error"
                title="Match results couldn't load"
                description={drawLoadError}
                retryLabel="Reload match results"
                onRetry={() => setDrawReloadKey((key) => key + 1)}
              />
            ) : publicMatchRows.length === 0 ? (
              <p role="status" className="m-note">
                No published matches are available for this category yet.
              </p>
            ) : (
              <div className="m-row-list">
                {publicMatchRows.map(({ match, matchIndex, roundName }) => {
                  const winnerSide = getPublicMatchWinnerSide(match);
                  const scores = getPublicMatchScores(match);
                  const scheduledAt = formatPublicMatchDateTime(
                    match.scheduledAt,
                  );
                  const matchId = match.id ?? match.matchId ?? matchIndex;
                  const statusText = String(match.status || "PENDING").replace(
                    /[_-]+/g,
                    " ",
                  );
                  const statusKey = statusText.toLowerCase();
                  const statusTone = statusKey.includes("live")
                    ? "is-live"
                    : statusKey.includes("progress")
                      ? "is-live"
                      : statusKey.includes("finish") ||
                          statusKey.includes("complete") ||
                          statusKey.includes("final")
                        ? "is-finished"
                        : "";
                  return (
                    <article
                      key={matchId}
                      className="m-row nyx-public-match-row nyx-stagger-item"
                      style={{
                        "--nyx-index": Math.min(matchIndex, 8),
                      }}
                    >
                      <div className="m-row-top">
                        <span>
                          Match #{match.matchNumber ?? match.id ?? matchIndex + 1}
                          {" · "}
                          {roundName}
                        </span>
                        <span className={`m-row-status ${statusTone}`}>
                          {statusText}
                        </span>
                      </div>
                      {[1, 2].map((side) => (
                        <div
                          key={side}
                          className={`m-side ${winnerSide === side ? "is-winner" : ""}`}
                        >
                          <span className="m-side-name">
                            {getPublicMatchParticipant(match, side)}
                          </span>
                          {winnerSide === side && (
                            <span className="m-winner-tag">Winner</span>
                          )}
                        </div>
                      ))}
                      <div className="m-row-foot">
                        <span>
                          Result:{" "}
                          <span className="m-row-result">
                            {scores.length ? scores.join(" · ") : "Not played"}
                          </span>
                        </span>
                        <span>
                          {scheduledAt
                            ? `${scheduledAt}${match.location ? ` · ${match.location}` : ""}`
                            : "Schedule not announced"}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
          </div>
            </>
          )}
        </div>

        {notice && (
          <div className="toast-message" role="status">
            <CheckCircleRounded />
            {notice}
          </div>
        )}

        {showBracket && selectedCategory && (
          <BracketModal
            onClose={() => setShowBracket(false)}
            tournamentName={selectedTournamentName}
            category={selectedCategory}
            draw={publishedDraw}
            loading={drawLoading}
            loadError={drawLoadError}
            onRetry={() => setDrawReloadKey((key) => key + 1)}
          />
        )}
      </main>
    </>
  );
}
