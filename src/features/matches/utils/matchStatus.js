export function normalizeMatchStatus(match) {
  const rawStatus = String(
    match?.status || match?.matchStatus || match?.state || "",
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (
    ["live", "playing", "in_progress", "inplay", "in_play", "started"].includes(
      rawStatus,
    )
  ) {
    return "playing";
  }
  if (["finished", "complete", "completed"].includes(rawStatus)) {
    return "completed";
  }
  if (["cancelled", "canceled"].includes(rawStatus)) return "cancelled";
  if (["walkover", "forfeit"].includes(rawStatus)) return "walkover";
  if (["scheduled", "pending"].includes(rawStatus)) {
    return match?.scheduledAt ? "scheduled" : rawStatus;
  }
  return rawStatus || (match?.scheduledAt ? "scheduled" : "pending");
}

export function getMatchStatusLabel(match) {
  const status = normalizeMatchStatus(match);
  return status.replace(/_/g, " ");
}

export function isMatchLive(match) {
  return normalizeMatchStatus(match) === "playing";
}

export function isMatchCompleted(match) {
  return ["completed", "walkover", "cancelled"].includes(
    normalizeMatchStatus(match),
  );
}

export function flattenDrawMatches(draw) {
  if (Array.isArray(draw?.matches)) return draw.matches;
  if (Array.isArray(draw?.bracket?.matches)) return draw.bracket.matches;

  const rounds = draw?.rounds || draw?.bracket?.rounds;
  if (!Array.isArray(rounds)) return [];

  return rounds.flatMap((round, roundIndex) =>
    (Array.isArray(round?.matches) ? round.matches : []).map((match) => ({
      ...match,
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

export function getMatchRoundName(match) {
  return (
    match?.roundName ||
    match?.round?.name ||
    match?.roundTitle ||
    (typeof match?.round === "string" ? match.round : "") ||
    (match?.roundNumber != null ? `Round ${match.roundNumber}` : "Match")
  );
}

export function getMatchParticipantName(
  match,
  side,
  registrationsById = new Map(),
  registrationsByPosition = new Map(),
) {
  const slot = Array.isArray(match?.slots) ? match.slots[side - 1] : null;
  const participantList = Array.isArray(match?.participants)
    ? match.participants
    : Array.isArray(match?.entries)
      ? match.entries
      : [];
  const participant =
    slot?.participant ??
    participantList[side - 1] ??
    match?.[`participant${side}`] ??
    match?.[`player${side}`] ??
    match?.[`registration${side}`] ??
    null;

  if (typeof participant === "string" && participant.trim()) {
    return participant;
  }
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
    const name =
      participant.name ||
      participant.athleteName ||
      participant.registrationName ||
      participant.player?.name ||
      participant.user?.name ||
      participant.registration?.name ||
      memberNames;
    if (name) return name;
  }

  const registrationId =
    match?.[`participant${side}RegistrationId`] ??
    match?.[`registration${side}Id`] ??
    (typeof participant === "number"
      ? participant
      : participant?.registrationId ??
        participant?.registration?.id ??
        participant?.id);
  if (registrationId != null) {
    return (
      registrationsById.get(String(registrationId)) ||
      `Registration #${registrationId}`
    );
  }

  const position =
    slot?.bracketPosition ??
    match?.[`participant${side}BracketPosition`] ??
    match?.[`participant${side}Position`] ??
    participant?.bracketPosition ??
    participant?.position;
  if (position != null) {
    return (
      registrationsByPosition.get(String(Number(position))) ||
      `Position ${position}`
    );
  }

  return (
    match?.[`participant${side}Name`] ||
    match?.[`player${side}Name`] ||
    "Awaiting player"
  );
}

export function formatMatchScheduleDate(value) {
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

export function getLatestDraw(draws) {
  if (!Array.isArray(draws) || draws.length === 0) return null;
  return [...draws].sort(
    (first, second) =>
      new Date(first.updatedAt || first.createdAt || 0).getTime() -
      new Date(second.updatedAt || second.createdAt || 0).getTime(),
  )[draws.length - 1];
}

export function isDrawPublished(draw) {
  const status = String(
    draw?.status || draw?.publicationStatus || "",
  ).toLowerCase();
  return (
    Boolean(draw?.publishedAt) ||
    draw?.published === true ||
    ["published", "in_progress", "completed", "finalized"].includes(status)
  );
}

export function getRegistrationName(registration) {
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
  const memberNames = members
    .map((member) =>
      typeof member === "string"
        ? member
        : member?.name || member?.playerName || member?.athleteName,
    )
    .filter(Boolean);
  return (
    registration?.athleteName ||
    registration?.name ||
    source?.athleteName ||
    source?.name ||
    memberNames.join(" / ") ||
    `Registration #${registration?.id ?? registration?.registrationId ?? "?"}`
  );
}

export function getRegistrationMaps(registrations, draw) {
  const registrationsById = new Map(
    registrations.flatMap((registration) => {
      const id =
        registration?.registrationId ??
        registration?.registration?.id ??
        registration?.id;
      return id == null
        ? []
        : [[String(id), getRegistrationName(registration)]];
    }),
  );
  const registrationsByPosition = new Map(
    (draw?.assignments || []).flatMap((assignment) => {
      const id = assignment?.registrationId ?? assignment?.registration?.id;
      const position = assignment?.bracketPosition ?? assignment?.position;
      if (id == null || position == null) return [];
      return [[String(Number(position)), registrationsById.get(String(id))]];
    }),
  );
  return { registrationsById, registrationsByPosition };
}
