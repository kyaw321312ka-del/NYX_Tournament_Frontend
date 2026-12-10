import { useEffect, useMemo, useState } from "react";
import MatchScheduleCard from "../components/MatchScheduleCard";
import MatchScheduleModal from "../components/MatchScheduleModal";
import { useMatchSchedule } from "../hooks/useMatchSchedule";
import {
  flattenDrawMatches,
  getMatchParticipantName,
  getLatestDraw,
  getRegistrationMaps,
  isDrawPublished,
  isMatchCompleted,
  isMatchLive,
} from "../utils/matchStatus";
import {
  getCategoryDraws,
  getEligibleRegistrations,
  startMatch,
} from "../api/matchesApi";
import { getAdminTournaments } from "../../tournaments/api/tournamentApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";
import NyxLoading from "../../../core/components/NyxLoading";

function messageFrom(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function MatchSchedulePage() {
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [loadedDraw, setLoadedDraw] = useState(null);
  const [loadedCategoryId, setLoadedCategoryId] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [loadingDraw, setLoadingDraw] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [startingMatchId, setStartingMatchId] = useState("");
  const schedule = useMatchSchedule();

  useEffect(() => {
    let cancelled = false;
    async function loadTournaments() {
      setLoadingLists(true);
      setError("");
      try {
        const result = await getAdminTournaments({ page: 1, pageSize: 100 });
        if (cancelled) return;
        const list = result.tournaments || [];
        setTournaments(list);
        setSelectedTournamentId(String(list[0]?.id ?? ""));
        setSelectedCategoryId(String(list[0]?.categories?.[0]?.id ?? ""));
      } catch (requestError) {
        if (!cancelled) {
          setError(messageFrom(requestError, "Unable to load tournaments."));
        }
      } finally {
        if (!cancelled) setLoadingLists(false);
      }
    }
    loadTournaments();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedTournament = tournaments.find(
    (tournament) => String(tournament.id) === selectedTournamentId,
  );
  const categories = Array.isArray(selectedTournament?.categories)
    ? selectedTournament.categories
    : [];
  const selectedCategory = categories.find(
    (category) => String(category.id) === selectedCategoryId,
  );

  useEffect(() => {
    if (!selectedCategoryId) {
      return undefined;
    }

    let cancelled = false;
    async function loadDraw() {
      setLoadingDraw(true);
      setError("");
      setNotice("");
      try {
        const [draws, eligibleRegistrations] = await Promise.all([
          getCategoryDraws(selectedCategoryId),
          getEligibleRegistrations(selectedCategoryId),
        ]);
        if (cancelled) return;
        setLoadedDraw(getLatestDraw(draws));
        setRegistrations(eligibleRegistrations);
        setLoadedCategoryId(selectedCategoryId);
      } catch (requestError) {
        if (!cancelled) {
          setError(messageFrom(requestError, "Unable to load match schedules."));
          setLoadedDraw(null);
          setRegistrations([]);
          setLoadedCategoryId(selectedCategoryId);
        }
      } finally {
        if (!cancelled) setLoadingDraw(false);
      }
    }
    loadDraw();
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, reloadKey]);

  const draw = loadedCategoryId === selectedCategoryId ? loadedDraw : null;
  const { registrationsById, registrationsByPosition } = useMemo(
    () =>
      getRegistrationMaps(
        loadedCategoryId === selectedCategoryId ? registrations : [],
        draw,
      ),
    [loadedCategoryId, selectedCategoryId, registrations, draw],
  );
  const matches = useMemo(() => flattenDrawMatches(draw), [draw]);
  const isPublished = isDrawPublished(draw);

  async function handleSaveSchedule() {
    const saved = await schedule.saveSchedule(draw?.id ?? draw?.drawId, async () => {
      setReloadKey((key) => key + 1);
    });
    if (saved) {
      const isReschedule = Boolean(schedule.match?.scheduledAt);
      setNotice(
        isReschedule
          ? "Match schedule updated. The previous booking is preserved in schedule history."
          : "Match scheduled.",
      );
    }
  }

  async function handleStartMatch(match) {
    const matchId = match.id ?? match.matchId;
    setStartingMatchId(String(matchId));
    setError("");
    setNotice("");
    try {
      await startMatch(draw?.id ?? draw?.drawId, matchId);
      setNotice("Match started. It is now listed on the Live Matches page.");
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(messageFrom(requestError, "Unable to start this match."));
    } finally {
      setStartingMatchId("");
    }
  }

  function handleTournamentChange(tournamentId) {
    const nextTournament = tournaments.find(
      (tournament) => String(tournament.id) === tournamentId,
    );
    setSelectedTournamentId(tournamentId);
    setSelectedCategoryId(String(nextTournament?.categories?.[0]?.id ?? ""));
  }

  return (
    <main style={{ padding: "24px 32px", maxWidth: "1200px", margin: "0 auto" }}>
      <section
        style={{
          display: "flex",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <label style={{ display: "grid", gap: "6px", fontSize: "12px" }}>
          Tournament
          <select
            value={selectedTournamentId}
            onChange={(event) => handleTournamentChange(event.target.value)}
            disabled={loadingLists}
            style={{ minWidth: "220px", padding: "9px", borderRadius: "7px" }}
          >
            <option value="">Select tournament</option>
            {tournaments.map((tournament) => (
              <option key={tournament.id} value={tournament.id}>
                {tournament.title || tournament.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "grid", gap: "6px", fontSize: "12px" }}>
          Category
          <select
            value={selectedCategoryId}
            onChange={(event) => setSelectedCategoryId(event.target.value)}
            disabled={!categories.length || loadingLists}
            style={{ minWidth: "220px", padding: "9px", borderRadius: "7px" }}
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name ||
                  category.categoryName ||
                  category.categoryCode}
                {" · "}
                {getAgeGroupLabel(category)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={!selectedCategoryId || loadingDraw}
          style={{
            border: "none",
            borderRadius: "7px",
            padding: "10px 14px",
            background: "#0f172a",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Refresh
        </button>
      </section>

      {error && (
        <p role="alert" style={{ color: "#b91c1c", fontSize: "13px" }}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" style={{ color: "#166534", fontSize: "13px" }}>
          {notice}
        </p>
      )}
      {loadingLists || (Boolean(selectedCategoryId) && loadingDraw) ? (
        <NyxLoading label="Loading match schedules..." />
      ) : !selectedCategoryId ? (
        <p style={{ color: "#64748b" }}>Select a tournament category.</p>
      ) : !draw ? (
        <p style={{ color: "#64748b" }}>No draw is available for this category.</p>
      ) : !isPublished ? (
        <p style={{ color: "#64748b" }}>
          Publish the category draw before scheduling matches.
        </p>
      ) : matches.length === 0 ? (
        <p style={{ color: "#64748b" }}>No matches are available in this draw.</p>
      ) : (
        <section>
          <h2 style={{ margin: "0 0 14px", color: "#0f172a", fontSize: "17px" }}>
            {selectedTournament?.title || selectedTournament?.name} ·{" "}
            {selectedCategory?.categoryName ||
              selectedCategory?.name ||
              selectedCategory?.categoryCode}
            {selectedCategory && ` · ${getAgeGroupLabel(selectedCategory)}`}
          </h2>
          <div style={{ display: "grid", gap: "10px" }}>
            {matches.map((match, index) => {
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
              const canSchedule =
                match.status === "PENDING" &&
                !isMatchCompleted(match) &&
                !isMatchLive(match) &&
                participant1 !== "Awaiting player" &&
                participant2 !== "Awaiting player" &&
                !/^Position \d+$/.test(participant1) &&
                !/^Position \d+$/.test(participant2);
              return (
                <MatchScheduleCard
                  key={match.id ?? match.matchId ?? index}
                  match={match}
                  drawId={draw.id ?? draw.drawId}
                  registrationsById={registrationsById}
                  registrationsByPosition={registrationsByPosition}
                  onSchedule={
                    canSchedule ? schedule.openScheduleEditor : undefined
                  }
                  showScheduleButton={canSchedule}
                  onStart={
                    canSchedule && match.scheduledAt
                      ? () => handleStartMatch(match)
                      : undefined
                  }
                  showStartButton={canSchedule && Boolean(match.scheduledAt)}
                  starting={startingMatchId === String(match.id ?? match.matchId)}
                />
              );
            })}
          </div>
        </section>
      )}

      <MatchScheduleModal
        schedule={schedule}
        onClose={() => schedule.setMatch(null)}
        onSubmit={handleSaveSchedule}
      />
    </main>
  );
}
