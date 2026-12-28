import { useEffect, useMemo, useState, useRef } from "react";
import {
  EmojiEventsRounded,
  SearchRounded,
  KeyboardArrowDownRounded,
  FileDownloadRounded,
  GroupsRounded,
  CalendarMonthRounded,
  WorkspacePremiumRounded,
  CheckCircleRounded,
} from "@mui/icons-material";
import {
  getCategoryLeaderboard,
  getOverallLeaderboard,
} from "../api/rankingApi";
import { getTournaments } from "../../tournaments/api/tournamentApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";
import { resolveApiAssetUrl } from "../../../core/api/apiClient";
import NyxLoading from "../../../core/components/NyxLoading";
import PublicErrorState from "../../../core/components/PublicErrorState";
import {
  PageHero,
  PUBLIC_PAGE_CSS,
} from "../../../core/components/PublicPageKit";

const LEADERBOARD_CSS = `
.nyx-lpage .l-controls-card {
  margin-bottom: 20px;
  padding: 16px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 44px -34px rgba(15, 23, 42, 0.35);
}

.nyx-lpage .l-controls-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
}

.nyx-lpage .l-search {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.nyx-lpage .l-search .search-icon {
  position: absolute;
  left: 14px;
  color: #8a95a8;
  font-size: 20px !important;
  pointer-events: none;
}

.nyx-lpage .search-input {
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

.nyx-lpage .search-input::placeholder {
  color: #98a3b5;
}

.nyx-lpage .search-input:focus {
  border-color: var(--nyx-primary);
  background: #ffffff;
}

.nyx-lpage .l-dropdown {
  position: relative;
}

.nyx-lpage .l-dropdown-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 250px;
  max-width: 100%;
  min-height: 48px;
  padding: 0 14px 0 16px;
  border: 1px solid #e1e7f0;
  border-radius: 12px;
  background: #f7f9fc;
  color: var(--nyx-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.nyx-lpage .l-dropdown-btn:hover:not(:disabled),
.nyx-lpage .l-dropdown-btn[aria-expanded="true"] {
  border-color: #f0b9c5;
  background: #ffffff;
}

.nyx-lpage .l-dropdown-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.nyx-lpage .l-dropdown-btn > span {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nyx-lpage .l-dropdown-icon {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 18px !important;
}

.nyx-lpage .l-dropdown-caret {
  flex-shrink: 0;
  color: #758196;
  transition: transform 0.2s ease;
}

.nyx-lpage .l-dropdown-caret.is-open {
  transform: rotate(180deg);
}

.nyx-lpage .tourney-menu-list {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 60;
  width: 280px;
  max-width: min(280px, calc(100vw - 48px));
  padding: 8px;
  border: 1px solid var(--nyx-border);
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 22px 50px -18px rgba(15, 23, 42, 0.35);
  transform-origin: top right;
}

.nyx-lpage .tourney-option-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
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

.nyx-lpage .tourney-option-item:hover,
.nyx-lpage .tourney-option-item.is-active {
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-lpage .l-menu-check {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 17px !important;
}

.nyx-lpage .l-tabs {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  overflow-x: auto;
  border-top: 1px dashed #e6ebf3;
  scrollbar-width: none;
}

.nyx-lpage .l-tabs::-webkit-scrollbar {
  display: none;
}

.nyx-lpage .cat-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  min-height: 48px;
  padding: 8px 16px;
  border: 1px solid #e4e9f1;
  border-radius: 14px;
  background: #ffffff;
  color: #4b586d;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.nyx-lpage .l-tab-icon {
  font-size: 19px !important;
  color: #8a95a8;
}

.nyx-lpage .l-tab-labels {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.nyx-lpage .l-tab-labels > span:first-child {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-lpage .l-tab-sub {
  color: #8792a5;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.25;
}

.nyx-lpage .cat-tab-btn:hover {
  border-color: #f0b9c5;
  color: var(--nyx-primary-dark);
}

.nyx-lpage .cat-tab-btn:hover .l-tab-icon {
  color: var(--nyx-primary);
}

.nyx-lpage .cat-tab-active {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 12px 24px -14px rgba(230, 57, 80, 0.85);
}

.nyx-lpage .cat-tab-active .l-tab-sub {
  color: rgba(255, 255, 255, 0.82);
}

.nyx-lpage .cat-tab-active .l-tab-icon {
  color: #ffffff;
}

.nyx-lpage .cat-tab-active:hover {
  border-color: transparent;
  color: #ffffff;
}

.nyx-lpage .l-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-bottom: 14px;
}

.nyx-lpage .l-section-title {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 19px;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.2px;
}

.nyx-lpage .l-section-title svg {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 21px !important;
}

.nyx-lpage .l-section-sub {
  color: var(--nyx-muted);
  font-size: 12px;
  font-weight: 600;
}

.nyx-lpage .l-podium-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: end;
  gap: 18px;
  margin-bottom: 28px;
}

.nyx-lpage .podium-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 24px 18px 20px;
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 22px;
  background: #ffffff;
  box-shadow: 0 22px 48px -36px rgba(15, 23, 42, 0.45);
  text-align: center;
}

.nyx-lpage .podium-card::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
  background: linear-gradient(90deg, #c7d0de, #eef2f8);
  content: "";
}

.nyx-lpage .podium-card-first {
  padding-top: 28px;
  border-color: #f0e2bf;
  background: linear-gradient(180deg, #fffdf5 0%, #ffffff 58%);
  box-shadow: 0 28px 56px -36px rgba(200, 146, 35, 0.55);
  transform: translateY(-8px);
}

.nyx-lpage .podium-card-first::before {
  background: linear-gradient(90deg, #f3d489, #d99a1f, #f3d489);
}

.nyx-lpage .podium-card-rank-2::before {
  background: linear-gradient(90deg, #cbd5e1, #94a3b8, #cbd5e1);
}

.nyx-lpage .podium-card-rank-3::before {
  background: linear-gradient(90deg, #e8c6a8, #c28557, #e8c6a8);
}

.nyx-lpage .l-medal {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.2;
}

.nyx-lpage .l-medal-gold {
  border: 1px solid #f3e0b5;
  background: #fff5dc;
  color: #8a6414;
}

.nyx-lpage .l-medal-silver {
  border: 1px solid #e2e8f0;
  background: #f3f5f9;
  color: #51607a;
}

.nyx-lpage .l-medal-bronze {
  border: 1px solid #f0dcc9;
  background: #fbf1e7;
  color: #8c5427;
}

.nyx-lpage .avatar-img {
  position: relative;
  display: grid;
  place-items: center;
  width: 66px;
  height: 66px;
  margin-bottom: 12px;
  overflow: hidden;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: linear-gradient(160deg, #eef2f9, #dfe6f1);
  box-shadow: 0 0 0 1px #e3e9f2, 0 12px 22px -14px rgba(15, 23, 42, 0.4);
  color: #33435c;
  font-family: "Outfit", sans-serif;
  font-size: 20px;
  font-weight: 800;
}

.nyx-lpage .avatar-img-first {
  width: 82px;
  height: 82px;
  border-color: #fff8e7;
  background: linear-gradient(160deg, #fff4d8, #f5dfa6);
  box-shadow: 0 0 0 2px #e4bf62, 0 16px 28px -14px rgba(200, 146, 35, 0.55);
  color: #7d5a12;
  font-size: 24px;
}

.nyx-lpage .l-podium-name {
  margin-bottom: 3px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.nyx-lpage .l-podium-org {
  margin-bottom: 12px;
  color: var(--nyx-muted);
  font-size: 12px;
  font-weight: 600;
}

.nyx-lpage .podium-stats-box {
  width: 100%;
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid #eef2f8;
  border-radius: 12px;
  background: #f6f8fc;
  color: #5d6a7f;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.nyx-lpage .podium-stats-box b {
  color: var(--nyx-ink);
  font-weight: 800;
}

.nyx-lpage .podium-card-first .podium-stats-box {
  border-color: #f4e8cd;
  background: #fffaf0;
}

.nyx-lpage .podium-pts {
  margin-top: auto;
  color: var(--nyx-primary);
  font-family: "Outfit", sans-serif;
  font-size: 26px;
  font-weight: 800;
  line-height: 1.1;
}

.nyx-lpage .podium-pts-label {
  margin-top: 4px;
  color: #8792a5;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.nyx-lpage .rankings-card-box {
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 22px;
  background: #ffffff;
  box-shadow: 0 24px 54px -40px rgba(15, 23, 42, 0.42);
}

.nyx-lpage .rankings-table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 22px;
  border-bottom: 1px solid var(--nyx-border);
  background: linear-gradient(180deg, #fafbfd, #f5f8fc);
}

.nyx-lpage .rankings-table-title {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.3;
}

.nyx-lpage .rankings-table-title svg {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 20px !important;
}

.nyx-lpage .export-csv-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid #dfe6ef;
  border-radius: 10px;
  background: #ffffff;
  color: #2b3850;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.nyx-lpage .export-csv-btn:hover:not(:disabled) {
  border-color: #f2c3ce;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-lpage .export-csv-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.nyx-lpage .rank-row-item {
  display: grid;
  grid-template-columns: 64px minmax(0, 1.8fr) minmax(0, 1fr) 100px;
  align-items: center;
  gap: 10px;
  padding: 14px 22px;
  border-bottom: 1px solid #f1f4f8;
  background: #ffffff;
}

.nyx-lpage .rank-row-overall {
  grid-template-columns: 64px minmax(0, 1fr) 100px;
}

.nyx-lpage .rank-row-item:last-child {
  border-bottom: 0;
}

.nyx-lpage .col-rank {
  display: flex;
  align-items: center;
}

.nyx-lpage .l-rank-pill {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f1f4f9;
  color: #475569;
  font-size: 12px;
  font-weight: 800;
}

.nyx-lpage .l-rank-pill.is-first {
  background: linear-gradient(160deg, #fff1c9, #f1d178);
  color: #7a560e;
}

.nyx-lpage .l-rank-pill.is-second {
  background: linear-gradient(160deg, #f1f5f9, #cfd8e3);
  color: #4a5870;
}

.nyx-lpage .l-rank-pill.is-third {
  background: linear-gradient(160deg, #fbeadf, #e6bd9c);
  color: #7c4a22;
}

.nyx-lpage .col-player {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.nyx-lpage .table-avatar-img {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  overflow: hidden;
  border: 2px solid #ffffff;
  border-radius: 50%;
  background: linear-gradient(160deg, #eef2f9, #e0e7f2);
  box-shadow: 0 0 0 1px #e6ebf3;
  color: #3a4a63;
  font-size: 12.5px;
  font-weight: 800;
}

.nyx-lpage .row-player-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.nyx-lpage .row-player-name {
  color: var(--nyx-ink);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.nyx-lpage .row-player-org {
  color: var(--nyx-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.nyx-lpage .col-record {
  color: #5b677c;
  font-size: 12.5px;
  font-weight: 600;
}

.nyx-lpage .col-pts {
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.15;
  text-align: right;
}

.nyx-lpage .col-pts-sub {
  margin-top: 2px;
  color: #8792a5;
  font-family: "DM Sans", sans-serif;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.8px;
}

.nyx-lpage .empty-ranking {
  padding: 42px 22px;
  color: var(--nyx-muted);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.6;
  text-align: center;
}

@media (max-width: 900px) {
  .nyx-lpage .l-controls-row {
    grid-template-columns: 1fr;
  }

  .nyx-lpage .l-dropdown-btn {
    width: 100%;
    min-width: 0;
  }

  .nyx-lpage .tourney-menu-list {
    right: auto;
    left: 0;
    width: 100%;
    max-width: none;
    transform-origin: top left;
  }

  .nyx-lpage .l-podium-grid {
    grid-template-columns: 1fr;
    align-items: stretch;
    gap: 14px;
  }

  .nyx-lpage .podium-card-first {
    transform: none;
  }

  .nyx-lpage .podium-card-rank-1 {
    order: 1;
  }

  .nyx-lpage .podium-card-rank-2 {
    order: 2;
  }

  .nyx-lpage .podium-card-rank-3 {
    order: 3;
  }

  .nyx-lpage .rank-row-item {
    grid-template-columns: 48px minmax(0, 1.5fr) 82px;
    gap: 8px;
    padding: 12px 14px;
  }

  .nyx-lpage .rank-row-overall {
    grid-template-columns: 48px minmax(0, 1fr) 82px;
  }

  .nyx-lpage .col-record {
    display: none;
  }

  .nyx-lpage .rankings-table-header {
    padding: 14px 16px;
  }

  .nyx-lpage .l-section-title {
    font-size: 17px;
  }
}

@media (max-width: 480px) {
  .nyx-lpage .l-controls-card {
    padding: 12px;
  }

  .nyx-lpage .rank-row-item {
    padding: 12px;
  }

  .nyx-lpage .table-avatar-img {
    width: 38px;
    height: 38px;
    flex-basis: 38px;
  }

  .nyx-lpage .col-pts {
    font-size: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-lpage .l-dropdown-caret,
  .nyx-lpage .export-csv-btn,
  .nyx-lpage .l-dropdown-btn {
    transition: none;
  }
}
`;

