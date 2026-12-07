import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MatchScheduleCard from "../components/MatchScheduleCard";
import {
  flattenDrawMatches,
  getRegistrationMaps,
  isMatchLive,
} from "../utils/matchStatus";
import {
  getPublicCategoryDraw,
  getEligibleRegistrations,
} from "../api/matchesApi";
import { getTournaments } from "../../tournaments/api/tournamentApi";
import NyxLoading from "../../../core/components/NyxLoading";

function messageFrom(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function LiveMatchesPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadLiveMatches() {
      setLoading(true);
      setError("");
      try {
        const result = await getTournaments({ page: 1, pageSize: 100 });
        const tournaments = (result.tournaments || []).filter(
          (tournament) =>
            String(tournament.publicationStatus || "").toLowerCase() ===
            "published",
        );
        const categoryRecords = tournaments.flatMap((tournament) =>
          (Array.isArray(tournament.categories) ? tournament.categories : [])
            .map((category) => ({ tournament, category })),
        );
        const data = await Promise.all(
          categoryRecords.map(async ({ tournament, category }) => {
            const draw = await getPublicCategoryDraw(category.id);
            if (!draw) return [];

            const liveMatches = flattenDrawMatches(draw).filter(isMatchLive);
            if (liveMatches.length === 0) return [];
            const registrations = await getEligibleRegistrations(category.id);
            const { registrationsById, registrationsByPosition } =
              getRegistrationMaps(registrations, draw);
            return liveMatches.map((match) => ({
                match,
                draw,
                tournament,
                category,
                registrationsById,
                registrationsByPosition,
              }));
          }),
        );
        if (!cancelled) setMatches(data.flat());
      } catch (requestError) {
        if (!cancelled) {
          setError(messageFrom(requestError, "Unable to load live matches."));
          setMatches([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadLiveMatches();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <main style={{ padding: "24px 32px", maxWidth: "1200px", margin: "0 auto" }}>
      <section
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
          Monitor matches currently marked as playing across published draws.
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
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
      {loading ? (
        <NyxLoading label="Loading live matches..." />
      ) : matches.length === 0 ? (
        <div style={{ color: "#64748b" }}>
          <p>There are no live matches right now.</p>
          <Link
            to="/admin/match-scheduling"
            style={{ color: "#1d4ed8", fontWeight: 700 }}
          >
            Open Match Scheduling to schedule and start a match.
          </Link>
        </div>
      ) : (
        <section style={{ display: "grid", gap: "12px" }}>
          {matches.map((record, index) => (
            <div
              key={record.match.id ?? record.match.matchId ?? index}
              style={{ display: "grid", gap: "7px" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                <strong style={{ color: "#334155" }}>
                  {record.tournament.name} ·{" "}
                  {record.category.name || record.category.categoryCode}
                </strong>
              </div>
              <MatchScheduleCard
                match={record.match}
                drawId={record.draw.id ?? record.draw.drawId}
                registrationsById={record.registrationsById}
                registrationsByPosition={record.registrationsByPosition}
                showScheduleButton={false}
              />
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
