import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  SearchRounded,
  CalendarMonthRounded,
  EmojiEventsRounded,
  LocationOnRounded,
  ArrowForwardRounded,
  KeyboardArrowDownRounded,
  VisibilityRounded,
  GridViewRounded,
  TableRowsRounded,
  PaymentsRounded,
  StadiumRounded,
} from "@mui/icons-material";
import { getTournaments } from "../api/tournamentApi";
import { resolveApiAssetUrl } from "../../../core/api/apiClient";
import PublicErrorState from "../../../core/components/PublicErrorState";
import {
  PageHero,
  PUBLIC_PAGE_CSS,
} from "../../../core/components/PublicPageKit";

const PAGE_SIZE = 20;
const DEFAULT_TOURNAMENT_IMAGE =
  "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1400&q=85";

function formatTournamentDate(date) {
  if (!date) return "Date not set";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date not set";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}

function mapTournament(tournament) {
  const categoryList = tournament.categories || [];
  const venueList = tournament.venues || [];
  const entryStatuses = categoryList.map((item) => item.entryStatus);
  const status = entryStatuses.includes("open")
    ? "Registration Open"
    : entryStatuses.includes("closing_soon")
      ? "Registration Closing Soon"
      : "Registration Closed";
  const startDate = formatTournamentDate(tournament.startDate);
  const endDate = formatTournamentDate(tournament.endDate);
  const disciplines = categoryList.map(
    (item) => `${item.categoryName} (${item.categoryCode})`,
  );

  return {
    id: tournament.id,
    title: tournament.title || "Untitled Tournament",
    image: resolveApiAssetUrl(tournament.bannerUrl),
    status,
    tier: "",
    discipline: disciplines.join(", ") || "No categories",
    disciplines,
    date: startDate === endDate ? startDate : `${startDate} – ${endDate}`,
    court: venueList
      .map((venue) => venue.venueName)
      .filter(Boolean)
      .join(", "),
    searchText: venueList
      .flatMap((venue) => [venue.venueName, venue.address])
      .filter(Boolean)
      .join(" "),
    points: `${Number(tournament.rankingPointsPool || 0).toLocaleString()} PTS`,
    entryFee: `${Number(categoryList[0]?.entryFee || 0).toLocaleString()} MMK`,
    description: tournament.description || "",
  };
}

function getStatusTone(status) {
  if (status === "Registration Closed") return "closed";
  if (status === "Registration Closing Soon") return "soon";
  return "open";
}

const TOURNAMENTS_CSS = `
.nyx-tpage .t-panel {
  margin-bottom: 14px;
  padding: 18px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 44px -34px rgba(15, 23, 42, 0.35);
}

.nyx-tpage .t-filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.nyx-tpage .t-search {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
}

.nyx-tpage .t-search-icon {
  position: absolute;
  left: 14px;
  color: #8a95a8;
  font-size: 20px !important;
  pointer-events: none;
}

.nyx-tpage .t-search-input {
  width: 100%;
  height: 48px;
  min-width: 0;
  padding: 0 14px 0 42px;
  border: 1px solid #e1e7f0;
  border-radius: 12px;
  outline: none;
  background: #f7f9fc;
  color: var(--nyx-ink);
  font: inherit;
  font-size: 13.5px;
  font-weight: 500;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.nyx-tpage .t-search-input::placeholder {
  color: #98a3b5;
}

.nyx-tpage .t-search-input:focus {
  border-color: var(--nyx-primary);
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.11);
}

.nyx-tpage .t-filter-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nyx-tpage .t-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.nyx-tpage .t-select {
  height: 48px;
  min-width: 190px;
  padding: 0 38px 0 14px;
  appearance: none;
  border: 1px solid #e1e7f0;
  border-radius: 12px;
  outline: none;
  background: #f7f9fc;
  color: #2b3850;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.nyx-tpage .t-select:hover {
  border-color: #cdd7e5;
}

.nyx-tpage .t-select:focus-visible {
  border-color: var(--nyx-primary);
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.11);
}

.nyx-tpage .t-select-icon {
  position: absolute;
  right: 11px;
  color: #758196;
  font-size: 20px !important;
  pointer-events: none;
}

.nyx-tpage .t-view-switch {
  display: flex;
  gap: 3px;
  padding: 4px;
  border: 1px solid #e6ebf3;
  border-radius: 12px;
  background: #f1f4f9;
}

.nyx-tpage .t-view-btn {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #6c788c;
  cursor: pointer;
}

.nyx-tpage .t-view-btn svg {
  font-size: 19px;
}

.nyx-tpage .t-view-btn.is-active {
  background: var(--nyx-navy-700);
  color: #ffffff;
  box-shadow: 0 8px 16px -10px rgba(11, 19, 43, 0.8);
}

.nyx-tpage .t-categories {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed #e6ebf3;
}

.nyx-tpage .t-categories-label {
  padding-top: 10px;
  color: #8a95a8;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
  white-space: nowrap;
}

.nyx-tpage .t-category-list {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.nyx-tpage .t-chip {
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid #e4e9f1;
  border-radius: 999px;
  background: #ffffff;
  color: #4b5668;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.nyx-tpage .t-chip:hover {
  border-color: #f2c3ce;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-tpage .t-chip.is-active {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 10px 20px -12px rgba(230, 57, 80, 0.8);
}

.nyx-tpage .t-results-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 12px;
}

.nyx-tpage .t-results-count {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #5c687b;
  font-size: 12.5px;
  font-weight: 700;
}

.nyx-tpage .t-results-count::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--nyx-primary);
  content: "";
}

.nyx-tpage .t-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  gap: 20px;
}

.nyx-tpage .tournament-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 40px -32px rgba(15, 23, 42, 0.4);
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.28s ease,
    border-color 0.28s ease;
}

.nyx-tpage .t-card-media {
  position: relative;
  height: 200px;
  overflow: hidden;
  background: linear-gradient(135deg, #101b36 0%, #1d2c52 100%);
}

.nyx-tpage .t-card-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.nyx-tpage .t-card-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(8, 15, 34, 0.16) 0%,
    rgba(8, 15, 34, 0.04) 36%,
    rgba(8, 15, 34, 0.84) 100%
  );
  pointer-events: none;
}

.nyx-tpage .t-status {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: calc(100% - 24px);
  padding: 6px 11px;
  border-radius: 999px;
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.25px;
  line-height: 1.2;
  white-space: nowrap;
  backdrop-filter: blur(8px);
}

.nyx-tpage .t-status.is-open {
  background: rgba(15, 157, 118, 0.94);
}

.nyx-tpage .t-status.is-soon {
  background: rgba(230, 57, 80, 0.95);
}

.nyx-tpage .t-status.is-closed {
  background: rgba(71, 85, 105, 0.92);
}

.nyx-tpage .t-status .tournament-status-dot {
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #ffffff;
}

.nyx-tpage .t-discipline-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  max-width: 44%;
  padding: 6px 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  background: rgba(8, 15, 34, 0.5);
  color: rgba(255, 255, 255, 0.9);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(8px);
}

.nyx-tpage .t-card-title {
  position: absolute;
  right: 16px;
  bottom: 14px;
  left: 16px;
  z-index: 2;
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.4px;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.4);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.nyx-tpage .t-card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.nyx-tpage .t-card-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nyx-tpage .t-meta-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  color: #59657a;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}

.nyx-tpage .t-meta-item svg {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--nyx-primary);
  font-size: 17px !important;
}

.nyx-tpage .t-meta-item span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-tpage .t-info-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
  margin-top: auto;
}

.nyx-tpage .t-info-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid #edf1f7;
  border-radius: 12px;
  background: #f6f8fc;
}

.nyx-tpage .t-info-label {
  color: #7b8699;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.6px;
}

.nyx-tpage .t-info-value {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--nyx-ink);
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.3;
}

.nyx-tpage .t-info-value svg {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 15px !important;
}

.nyx-tpage .t-info-value span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-tpage .t-card-actions {
  display: grid;
  grid-template-columns: 1fr;
}

.nyx-tpage .tournament-card-actions .tournament-enroll-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  box-shadow: 0 14px 28px -16px rgba(230, 57, 80, 0.8);
  color: #ffffff;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.01em;
  cursor: pointer;
  transition:
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.22s ease,
    background 0.22s ease;
}

.nyx-tpage .tournament-card-actions .tournament-enroll-button:hover {
  background: linear-gradient(135deg, #ff5d7b 0%, #ee2f53 100%);
  box-shadow: 0 18px 32px -16px rgba(230, 57, 80, 0.9);
  transform: translateY(-1px);
}

.nyx-tpage .tournament-card-actions .tournament-enroll-button:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

.nyx-tpage .tournament-card-actions .tournament-enroll-button svg {
  font-size: 18px;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.nyx-tpage .tournament-card-actions .tournament-enroll-button:hover svg {
  transform: translateX(3px);
}

/* ---------- Table view ---------- */

.nyx-tpage .t-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 44px -34px rgba(15, 23, 42, 0.35);
}

.nyx-tpage .t-table {
  width: 100%;
  min-width: 1040px;
  border-collapse: collapse;
  text-align: left;
}

.nyx-tpage .t-th {
  padding: 14px 16px;
  border-bottom: 1px solid var(--nyx-border);
  background: #f6f8fc;
  color: #6a768a;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.7px;
  text-transform: uppercase;
  white-space: nowrap;
}

.nyx-tpage .t-td {
  padding: 13px 16px;
  border-bottom: 1px solid #f0f3f8;
  color: #4a5568;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}

.nyx-tpage .tournament-table-row:last-child .t-td {
  border-bottom: 0;
}

.nyx-tpage .t-table-name {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.nyx-tpage .t-table-image {
  width: 60px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 10px;
  object-fit: cover;
  background: #dfe5ee;
}

.nyx-tpage .t-table-title {
  max-width: 240px;
  overflow: hidden;
  color: var(--nyx-ink);
  font-size: 13.5px;
  font-weight: 700;
  text-overflow: ellipsis;
}

.nyx-tpage .t-table-status {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.2;
}

.nyx-tpage .t-table-status.is-open {
  background: var(--nyx-green-soft);
  color: #087b59;
}

.nyx-tpage .t-table-status.is-soon {
  background: #fde9ee;
  color: #b31d42;
}

.nyx-tpage .t-table-status.is-closed {
  background: #f1f3f6;
  color: #596170;
}

.nyx-tpage .t-table-actions {
  display: flex;
  gap: 7px;
}

.nyx-tpage .t-table-action {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid #e4e9f1;
  border-radius: 10px;
  background: #ffffff;
  color: #455063;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.nyx-tpage .t-table-action:hover {
  border-color: #f2c3ce;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-tpage .t-table-action svg {
  font-size: 18px;
}

/* ---------- Empty / loading ---------- */

.nyx-tpage .t-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 64px 20px;
  border: 1px dashed #d7dee9;
  border-radius: 20px;
  background: var(--nyx-surface);
  text-align: center;
}

.nyx-tpage .t-empty-icon {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  margin-bottom: 14px;
  border-radius: 18px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary);
}

.nyx-tpage .t-empty-icon svg {
  font-size: 28px;
}

.nyx-tpage .t-empty-title {
  margin: 0 0 6px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 24px;
  font-weight: 800;
}

.nyx-tpage .t-empty-desc {
  margin: 0 0 18px;
  color: var(--nyx-muted);
  font-size: 13.5px;
}

.nyx-tpage .t-skeleton-card {
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
}

.nyx-tpage .t-skeleton-cover {
  height: 200px;
  border-radius: 0;
}

.nyx-tpage .t-skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 16px;
}

.nyx-tpage .t-skeleton-line {
  width: 72%;
  height: 13px;
}

.nyx-tpage .t-skeleton-line.is-short {
  width: 46%;
}

.nyx-tpage .t-skeleton-box {
  height: 48px;
  border-radius: 12px;
}

.nyx-tpage .t-skeleton-button {
  height: 44px;
  border-radius: 12px;
}

.nyx-tpage .t-skeleton-table {
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
}

.nyx-tpage .t-skeleton-row {
  display: grid;
  grid-template-columns: 60px 2fr 1fr 1fr;
  align-items: center;
  gap: 16px;
  padding: 15px 16px;
  border-bottom: 1px solid #f0f3f8;
}

.nyx-tpage .t-skeleton-row:last-child {
  border-bottom: 0;
}

.nyx-tpage .t-skeleton-thumb {
  height: 42px;
  border-radius: 10px;
}

@media (max-width: 1080px) {
  .nyx-tpage .t-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .nyx-tpage .t-panel {
    padding: 14px;
  }

  .nyx-tpage .t-filter-row {
    flex-wrap: wrap;
  }

  .nyx-tpage .t-search {
    flex: 1 1 100%;
  }

  .nyx-tpage .t-filter-actions {
    width: 100%;
  }

  .nyx-tpage .t-select-wrap {
    flex: 1;
  }

  .nyx-tpage .t-select {
    width: 100%;
    min-width: 0;
  }
}

@media (max-width: 700px) {
  .nyx-tpage .t-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .nyx-tpage .t-card-media,
  .nyx-tpage .t-skeleton-cover {
    height: 190px;
  }

  .nyx-tpage .t-card-title {
    font-size: 20px;
  }

  .nyx-tpage .t-categories {
    flex-direction: column;
    gap: 8px;
  }

  .nyx-tpage .t-categories-label {
    padding-top: 0;
  }

  .nyx-tpage .t-category-list {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-tpage .tournament-card,
  .nyx-tpage .t-chip,
  .nyx-tpage .t-table-action,
  .nyx-tpage .tournament-card-actions .tournament-enroll-button,
  .nyx-tpage .tournament-card-actions .tournament-enroll-button svg {
    transition: none;
  }

  .nyx-tpage .tournament-card-actions .tournament-enroll-button:hover,
  .nyx-tpage .tournament-card-actions .tournament-enroll-button:hover svg {
    transform: none;
  }
}
`;

function Tournaments() {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Statuses");
  const [category, setCategory] = useState("All Categories");
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadTournaments() {
      setLoading(true);
      setLoadError("");
      try {
        const result = await getTournaments({ page: 1, pageSize: PAGE_SIZE });
        if (cancelled) return;
        setTournaments(
          result.tournaments
            .filter(
              (tournament) =>
                (tournament.publicationStatus || "").toLowerCase() ===
                "published",
            )
            .map(mapTournament),
        );
      } catch (error) {
        if (!cancelled) {
          setTournaments([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load tournaments.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTournaments();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const categories = useMemo(
    () => [
      "All Categories",
      ...new Set(tournaments.flatMap((item) => item.disciplines)),
    ],
    [tournaments],
  );

  const filteredTournaments = useMemo(() => {
    return tournaments.filter((item) => {
      const query = search.toLowerCase().trim();
      const matchesSearch = [
        item.title,
        item.court,
        item.discipline,
        item.tier,
        item.searchText,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus = status === "All Statuses" || item.status === status;

      const matchesCategory =
        category === "All Categories" || item.disciplines.includes(category);

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [tournaments, search, status, category]);

  const handleViewDetails = (item) => {
    navigate(`/tournament-details/${item.id}`, { state: { tournament: item } });
  };

  const openCount = filteredTournaments.filter(
    (item) => item.status === "Registration Open",
  ).length;
  const disciplineCount = Math.max(categories.length - 1, 0);

  return (
    <>
      <style>{`${PUBLIC_PAGE_CSS}\n${TOURNAMENTS_CSS}`}</style>

      <main className="nyx-pg nyx-tpage nyx-tournaments-page">
        <div className="nyx-pg-container">
          <PageHero
            eyebrow="OFFICIAL CIRCUIT"
            tag="SEASON SCHEDULE"
            title={
              <>
                Upcoming <span className="nyx-pg-title-accent">Tournaments</span>
              </>
            }
            description="Discover sanctioned events, view live registration quotas, and secure seeded entries across Myanmar."
          >
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <EmojiEventsRounded />
              </span>
              <span>
                <strong>{loading ? "…" : filteredTournaments.length}</strong>
                <small>Events listed</small>
              </span>
            </div>
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <StadiumRounded />
              </span>
              <span>
                <strong>{loading ? "…" : openCount}</strong>
                <small>Open for entry</small>
              </span>
            </div>
          </PageHero>

          <section
            className="t-panel nyx-enter"
            style={{ "--nyx-enter-order": 1 }}
            aria-label="Tournament filters"
          >
            <div className="t-filter-row">
              <div className="t-search">
                <SearchRounded className="t-search-icon" />

                <input
                  className="t-search-input"
                  type="search"
                  placeholder="Search tournament name, city, or venue..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search tournaments"
                />
              </div>

              <div className="t-filter-actions">
                <div className="t-select-wrap">
                  <select
                    className="t-select"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    aria-label="Filter by registration status"
                  >
                    <option value="All Statuses">All Statuses</option>
                    <option value="Registration Open">Registration Open</option>
                    <option value="Registration Closing Soon">
                      Registration Closing Soon
                    </option>
                    <option value="Registration Closed">
                      Registration Closed
                    </option>
                  </select>

                  <KeyboardArrowDownRounded className="t-select-icon" />
                </div>

                <div
                  className="t-view-switch"
                  role="group"
                  aria-label="Tournament view"
                >
                  <button
                    type="button"
                    className={`t-view-btn tournament-view-button ${
                      view === "grid" ? "is-active" : ""
                    }`}
                    onClick={() => setView("grid")}
                    aria-label="Grid view"
                    aria-pressed={view === "grid"}
                    title="Grid view"
                  >
                    <GridViewRounded />
                  </button>

                  <button
                    type="button"
                    className={`t-view-btn tournament-view-button ${
                      view === "table" ? "is-active" : ""
                    }`}
                    onClick={() => setView("table")}
                    aria-label="Table view"
                    aria-pressed={view === "table"}
                    title="Table view"
                  >
                    <TableRowsRounded />
                  </button>
                </div>
              </div>
            </div>

            <div className="t-categories">
              <span className="t-categories-label">
                DISCIPLINE{disciplineCount > 0 ? ` · ${disciplineCount}` : ""}
              </span>

              <div className="t-category-list">
                {categories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`t-chip tournament-category-button ${
                      category === item ? "is-active" : ""
                    }`}
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <div
            className="t-results-bar nyx-enter"
            style={{ "--nyx-enter-order": 2 }}
          >
            <span className="t-results-count">
              {loading
                ? "Loading tournaments..."
                : loadError
                  ? "Tournaments are temporarily unavailable"
                  : `${filteredTournaments.length} tournaments found`}
            </span>
          </div>

          {loading ? (
            <section
              key="tournament-skeletons"
              className={
                view === "grid" ? "t-grid" : "t-skeleton-table"
              }
              aria-hidden="true"
            >
              {[1, 2, 3, 4, 5, 6].map((item) =>
                view === "grid" ? (
                  <div className="t-skeleton-card" key={item}>
                    <div className="nyx-pg-skeleton t-skeleton-cover" />

                    <div className="t-skeleton-body">
                      <div className="nyx-pg-skeleton t-skeleton-line" />
                      <div className="nyx-pg-skeleton t-skeleton-line is-short" />
                      <div className="nyx-pg-skeleton t-skeleton-box" />
                      <div className="nyx-pg-skeleton t-skeleton-button" />
                    </div>
                  </div>
                ) : (
                  <div className="t-skeleton-row" key={item}>
                    <div className="nyx-pg-skeleton t-skeleton-thumb" />
                    <div className="nyx-pg-skeleton t-skeleton-line" />
                    <div className="nyx-pg-skeleton t-skeleton-line is-short" />
                    <div className="nyx-pg-skeleton t-skeleton-line is-short" />
                  </div>
                ),
              )}
            </section>
          ) : loadError ? (
            <PublicErrorState
              title="Tournaments couldn't load"
              description={loadError}
              retryLabel="Reload tournaments"
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : filteredTournaments.length === 0 ? (
            <section
              key="tournament-empty"
              className="t-empty nyx-view-enter"
            >
              <div className="t-empty-icon">
                <SearchRounded />
              </div>

              <h2 className="t-empty-title">No tournaments found</h2>

              <p className="t-empty-desc">
                Try changing your search or filter options.
              </p>

              <button
                type="button"
                className="nyx-pg-btn nyx-pg-btn-red"
                onClick={() => {
                  setSearch("");
                  setStatus("All Statuses");
                  setCategory("All Categories");
                }}
              >
                Reset Filters
              </button>
            </section>
          ) : view === "grid" ? (
            <section
              key="tournament-grid"
              className="t-grid nyx-view-enter"
            >
              {filteredTournaments.map((item, index) => {
                const tone = getStatusTone(item.status);
                return (
                  <article
                    className="tournament-card t-card nyx-stagger-item"
                    key={item.id}
                    style={{ "--nyx-index": Math.min(index, 8) }}
                  >
                    <div className="tournament-card-image-wrapper t-card-media">
                      <img
                        className="tournament-card-image t-card-img"
                        src={item.image || DEFAULT_TOURNAMENT_IMAGE}
                        alt={item.title}
                        loading="lazy"
                      />

                      <div className="t-card-shade" aria-hidden="true" />

                      <span className={`t-status is-${tone}`}>
                        <span className="tournament-status-dot" />
                        {item.status}
                      </span>

                      <span className="t-discipline-badge" title={item.discipline}>
                        {item.discipline}
                      </span>

                      <h2 className="t-card-title">{item.title}</h2>
                    </div>

                    <div className="t-card-body">
                      <div className="t-card-meta">
                        <div className="t-meta-item">
                          <CalendarMonthRounded />
                          <span>{item.date}</span>
                        </div>

                        <div className="t-meta-item">
                          <LocationOnRounded />
                          <span>{item.court || "Venue to be announced"}</span>
                        </div>
                      </div>

                      <div className="t-info-grid">
                        <div className="t-info-box">
                          <span className="t-info-label">POINTS POOL</span>
                          <div className="t-info-value">
                            <EmojiEventsRounded />
                            <span>{item.points}</span>
                          </div>
                        </div>

                        <div className="t-info-box">
                          <span className="t-info-label">ENTRY FEE</span>
                          <div className="t-info-value">
                            <PaymentsRounded />
                            <span>{item.entryFee}</span>
                          </div>
                        </div>
                      </div>

                      <div className="tournament-card-actions t-card-actions">
                        <button
                          type="button"
                          className="tournament-enroll-button"
                          onClick={() => handleViewDetails(item)}
                        >
                          View Details
                          <ArrowForwardRounded />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <section
              key="tournament-table"
              className="t-table-wrap nyx-view-enter"
            >
              <table className="t-table">
                <thead>
                  <tr>
                    <th className="t-th">Tournament</th>
                    <th className="t-th">Discipline</th>
                    <th className="t-th">Date</th>
                    <th className="t-th">Court</th>
                    <th className="t-th">Points</th>
                    <th className="t-th">Entry Fee</th>
                    <th className="t-th">Status</th>
                    <th className="t-th">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTournaments.map((item, index) => {
                    const tone = getStatusTone(item.status);
                    return (
                      <tr
                        className="tournament-table-row nyx-stagger-item"
                        key={item.id}
                        style={{ "--nyx-index": Math.min(index, 8) }}
                      >
                        <td className="t-td">
                          <div className="t-table-name">
                            <img
                              className="t-table-image"
                              src={item.image || DEFAULT_TOURNAMENT_IMAGE}
                              alt=""
                              loading="lazy"
                            />
                            <span className="t-table-title">{item.title}</span>
                          </div>
                        </td>

                        <td className="t-td">{item.discipline}</td>

                        <td className="t-td">{item.date}</td>

                        <td className="t-td">{item.court || "TBA"}</td>

                        <td className="t-td">{item.points}</td>

                        <td className="t-td">{item.entryFee}</td>

                        <td className="t-td">
                          <span className={`t-table-status is-${tone}`}>
                            {item.status}
                          </span>
                        </td>

                        <td className="t-td">
                          <div className="t-table-actions">
                            <button
                              type="button"
                              className="t-table-action"
                              onClick={() => handleViewDetails(item)}
                              aria-label="View details"
                              title="View details"
                            >
                              <VisibilityRounded />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </main>
    </>
  );
}

export default Tournaments;
