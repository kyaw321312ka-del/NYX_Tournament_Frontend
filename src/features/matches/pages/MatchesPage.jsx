import { useEffect, useMemo, useRef, useState } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import AddIcon from "@mui/icons-material/Add";
import {
  assignDrawPositions,
  createCategoryDraw,
  finalizeCategoryDraw,
  getCategoryDraw,
  getCategoryDraws,
  getCategoryRankingPointAwards,
  getEligibleRegistrations,
  publishCategoryDraw,
  updateMatchResult,
} from "../api/matchesApi";
import { getAdminTournaments } from "../../tournaments/api/tournamentApi";
import { getAdminCategoryPartnerInvitations } from "../../registrations/api/registrationApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";
import MatchScheduleModal from "../components/MatchScheduleModal";
import { useMatchSchedule } from "../hooks/useMatchSchedule";
import NyxLoading from "../../../core/components/NyxLoading";

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: "12px",
  padding: "22px",
  marginBottom: "10px",
};

const buttonStyle = {
  border: "none",
  borderRadius: "8px",
  padding: "10px 14px",
  backgroundColor: "#0f172a",
  color: "#ffffff",
  cursor: "pointer",
  fontWeight: 700,
  fontSize: "12px",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  backgroundColor: "#ffffff",
  fontSize: "13px",
};

const BRACKET_COLUMN_WIDTH = 250;
const BRACKET_COLUMN_GAP = 42;
const BRACKET_TRACK_WIDTH =
  BRACKET_COLUMN_WIDTH + BRACKET_COLUMN_GAP;
const BRACKET_MATCH_HEIGHT = 108;
const BRACKET_MATCH_BASE_GAP = 14;
const BRACKET_MATCH_BASE_PITCH =
  BRACKET_MATCH_HEIGHT + BRACKET_MATCH_BASE_GAP;
const BRACKET_HEADER_HEIGHT = 38;
const THIRD_PLACE_FILTER = "__third_place_match__";
const BRACKET_SECTION_THEMES = {
  winners: { color: "#15803d", soft: "#f0fdf4", border: "#bbf7d0" },
  losers: { color: "#b45309", soft: "#fffbeb", border: "#fde68a" },
  finals: { color: "#be123c", soft: "#fff1f2", border: "#fecdd3" },
  other: { color: "#475569", soft: "#f8fafc", border: "#e2e8f0" },
};
const BRACKET_PRINT_PAGE_WIDTH = 1040;
const BRACKET_PRINT_PAGE_HEIGHT = 600;
const INVITATION_STATUS_OPTIONS = [
  "all",
  "pending",
  "accepted",
  "declined",
  "expired",
  "cancelled",
];

function getBracketMatchGap(roundIndex) {
  return Math.max(
    BRACKET_MATCH_BASE_GAP,
    BRACKET_MATCH_BASE_PITCH * 2 ** roundIndex - BRACKET_MATCH_HEIGHT,
  );
}

function getBracketRoundPadding(roundIndex) {
  return (
    (BRACKET_MATCH_BASE_PITCH / 2) * (2 ** roundIndex - 1)
  );
}

function messageFrom(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

function formatInvitationDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatScheduledDate(value) {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not scheduled"
    : date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
}

function shuffle(items) {
  const shuffledItems = [...items];
  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffledItems[index], shuffledItems[swapIndex]] = [
      shuffledItems[swapIndex],
      shuffledItems[index],
    ];
  }
  return shuffledItems;
}

function createAutoAssignments(
  registrations,
  positionLimit,
  currentAssignments = {},
) {
  const byeCount = positionLimit - registrations.length;
  const result = { ...currentAssignments };
  const occupiedPositions = new Set(
    Object.values(currentAssignments).map(Number),
  );
  const remainingRegistrations = shuffle(
    registrations.filter(
      (registration) =>
        currentAssignments[String(getRegistrationId(registration))] == null,
    ),
  );
  const freePositions = Array.from(
    { length: positionLimit },
    (_, index) => index + 1,
  ).filter((position) => !occupiedPositions.has(position));
  const matchPairs = Array.from(
    { length: positionLimit / 2 },
    (_, index) => [index * 2 + 1, index * 2 + 2],
  );
  const byeEligiblePairs = shuffle(
    matchPairs.filter((pair) => pair.some((position) => !occupiedPositions.has(position))),
  );
  let positionsToFill;

  if (byeEligiblePairs.length >= byeCount) {
    const byePositions = new Set(
      byeEligiblePairs.slice(0, byeCount).map((pair) => {
        const available = pair.filter(
          (position) => !occupiedPositions.has(position),
        );
        return available[Math.floor(Math.random() * available.length)];
      }),
    );
    positionsToFill = shuffle(
      freePositions.filter((position) => !byePositions.has(position)),
    );
  } else {
    const positionsForEmptyMatches = matchPairs
      .filter((pair) => pair.every((position) => !occupiedPositions.has(position)))
      .map((pair) => {
        const position = pair[Math.floor(Math.random() * pair.length)];
        return position;
      });
    positionsToFill = [
      ...positionsForEmptyMatches,
      ...shuffle(
        freePositions.filter(
          (position) => !positionsForEmptyMatches.includes(position),
        ),
      ),
    ];
  }

  remainingRegistrations.forEach((registration, index) => {
    result[String(getRegistrationId(registration))] = String(
      positionsToFill[index],
    );
  });
  return result;
}

function unwrapDraw(data) {
  return data?.draw || data;
}

function getDrawId(draw) {
  return draw?.id ?? draw?.drawId ?? null;
}

function getRegistrationId(registration) {
  return (
    registration?.registrationId ??
    registration?.id ??
    registration?.registration?.id ??
    null
  );
}

function getRegistrationMemberIds(registration) {
  const source = registration?.registration || registration;
  const members = Array.isArray(registration?.members)
    ? registration.members
    : Array.isArray(source?.members)
      ? source.members
      : [];
  const memberIds = members
    .map((member) => {
      const person = member?.user || member?.player || member;
      return (
        person?.userId ??
        person?.id ??
        member?.userId ??
        member?.playerId ??
        null
      );
    })
    .filter((id) => id != null)
    .map(String);

  if (memberIds.length > 0) return [...new Set(memberIds)];

  const person =
    source?.user ||
    source?.creator ||
    source?.player ||
    registration?.user ||
    registration?.creator ||
    registration?.player;
  const personId =
    person?.userId ??
    person?.id ??
    source?.userId ??
    source?.creatorId ??
    registration?.userId ??
    registration?.creatorId;
  return personId == null ? [] : [String(personId)];
}

function getRegistrationUser(registration) {
  const source = registration?.registration || registration;
  const firstMember = Array.isArray(registration?.members)
    ? registration.members[0]
    : Array.isArray(source?.members)
      ? source.members[0]
      : null;
  return (
    firstMember ||
    source?.user ||
    source?.creator ||
    source?.player ||
    registration?.user ||
    registration?.creator ||
    registration?.player ||
    null
  );
}

function getRegistrationUserId(registration) {
  const source = registration?.registration || registration;
  const user = getRegistrationUser(registration);
  if (!user) {
    const members = Array.isArray(registration?.members)
      ? registration.members
      : Array.isArray(source?.members)
        ? source.members
        : [];
    if (members.length) {
      const ids = members.map((member) => member.id ?? member.userId).filter(Boolean);
      return ids.length ? [...new Set(ids)].join(", ") : "—";
    }
  }
  return (
    user?.userId ??
    user?.id ??
    source?.userId ??
    source?.creatorId ??
    registration?.userId ??
    registration?.creatorId ??
    "—"
  );
}

function formatRegistrationUserId(userId) {
  if (userId === "—") return userId;
  const value = String(userId);
  return value.startsWith("NYX-") ? value : `NYX-${value}`;
}

function getRegistrationClubName(registration) {
  const source = registration?.registration || registration;
  const user = getRegistrationUser(registration);
  const members = Array.isArray(registration?.members)
    ? registration.members
    : Array.isArray(source?.members)
      ? source.members
      : [];
  if (members.length) {
    const clubs = members
      .map((member) => member.clubName || member.profile?.clubName)
      .filter(Boolean);
    if (clubs.length) return [...new Set(clubs)].join(", ");
  }
  return (
    user?.clubName ||
    user?.teamClub ||
    source?.clubName ||
    source?.teamClub ||
    registration?.clubName ||
    registration?.teamClub ||
    "—"
  );
}

function getDrawAssignments(draw) {
  if (Array.isArray(draw?.assignments) && draw.assignments.length) {
    return draw.assignments;
  }
  if (!Array.isArray(draw?.participants)) return [];
  return draw.participants
    .map((participant) => ({
      registrationId:
        participant?.registrationId ??
        participant?.registration?.id ??
        participant?.registration?.registrationId ??
        participant?.id,
      bracketPosition: participant?.bracketPosition,
    }))
    .filter(
      (assignment) =>
        assignment.registrationId != null &&
        assignment.bracketPosition != null,
    );
}

function getDrawRegistrationIds(draw) {
  const entryLists = [
    ["assignments", draw?.assignments],
    ["participants", draw?.participants],
    ["registrations", draw?.registrations],
    ["entries", draw?.entries],
  ];
  const selectedList = entryLists.find(
    ([, list]) => Array.isArray(list) && list.length > 0,
  );
  const [field, entries] = selectedList || [];
  if (!entries) return null;

  const ids = entries
    .map(
      (entry) =>
        entry?.registrationId ??
        entry?.registration?.id ??
        entry?.registration?.registrationId ??
        (field === "assignments" ? null : entry?.id) ??
        null,
    )
    .filter((id) => id != null)
    .map(String);
  return ids.length === entries.length ? [...new Set(ids)] : null;
}

function getMemberName(member) {
  if (typeof member === "string") return member;
  return (
    member?.name ||
    member?.athleteName ||
    member?.playerName ||
    member?.user?.name ||
    ""
  );
}

function getRegistrationName(registration) {
  const source =
    registration?.registration ||
    registration?.creator ||
    registration?.user ||
    registration?.player ||
    registration;
  const members = Array.isArray(registration?.members)
    ? registration.members
    : Array.isArray(source?.members)
      ? source.members
      : [];
  const names = members.map(getMemberName).filter(Boolean);
  return (
    registration?.athleteName ||
    registration?.name ||
    source?.athleteName ||
    source?.name ||
    (names.length ? names.join(" / ") : `Registration #${getRegistrationId(registration)}`)
  );
}

function flattenMatches(draw) {
  if (Array.isArray(draw?.matches)) return draw.matches;
  if (Array.isArray(draw?.bracket?.matches)) return draw.bracket.matches;
  const rounds = draw?.rounds || draw?.bracket?.rounds;
  if (!Array.isArray(rounds)) return [];
  return rounds.flatMap((round, roundIndex) =>
    (Array.isArray(round.matches) ? round.matches : []).map((match) => ({
      ...match,
      bracketName:
        match.bracketName ??
        round.bracketName ??
        round.bracketType ??
        round.bracket?.name ??
        (typeof round.bracket === "string" ? round.bracket : null),
      stageName: match.stageName ?? round.stageName ?? round.stage,
      roundName:
        match.roundName ||
        round.name ||
        round.roundName ||
        round.title ||
        (round.roundNumber != null
          ? `Round ${round.roundNumber}`
          : `Round ${roundIndex + 1}`),
    })),
  );
}

function getRoundName(match) {
  if (match.roundName || match.round?.name || match.roundTitle) {
    return match.roundName || match.round?.name || match.roundTitle;
  }
  if (typeof match.round === "string") return match.round;
  if (match.roundNumber != null) return `Round ${match.roundNumber}`;
  return "Matches";
}

function isThirdPlaceMatch(match) {
  if (
    match?.isThirdPlaceMatch === true ||
    match?.thirdPlaceMatch === true ||
    match?.isBronzeMatch === true
  ) {
    return true;
  }

  const labels = [
    match?.roundName,
    match?.round?.name,
    match?.round?.type,
    match?.roundTitle,
    match?.stageName,
    typeof match?.stage === "string" ? match.stage : match?.stage?.name,
    match?.matchType,
    match?.type,
    match?.bracketName,
    match?.bracketType,
    match?.title,
    match?.name,
  ];
  return labels.some(
    (label) =>
      typeof label === "string" &&
      /\b(?:third|3rd)[\s_-]*place\b|\bbronze\b/i.test(label),
  );
}

function getDoubleEliminationSection(roundName, roundMatches) {
  const labels = roundMatches.flatMap((match) => [
    match.bracketName,
    match.bracketType,
    typeof match.bracket === "string" ? match.bracket : match.bracket?.name,
    match.stageName,
    typeof match.stage === "string" ? match.stage : match.stage?.name,
    match.round?.name,
    match.round?.bracketName,
    match.round?.bracketType,
  ]);
  const searchText = [...labels, roundName]
    .filter((label) => typeof label === "string")
    .join(" ")
    .replace(/[_-]+/g, " ")
    .toLowerCase();

  if (/\b(losers?|lower)\b/.test(searchText)) return "losers";
  if (/\b(winners?|upper)\b/.test(searchText)) return "winners";
  if (/\b(grand\s*finals?|championship|finals?)\b/.test(searchText)) {
    return "finals";
  }
  return "other";
}

function getParticipant(
  match,
  side,
  registrationsById,
  registrationsByPosition,
) {
  const slot = Array.isArray(match?.slots) ? match.slots[side - 1] : null;
  const participantList = Array.isArray(match?.participants)
    ? match.participants
    : Array.isArray(match?.entries)
      ? match.entries
      : null;
  const listParticipant = participantList?.[side - 1];
  const direct =
    slot?.participant ??
    listParticipant ??
    match[`participant${side}`] ??
    match[`participant${side}Registration`] ??
    match[`player${side}`] ??
    match[`registration${side}`] ??
    match[`participant${side}Name`] ??
    match[`player${side}Name`] ??
    match[`athlete${side}`] ??
    match[`athlete${side}Name`] ??
    null;
  if (direct && typeof direct === "object") {
    const directName =
      direct.name ||
      direct.athleteName ||
      direct.registrationName ||
      direct.player?.name ||
      direct.user?.name ||
      direct.registration?.name ||
      (Array.isArray(direct.members || direct.registration?.members)
        ? (direct.members || direct.registration.members)
            .map(getMemberName)
            .filter(Boolean)
            .join(" / ")
        : "");
    if (directName) return directName;
  }
  const registrationId =
    (direct && typeof direct === "object"
      ? direct.registrationId ?? direct.registration?.id ?? direct.id
      : null) ??
    match[`participant${side}RegistrationId`] ??
    match[`participant${side}?.registrationId`] ??
    match[`participant${side}RegistrationId`] ??
    match[`participant${side}`]?.registrationId ??
    match[`player${side}`]?.registrationId ??
    match[`participant${side}Id`] ??
    match[`registration${side}Id`] ??
    match[`participant${side}`]?.id ??
    (typeof direct === "number" ? direct : null);
  if (registrationId != null) {
    const participantName = registrationsById.get(String(registrationId));
    if (participantName) return participantName;
  }
  const directPosition =
    slot?.bracketPosition ??
    match[`participant${side}BracketPosition`] ??
    match[`participant${side}Position`] ??
    match[`player${side}Position`] ??
    match[`position${side}`] ??
    (direct && typeof direct === "object"
      ? direct.bracketPosition ?? direct.position ?? direct.seed
      : null);
  const position =
    directPosition ??
    (registrationId != null &&
    !registrationsById.has(String(registrationId))
      ? registrationId
      : null) ??
    (typeof direct === "string" && /^\d+$/.test(direct.trim())
      ? direct.trim()
      : null);
  if (position != null) {
    const assignedName = registrationsByPosition.get(String(Number(position)));
    if (assignedName) return assignedName;
  }
  if (registrationId != null) {
    return typeof direct === "string"
      ? direct
      : `Registration #${registrationId}`;
  }
  return typeof direct === "string" && direct.trim()
    ? direct
    : "Awaiting player";
}