export default function WebLeaderboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [viewMode, setViewMode] = useState("category");
  const [leaderboardData, setLeaderboardData] = useState(null);
  const [showTourneyDropdown, setShowTourneyDropdown] = useState(false);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [categoryNotFinalized, setCategoryNotFinalized] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const dropdownRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTournaments() {
      setLoadingTournaments(true);
      setLoadError("");
      try {
        const result = await getTournaments({
          page: 1,
          pageSize: 100,
          authenticated: false,
        });
        const availableTournaments = result.tournaments.filter(
          (tournament) =>
            Array.isArray(tournament.categories) &&
            tournament.categories.some((category) => category.id != null),
        );
        if (cancelled) return;
        setTournaments(availableTournaments);
        const nextTournament = availableTournaments[0];
        const firstCategory = nextTournament?.categories?.find(
          (category) => category.id != null,
        );
        setSelectedTournamentId(String(nextTournament?.id ?? ""));
        setSelectedCategoryId(String(firstCategory?.id ?? ""));
        if (!nextTournament) {
          setLeaderboardData(null);
          setLoadingLeaderboard(false);
        }
      } catch (requestError) {
        if (!cancelled) {
          setLoadError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load tournaments.",
          );
          setTournaments([]);
          setSelectedTournamentId("");
          setSelectedCategoryId("");
          setLeaderboardData(null);
          setLoadingLeaderboard(false);
        }
      } finally {
        if (!cancelled) setLoadingTournaments(false);
      }
    }

    loadTournaments();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (viewMode === "category" && !selectedCategoryId) return undefined;

    let cancelled = false;
    async function loadLeaderboard() {
      setLoadingLeaderboard(true);
      setLoadError("");
      setCategoryNotFinalized(false);
      try {
        const data =
          viewMode === "overall"
            ? await getOverallLeaderboard({ authenticated: false })
            : await getCategoryLeaderboard(selectedCategoryId, {
                authenticated: false,
              });
        if (!cancelled) {
          setLeaderboardData(data);
          setCategoryNotFinalized(
            viewMode === "category" && data.available === false,
          );
        }
      } catch (requestError) {
        if (!cancelled) {
          setLoadError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load the leaderboard.",
          );
          setLeaderboardData(null);
        }
      } finally {
        if (!cancelled) setLoadingLeaderboard(false);
      }
    }

    loadLeaderboard();
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, viewMode, reloadKey]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowTourneyDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedTournament = tournaments.find(
    (tournament) => String(tournament.id) === String(selectedTournamentId),
  );
  const tournamentCategories = Array.isArray(selectedTournament?.categories)
    ? selectedTournament.categories.filter((category) => category.id != null)
    : [];
  const selectedCategory = tournamentCategories.find(
    (category) => String(category.id) === String(selectedCategoryId),
  );
  const entries = useMemo(
    () => {
      if (viewMode === "overall") {
        return leaderboardData?.scope === "overall"
          ? leaderboardData.entries
          : [];
      }
      return String(leaderboardData?.tournamentCategoryId) ===
        String(selectedCategoryId)
        ? leaderboardData.entries
        : [];
    },
    [leaderboardData, selectedCategoryId, viewMode],
  );

  const filteredPlayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...entries]
      .filter((entry) => {
        if (!query) return true;
        return (
          entry.player.name.toLowerCase().includes(query) ||
          String(entry.registrationId ?? "").includes(query) ||
          String(entry.label ?? "").toLowerCase().includes(query)
        );
      })
      .sort(
        (first, second) =>
          Number(first.position) - Number(second.position) ||
          Number(second.points) - Number(first.points),
      );
  }, [entries, searchQuery]);

  const topThree = filteredPlayers.slice(0, 3);
  const remainingPlayers = filteredPlayers;

  function handleSelectTournament(tournament) {
    const firstCategory = tournament.categories?.find(
      (category) => category.id != null,
    );
    setSelectedTournamentId(String(tournament.id));
    setSelectedCategoryId(String(firstCategory?.id ?? ""));
    setViewMode("category");
    setLeaderboardData(null);
    setSearchQuery("");
    setShowTourneyDropdown(false);
  }

  function handleExportCsv() {
    const rows = [
      viewMode === "overall"
        ? ["Position", "Player", "Awards", "Total Points"]
        : ["Position", "Registration ID", "Player", "Award", "Points"],
      ...filteredPlayers.map((entry) => [
        entry.position,
        ...(viewMode === "overall"
          ? [entry.player.name, entry.awardCount, entry.points]
          : [
              entry.registrationId,
              entry.player.name,
              entry.label,
              entry.points,
            ]),
      ]),
    ];
    const csv = rows
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\r\n");
    const downloadUrl = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download =
      viewMode === "overall"
        ? "leaderboard-overall.csv"
        : `leaderboard-category-${selectedCategoryId}.csv`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
  }

  const isLoading = loadingTournaments || loadingLeaderboard;

  return (
    <>
      <style>{`${PUBLIC_PAGE_CSS}\n${LEADERBOARD_CSS}`}</style>

      <main className="nyx-pg nyx-lpage nyx-leaderboard-page">
        <div className="nyx-pg-container">
          <PageHero
            eyebrow="NYX RANKINGS"
            tag="OFFICIAL STANDINGS"
            title={
              <>
                Player <span className="nyx-pg-title-accent">Leaderboard</span>
              </>
            }
            description="Follow verified ranking points, category standings, and season champions across every NYX circuit event."
          >
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <GroupsRounded />
              </span>
              <span>
                <strong>{isLoading ? "…" : entries.length}</strong>
                <small>Ranked players</small>
              </span>
            </div>
            <div className="nyx-pg-hero-stat">
              <span className="nyx-pg-hero-stat-icon">
                <CalendarMonthRounded />
              </span>
              <span>
                <strong>{loadingTournaments ? "…" : tournaments.length}</strong>
                <small>Tournaments ranked</small>
              </span>
            </div>
          </PageHero>

          {/* Top Controls: Search Bar & Tournament Dropdown Filter */}
          <section
            className="l-controls-card leaderboard-top-controls nyx-enter"
            style={{ "--nyx-enter-order": 1 }}
            aria-label="Leaderboard controls"
          >
            <div className="l-controls-row">
              <div className="l-search search-box-wrap">
                <SearchRounded className="search-icon" />
                <input
                  className="search-input"
                  type="text"
                  placeholder="Search player, registration ID, or award..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search leaderboard"
                />
              </div>

              {viewMode === "category" && (
                <div className="l-dropdown tourney-filter-wrap" ref={dropdownRef}>
                  <button
                    className="l-dropdown-btn tourney-dropdown-btn"
                    type="button"
                    disabled={loadingTournaments || tournaments.length === 0}
                    aria-expanded={showTourneyDropdown}
                    aria-haspopup="listbox"
                    onClick={() => setShowTourneyDropdown((v) => !v)}
                  >
                    <span>
                      <EmojiEventsRounded className="l-dropdown-icon" />
                      {selectedTournament?.title || "Select tournament"}
                    </span>
                    <KeyboardArrowDownRounded
                      className={`l-dropdown-caret ${
                        showTourneyDropdown ? "is-open" : ""
                      }`}
                    />
                  </button>

                  {showTourneyDropdown && (
                    <div
                      className="tourney-menu-list nyx-menu-enter"
                      role="listbox"
                      aria-label="Select tournament"
                    >
                      {tournaments.map((tournament) => {
                        const isSelected =
                          String(selectedTournament?.id) ===
                          String(tournament.id);
                        return (
                          <button
                            key={tournament.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`tourney-option-item ${
                              isSelected ? "is-active" : ""
                            }`}
                            onClick={() => handleSelectTournament(tournament)}
                          >
                            <span>
                              {tournament.title ||
                                `Tournament #${tournament.id}`}
                            </span>
                            {isSelected && (
                              <CheckCircleRounded className="l-menu-check" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Category Tabs */}
            <nav
              className="l-tabs category-tabs-row"
              aria-label="Leaderboard categories"
            >
              <button
                type="button"
                className={`cat-tab-btn l-tab ${
                  viewMode === "overall" ? "cat-tab-active" : ""
                }`}
                aria-pressed={viewMode === "overall"}
                onClick={() => {
                  setViewMode("overall");
                  setLeaderboardData(null);
                  setSearchQuery("");
                }}
              >
                <WorkspacePremiumRounded className="l-tab-icon" />
                <span className="l-tab-labels cat-tab-labels">
                  <span>Overall</span>
                  <span className="l-tab-sub cat-tab-age-group">
                    All categories
                  </span>
                </span>
              </button>

              {tournamentCategories.map((category) => {
                const isActive =
                  viewMode === "category" &&
                  String(selectedCategoryId) === String(category.id);
                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`cat-tab-btn l-tab ${
                      isActive ? "cat-tab-active" : ""
                    }`}
                    aria-pressed={isActive}
                    onClick={() => {
                      setViewMode("category");
                      setSelectedCategoryId(String(category.id));
                      setLeaderboardData(null);
                    }}
                  >
                    <span className="l-tab-labels cat-tab-labels">
                      <span>
                        {category.categoryName ||
                          category.name ||
                          category.categoryCode}
                      </span>
                      <span className="l-tab-sub cat-tab-age-group">
                        {getAgeGroupLabel(category)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </section>

          {loadError ? (
            <PublicErrorState
              className="nyx-leaderboard-error"
              title={
                viewMode === "overall" || selectedCategoryId
                  ? "Leaderboard couldn't load"
                  : "Tournaments couldn't load"
              }
              description={loadError}
              retryLabel="Try again"
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : (
            <>
              {/* Season Header */}
              <div className="l-section-head nyx-enter">
                <div className="l-section-title">
                  <EmojiEventsRounded />
                  {viewMode === "overall"
                    ? "Overall Player Rankings"
                    : `${selectedTournament?.title || "Tournament"} · ${
                        selectedCategory?.categoryName ||
                        selectedCategory?.name ||
                        "Leaderboard"
                      } · ${
                        selectedCategory ? getAgeGroupLabel(selectedCategory) : ""
                      }`}
                </div>
                <span className="l-section-sub">
                  {viewMode === "overall"
                    ? "Points accumulated from all finalized tournament categories"
                    : categoryNotFinalized
                      ? "Results are not finalized yet"
                      : leaderboardData?.finalizedAt
                        ? `Finalized ${new Date(
                            leaderboardData.finalizedAt,
                          ).toLocaleDateString()} · Draw v${
                            leaderboardData.drawVersion
                          }`
                        : "Finalized category standings"}
                </span>
              </div>

              {(loadingTournaments || loadingLeaderboard) && (
                <NyxLoading
                  label={
                    loadingTournaments && viewMode === "category"
                      ? "Loading tournaments…"
                      : viewMode === "overall"
                        ? "Loading overall leaderboard…"
                        : "Loading category leaderboard…"
                  }
                  size={140}
                />
              )}

              {!loadingTournaments &&
                !loadingLeaderboard &&
                viewMode === "category" &&
                tournaments.length === 0 && (
                  <div className="empty-ranking rankings-card-box">
                    No published tournament categories are available.
                  </div>
                )}

              {topThree.length > 0 && !loadingLeaderboard && (
                <div className="l-podium-grid podium-grid">
                  {[topThree[1], topThree[0], topThree[2]]
                    .filter(Boolean)
                    .map((entry, podiumIndex) => {
                      const rank = Number(entry.position);
                      const medal =
                        rank === 1 ? "👑" : rank === 2 ? "🥈" : "🥉";
                      const initials = entry.player.name
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <div
                          key={entry.registrationId ?? entry.player.id}
                          className={`podium-card l-podium-card nyx-stagger-item podium-card-rank-${rank} ${
                            rank === 1 ? "podium-card-first" : ""
                          }`}
                          style={{
                            "--nyx-index":
                              rank === 1
                                ? 1
                                : rank === 2
                                  ? 0
                                  : Math.max(podiumIndex, 2),
                          }}
                        >
                          <span
                            className={`rank-badge-pill l-medal ${
                              rank === 1
                                ? "badge-first l-medal-gold"
                                : rank === 2
                                  ? "badge-second l-medal-silver"
                                  : "badge-third l-medal-bronze"
                            }`}
                          >
                            {medal} #{rank}{" "}
                            {viewMode === "overall" ? "Overall" : entry.label}
                          </span>
                          <div
                            className={`avatar-img l-avatar ${
                              rank === 1 ? "avatar-img-first" : ""
                            }`}
                            role="img"
                            aria-label={entry.player.name}
                          >
                            {initials}
                            {entry.player.profileImageUrl && (
                              <img
                                src={resolveApiAssetUrl(
                                  entry.player.profileImageUrl,
                                )}
                                alt={`${entry.player.name} profile`}
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                                style={{
                                  position: "absolute",
                                  inset: 0,
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            )}
                          </div>
                          <div className="l-podium-name player-podium-name">
                            {entry.player.name}
                          </div>
                          {viewMode !== "overall" && (
                            <div className="l-podium-org player-podium-org">
                              Registration #{entry.registrationId}
                            </div>
                          )}
                          <div className="podium-stats-box l-podium-meta">
                            {viewMode === "overall" ? (
                              <>
                                Accumulated <b>all categories</b>
                              </>
                            ) : (
                              <>
                                Award: <b>{entry.label}</b>
                              </>
                            )}
                          </div>
                          <div className="podium-pts l-podium-pts">
                            {Number(entry.points).toLocaleString()}
                          </div>
                          <div className="podium-pts-label l-podium-pts-label">
                            RANKING PTS
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Rankings Table with Actual Ranks & Profile Avatars */}
              <div className="rankings-card-box l-board">
                <div className="rankings-table-header">
                  <div className="rankings-table-title">
                    <WorkspacePremiumRounded />
                    {viewMode === "overall"
                      ? "Overall Standings"
                      : `${
                          selectedCategory?.categoryName ||
                          selectedCategory?.name ||
                          "Category"
                        } · ${
                          selectedCategory
                            ? getAgeGroupLabel(selectedCategory)
                            : ""
                        } Standings`}
                  </div>
                  <button
                    className="export-csv-btn"
                    type="button"
                    disabled={remainingPlayers.length === 0}
                    onClick={handleExportCsv}
                  >
                    <FileDownloadRounded style={{ fontSize: 16 }} />
                    Export CSV
                  </button>
                </div>

                <div>
                  {remainingPlayers.length > 0 ? (
                    remainingPlayers.map((player, rowIndex) => {
                      const rank = Number(player.position);
                      const rankTone =
                        rank === 1
                          ? "is-first"
                          : rank === 2
                            ? "is-second"
                            : rank === 3
                              ? "is-third"
                              : "";
                      return (
                        <div
                          className={`rank-row-item l-row nyx-stagger-item ${
                            viewMode === "overall" ? "rank-row-overall" : ""
                          }`}
                          key={player.registrationId ?? player.player.id}
                          style={{ "--nyx-index": Math.min(rowIndex, 8) }}
                        >
                          <div className="col-rank">
                            <span className={`l-rank-pill ${rankTone}`}>
                              {player.position}
                            </span>
                          </div>

                          <div className="col-player">
                            <div
                              className="table-avatar-img"
                              role="img"
                              aria-label={player.player.name}
                            >
                              {player.player.name
                                .split(/\s+/)
                                .map((part) => part[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                              {player.player.profileImageUrl && (
                                <img
                                  src={resolveApiAssetUrl(
                                    player.player.profileImageUrl,
                                  )}
                                  alt={`${player.player.name} profile`}
                                  onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                  }}
                                  style={{
                                    position: "absolute",
                                    inset: 0,
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              )}
                            </div>
                            <div className="row-player-details">
                              <div className="row-player-name">
                                {player.player.name}
                              </div>
                              {viewMode !== "overall" && (
                                <div className="row-player-org">
                                  Registration #{player.registrationId}
                                </div>
                              )}
                            </div>
                          </div>

                          {viewMode !== "overall" && (
                            <div className="col-record">{player.label}</div>
                          )}

                          <div className="col-pts">
                            {Number(player.points).toLocaleString()}
                            <div className="col-pts-sub">PTS</div>
                          </div>
                        </div>
                      );
                    })
                  ) : loadingTournaments || loadingLeaderboard ? null : (
                    <div className="empty-ranking">
                      {viewMode === "overall"
                        ? entries.length === 0
                          ? "No ranking points have been awarded yet."
                          : "No players match your search."
                        : categoryNotFinalized
                          ? "This draw has been published, but results are not finalized yet. The leaderboard will be available once results are finalized."
                          : !selectedCategoryId
                            ? "Select a tournament category to see its leaderboard."
                            : entries.length === 0
                              ? "No finalized entries are available for this category yet."
                              : "No players match your search."}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