function getParticipantBracketPosition(match, side, assignments) {
  const slot = Array.isArray(match?.slots) ? match.slots[side - 1] : null;
  const participantList = Array.isArray(match?.participants)
    ? match.participants
    : Array.isArray(match?.entries)
      ? match.entries
      : null;
  const participant =
    slot?.participant ??
    participantList?.[side - 1] ??
    match[`participant${side}`] ??
    match[`participant${side}Registration`] ??
    match[`player${side}`] ??
    match[`registration${side}`] ??
    null;
  const directPosition =
    slot?.bracketPosition ??
    (participant && typeof participant === "object"
      ? participant.bracketPosition ?? participant.position ?? participant.seed
      : null) ??
    match[`participant${side}BracketPosition`] ??
    match[`participant${side}Position`] ??
    match[`player${side}Position`] ??
    match[`position${side}`];
  const positionFromResponse = Number(directPosition);
  if (Number.isInteger(positionFromResponse) && positionFromResponse > 0) {
    return positionFromResponse;
  }

  const registrationId =
    (participant && typeof participant === "object"
      ? participant.registrationId ??
        participant.registration?.id ??
        participant.registration?.registrationId ??
        participant.id
      : typeof participant === "number"
        ? participant
        : null) ??
    match[`participant${side}RegistrationId`] ??
    match[`registration${side}Id`] ??
    match[`participant${side}Id`];
  const positionFromAssignments = Number(assignments[String(registrationId)]);
  return Number.isInteger(positionFromAssignments) &&
    positionFromAssignments > 0
    ? positionFromAssignments
    : null;
}

function getMatchStatus(match) {
  const status = String(
    match.status || match.matchStatus || match.state || "pending",
  ).toLowerCase();
  if (status === "playing" || status === "in_progress" || status === "live") {
    return "playing";
  }
  if (status === "finished" || status === "complete") return "completed";
  if (status === "cancelled" || status === "canceled") return "walkover";
  return status;
}

function getBracketStatusMeta(match) {
  const status = getMatchStatus(match);
  if (status === "completed") return { label: "Final", tone: "completed" };
  if (status === "playing") return { label: "Live", tone: "playing" };
  if (status === "bye") return { label: "Bye", tone: "bye" };
  if (status === "walkover") return { label: "Walkover", tone: "walkover" };
  return { label: "Pending", tone: "pending" };
}

function getMatchGames(match) {
  const games = Array.isArray(match.result?.games)
    ? match.result.games
    : Array.isArray(match.games)
      ? match.games
      : Array.isArray(match.results)
        ? match.results
        : [];
  return games.map((game, index) => ({
    gameNumber: Number(game.gameNumber ?? game.setNumber ?? index + 1),
    participant1Score:
      game.participant1Score ?? game.player1Score ?? game.score1 ?? "",
    participant2Score:
      game.participant2Score ?? game.player2Score ?? game.score2 ?? "",
  }));
}

function isByeMatch(match) {
  return (
    getMatchStatus(match) === "bye" ||
    match.isBye === true ||
    match.bye === true
  );
}

function isMatchComplete(match) {
  const status = String(match.status || match.matchStatus || "").toLowerCase();
  return (
    isByeMatch(match) ||
    ["completed", "complete", "finished", "final"].includes(status) ||
    match.winner != null ||
    match.winnerRegistrationId != null
  );
}

function isMatchPlayable(match, registrationsById, registrationsByPosition) {
  if (isByeMatch(match)) return false;
  const first = getParticipant(
    match,
    1,
    registrationsById,
    registrationsByPosition,
  );
  const second = getParticipant(
    match,
    2,
    registrationsById,
    registrationsByPosition,
  );
  return (
    first !== "Awaiting player" &&
    first !== "BYE" &&
    second !== "Awaiting player" &&
    second !== "BYE"
  );
}

function getBadmintonGameWinner(game, scoringRules) {
  const firstScore = game.participant1Score;
  const secondScore = game.participant2Score;
  const highScore = Math.max(firstScore, secondScore);
  const lowScore = Math.min(firstScore, secondScore);
  const firstValidWinningScore = Math.min(
    scoringRules?.maxPoints ?? 0,
    Math.max(
      scoringRules?.pointsToWin ?? 0,
      lowScore + (scoringRules?.winningMargin ?? 0),
    ),
  );
  if (
    !scoringRules ||
    highScore !== firstValidWinningScore
  ) {
    return null;
  }
  return firstScore > secondScore ? 1 : 2;
}

function getLatestDraw(draws) {
  if (!draws) return null;
  if (!Array.isArray(draws)) return unwrapDraw(draws);
  if (!draws.length) return null;
  return [...draws].sort((a, b) => {
    const aDate = new Date(a.updatedAt || a.createdAt || 0).getTime() || 0;
    const bDate = new Date(b.updatedAt || b.createdAt || 0).getTime() || 0;
    return aDate - bDate;
  })[draws.length - 1];
}

function getParticipantRegistrationId(match, side) {
  if (!match || typeof match !== "object") return null;
  const participantList = Array.isArray(match.participants)
    ? match.participants
    : Array.isArray(match.entries)
      ? match.entries
      : null;
  const listParticipant = participantList?.[side - 1];
  const direct =
    listParticipant ??
    match[`participant${side}`] ??
    match[`participant${side}Registration`] ??
    match[`player${side}`] ??
    match[`registration${side}`] ??
    null;
  return (
    match[`participant${side}RegistrationId`] ??
    match[`registration${side}Id`] ??
    match[`participant${side}Id`] ??
    (direct && typeof direct === "object"
      ? direct.registrationId ??
        direct.registration?.id ??
        direct.id ??
        null
      : typeof direct === "number"
        ? direct
        : null)
  );
}

function getWinnerSide(match) {
  if (!match || typeof match !== "object") return null;
  if (
    match.winnerSide != null ||
    match.winnerParticipant != null ||
    match.winnerPosition != null
  ) {
    const value =
      match.winnerSide ?? match.winnerParticipant ?? match.winnerPosition;
    const normalized = String(value).toLowerCase();
    if (["1", "participant1", "player1", "a"].includes(normalized)) return 1;
    if (["2", "participant2", "player2", "b"].includes(normalized)) return 2;
  }

  const winner = match.winner;
  const winnerId =
    match.winnerRegistrationId ??
    (winner && typeof winner === "object"
      ? winner.registrationId ?? winner.id
      : winner) ??
    match.winnerId ??
    null;
  if (winnerId != null) {
    const participant1Id = getParticipantRegistrationId(match, 1);
    const participant2Id = getParticipantRegistrationId(match, 2);
    if (participant1Id != null &&
      String(participant1Id) === String(winnerId)) return 1;
    if (participant2Id != null &&
      String(participant2Id) === String(winnerId)) return 2;
  }
  return null;
}

function getMatchWinnerName(match, registrationsById, registrationsByPosition) {
  if (!match) return null;
  const winnerSide = getWinnerSide(match);
  if (winnerSide) {
    const winnerName = getParticipant(
      match,
      winnerSide,
      registrationsById,
      registrationsByPosition,
    );
    if (winnerName !== "Awaiting player") return winnerName;
  }

  const winner = match.winner;
  const namedWinner =
    match.winnerName ||
    winner?.name ||
    winner?.athleteName ||
    winner?.player?.name ||
    winner?.user?.name;
  if (namedWinner) return namedWinner;
  if (typeof winner === "string" && !/^\d+$/.test(winner)) return winner;

  const winnerId =
    match.winnerRegistrationId ??
    (winner && typeof winner === "object"
      ? winner.registrationId ?? winner.registration?.id ?? winner.id
      : winner) ??
    match.winnerId ??
    null;
  return winnerId == null
    ? null
    : registrationsById.get(String(winnerId)) || null;
}

function formatTournamentDate(tournament) {
  const value =
    tournament?.startDate ||
    tournament?.startAt ||
    tournament?.date ||
    tournament?.createdAt;
  if (!value) return "Date not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getChampion(draw) {
  if (!draw) return null;
  return (
    draw.champion ||
    draw.winner ||
    draw.tournamentChampion ||
    draw.finalMatch?.winner ||
    null
  );
}

export default function MatchesManagementPage() {
  const [tournaments, setTournaments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [eligibleRegistrations, setEligibleRegistrations] = useState([]);
  const [draw, setDraw] = useState(null);
  const [assignments, setAssignments] = useState({});
  const [positionsSaved, setPositionsSaved] = useState(false);
  const [awards, setAwards] = useState([]);
  const [scoreMatch, setScoreMatch] = useState(null);
  const [scoreGames, setScoreGames] = useState([]);
  const schedule = useMatchSchedule();
  const [loadingLists, setLoadingLists] = useState(true);
  const [loadingCategory, setLoadingCategory] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [listReloadKey, setListReloadKey] = useState(0);
  const [adminInvitations, setAdminInvitations] = useState([]);
  const [adminInvitationPage, setAdminInvitationPage] = useState(1);
  const [adminInvitationPageCount, setAdminInvitationPageCount] = useState(1);
  const [adminInvitationStatus, setAdminInvitationStatus] = useState("all");
  const [adminInvitationsLoading, setAdminInvitationsLoading] = useState(false);
  const [adminInvitationsError, setAdminInvitationsError] = useState("");
  const [selectedBracketRound, setSelectedBracketRound] = useState("All");
  const [bracketZoom, setBracketZoom] = useState(1);
  const [printLayout, setPrintLayout] = useState("sheets");
  const [participantSearch, setParticipantSearch] = useState("");
  const createDrawInProgress = useRef(false);
  const categorySelectorRef = useRef(null);
  const categoryOptionsRef = useRef(null);
  const bracketPrintRef = useRef(null);
  const [showCategoryOptions, setShowCategoryOptions] = useState(false);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        categorySelectorRef.current &&
        !categorySelectorRef.current.contains(event.target)
      ) {
        setShowCategoryOptions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!showCategoryOptions) return;
    categoryOptionsRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [showCategoryOptions, selectedCategoryId]);

  useEffect(() => {
    let cancelled = false;

    async function loadLists() {
      setLoadingLists(true);
      setError("");
      try {
        const tournamentResult = await getAdminTournaments({
          page: 1,
          pageSize: 100,
        });
        if (cancelled) return;
        const tournamentList = tournamentResult.tournaments;
        const firstTournament = tournamentList[0];
        const firstTournamentCategories = Array.isArray(
          firstTournament?.categories,
        )
          ? firstTournament.categories
          : [];
        setTournaments(tournamentList);
        setCategories(firstTournamentCategories);
        setSelectedTournamentId(String(firstTournament?.id ?? ""));
        setSelectedCategoryId(
          String(firstTournamentCategories[0]?.id ?? ""),
        );
      } catch (requestError) {
        if (!cancelled) {
          setError(messageFrom(requestError, "Unable to load tournaments and categories."));
        }
      } finally {
        if (!cancelled) setLoadingLists(false);
      }
    }

    loadLists();
    return () => {
      cancelled = true;
    };
  }, [listReloadKey]);

  useEffect(() => {
    if (!selectedCategoryId) {
      return undefined;
    }

    let cancelled = false;
    async function loadCategoryData() {
      setLoadingCategory(true);
      setError("");
      setActionError("");
      setNotice("");
      setAwards([]);
      try {
        const [registrations, draws] = await Promise.all([
          getEligibleRegistrations(selectedCategoryId),
          getCategoryDraws(selectedCategoryId),
        ]);
        if (cancelled) return;
        setEligibleRegistrations(registrations);
        const latestDraw = getLatestDraw(draws);
        setDraw(latestDraw);
        const initialAssignments = {};
        getDrawAssignments(latestDraw).forEach((assignment) => {
          const registrationId =
            assignment.registrationId ??
            assignment.registration?.id ??
            assignment.registration?.registrationId;
          const position =
            assignment.bracketPosition ?? assignment.position;
          if (registrationId != null && position != null) {
            initialAssignments[String(registrationId)] = String(position);
          }
        });
        const initialPositions = registrations.map((registration) =>
          Number(initialAssignments[String(getRegistrationId(registration))]),
        );
        const initialPositionLimit = Math.max(
          2,
          2 ** Math.ceil(Math.log2(Math.max(registrations.length, 2))),
        );
        setPositionsSaved(
          registrations.length >= 2 &&
            initialPositions.every(
              (position) =>
                Number.isInteger(position) &&
                position > 0 &&
                position <= initialPositionLimit,
            ) &&
            new Set(initialPositions).size === registrations.length,
        );
        setAssignments(initialAssignments);
      } catch (requestError) {
        if (!cancelled) {
          setError(messageFrom(requestError, "Unable to load draw data."));
          setEligibleRegistrations([]);
          setDraw(null);
          setAssignments({});
          setPositionsSaved(false);
        }
      } finally {
        if (!cancelled) setLoadingCategory(false);
      }
    }

    loadCategoryData();
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, reloadKey]);

  useEffect(() => {
    if (!selectedCategoryId) return undefined;

    let cancelled = false;
    async function loadInvitationHistory() {
      setAdminInvitationsLoading(true);
      setAdminInvitationsError("");
      try {
        const result = await getAdminCategoryPartnerInvitations(
          selectedCategoryId,
          {
            page: adminInvitationPage,
            pageSize: 20,
            status: adminInvitationStatus,
          },
        );
        if (cancelled) return;
        setAdminInvitations(result.invitations);
        setAdminInvitationPageCount(
          Math.max(1, Number(result.pagination.pageCount) || 1),
        );
      } catch (requestError) {
        if (!cancelled) {
          setAdminInvitations([]);
          setAdminInvitationPageCount(1);
          setAdminInvitationsError(
            messageFrom(
              requestError,
              "Unable to load category invitation history.",
            ),
          );
        }
      } finally {
        if (!cancelled) setAdminInvitationsLoading(false);
      }
    }

    loadInvitationHistory();
    return () => {
      cancelled = true;
    };
  }, [
    selectedCategoryId,
    adminInvitationPage,
    adminInvitationStatus,
    reloadKey,
  ]);

  const selectedTournament = tournaments.find(
    (tournament) => String(tournament.id) === selectedTournamentId,
  );
  const selectedCategory = categories.find(
    (category) => String(category.id) === selectedCategoryId,
  );
  const rawScoringRules = draw?.configuration?.scoringRules;
  const scoringRules = rawScoringRules
    ? {
        pointsToWin: Number(rawScoringRules.pointsToWin),
        winningMargin: Number(rawScoringRules.winningMargin),
        maxPoints: Number(rawScoringRules.maxPoints),
        gamesToWin: Number(rawScoringRules.gamesToWin),
      }
    : null;
  const hasValidScoringRules =
    scoringRules &&
    Number.isInteger(scoringRules.pointsToWin) &&
    scoringRules.pointsToWin > 0 &&
    Number.isInteger(scoringRules.winningMargin) &&
    scoringRules.winningMargin > 0 &&
    Number.isInteger(scoringRules.maxPoints) &&
    scoringRules.maxPoints >= scoringRules.pointsToWin &&
    scoringRules.winningMargin <= scoringRules.maxPoints &&
    Number.isInteger(scoringRules.gamesToWin) &&
    scoringRules.gamesToWin > 0;
  const gamesToWin = hasValidScoringRules
    ? scoringRules.gamesToWin
    : null;
  const maxScoreGames = gamesToWin == null ? 0 : gamesToWin * 2 - 1;
  const drawFormat =
    selectedCategory?.drawConfiguration?.drawFormat ??
    selectedCategory?.drawFormat ??
    selectedCategory?.seeds ??
    draw?.drawConfiguration?.drawFormat ??
    draw?.drawFormat ??
    draw?.format ??
    "";
  const drawFormatLabel = drawFormat
    ? String(drawFormat)
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Single Elimination";
  const isDoubleElimination = /double[\s_-]*elimination/i.test(
    String(drawFormat),
  );
  const matches = useMemo(() => flattenMatches(draw), [draw]);
  const registrationsById = useMemo(
    () =>
      new Map(
        eligibleRegistrations
          .map((registration) => [
            String(getRegistrationId(registration)),
            getRegistrationName(registration),
          ])
          .filter(([id]) => id !== "null"),
      ),
    [eligibleRegistrations],
  );
  const registrationsByPosition = useMemo(() => {
    const registrations = new Map();
    Object.entries(assignments).forEach(([registrationId, position]) => {
      const name = registrationsById.get(registrationId);
      if (name && Number(position) > 0) {
        registrations.set(String(Number(position)), name);
      }
    });
    return registrations;
  }, [assignments, registrationsById]);
  const visibleEligibleRegistrations = useMemo(() => {
    const query = participantSearch.trim().toLowerCase();
    if (!query) return eligibleRegistrations;
    return eligibleRegistrations.filter((registration) => {
      const name = getRegistrationName(registration).toLowerCase();
      const registrationId = String(getRegistrationId(registration));
      return name.includes(query) || registrationId.includes(query);
    });
  }, [eligibleRegistrations, participantSearch]);
  const rounds = useMemo(() => {
    const grouped = new Map();
    matches.forEach((match) => {
      const name = getRoundName(match);
      const section = isDoubleElimination
        ? getDoubleEliminationSection(name, [match])
        : null;
      const key = isDoubleElimination ? `${section}\0${name}` : name;
      if (!grouped.has(key)) {
        grouped.set(key, { name, section, matches: [] });
      }
      grouped.get(key).matches.push(match);
    });
    const groups = [...grouped.values()];
    const groupCounts = new Map();
    groups.forEach(({ name }) => {
      groupCounts.set(name, (groupCounts.get(name) || 0) + 1);
    });
    const sectionLabels = {
      winners: "Winners",
      losers: "Losers",
      finals: "Finals",
      other: "Other",
    };
    return groups.map(({ name, section, matches: roundMatches }) => [
      isDoubleElimination && groupCounts.get(name) > 1
        ? `${name} · ${sectionLabels[section] || "Other"}`
        : name,
      roundMatches,
      section,
    ]);
  }, [isDoubleElimination, matches]);
  const explicitlyMarkedMatches = rounds.flatMap(([, roundMatches]) =>
    roundMatches.filter(isThirdPlaceMatch),
  );
  const thirdPlaceConfigured =
    selectedCategory?.drawConfiguration?.thirdPlaceMatch ??
    selectedCategory?.thirdPlaceMatch ??
    draw?.drawConfiguration?.thirdPlaceMatch ??
    draw?.thirdPlaceMatch;
  let thirdPlaceMatches = explicitlyMarkedMatches;
  if (
    thirdPlaceMatches.length === 0 &&
    !isDoubleElimination &&
    thirdPlaceConfigured !== false &&
    rounds.length >= 2
  ) {
    const [lastRoundName, lastRoundMatches] = rounds[rounds.length - 1];
    const [previousRoundName, previousRoundMatches] =
      rounds[rounds.length - 2];
    const lastRoundNumber = String(lastRoundName).match(/^Round\s+(\d+)$/i);
    const previousRoundNumber = String(previousRoundName).match(
      /^Round\s+(\d+)$/i,
    );
    if (
      lastRoundMatches.length === 1 &&
      previousRoundMatches.length === 1 &&
      lastRoundNumber &&
      previousRoundNumber &&
      Number(lastRoundNumber[1]) === Number(previousRoundNumber[1]) + 1
    ) {
      thirdPlaceMatches = lastRoundMatches;
    }
  }
  const thirdPlaceMatchSet = new Set(thirdPlaceMatches);
  const championshipRounds = rounds
    .map(([roundName, roundMatches, section]) => [
      roundName,
      roundMatches.filter((match) => !thirdPlaceMatchSet.has(match)),
      section,
    ])
    .filter(([, roundMatches]) => roundMatches.length > 0);
  const finalRoundMatches =
    championshipRounds[championshipRounds.length - 1]?.[1] || [];
  const finalMatch =
    [...matches]
      .reverse()
      .find(
        (match) =>
          !thirdPlaceMatchSet.has(match) &&
          /\bfinal\b/i.test(getRoundName(match)),
      ) ||
    finalRoundMatches[finalRoundMatches.length - 1] ||
    null;
  const officialChampion = getChampion(draw);
  const officialChampionId =
    officialChampion && typeof officialChampion === "object"
      ? officialChampion.registrationId ??
        officialChampion.registration?.id ??
        officialChampion.id
      : null;
  const championName =
    officialChampion?.name ||
    officialChampion?.athleteName ||
    officialChampion?.player?.name ||
    officialChampion?.user?.name ||
    (typeof officialChampion === "string" &&
    !/^\d+$/.test(officialChampion)
      ? officialChampion
      : null) ||
    (officialChampionId != null
      ? registrationsById.get(String(officialChampionId))
      : null) ||
    getMatchWinnerName(finalMatch, registrationsById, registrationsByPosition);
  const thirdPlaceWinnerName =
    thirdPlaceMatches
      .map((match) =>
        getMatchWinnerName(
          match,
          registrationsById,
          registrationsByPosition,
        ),
      )
      .find(Boolean) || null;
  const doubleEliminationSections = useMemo(() => {
    const sectionConfig = [
      {
        id: "winners",
        title: "Winners bracket",
        description: "Rounds for players who have not yet lost.",
      },
      {
        id: "losers",
        title: "Losers bracket",
        description: "Rounds where players continue after a loss.",
      },
      {
        id: "finals",
        title: "Finals",
        description: "Championship matches.",
      },
      {
        id: "other",
        title: "Other stages",
        description: "Rounds not identified as winners, losers, or finals.",
      },
    ];
    const byId = new Map(
      sectionConfig.map((section) => [section.id, { ...section, rounds: [] }]),
    );
    rounds.forEach(([roundName, roundMatches, section]) => {
      const sectionId = section || "other";
      byId.get(sectionId).rounds.push([roundName, roundMatches]);
    });
    return sectionConfig
      .map((section) => byId.get(section.id))
      .filter((section) => section.rounds.length > 0);
  }, [rounds]);

  useEffect(() => {
    const root = bracketPrintRef.current;
    if (!root) return undefined;

    function updatePrintScale() {
      const body = root.querySelector(".matches-bracket-print-body");
      if (!body) return;
      const zoomNodes = [...root.querySelectorAll(".matches-bracket-zoom")];
      const previousBodyZoom = body.style.zoom;
      const previousZoomValues = zoomNodes.map((node) => node.style.zoom);

      body.style.zoom = "1";
      zoomNodes.forEach((node) => {
        node.style.zoom = "1";
      });

      try {
        const rects = zoomNodes.map((node) => node.getBoundingClientRect());
        const widestContent = rects.reduce(
          (widest, rect) => Math.max(widest, rect.width),
          0,
        );
        const naturalWidth = Math.max(320, widestContent + 24);
        const naturalHeight = Math.max(120, body.scrollHeight + 16);
        const scale = Math.min(
          1,
          BRACKET_PRINT_PAGE_WIDTH / naturalWidth,
          BRACKET_PRINT_PAGE_HEIGHT / naturalHeight,
        );
        root.style.setProperty(
          "--print-scale",
          String(Math.max(0.35, Number(scale.toFixed(3)))),
        );
      } finally {
        body.style.zoom = previousBodyZoom;
        zoomNodes.forEach((node, index) => {
          node.style.zoom = previousZoomValues[index];
        });
      }
    }

    updatePrintScale();
    window.addEventListener("beforeprint", updatePrintScale);
    window.addEventListener("resize", updatePrintScale);
    return () => {
      window.removeEventListener("beforeprint", updatePrintScale);
      window.removeEventListener("resize", updatePrintScale);
    };
  }, [draw, isDoubleElimination, selectedBracketRound]);

  const drawId = getDrawId(draw);
  const drawRegistrationIds = getDrawRegistrationIds(draw);
  const eligibleRegistrationIds = eligibleRegistrations
    .map((registration) => getRegistrationId(registration))
    .filter((id) => id != null)
    .map(String);
  const drawStatus = String(
    draw?.status || draw?.drawStatus || (draw ? "DRAFT" : ""),
  ).toLowerCase();
  const isPublished =
    Boolean(draw?.publishedAt) ||
    draw?.published === true ||
    ["published", "in_progress", "completed", "finalized"].includes(drawStatus);
  const drawRegistrationSetChanged =
    drawRegistrationIds !== null &&
    (drawRegistrationIds.length !== eligibleRegistrationIds.length ||
      eligibleRegistrationIds.some(
        (registrationId) => !drawRegistrationIds.includes(registrationId),
      ));
  const isFinalized =
    draw?.finalized === true ||
    Boolean(draw?.finalizedAt || draw?.resultsFinalizedAt) ||
    ["finalized", "results_finalized"].includes(drawStatus);
  const positionLimit = Math.max(
    2,
    2 ** Math.ceil(Math.log2(Math.max(eligibleRegistrations.length, 2))),
  );
  const registrationsByPlayerId = new Map();
  eligibleRegistrations.forEach((registration) => {
    const registrationId = getRegistrationId(registration);
    getRegistrationMemberIds(registration).forEach((playerId) => {
      const registrationIds =
        registrationsByPlayerId.get(playerId) || new Set();
      if (registrationId != null) registrationIds.add(String(registrationId));
      registrationsByPlayerId.set(playerId, registrationIds);
    });
  });
  const duplicatePlayerIds = new Set(
    [...registrationsByPlayerId]
      .filter(([, registrationIds]) => registrationIds.size > 1)
      .map(([playerId]) => playerId),
  );
  const duplicatePlayers = eligibleRegistrations.filter((registration) =>
    getRegistrationMemberIds(registration).some((playerId) =>
      duplicatePlayerIds.has(playerId),
    ),
  );
  const hasDuplicatePlayers = duplicatePlayerIds.size > 0;
  const duplicatePlayerNames = [
    ...new Set(duplicatePlayers.map(getRegistrationName)),
  ];
  const assignedEntries = eligibleRegistrations
    .map((registration) => ({
      registrationId: getRegistrationId(registration),
      bracketPosition: Number(
        assignments[String(getRegistrationId(registration))],
      ),
    }))
    .filter(
      (assignment) =>
        assignment.registrationId != null &&
        Number.isInteger(assignment.bracketPosition) &&
        assignment.bracketPosition > 0,
    );
  const assignedPositions = assignedEntries.map(
    (assignment) => assignment.bracketPosition,
  );
  const hasCompleteUniqueAssignments =
    eligibleRegistrations.length >= 2 &&
    assignedEntries.length === eligibleRegistrations.length &&
    new Set(assignedPositions).size === assignedPositions.length &&
    assignedPositions.every((position) => position <= positionLimit);
  const occupiedPositions = new Set(assignedPositions);
  const emptyFirstRoundPairs = Array.from(
    { length: positionLimit / 2 },
    (_, index) => [index * 2 + 1, index * 2 + 2],
  ).filter(
    ([firstPosition, secondPosition]) =>
      !occupiedPositions.has(firstPosition) &&
      !occupiedPositions.has(secondPosition),
  );
  const canAssignAndPublish =
    hasCompleteUniqueAssignments &&
    emptyFirstRoundPairs.length === 0 &&
    !hasDuplicatePlayers;
  const canPublishCurrentDraft =
    canAssignAndPublish && !drawRegistrationSetChanged;

  function getAssignmentErrorMessage() {
    if (hasDuplicatePlayers) {
      return "Each player can appear only once in a category bracket. Resolve the duplicate registrations and create a fresh draft.";
    }
    if (
      hasCompleteUniqueAssignments &&
      emptyFirstRoundPairs.length > 0
    ) {
      const emptyMatches = emptyFirstRoundPairs
        .map(([first, second]) => `${first}–${second}`)
        .join(", ");
      return `Both positions are empty in first-round match(es) ${emptyMatches}. Move a player into one position in each pair to create byes.`;
    }
    return `Assign each confirmed registration to a unique bracket position between 1 and ${positionLimit}.`;
  }

  const allMatchesComplete =
    matches.length > 0 && matches.every(isMatchComplete);

  function handleCategoryChange(nextCategoryId) {
    setSelectedCategoryId(nextCategoryId);
    setAdminInvitationPage(1);
    setSelectedBracketRound("All");
    setEligibleRegistrations([]);
    setDraw(null);
    setAssignments({});
    setPositionsSaved(false);
    setAwards([]);
    setError("");
    setActionError("");
    setNotice("");
  }

  function handleTournamentChange(nextTournamentId) {
    setSelectedTournamentId(nextTournamentId);
    setSelectedBracketRound("All");
    const tournament = tournaments.find(
      (item) => String(item.id) === String(nextTournamentId),
    );
    const tournamentCategories = Array.isArray(tournament?.categories)
      ? tournament.categories
      : [];
    setAdminInvitationPage(1);
    setCategories(tournamentCategories);
    setSelectedCategoryId(
      String(tournamentCategories[0]?.id ?? ""),
    );
    setEligibleRegistrations([]);
    setDraw(null);
    setAssignments({});
    setPositionsSaved(false);
    setAwards([]);
    setError("");
    setActionError("");
    setNotice("");
  }

  async function refreshDraw(id = drawId) {
    if (!id) {
      setReloadKey((key) => key + 1);
      return;
    }
    const freshDraw = unwrapDraw(
      await getCategoryDraw(selectedCategoryId, id),
    );
    setDraw(freshDraw);
    const freshAssignments = {};
    getDrawAssignments(freshDraw).forEach((assignment) => {
      const registrationId =
        assignment.registrationId ?? assignment.registration?.id;
      const position = assignment.bracketPosition ?? assignment.position;
      if (registrationId != null && position != null) {
        freshAssignments[String(registrationId)] = String(position);
      }
    });
    setAssignments(freshAssignments);
    const assignedPositions = eligibleRegistrations.map((registration) =>
      Number(freshAssignments[String(getRegistrationId(registration))]),
    );
    const currentPositionLimit = Math.max(
      2,
      2 ** Math.ceil(Math.log2(Math.max(eligibleRegistrations.length, 2))),
    );
    setPositionsSaved(
      eligibleRegistrations.length >= 2 &&
        assignedPositions.every(
          (position) =>
            Number.isInteger(position) &&
            position > 0 &&
            position <= currentPositionLimit,
        ) &&
        new Set(assignedPositions).size === eligibleRegistrations.length,
    );
  }

  async function handleCreateDraw() {
    if (
      createDrawInProgress.current ||
      !selectedCategoryId ||
      loadingCategory ||
      eligibleRegistrations.length < 2 ||
      hasDuplicatePlayers ||
      isFinalized
    ) {
      if (hasDuplicatePlayers) {
        setActionError(getAssignmentErrorMessage());
      }
      if (isFinalized) {
        setActionError(
          "Results are finalized for this category. A new draft cannot be created.",
        );
      }
      return;
    }

    createDrawInProgress.current = true;
    setBusyAction("create");
    setActionError("");
    setNotice("");
    try {
      const created = unwrapDraw(
        await createCategoryDraw(selectedCategoryId),
      );
      const createdId = getDrawId(created);
      if (createdId != null) {
        setDraw(created);
        setPositionsSaved(false);
        const createdAssignments = {};
        getDrawAssignments(created).forEach((assignment) => {
          const registrationId =
            assignment.registrationId ?? assignment.registration?.id;
          const position =
            assignment.bracketPosition ?? assignment.position;
          if (registrationId != null && position != null) {
            createdAssignments[String(registrationId)] = String(position);
          }
        });
        setAssignments(createdAssignments);
        await refreshDraw(createdId);
      } else {
        setReloadKey((key) => key + 1);
      }
      setNotice("Draft draw created.");
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to create the draw."));
    } finally {
      createDrawInProgress.current = false;
      setBusyAction("");
    }
  }

  async function handleSaveAssignments() {
    if (!drawId) return;
    if (hasDuplicatePlayers) {
      setActionError(getAssignmentErrorMessage());
      return;
    }
    if (eligibleRegistrations.length < 2) {
      setActionError(
        "A draw needs at least two confirmed registrations.",
      );
      return;
    }
    if (drawRegistrationSetChanged) {
      setActionError(
        "This draft snapshots a different registration set. Create a new draft before assigning positions.",
      );
      return;
    }
    if (!canAssignAndPublish) {
      setActionError(getAssignmentErrorMessage());
      return;
    }

    setBusyAction("assign");
    setActionError("");
    setNotice("");
    try {
      await assignDrawPositions(drawId, assignedEntries);
      setPositionsSaved(true);
      await refreshDraw();
      setNotice("Bracket positions saved.");
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to save bracket positions."));
    } finally {
      setBusyAction("");
    }
  }

  function handleAutoAssign() {
    if (hasDuplicatePlayers) {
      setActionError(getAssignmentErrorMessage());
      return;
    }
    if (eligibleRegistrations.length < 2) {
      setActionError(
        "A draw needs at least two confirmed registrations before positions can be assigned.",
      );
      return;
    }
    if (drawRegistrationSetChanged) {
      setActionError(
        "This draft snapshots a different registration set. Create a new draft before assigning positions.",
      );
      return;
    }
    if (eligibleRegistrations.some((registration) => getRegistrationId(registration) == null)) {
      setActionError(
        "A registration is missing its registration ID, so positions cannot be assigned safely.",
      );
      return;
    }
    const currentAssignments = {};
    const occupiedPositions = new Set();
    for (const registration of eligibleRegistrations) {
      const registrationId = String(getRegistrationId(registration));
      const currentPosition = assignments[registrationId];
      if (currentPosition == null || currentPosition === "") continue;

      const position = Number(currentPosition);
      if (
        !Number.isInteger(position) ||
        position < 1 ||
        position > positionLimit ||
        occupiedPositions.has(position)
      ) {
        setActionError(
          "Current bracket positions contain an invalid or duplicate position. Correct them before auto-assigning.",
        );
        return;
      }

      currentAssignments[registrationId] = String(position);
      occupiedPositions.add(position);
    }

    const remainingCount =
      eligibleRegistrations.length - Object.keys(currentAssignments).length;
    setAssignments(
      createAutoAssignments(
        eligibleRegistrations,
        positionLimit,
        currentAssignments,
      ),
    );
    setPositionsSaved(false);
    setActionError("");
    const byeCount = positionLimit - eligibleRegistrations.length;
    setNotice(
      `Kept ${Object.keys(currentAssignments).length} existing position${Object.keys(currentAssignments).length === 1 ? "" : "s"} and randomly assigned ${remainingCount} remaining player${remainingCount === 1 ? "" : "s"} across ${positionLimit} positions with ${byeCount} first-round bye${byeCount === 1 ? "" : "s"}. Save positions or publish to apply them.`,
    );
  }

  async function handlePublishDraw() {
    if (!drawId) {
      setActionError("Select a category with a draft draw before publishing.");
      return;
    }
    if (hasDuplicatePlayers) {
      setActionError(getAssignmentErrorMessage());
      return;
    }
    if (eligibleRegistrations.length < 2) {
      setActionError(
        "A draw needs at least two confirmed registrations.",
      );
      return;
    }
    if (drawRegistrationSetChanged) {
      setActionError(
        "This draft snapshots a different registration set. Create a new draft before publishing.",
      );
      return;
    }
    if (!canAssignAndPublish) {
      setActionError(getAssignmentErrorMessage());
      return;
    }

    setBusyAction("publish");
    setActionError("");
    setNotice("");
    try {
      if (!positionsSaved) {
        await assignDrawPositions(drawId, assignedEntries);
        setPositionsSaved(true);
      }
      await publishCategoryDraw(drawId);
      await refreshDraw();
      setNotice("Draw published.");
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to publish the draw."));
    } finally {
      setBusyAction("");
    }
  }

  async function handleLoadAwards() {
    setBusyAction("awards");
    setActionError("");
    try {
      const result = await getCategoryRankingPointAwards(selectedCategoryId);
      setAwards(result);
      setNotice("Ranking-point awards loaded.");
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to load ranking-point awards."));
    } finally {
      setBusyAction("");
    }
  }

  async function handleFinalize() {
    if (!drawId) return;
    setBusyAction("finalize");
    setActionError("");
    setNotice("");
    try {
      await finalizeCategoryDraw(drawId);
      await refreshDraw();
      const result = await getCategoryRankingPointAwards(selectedCategoryId);
      setAwards(result);
      setNotice("Results finalized and ranking-point awards loaded.");
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to finalize tournament results."));
    } finally {
      setBusyAction("");
    }
  }

  function openScoreEditor(match) {
    if (!isMatchPlayable(match, registrationsById, registrationsByPosition)) {
      setActionError(
        isByeMatch(match)
          ? "This match is a bye; the player advances automatically."
          : "This match is waiting for its players to advance from earlier rounds.",
      );
      return;
    }
    if (!hasValidScoringRules) {
      setActionError(
        "This draw has no valid scoring-rule snapshot. Create a new draft before recording results.",
      );
      return;
    }

    const existingGames = getMatchGames(match);
    setScoreGames(
      existingGames.length
        ? existingGames
        : Array.from({ length: maxScoreGames }, (_, index) => ({
            gameNumber: index + 1,
            participant1Score: "",
            participant2Score: "",
          })),
    );
    setScoreMatch(match);
    setActionError("");
  }

  async function handleSaveMatchSchedule() {
    const isReschedule = Boolean(schedule.match?.scheduledAt);
    setNotice("");
    const saved = await schedule.saveSchedule(drawId, refreshDraw);
    if (saved) {
      setNotice(
        isReschedule
          ? "Match schedule updated. The previous booking is preserved in schedule history."
          : "Match scheduled.",
      );
    }
  }

  async function handleSaveMatchResult() {
    if (!scoreMatch || !drawId) return;
    const startedGames = scoreGames.filter(
      (game) =>
        game.participant1Score !== "" || game.participant2Score !== "",
    );
    if (
      startedGames.some(
        (game) =>
          game.participant1Score === "" || game.participant2Score === "",
      )
    ) {
      setActionError(
        "Enter both participant scores for every game you have started.",
      );
      return;
    }
    if (
      scoreGames.some((game, index) => {
        const isBlank =
          game.participant1Score === "" && game.participant2Score === "";
        const hasLaterScore = scoreGames
          .slice(index + 1)
          .some(
            (laterGame) =>
              laterGame.participant1Score !== "" ||
              laterGame.participant2Score !== "",
          );
        return isBlank && hasLaterScore;
      })
    ) {
      setActionError("Enter game scores in order without skipping a game.");
      return;
    }
    const games = startedGames.map((game, index) => ({
      gameNumber: index + 1,
      participant1Score: Number(game.participant1Score),
      participant2Score: Number(game.participant2Score),
    }));

    if (
      games.length === 0 ||
      games.some(
        (game) =>
          !Number.isInteger(game.participant1Score) ||
          !Number.isInteger(game.participant2Score) ||
          game.participant1Score < 0 ||
          game.participant2Score < 0 ||
          game.participant1Score === game.participant2Score,
      )
    ) {
      setActionError("Enter a non-negative, non-tied score for each game.");
      return;
    }
    const invalidGameIndex = games.findIndex(
      (game) => getBadmintonGameWinner(game, scoringRules) == null,
    );
    if (invalidGameIndex >= 0) {
      setActionError(
        `Game ${invalidGameIndex + 1} must end as soon as a player reaches ${scoringRules.pointsToWin} points with a ${scoringRules.winningMargin}-point lead, or reaches the ${scoringRules.maxPoints}-point cap.`,
      );
      return;
    }
    if (gamesToWin != null) {
      let participant1Wins = 0;
      let participant2Wins = 0;
      for (let index = 0; index < games.length; index += 1) {
        const winner = getBadmintonGameWinner(games[index], scoringRules);
        if (winner === 1) participant1Wins += 1;
        if (winner === 2) participant2Wins += 1;
        if (
          Math.max(participant1Wins, participant2Wins) >= gamesToWin &&
          index < games.length - 1
        ) {
          setActionError(
            "Do not enter additional games after a player has won the match.",
          );
          return;
        }
      }
      if (Math.max(participant1Wins, participant2Wins) < gamesToWin) {
        setActionError(
          `Enter enough games for one player to win ${gamesToWin} game${gamesToWin === 1 ? "" : "s"}.`,
        );
        return;
      }
    }

    const matchId = scoreMatch.id ?? scoreMatch.matchId;
    if (matchId == null) {
      setActionError("This match has no ID; the result cannot be saved.");
      return;
    }
    setBusyAction("score");
    setActionError("");
    setNotice("");
    try {
      await updateMatchResult(drawId, matchId, games);
      await refreshDraw();
      setScoreMatch(null);
      setNotice(
        "Match result saved. The draw refreshed, and the winner advances automatically.",
      );
    } catch (requestError) {
      setActionError(messageFrom(requestError, "Unable to save match result."));
    } finally {
      setBusyAction("");
    }
  }

  const statusLabel = isFinalized
    ? "Finalized"
    : isPublished
      ? "Published"
      : draw
        ? "Draft"
        : "No draw";

  function renderBracketMatch(match, index, roundName) {
    const matchId = match.id ?? match.matchId ?? index + 1;
    const sourceRoundIndex = rounds.findIndex(
      ([sourceRoundName]) => sourceRoundName === roundName,
    );
    const first = getParticipant(
      match,
      1,
      registrationsById,
      registrationsByPosition,
    );
    const second = getParticipant(
      match,
      2,
      registrationsById,
      registrationsByPosition,
    );
    const canPlayMatch = isMatchPlayable(
      match,
      registrationsById,
      registrationsByPosition,
    );
    const firstPosition =
      getParticipantBracketPosition(match, 1, assignments) ??
      (sourceRoundIndex === 0 ? index * 2 + 1 : null);
    const secondPosition =
      getParticipantBracketPosition(match, 2, assignments) ??
      (sourceRoundIndex === 0 ? index * 2 + 2 : null);
    const winnerSide = getWinnerSide(match);
    const isExplicitBye = isByeMatch(match);
    const secondLabel = isExplicitBye ? "BYE" : second;
    const games = getMatchGames(match).filter(
      (game) =>
        String(game.participant1Score ?? "").trim() !== "" &&
        String(game.participant2Score ?? "").trim() !== "",
    );
    const firstGameWins = games.filter(
      (game) => Number(game.participant1Score) > Number(game.participant2Score),
    ).length;
    const secondGameWins = games.filter(
      (game) => Number(game.participant2Score) > Number(game.participant1Score),
    ).length;
    const scoreSummary = games
      .map(
        (game) =>
          `${game.participant1Score}-${game.participant2Score}`,
      )
      .join(", ");
    const statusMeta = isExplicitBye
      ? { label: "Bye", tone: "bye" }
      : getBracketStatusMeta(match);
    const canOpenScore = isPublished && canPlayMatch && !isFinalized;
    const rows = [
      {
        side: 1,
        name: first,
        position: firstPosition,
        isBye: first === "BYE",
        gameWins: firstGameWins,
      },
      {
        side: 2,
        name: secondLabel,
        position: secondPosition,
        isBye: isExplicitBye || secondLabel === "BYE",
        gameWins: secondGameWins,
      },
    ];

    return (
      <article
        key={`${roundName}-${matchId}-${index}`}
        className={`matches-bracket-match${canOpenScore ? " is-clickable" : ""}`}
        role={canOpenScore ? "button" : undefined}
        tabIndex={canOpenScore ? 0 : undefined}
        aria-label={
          canOpenScore
            ? `Enter result for match ${matchId}: ${first} versus ${secondLabel}`
            : `Match ${matchId}: ${first} versus ${secondLabel}`
        }
        title={
          canOpenScore
            ? `Match #${matchId} — click to enter result${
                scoreSummary ? ` (${scoreSummary})` : ""
              }`
            : scoreSummary
              ? `Match #${matchId} (${scoreSummary})`
              : undefined
        }
        onClick={() => canOpenScore && openScoreEditor(match)}
        onKeyDown={(event) => {
          if (
            canOpenScore &&
            (event.key === "Enter" || event.key === " ")
          ) {
            event.preventDefault();
            openScoreEditor(match);
          }
        }}
        style={{ height: `${BRACKET_MATCH_HEIGHT}px` }}
      >
        <div className="matches-bracket-match-head">
          <span className="matches-bracket-match-id">Match #{matchId}</span>
          <span
            className={`matches-bracket-status is-${statusMeta.tone}`}
          >
            {statusMeta.label}
          </span>
        </div>
        <div className="matches-bracket-match-rows">
          {rows.map((row) => {
            const isWinner = winnerSide === row.side;
            const isPlaceholder = row.name === "Awaiting player";
            return (
              <div
                key={row.side}
                className={`matches-bracket-row${
                  isWinner ? " is-winner" : ""
                }${isPlaceholder ? " is-placeholder" : ""}${
                  row.isBye ? " is-bye" : ""
                }`}
                title={`Match #${matchId}: ${row.name}${
                  scoreSummary ? ` — ${scoreSummary}` : ""
                }`}
              >
                {row.position != null && !row.isBye && (
                  <span className="matches-bracket-seed">
                    {row.position}
                  </span>
                )}
                <span className="matches-bracket-name">{row.name}</span>
                {games.length > 0 ? (
                  <span
                    className={`matches-bracket-score${
                      isWinner ? " is-winner" : ""
                    }`}
                  >
                    {row.gameWins}
                  </span>
                ) : isWinner ? (
                  <span className="matches-bracket-win-mark" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        {canOpenScore && (
          <span className="matches-bracket-match-hint">
            Enter result
          </span>
        )}
      </article>
    );
  }

  function renderChampionshipConnectors(baseY = 0) {
    return (
      <svg aria-hidden="true" className="matches-bracket-connectors">
        {championshipRounds.map(([roundName, roundMatches], roundIndex) => {
          if (roundIndex >= championshipRounds.length - 1) {
            return null;
          }
          const nextRoundMatches =
            championshipRounds[roundIndex + 1]?.[1] || [];
          const cardGap = getBracketMatchGap(roundIndex);
          const nextCardGap = getBracketMatchGap(roundIndex + 1);
          const cardPitch = BRACKET_MATCH_HEIGHT + cardGap;
          const nextCardPitch = BRACKET_MATCH_HEIGHT + nextCardGap;
          const roundPadding = getBracketRoundPadding(roundIndex);
          const nextRoundPadding = getBracketRoundPadding(roundIndex + 1);
          const sourceX =
            roundIndex * BRACKET_TRACK_WIDTH + BRACKET_COLUMN_WIDTH;
          const targetX = (roundIndex + 1) * BRACKET_TRACK_WIDTH;
          const joinX = sourceX + BRACKET_COLUMN_GAP / 2;
          const radius = 10;

          return roundMatches
            .filter((_, index) => index % 2 === 0)
            .map((_, pairIndex) => {
              const sourceIndex = pairIndex * 2;
              const sourceMatch = roundMatches[sourceIndex];
              const pairedMatch = roundMatches[sourceIndex + 1];
              if (!sourceMatch && !pairedMatch) return null;
              const firstY =
                baseY +
                roundPadding +
                sourceIndex * cardPitch +
                BRACKET_MATCH_HEIGHT / 2;
              const secondY =
                baseY +
                roundPadding +
                (sourceIndex + 1) * cardPitch +
                BRACKET_MATCH_HEIGHT / 2;
              const targetY =
                baseY +
                nextRoundPadding +
                pairIndex * nextCardPitch +
                BRACKET_MATCH_HEIGHT / 2;
              const topY = Math.min(firstY, secondY);
              const bottomY = pairedMatch
                ? Math.max(firstY, secondY)
                : firstY;
              const targetYWithinNext =
                pairIndex < nextRoundMatches.length
                  ? targetY
                  : (topY + bottomY) / 2;

              if (!pairedMatch) {
                const delta = targetYWithinNext - firstY;
                const path =
                  Math.abs(delta) < 0.5
                    ? `M ${sourceX} ${firstY} H ${targetX}`
                    : `M ${sourceX} ${firstY} H ${joinX - radius} Q ${joinX} ${firstY} ${joinX} ${
                        firstY + Math.sign(delta) * radius
                      } V ${targetYWithinNext - Math.sign(delta) * radius} Q ${joinX} ${targetYWithinNext} ${
                        joinX + radius
                      } ${targetYWithinNext} H ${targetX}`;
                return (
                  <path
                    key={`${roundName}-connector-${pairIndex}`}
                    d={path}
                  />
                );
              }

              const midY = (firstY + secondY) / 2;
              const topPath = `M ${sourceX} ${firstY} H ${joinX - radius} Q ${joinX} ${firstY} ${joinX} ${
                firstY + radius
              } V ${midY - radius} Q ${joinX} ${midY} ${joinX + radius} ${midY} H ${targetX}`;
              const bottomPath = `M ${sourceX} ${secondY} H ${joinX - radius} Q ${joinX} ${secondY} ${joinX} ${
                secondY - radius
              } V ${midY + radius} Q ${joinX} ${midY} ${joinX + radius} ${midY} H ${targetX}`;
              return (
                <g key={`${roundName}-connector-${pairIndex}`}>
                  <path d={topPath} />
                  <path d={bottomPath} />
                </g>
              );
            });
        })}
      </svg>
    );
  }

  const thirdPlacePanel =
    thirdPlaceMatches.length > 0 &&
    (selectedBracketRound === "All" ||
      selectedBracketRound === THIRD_PLACE_FILTER) && (
      <section aria-label="Third-place match" className="matches-bracket-third">
        <div className="matches-bracket-third-head">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span className="matches-bracket-third-medal" aria-hidden="true">
              3
            </span>
            <div>
              <span className="matches-bracket-third-eyebrow">
                Bronze medal match
              </span>
              <h3 className="matches-bracket-third-title">
                Third-place match
              </h3>
            </div>
          </div>
          <span className="matches-bracket-third-count">
            {thirdPlaceMatches.length}{" "}
            {thirdPlaceMatches.length === 1 ? "match" : "matches"}
          </span>
        </div>
        <p className="matches-bracket-third-copy">
          The two semifinal losers play here; the winner finishes in third
          place.
        </p>
        <div className="matches-bracket-third-grid">
          {thirdPlaceMatches.map((match, index) =>
            renderBracketMatch(match, index, getRoundName(match)),
          )}
        </div>
      </section>
    );
  const placementColumn =
    thirdPlaceMatches.length > 0 &&
    selectedBracketRound === "All" && (
      <aside
        aria-label="Tournament placements"
        style={{
          flex: "0 0 230px",
          width: "230px",
          alignSelf: "center",
          padding: "14px",
          border: "1px solid #dbe3eb",
          borderRadius: "10px",
          backgroundColor: "#ffffff",
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.06)",
        }}
      >
        <h3
          style={{
            margin: "0 0 5px",
            color: "#0f172a",
            fontSize: "13px",
          }}
        >
          Final placements
        </h3>
        <p
          style={{
            margin: "0 0 12px",
            color: "#64748b",
            fontSize: "10px",
            lineHeight: 1.4,
          }}
        >
          Match winners are placed here automatically.
        </p>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div
            style={{
              padding: "10px",
              border: "1px solid #f1d58a",
              borderRadius: "8px",
              backgroundColor: "#fffbeb",
            }}
          >
            <div
              style={{
                marginBottom: "4px",
                color: "#92400e",
                fontSize: "9px",
                fontWeight: 900,
                letterSpacing: "0.06em",
              }}
            >
              CHAMPION
            </div>
            <strong
              style={{
                color: championName ? "#422006" : "#94a3b8",
                fontSize: "12px",
                overflowWrap: "anywhere",
              }}
            >
              {championName || "Awaiting final result"}
            </strong>
          </div>
          <div
            style={{
              padding: "10px",
              border: "1px solid #e8c7a0",
              borderRadius: "8px",
              backgroundColor: "#fff7ed",
            }}
          >
            <div
              style={{
                marginBottom: "4px",
                color: "#9a3412",
                fontSize: "9px",
                fontWeight: 900,
                letterSpacing: "0.06em",
              }}
            >
              THIRD PLACE
            </div>
            <strong
              style={{
                color: thirdPlaceWinnerName ? "#431407" : "#94a3b8",
                fontSize: "12px",
                overflowWrap: "anywhere",
              }}
            >
              {thirdPlaceWinnerName || "Awaiting third-place result"}
            </strong>
          </div>
        </div>
      </aside>
    );

  return (
    <main
      style={{
        padding: "24px",
        backgroundColor: "#f8fafc",
        minHeight: "calc(100vh - 75px)",
        boxSizing: "border-box",
        color: "#0f172a",
        fontFamily: "sans-serif",
      }}
    >
      <section
        style={{
          marginBottom: "20px",
          border: "1px solid #1e3a52",
          borderRadius: "14px",
          background:
            "linear-gradient(135deg, #0D1B2A 0%, #12283a 68%, #172f45 100%)",
          color: "#ffffff",
          padding: "20px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "18px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            minWidth: "260px",
            flex: "1 1 420px",
          }}
        >
          <div
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "12px",
              background: "#EF3340",
              display: "grid",
              placeItems: "center",
              fontSize: "22px",
              fontWeight: 900,
              boxShadow: "0 10px 24px rgba(239,51,64,0.22)",
            }}
          >
            NYX
          </div>
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <h1 style={{ margin: 0, fontSize: "20px", letterSpacing: "-0.02em" }}>
                {selectedTournament?.title || "Tournament Bracket"}
              </h1>
              <span
                style={{
                  borderRadius: "999px",
                  backgroundColor: "#ef3340",
                  padding: "4px 8px",
                  fontSize: "10px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                }}
              >
                {statusLabel}
              </span>
            </div>
            <p
              style={{
                margin: "7px 0 0",
                color: "#b8c5d1",
                fontSize: "12px",
              }}
            >
              {selectedCategory?.categoryName ||
                selectedCategory?.name ||
                "Select a category"}{" "}
              · {drawFormatLabel} · {eligibleRegistrations.length} eligible
              registrations
              · {formatTournamentDate(selectedTournament)}
            </p>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
          }}
        >
          <label style={{ color: "#cbd5e1", fontSize: "11px", fontWeight: 700 }}>
            Tournament
            <select
              value={selectedTournamentId}
              onChange={(event) => handleTournamentChange(event.target.value)}
              disabled={loadingLists}
              style={{
                ...inputStyle,
                minWidth: "180px",
                marginTop: "5px",
                backgroundColor: "#102235",
                color: "#ffffff",
                border: "1px solid #355167",
              }}
            >
              <option value="">Select tournament</option>
              {tournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.title}
                </option>
              ))}
            </select>
          </label>
          <div
            ref={categorySelectorRef}
            style={{
              position: "relative",
              minWidth: "190px",
              width: "260px",
              maxWidth: "80vw",
              color: "#cbd5e1",
              fontSize: "11px",
              fontWeight: 700,
            }}
          >
            <div style={{ marginBottom: "5px" }}>Category</div>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={showCategoryOptions}
              disabled={loadingLists}
              onClick={() => setShowCategoryOptions((visible) => !visible)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowCategoryOptions(false);
              }}
              style={{
                ...inputStyle,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                minWidth: "190px",
                backgroundColor: "#102235",
                color: "#ffffff",
                border: "1px solid #355167",
                textAlign: "left",
                cursor: loadingLists ? "not-allowed" : "pointer",
              }}
            >
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {selectedCategory
                  ? `${selectedCategory.categoryName || selectedCategory.name} (${selectedCategory.categoryCode}) · ${getAgeGroupLabel(selectedCategory)}`
                  : "Select category"}
              </span>
              <span aria-hidden="true">▾</span>
            </button>
            {showCategoryOptions && (
              <div
                ref={categoryOptionsRef}
                role="listbox"
                aria-label="Tournament categories"
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  zIndex: 1000,
                  width: "min(360px, 80vw)",
                  maxHeight: "240px",
                  overflowY: "auto",
                  marginTop: "4px",
                  border: "1px solid #355167",
                  borderRadius: "8px",
                  backgroundColor: "#ffffff",
                  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.24)",
                }}
              >
                {categories.map((category) => {
                  const isSelected =
                    String(category.id) === selectedCategoryId;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        handleCategoryChange(String(category.id));
                        setShowCategoryOptions(false);
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "9px 12px",
                        border: "0",
                        borderBottom: "1px solid #e2e8f0",
                        backgroundColor: isSelected ? "#e2e8f0" : "#ffffff",
                        color: "#0f172a",
                        fontSize: "12px",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      {category.categoryName || category.name} (
                      {category.categoryCode}) · {getAgeGroupLabel(category)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {draw && !isPublished && (
            <button
              type="button"
              onClick={handlePublishDraw}
              disabled={
                busyAction !== "" ||
                loadingCategory ||
                hasDuplicatePlayers
              }
              title={
                hasDuplicatePlayers
                  ? "Resolve duplicate player registrations before publishing."
                  : undefined
              }
              style={{
                ...buttonStyle,
                marginTop: "18px",
                backgroundColor: "#EF3340",
              }}
            >
              {busyAction === "publish" ? "Publishing…" : "Publish Bracket"}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              selectedCategoryId
                ? setReloadKey((key) => key + 1)
                : setListReloadKey((key) => key + 1)
            }
            disabled={loadingLists || loadingCategory}
            style={{
              ...buttonStyle,
              marginTop: "18px",
              backgroundColor: "#1b3448",
              border: "1px solid #355167",
            }}
          >
            <RefreshIcon fontSize="small" />
          </button>
        </div>
      </section>

      {loadingLists && (
        <NyxLoading label="Loading tournaments and categories..." />
      )}
      {loadingCategory && (
        <NyxLoading label="Loading eligible registrations and draw..." />
      )}
      {error && (
        <div role="alert" style={{ ...cardStyle, color: "#b91c1c" }}>
          {error}
          <button
            type="button"
            onClick={() =>
              selectedCategoryId
                ? setReloadKey((key) => key + 1)
                : setListReloadKey((key) => key + 1)
            }
            style={{ ...buttonStyle, marginLeft: "12px" }}
          >
            Retry
          </button>
        </div>
      )}
      {actionError && (
        <div role="alert" style={{ ...cardStyle, color: "#b91c1c" }}>
          {actionError}
        </div>
      )}
      {notice && (
        <div
          role="status"
          style={{
            ...cardStyle,
            padding: "12px 16px",
            color: "#166534",
            backgroundColor: "#f0fdf4",
          }}
        >
          {notice}
        </div>
      )}

      {!loadingLists && !error && !selectedCategoryId && (
        <section style={cardStyle}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
            No categories are available. Add tournament categories before
            managing draws.
          </p>
        </section>
      )}

      {!loadingLists && selectedCategoryId && (
        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 4px", fontSize: "17px" }}>
                Partner invitation history
              </h2>
              <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>
                {selectedCategory?.categoryName || selectedCategory?.name}
                {" · "}
                {adminInvitations.length} invitations
              </p>
            </div>
            <label
              style={{
                color: "#475569",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Status
              <select
                value={adminInvitationStatus}
                disabled={adminInvitationsLoading}
                onChange={(event) => {
                  setAdminInvitationStatus(event.target.value);
                  setAdminInvitationPage(1);
                }}
                style={{ ...inputStyle, minWidth: "150px", marginTop: "5px" }}
              >
                {INVITATION_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status === "all" ? "All statuses" : status}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {adminInvitationsError && (
            <div
              role="alert"
              style={{
                marginBottom: "12px",
                color: "#b91c1c",
                fontSize: "12px",
              }}
            >
              {adminInvitationsError}
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                style={{ ...buttonStyle, marginLeft: "10px", padding: "7px 10px" }}
              >
                Retry
              </button>
            </div>
          )}

          {adminInvitationsLoading ? (
            <p role="status" style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
              Loading invitation history…
            </p>
          ) : adminInvitations.length === 0 && !adminInvitationsError ? (
            <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
              No invitations match this status.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "9px" }}>
              {adminInvitations.map((invitation) => (
                <article
                  key={invitation.id}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "10px",
                    padding: "12px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "9px",
                  }}
                >
                  <div>
                    <div style={{ color: "#172033", fontSize: "12px", fontWeight: 800 }}>
                      {invitation.inviter?.name || "Player"} invited{" "}
                      {invitation.invitedUser?.name || "player"}
                    </div>
                    <div style={{ marginTop: "4px", color: "#64748b", fontSize: "11px" }}>
                      {invitation.category?.tournament?.title ||
                        selectedTournament?.title ||
                        "Tournament"}
                      {" · "}
                      {invitation.category?.categoryName ||
                        selectedCategory?.categoryName ||
                        selectedCategory?.name ||
                        "Category"}
                    </div>
                    <div style={{ marginTop: "5px", color: "#64748b", fontSize: "10px" }}>
                      {formatInvitationDate(invitation.createdAt) &&
                        `Sent ${formatInvitationDate(invitation.createdAt)}`}
                      {invitation.respondedAt &&
                        ` · Responded ${formatInvitationDate(invitation.respondedAt)}`}
                    </div>
                  </div>
                  <span
                    style={{
                      color: invitation.status === "pending" ? "#92400e" : "#475569",
                      background: invitation.status === "pending" ? "#fef3c7" : "#e2e8f0",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "10px",
                      fontWeight: 800,
                      textTransform: "capitalize",
                    }}
                  >
                    {invitation.status}
                  </span>
                </article>
              ))}
            </div>
          )}

          {adminInvitationPageCount > 1 && !adminInvitationsLoading && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginTop: "12px",
              }}
            >
              <button
                type="button"
                disabled={adminInvitationPage <= 1}
                onClick={() => setAdminInvitationPage((page) => page - 1)}
                style={{ ...buttonStyle, padding: "7px 10px" }}
              >
                Previous
              </button>
              <span style={{ color: "#64748b", fontSize: "11px" }}>
                Page {adminInvitationPage} of {adminInvitationPageCount}
              </span>
              <button
                type="button"
                disabled={adminInvitationPage >= adminInvitationPageCount}
                onClick={() => setAdminInvitationPage((page) => page + 1)}
                style={{ ...buttonStyle, padding: "7px 10px" }}
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      {!loadingLists && !loadingCategory && selectedCategoryId && !error && (
        <>
          <section style={cardStyle}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 5px", fontSize: "17px" }}>
                  Eligible registrations
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>
                  {eligibleRegistrations.length} confirmed registration
                  {eligibleRegistrations.length === 1 ? "" : "s"}
                </p>
              </div>
              <input
                type="search"
                value={participantSearch}
                onChange={(event) => setParticipantSearch(event.target.value)}
                placeholder="Search participant or registration"
                style={{
                  ...inputStyle,
                  maxWidth: "260px",
                  marginRight: "auto",
                  marginLeft: "14px",
                }}
              />
              {!isFinalized && (
                <button
                  type="button"
                  onClick={handleCreateDraw}
                  disabled={
                    busyAction !== "" ||
                    loadingCategory ||
                    eligibleRegistrations.length < 2 ||
                    hasDuplicatePlayers
                  }
                  style={buttonStyle}
                >
                  <AddIcon style={{ fontSize: "16px", verticalAlign: "middle" }} />{" "}
                  {busyAction === "create"
                    ? "Creating…"
                    : isPublished || drawRegistrationSetChanged
                      ? "Create draft for current entries"
                      : draw
                        ? "Create another draft"
                        : "Create draft"}
                </button>
              )}
            </div>
            {hasDuplicatePlayers && (
              <p
                role="alert"
                style={{
                  margin: "0 0 14px",
                  padding: "12px 14px",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  backgroundColor: "#fef2f2",
                  color: "#b91c1c",
                  fontSize: "12px",
                  lineHeight: 1.5,
                }}
              >
                Each player can appear only once in a category bracket. These
                players have multiple eligible registrations:{" "}
                <strong>{duplicatePlayerNames.join(", ")}</strong>. Resolve
                the duplicates in Enrollments, then refresh and create a fresh
                draft. Existing published or finalized draws are unchanged.
              </p>
            )}
            {draw && !isPublished && (
              <p
                style={{
                  color: "#64748b",
                  fontSize: "12px",
                  margin: "-4px 0 14px",
                }}
              >
                {drawRegistrationSetChanged
                  ? `This draft snapshots ${drawRegistrationIds.length} registrations, while ${eligibleRegistrationIds.length} are currently eligible. Create a new draft before assigning positions.`
                  : "A draft snapshots the confirmed registrations. If that set has changed, create a new draft before assigning positions."}
              </p>
            )}
            {draw && !isPublished && eligibleRegistrations.length >= 2 && (
              <p
                style={{
                  color: "#64748b",
                  fontSize: "12px",
                  margin: "-4px 0 14px",
                }}
              >
                Assign each registration ID (not a member or user ID) to a
                unique position from 1 to {positionLimit}. Positions 1–2 pair
                in the first match, 3–4 in the second; empty positions become
                byes.
              </p>
            )}
            {draw &&
              !isPublished &&
              hasCompleteUniqueAssignments &&
              emptyFirstRoundPairs.length > 0 && (
                <p
                  role="alert"
                  style={{
                    color: "#b91c1c",
                    fontSize: "12px",
                    margin: "-4px 0 14px",
                  }}
                >
                  Positions{" "}
                  {emptyFirstRoundPairs
                    .map(([first, second]) => `${first}–${second}`)
                    .join(", ")}{" "}
                  are both empty. Move a player into one position in each
                  pair; otherwise those matches cannot advance anyone.
                </p>
              )}
            {draw && isFinalized && (
              <p
                role="status"
                style={{
                  color: "#166534",
                  fontSize: "12px",
                  margin: "-4px 0 14px",
                }}
              >
                Results are finalized for this category. No further drafts can
                be created.
              </p>
            )}
            {draw && isPublished && !isFinalized && (
              <p
                style={{
                  color: "#64748b",
                  fontSize: "12px",
                  margin: "-4px 0 14px",
                }}
              >
                {drawRegistrationSetChanged
                  ? `This published draw has ${drawRegistrationIds.length} registrations, while ${eligibleRegistrationIds.length} are currently eligible. Create a new draft to include the current registration set.`
                  : "The published draw is a snapshot of its original registrations. Create a new draft if the confirmed registration set has changed."}
              </p>
            )}
            {eligibleRegistrations.length === 0 ? (
              <p style={{ color: "#64748b", fontSize: "13px" }}>
                No eligible registrations were returned for this category.
              </p>
            ) : eligibleRegistrations.length < 2 ? (
              <p style={{ color: "#64748b", fontSize: "13px" }}>
                At least two confirmed registrations are required before
                creating a draft draw.
              </p>
            ) : (
              <div
                style={{
                  maxHeight: "420px",
                  overflow: "auto",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "13px",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        color: "#64748b",
                        backgroundColor: "#f8fafc",
                        position: "sticky",
                        top: 0,
                        zIndex: 1,
                      }}
                    >
                      <th style={{ padding: "11px", width: "52px" }}>No</th>
                      <th style={{ padding: "11px" }}>User ID</th>
                      <th style={{ padding: "11px" }}>Club Name</th>
                      <th style={{ padding: "11px" }}>Player Name</th>
                      {draw && !isPublished && (
                        <th style={{ padding: "11px", width: "190px" }}>
                          BRACKET POSITION
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleEligibleRegistrations.map((registration, index) => {
                      const registrationId = getRegistrationId(registration);
                      const key = String(registrationId);
                      return (
                        <tr
                          key={key}
                          style={{ borderTop: "1px solid #e2e8f0" }}
                        >
                          <td style={{ padding: "12px 11px" }}>
                            {index + 1}
                          </td>
                          <td style={{ padding: "12px 11px" }}>
                            {formatRegistrationUserId(
                              getRegistrationUserId(registration),
                            )}
                          </td>
                          <td style={{ padding: "12px 11px" }}>
                            {getRegistrationClubName(registration)}
                          </td>
                          <td style={{ padding: "12px 11px" }}>
                            <strong>
                              {getRegistrationName(registration)}
                            </strong>
                          </td>
                          {draw && !isPublished && (
                            <td style={{ padding: "8px 11px" }}>
                              <select
                                value={assignments[key] || ""}
                                onChange={(event) => {
                                  setPositionsSaved(false);
                                  setAssignments((current) => ({
                                    ...current,
                                    [key]: event.target.value,
                                  }));
                                }}
                                disabled={
                                  drawRegistrationSetChanged ||
                                  hasDuplicatePlayers
                                }
                                style={inputStyle}
                              >
                                <option value="">Not assigned</option>
                                {Array.from(
                                  { length: positionLimit },
                                  (_, index) => index + 1,
                                )
                                  .filter(
                                    (position) =>
                                      Number(assignments[key]) === position ||
                                      !Object.entries(assignments).some(
                                        ([
                                          assignedRegistrationId,
                                          assignedPosition,
                                        ]) =>
                                          assignedRegistrationId !== key &&
                                          Number(assignedPosition) === position,
                                      ),
                                  )
                                  .map((position) => (
                                    <option
                                      key={position}
                                      value={position}
                                    >
                                      Position {position}
                                    </option>
                                  ))}
                              </select>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {draw && !isPublished && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "12px",
                  marginTop: "16px",
                }}
              >
                <button
                  type="button"
                  onClick={handleAutoAssign}
                  disabled={
                    busyAction !== "" ||
                    loadingCategory ||
                    hasDuplicatePlayers
                  }
                  style={{ ...buttonStyle, backgroundColor: "#334155" }}
                >
                  Auto-assign positions
                </button>
                <button
                  type="button"
                  onClick={handleSaveAssignments}
                  disabled={
                    busyAction !== "" || !canPublishCurrentDraft
                  }
                  style={buttonStyle}
                >
                  {busyAction === "assign"
                    ? "Saving positions…"
                    : "Save complete assignment"}
                </button>
                <button
                  type="button"
                  onClick={handlePublishDraw}
                  disabled={
                    busyAction !== "" ||
                    loadingCategory ||
                    hasDuplicatePlayers
                  }
                  style={{ ...buttonStyle, backgroundColor: "#15803d" }}
                >
                  {busyAction === "publish" ? "Publishing…" : "Publish draw"}
                </button>
                <span style={{ color: "#64748b", fontSize: "11px" }}>
                  Auto-assign keeps existing positions and randomizes only
                  unassigned players. Saving replaces all positions currently
                  stored for this draw.
                </span>
              </div>
            )}
          </section>

          {draw && (() => {
            const isAllRounds = selectedBracketRound === "All";
            const thirdPlaceTotal = thirdPlaceMatches.length;
            const championshipTotal = championshipRounds.reduce(
              (total, [, roundMatches]) => total + roundMatches.length,
              0,
            );
            const roundFilterItems = [
              {
                value: "All",
                label: "All rounds",
                count: championshipTotal + thirdPlaceTotal,
              },
              ...championshipRounds.map(([roundName, roundMatches]) => ({
                value: roundName,
                label: roundName,
                count: roundMatches.length,
              })),
              ...(thirdPlaceTotal > 0
                ? [
                    {
                      value: THIRD_PLACE_FILTER,
                      label: "Third-place match",
                      count: thirdPlaceTotal,
                    },
                  ]
                : []),
            ];
            const visibleChampionshipRounds = championshipRounds.filter(
              ([roundName]) =>
                isAllRounds || selectedBracketRound === roundName,
            );
            const printRoundCount = championshipRounds.length;
            const hasPrintSheets =
              printLayout === "sheets" &&
              !isDoubleElimination &&
              printRoundCount > 0;

            const PRINT_SHEET_COLUMNS = 4;
            const PRINT_SHEET_BODY_HEIGHT = 620;
            const PRINT_BLOCK_HEADER_HEIGHT = 34;
            const PRINT_BLOCK_GAP = 14;
            const PRINT_CARD_ROW_HEIGHT = 118;

            const printBlocks = [
              ...championshipRounds.map(
                ([roundName, roundMatches], roundIndex) => ({
                  key: `round-${roundIndex}-${roundName}`,
                  title: roundName,
                  roundName,
                  matches: roundMatches,
                }),
              ),
              ...(thirdPlaceMatches.length > 0
                ? [
                    {
                      key: "third-place",
                      title: "Third-place match",
                      roundName: null,
                      matches: thirdPlaceMatches,
                    },
                  ]
                : []),
            ];
            const printSheetPages = [];
            {
              let currentPage = { blocks: [], usedHeight: 0 };
              const pushCurrentPage = () => {
                if (currentPage.blocks.length === 0) return;
                printSheetPages.push(currentPage);
                currentPage = { blocks: [], usedHeight: 0 };
              };
              const makeSheetBlock = (block, startIndex, items) => ({
                key: `${block.key}-${startIndex}`,
                title:
                  startIndex > 0
                    ? `${block.title} (continued)`
                    : block.title,
                roundName: block.roundName,
                rangeLabel:
                  block.matches.length > PRINT_SHEET_COLUMNS * 5
                    ? `Matches ${startIndex + 1}–${
                        startIndex + items.length
                      } of ${block.matches.length}`
                    : `${items.length} ${
                        items.length === 1 ? "match" : "matches"
                      }`,
                items: items.map((match, itemIndex) => ({
                  match,
                  index: startIndex + itemIndex,
                })),
              });

              printBlocks.forEach((block) => {
                const { matches: blockMatches } = block;
                if (blockMatches.length === 0) return;
                let start = 0;
                while (start < blockMatches.length) {
                  const remaining = blockMatches.length - start;
                  const room =
                    PRINT_SHEET_BODY_HEIGHT - currentPage.usedHeight;
                  const remainingRows = Math.ceil(
                    remaining / PRINT_SHEET_COLUMNS,
                  );
                  const wholeBlockHeight =
                    PRINT_BLOCK_HEADER_HEIGHT +
                    remainingRows * PRINT_CARD_ROW_HEIGHT -
                    (remainingRows > 0 ? 10 : 0);
                  const maxPageMatches = PRINT_SHEET_COLUMNS * 5;

                  if (
                    remaining <= maxPageMatches &&
                    wholeBlockHeight <= room
                  ) {
                    currentPage.blocks.push(
                      makeSheetBlock(
                        block,
                        start,
                        blockMatches.slice(start),
                      ),
                    );
                    currentPage.usedHeight +=
                      wholeBlockHeight + PRINT_BLOCK_GAP;
                    start = blockMatches.length;
                    continue;
                  }

                  if (
                    remaining <= maxPageMatches &&
                    currentPage.blocks.length > 0
                  ) {
                    pushCurrentPage();
                    continue;
                  }

                  const rowsThatFit = Math.floor(
                    (room - PRINT_BLOCK_HEADER_HEIGHT + 10) /
                      PRINT_CARD_ROW_HEIGHT,
                  );
                  if (rowsThatFit <= 0) {
                    pushCurrentPage();
                    continue;
                  }
                  const count = Math.min(
                    remaining,
                    rowsThatFit * PRINT_SHEET_COLUMNS,
                    maxPageMatches,
                  );
                  const rowsUsed = Math.ceil(
                    count / PRINT_SHEET_COLUMNS,
                  );
                  const blockHeight =
                    PRINT_BLOCK_HEADER_HEIGHT +
                    rowsUsed * PRINT_CARD_ROW_HEIGHT -
                    10;
                  currentPage.blocks.push(
                    makeSheetBlock(
                      block,
                      start,
                      blockMatches.slice(start, start + count),
                    ),
                  );
                  currentPage.usedHeight +=
                    blockHeight + PRINT_BLOCK_GAP;
                  start += count;
                  if (start < blockMatches.length) pushCurrentPage();
                }
              });
              pushCurrentPage();
            }
            const printPlacementPage =
              hasPrintSheets &&
              thirdPlaceMatches.length > 0 &&
              Boolean(placementColumn);
            const printTotalPages =
              printSheetPages.length + (printPlacementPage ? 1 : 0);
            const categoryPrintLabel =
              selectedCategory?.categoryName ||
              selectedCategory?.name ||
              "Category";

            const renderPrintPageHeader = (pageNumber, totalPages) => (
              <div className="matches-bracket-print-header">
                <div style={{ minWidth: 0 }}>
                  <div className="matches-bracket-print-brand">
                    Nyx Tournament
                  </div>
                  <h1 className="matches-bracket-print-title">
                    {selectedTournament?.title || "Tournament Bracket"}
                  </h1>
                  <p className="matches-bracket-print-subtitle">
                    {categoryPrintLabel} · {drawFormatLabel} ·{" "}
                    {formatTournamentDate(selectedTournament)}
                  </p>
                </div>
                <div className="matches-bracket-print-meta">
                  <strong>{statusLabel}</strong>
                  <span>
                    {championshipRounds.length}{" "}
                    {championshipRounds.length === 1
                      ? "round"
                      : "rounds"}{" "}
                    · {matches.length} matches
                  </span>
                  <span>
                    Page {pageNumber} of {totalPages}
                  </span>
                  <span>
                    Printed{" "}
                    {new Date().toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            );

            const renderPrintFooter = (pageNumber, totalPages) => (
              <div className="matches-print-footer">
                <span>
                  {selectedTournament?.title || "Tournament Bracket"} ·{" "}
                  {categoryPrintLabel} · {drawFormatLabel}
                </span>
                <span>
                  Page {pageNumber} of {totalPages}
                </span>
              </div>
            );

            return (
              <section
                ref={bracketPrintRef}
                className={`matches-bracket-print matches-bracket-shell${
                  hasPrintSheets ? " has-print-sheets" : ""
                }`}
              >
                <div className="matches-bracket-print-header">
                  <div style={{ minWidth: 0 }}>
                    <div className="matches-bracket-print-brand">
                      Nyx Tournament
                    </div>
                    <h1 className="matches-bracket-print-title">
                      {selectedTournament?.title || "Tournament Bracket"}
                    </h1>
                    <p className="matches-bracket-print-subtitle">
                      {selectedCategory?.categoryName ||
                        selectedCategory?.name ||
                        "Category"}{" "}
                      · {drawFormatLabel} ·{" "}
                      {formatTournamentDate(selectedTournament)}
                    </p>
                  </div>
                  <div className="matches-bracket-print-meta">
                    <strong>{statusLabel}</strong>
                    <span>
                      {championshipRounds.length}{" "}
                      {championshipRounds.length === 1
                        ? "round"
                        : "rounds"}{" "}
                      · {matches.length} matches
                    </span>
                    <span>
                      Printed{" "}
                      {new Date().toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <div className="matches-bracket-head">
                  <div style={{ minWidth: 0 }}>
                    <div className="matches-bracket-eyebrow">Bracket view</div>
                    <h2 className="matches-bracket-title">Bracket rounds</h2>
                    <p className="matches-bracket-subtitle">
                      {isDoubleElimination
                        ? "Winners, losers, and finals are grouped into separate bracket lanes."
                        : thirdPlaceMatches.length > 0
                          ? "The championship bracket leads to the final; the bronze match is shown separately."
                          : "Bracket and match data loaded from the selected draw. Long player and team names wrap inside each match."}
                    </p>
                  </div>
                  <div className="matches-bracket-toolbar matches-bracket-head-actions">
                    <span
                      className={`matches-bracket-status-pill ${
                        isPublished ? "is-published" : "is-draft"
                      }`}
                    >
                      <span
                        className="matches-bracket-status-dot"
                        aria-hidden="true"
                      />
                      {statusLabel}
                    </span>
                    <div
                      className="matches-bracket-print-modes"
                      role="group"
                      aria-label="Print layout"
                    >
                      <button
                        type="button"
                        className={`matches-bracket-print-mode${
                          printLayout === "bracket" ? " is-active" : ""
                        }`}
                        aria-pressed={printLayout === "bracket"}
                        title="Print the full bracket diagram scaled to fit one landscape page"
                        onClick={() => setPrintLayout("bracket")}
                      >
                        Full bracket
                      </button>
                      <button
                        type="button"
                        className={`matches-bracket-print-mode${
                          printLayout === "sheets" ? " is-active" : ""
                        }`}
                        aria-pressed={printLayout === "sheets"}
                        disabled={isDoubleElimination}
                        title={
                          isDoubleElimination
                            ? "Round sheets are available for single-elimination brackets"
                            : "Print match cards grouped by round, four per row"
                        }
                        onClick={() => setPrintLayout("sheets")}
                      >
                        Round sheets
                      </button>
                    </div>
                    <button
                      type="button"
                      className="matches-bracket-print-btn"
                      onClick={() => {
                        setSelectedBracketRound("All");
                        window.requestAnimationFrame(() => window.print());
                      }}
                    >
                      Print bracket
                    </button>
                  </div>
                </div>

                {rounds.length > 0 && (
                  <div className="matches-bracket-toolbar matches-bracket-controls">
                    <div
                      className="matches-bracket-round-filters"
                      role="group"
                      aria-label="Filter bracket rounds"
                    >
                      {roundFilterItems.map(({ value, label, count }) => {
                        const active = selectedBracketRound === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={active}
                            className={`matches-round-chip${
                              active ? " is-active" : ""
                            }`}
                            onClick={() => setSelectedBracketRound(value)}
                          >
                            <span>{label}</span>
                            <span className="matches-round-chip-count">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div
                      className="matches-bracket-zoom-controls"
                      role="group"
                      aria-label="Bracket zoom controls"
                    >
                      <button
                        type="button"
                        aria-label="Zoom out"
                        title="Zoom out"
                        disabled={bracketZoom <= 0.75}
                        onClick={() =>
                          setBracketZoom((zoom) =>
                            Math.max(
                              0.75,
                              Number((zoom - 0.1).toFixed(2)),
                            ),
                          )
                        }
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="matches-bracket-zoom-value"
                        onClick={() => setBracketZoom(1)}
                        title="Reset zoom"
                      >
                        {Math.round(bracketZoom * 100)}%
                      </button>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        title="Zoom in"
                        disabled={bracketZoom >= 1.25}
                        onClick={() =>
                          setBracketZoom((zoom) =>
                            Math.min(
                              1.25,
                              Number((zoom + 0.1).toFixed(2)),
                            ),
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div className="matches-bracket-print-body">
                {rounds.length === 0 ? (
                  <div className="matches-bracket-empty">
                    <strong>Bracket not generated yet</strong>
                    <span>
                      Assign positions and publish the draw to generate the
                      bracket.
                    </span>
                  </div>
                ) : isDoubleElimination ? (
                  <div className="matches-bracket-sections">
                    {doubleEliminationSections.map((section) => {
                      const visibleRounds = section.rounds
                        .map(([roundName, roundMatches]) => [
                          roundName,
                          roundMatches.filter(
                            (match) => !thirdPlaceMatchSet.has(match),
                          ),
                        ])
                        .filter(
                          ([roundName, roundMatches]) =>
                            roundMatches.length > 0 &&
                            (isAllRounds ||
                              selectedBracketRound === roundName),
                        );
                      if (visibleRounds.length === 0) return null;
                      const theme =
                        BRACKET_SECTION_THEMES[section.id] ||
                        BRACKET_SECTION_THEMES.other;
                      const visibleMatchCount = visibleRounds.reduce(
                        (total, [, roundMatches]) =>
                          total + roundMatches.length,
                        0,
                      );
                      return (
                        <section
                          key={section.id}
                          aria-label={section.title}
                          className="matches-double-section"
                          style={{
                            "--section-color": theme.color,
                            "--section-soft": theme.soft,
                            "--section-border": theme.border,
                          }}
                        >
                          <div className="matches-double-section-head">
                            <div className="matches-double-section-title-wrap">
                              <span
                                className="matches-double-section-mark"
                                aria-hidden="true"
                              />
                              <div style={{ minWidth: 0 }}>
                                <h3>{section.title}</h3>
                                <p>{section.description}</p>
                              </div>
                            </div>
                            <span className="matches-double-section-count">
                              {visibleMatchCount}{" "}
                              {visibleMatchCount === 1
                                ? "match"
                                : "matches"}
                            </span>
                          </div>
                          <div className="matches-bracket-canvas matches-double-canvas">
                            <div
                              className="matches-bracket-zoom"
                              style={{ zoom: bracketZoom }}
                            >
                              <div className="matches-double-rounds">
                                {visibleRounds.map(
                                  ([roundName, roundMatches], roundIndex) => (
                                    <div
                                      key={roundName}
                                      className="matches-bracket-column"
                                    >
                                      <div
                                        className="matches-bracket-round-head"
                                        title={roundName}
                                      >
                                        <span className="matches-bracket-round-index">
                                          {roundIndex + 1}
                                        </span>
                                        <span className="matches-bracket-round-name">
                                          {roundName}
                                        </span>
                                        <span className="matches-bracket-round-count">
                                          {roundMatches.length}
                                        </span>
                                      </div>
                                      <div className="matches-bracket-match-list">
                                        {roundMatches.map((match, index) =>
                                          renderBracketMatch(
                                            match,
                                            index,
                                            roundName,
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  ),
                                )}
                              </div>
                            </div>
                          </div>
                        </section>
                      );
                    })}
                    {placementColumn}
                  </div>
                ) : (
                  selectedBracketRound !== THIRD_PLACE_FILTER && (
                    <div className="matches-bracket-canvas">
                      <div
                        className="matches-bracket-zoom"
                        style={{ zoom: bracketZoom }}
                      >
                        {isAllRounds &&
                          renderChampionshipConnectors(BRACKET_HEADER_HEIGHT)}
                        <div className="matches-bracket-rounds">
                          {visibleChampionshipRounds.map(
                            ([roundName, roundMatches]) => {
                              const sourceRoundIndex =
                                championshipRounds.findIndex(
                                  ([name]) => name === roundName,
                                );
                              const layoutRoundIndex = isAllRounds
                                ? sourceRoundIndex
                                : 0;
                              const gap = isAllRounds
                                ? getBracketMatchGap(layoutRoundIndex)
                                : 12;
                              const paddingTop = isAllRounds
                                ? getBracketRoundPadding(layoutRoundIndex)
                                : 0;
                              return (
                                <div
                                  key={roundName}
                                  className="matches-bracket-track"
                                  style={{
                                    flex: `0 0 ${
                                      isAllRounds
                                        ? BRACKET_TRACK_WIDTH
                                        : BRACKET_COLUMN_WIDTH
                                    }px`,
                                    width: `${
                                      isAllRounds
                                        ? BRACKET_TRACK_WIDTH
                                        : BRACKET_COLUMN_WIDTH
                                    }px`,
                                  }}
                                >
                                  <div
                                    className="matches-bracket-column"
                                    style={{
                                      width: `${BRACKET_COLUMN_WIDTH}px`,
                                    }}
                                  >
                                    <div
                                      className="matches-bracket-round-head"
                                      title={roundName}
                                    >
                                      <span className="matches-bracket-round-index">
                                        {sourceRoundIndex + 1}
                                      </span>
                                      <span className="matches-bracket-round-name">
                                        {roundName}
                                      </span>
                                      <span className="matches-bracket-round-count">
                                        {roundMatches.length}
                                      </span>
                                    </div>
                                    <div
                                      className="matches-bracket-match-list"
                                      style={{
                                        paddingTop: `${paddingTop}px`,
                                        gap: `${gap}px`,
                                      }}
                                    >
                                      {roundMatches.map((match, index) =>
                                        renderBracketMatch(
                                          match,
                                          index,
                                          roundName,
                                        ),
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            },
                          )}
                          {placementColumn}
                        </div>
                      </div>
                    </div>
                  )
                )}
                {thirdPlacePanel}
                </div>
                {hasPrintSheets && (
                  <div className="matches-print-sheets" aria-hidden="true">
                    {printSheetPages.map((page, pageIndex) => (
                      <div
                        key={`print-page-${pageIndex}`}
                        className="matches-print-page"
                      >
                        {renderPrintPageHeader(
                          pageIndex + 1,
                          printTotalPages,
                        )}
                        <div className="matches-print-sheet-content">
                          {page.blocks.map((block) => (
                            <section
                              key={block.key}
                              className="matches-print-block"
                            >
                              <div className="matches-print-block-head">
                                <h3>{block.title}</h3>
                                <span>{block.rangeLabel}</span>
                              </div>
                              <div className="matches-print-grid">
                                {block.items.map(({ match, index }) => {
                                  const cardRoundName =
                                    block.roundName ?? getRoundName(match);
                                  return (
                                    <div
                                      key={`${block.key}-${index}`}
                                      className="matches-print-cell"
                                    >
                                      {renderBracketMatch(
                                        match,
                                        index,
                                        cardRoundName,
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </section>
                          ))}
                        </div>
                        {renderPrintFooter(
                          pageIndex + 1,
                          printTotalPages,
                        )}
                      </div>
                    ))}
                    {printPlacementPage && (
                      <div className="matches-print-page">
                        {renderPrintPageHeader(
                          printTotalPages,
                          printTotalPages,
                        )}
                        <div className="matches-print-extras">
                          {placementColumn}
                        </div>
                        {renderPrintFooter(
                          printTotalPages,
                          printTotalPages,
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })()}


          {draw && (isFinalized || getChampion(draw)) && (() => {
            const champion = getChampion(draw);
            const championName =
              champion?.name ||
              champion?.athleteName ||
              champion?.player?.name ||
              champion?.user?.name ||
              (typeof champion === "string" ? champion : "Champion");
            const finalRoundMatch = [...matches].reverse().find((match) =>
              /final/i.test(getRoundName(match)),
            );
            const finalGames = finalRoundMatch
              ? getMatchGames(finalRoundMatch)
              : [];
            return (
              <section
                style={{
                  marginBottom: "20px",
                  borderRadius: "14px",
                  border: "1px solid #c6a24a",
                  background:
                    "linear-gradient(135deg, #172235 0%, #0D1B2A 70%)",
                  padding: "20px",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <div
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      backgroundColor: "#d9b44a",
                      color: "#0D1B2A",
                      fontSize: "28px",
                      fontWeight: 900,
                    }}
                  >
                    {championName
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#d9b44a",
                        fontSize: "10px",
                        fontWeight: 900,
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                      }}
                    >
                      Tournament Champion
                    </div>
                    <h2 style={{ margin: "4px 0 0", fontSize: "22px" }}>
                      {championName}
                    </h2>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: "#91a4b5", fontSize: "11px" }}>
                    {selectedTournament?.title || "Tournament"}
                  </div>
                  <div
                    style={{
                      marginTop: "5px",
                      fontFamily: "monospace",
                      fontSize: "16px",
                      fontWeight: 800,
                    }}
                  >
                    {finalGames.length
                      ? finalGames
                          .map(
                            (game) =>
                              `${game.participant1Score}-${game.participant2Score}`,
                          )
                          .join("  ")
                      : "Final score unavailable"}
                  </div>
                </div>
              </section>
            );
          })()}

          {draw && (
            <section
              style={{
                ...cardStyle,
                marginTop: "0",
                marginBottom: "10px",
                padding: "14px 16px",
              }}
            >
              <h2 style={{ margin: "0 0 10px", fontSize: "17px" }}>
                Match results
              </h2>
              {matches.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: "13px" }}>
                  No matches are available in this draw yet.
                </p>
              ) : (
                <div
                  style={{
                    maxHeight: "420px",
                    overflow: "auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      minWidth: "720px",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      fontSize: "12px",
                    }}
                  >
                  <thead>
                    <tr
                      style={{
                        color: "#64748b",
                        backgroundColor: "#f8fafc",
                        position: "sticky",
                        top: 0,
                        zIndex: 2,
                      }}
                    >
                      <th style={{ padding: "12px" }}>MATCH</th>
                      <th style={{ padding: "12px" }}>ROUND</th>
                      <th style={{ padding: "12px" }}>PARTICIPANTS</th>
                      <th style={{ padding: "12px" }}>GAMES</th>
                      <th style={{ padding: "12px" }}>STATUS</th>
                      <th style={{ padding: "12px" }}>SCHEDULE</th>
                      {isPublished && (
                        <th style={{ padding: "12px", textAlign: "right" }}>
                          ACTION
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((match, index) => {
                      const gameScores = getMatchGames(match);
                      const bye = isByeMatch(match);
                      const canPlayMatch = isMatchPlayable(
                        match,
                        registrationsById,
                        registrationsByPosition,
                      );
                      const completed = isMatchComplete(match);
                      const canScheduleMatch =
                        isPublished && !isFinalized && canPlayMatch && !completed;
                      return (
                        <tr
                          key={match.id ?? match.matchId ?? index}
                          style={{ borderTop: "1px solid #e2e8f0" }}
                        >
                          <td style={{ padding: "12px" }}>
                            #{match.id ?? match.matchId ?? index + 1}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {getRoundName(match)}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {getParticipant(
                              match,
                              1,
                              registrationsById,
                              registrationsByPosition,
                            )}
                            {" vs "}
                            {getParticipant(
                              match,
                              2,
                              registrationsById,
                              registrationsByPosition,
                            )}
                          </td>
                          <td style={{ padding: "12px", fontFamily: "monospace" }}>
                            {gameScores.length
                              ? gameScores
                                  .map(
                                    (game) =>
                                      `${game.participant1Score}-${game.participant2Score}`,
                                  )
                                  .join(", ")
                              : "—"}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {String(
                              match.status || match.matchStatus || "pending",
                            ).toUpperCase()}
                          </td>
                          <td style={{ padding: "12px" }}>
                            <div>{formatScheduledDate(match.scheduledAt)}</div>
                            {match.location && (
                              <div style={{ color: "#64748b", marginTop: "3px" }}>
                                {match.location}
                              </div>
                            )}
                          </td>
                          {isPublished && (
                            <td style={{ padding: "12px", textAlign: "right" }}>
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "flex-end",
                                  flexWrap: "wrap",
                                  gap: "6px",
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    schedule.openScheduleEditor(drawId, match)
                                  }
                                  disabled={busyAction !== "" || !canScheduleMatch}
                                  title={
                                    bye
                                      ? "Bye matches cannot be scheduled."
                                      : completed
                                        ? "Completed matches cannot be rescheduled."
                                        : canScheduleMatch
                                          ? "Manually set or change the match date, time, and location."
                                          : "Both participants must be assigned before scheduling."
                                  }
                                  style={{
                                    ...buttonStyle,
                                    padding: "7px 10px",
                                    backgroundColor: "#334155",
                                  }}
                                >
                                  {match.scheduledAt ? "Reschedule" : "Schedule"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openScoreEditor(match)}
                                  disabled={
                                    busyAction !== "" ||
                                    isFinalized ||
                                    !canPlayMatch
                                  }
                                  title={
                                    bye
                                      ? "Bye matches advance automatically."
                                      : canPlayMatch
                                        ? "Enter the official match score."
                                        : "Waiting for players to advance from earlier rounds."
                                  }
                                  style={{
                                    ...buttonStyle,
                                    padding: "7px 10px",
                                  }}
                                >
                                  {bye
                                    ? "Bye · auto-advance"
                                    : !canPlayMatch
                                      ? "Awaiting players"
                                      : completed
                                        ? "Update result"
                                        : "Enter result"}
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {draw && isPublished && (
            <section style={cardStyle}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={handleFinalize}
                  disabled={
                    busyAction !== "" ||
                    isFinalized ||
                    !allMatchesComplete
                  }
                  style={{
                    ...buttonStyle,
                    backgroundColor: "#15803d",
                    opacity:
                      isFinalized || !allMatchesComplete ? 0.6 : 1,
                  }}
                >
                  {busyAction === "finalize"
                    ? "Finalizing…"
                    : isFinalized
                      ? "Results finalized"
                      : "Finalize tournament results"}
                </button>
                <button
                  type="button"
                  onClick={handleLoadAwards}
                  disabled={busyAction !== ""}
                  style={{
                    ...buttonStyle,
                    backgroundColor: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  {busyAction === "awards"
                    ? "Loading awards…"
                    : "Load ranking-point awards"}
                </button>
                {!allMatchesComplete && !isFinalized && (
                  <span style={{ color: "#64748b", fontSize: "12px" }}>
                    Enter results for all matches before finalizing.
                  </span>
                )}
              </div>
              {awards.length > 0 && (
                <div style={{ overflowX: "auto", marginTop: "18px" }}>
                  <h3 style={{ fontSize: "14px" }}>Ranking-point awards</h3>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      fontSize: "12px",
                    }}
                  >
                    <thead>
                      <tr style={{ color: "#64748b", backgroundColor: "#f8fafc" }}>
                        <th style={{ padding: "10px" }}>PLAYER / REGISTRATION</th>
                        <th style={{ padding: "10px" }}>AWARD</th>
                        <th style={{ padding: "10px" }}>CATEGORY</th>
                        <th style={{ padding: "10px" }}>POINTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {awards.map((award, index) => (
                        <tr
                          key={award.id ?? `${award.registrationId}-${index}`}
                          style={{ borderTop: "1px solid #e2e8f0" }}
                        >
                          <td style={{ padding: "11px 10px" }}>
                            {award.player?.name ||
                              award.registration?.name ||
                              award.name ||
                              (award.registrationId != null
                                ? `Registration #${award.registrationId}`
                                : "—")}
                          </td>
                          <td style={{ padding: "11px 10px" }}>
                            {award.label || award.position || award.awardName || "—"}
                          </td>
                          <td style={{ padding: "11px 10px" }}>
                            {award.categoryName || award.categoryCode || "—"}
                          </td>
                          <td style={{ padding: "11px 10px", fontWeight: 700 }}>
                            {award.points ?? award.pointsAwarded ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          <p style={{ color: "#64748b", fontSize: "12px" }}>
            Match dates, start times, and locations are entered manually by the
            administrator. The system does not assign courts or schedules automatically.
          </p>
        </>
      )}

      <MatchScheduleModal
        schedule={schedule}
        onClose={() => schedule.setMatch(null)}
        onSubmit={handleSaveMatchSchedule}
      />

      {scoreMatch && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setScoreMatch(null);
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
            aria-labelledby="score-dialog-title"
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
              id="score-dialog-title"
              style={{ margin: "0 0 6px", fontSize: "17px" }}
            >
              Enter match result
            </h2>
            <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: "12px" }}>
              <strong>P1:</strong>{" "}
              {getParticipant(
                scoreMatch,
                1,
                registrationsById,
                registrationsByPosition,
              )}{" "}
              <span aria-hidden="true">vs</span>{" "}
              <strong>P2:</strong>{" "}
              {getParticipant(
                scoreMatch,
                2,
                registrationsById,
                registrationsByPosition,
              )}
            </p>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: "12px" }}>
              Enter the official score: each game is played to{" "}
              {scoringRules?.pointsToWin} points, must be won by{" "}
              {scoringRules?.winningMargin}, and is capped at{" "}
              {scoringRules?.maxPoints}.{" "}
              {gamesToWin === 1
                ? "Single game."
                : `Best of ${maxScoreGames} games.`}
            </p>
            {scoreGames.map((game, index) => (
              <div
                key={game.gameNumber}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <label style={{ fontSize: "12px" }}>
                  Game {index + 1} · P1
                  <input
                    type="number"
                    min="0"
                    max={scoringRules?.maxPoints}
                    step="1"
                    value={game.participant1Score}
                    onChange={(event) =>
                      setScoreGames((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, participant1Score: event.target.value }
                            : item,
                        ),
                      )
                    }
                    style={{ ...inputStyle, marginTop: "5px" }}
                  />
                </label>
                <span style={{ textAlign: "center", color: "#64748b" }}>vs</span>
                <label style={{ fontSize: "12px" }}>
                  Game {index + 1} · P2
                  <input
                    type="number"
                    min="0"
                    max={scoringRules?.maxPoints}
                    step="1"
                    value={game.participant2Score}
                    onChange={(event) =>
                      setScoreGames((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, participant2Score: event.target.value }
                            : item,
                        ),
                      )
                    }
                    style={{ ...inputStyle, marginTop: "5px" }}
                  />
                </label>
              </div>
            ))}
            {scoreGames.length < maxScoreGames && (
              <button
                type="button"
                onClick={() =>
                  setScoreGames((current) => [
                    ...current,
                    {
                      gameNumber: current.length + 1,
                      participant1Score: "",
                      participant2Score: "",
                    },
                  ])
                }
                style={{
                  ...buttonStyle,
                  backgroundColor: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                }}
              >
                Add game
              </button>
            )}
            {actionError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: "12px" }}>
                {actionError}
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
                onClick={() => setScoreMatch(null)}
                disabled={busyAction === "score"}
                style={{
                  ...buttonStyle,
                  backgroundColor: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveMatchResult}
                disabled={busyAction === "score"}
                style={buttonStyle}
              >
                {busyAction === "score" ? "Saving…" : "Save result"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
