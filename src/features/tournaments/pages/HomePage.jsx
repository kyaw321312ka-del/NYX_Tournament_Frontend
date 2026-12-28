import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowForwardRounded,
  BoltRounded,
  CalendarMonthRounded,
  CheckCircleRounded,
  EmojiEventsRounded,
  GroupsRounded,
  KeyboardArrowLeftRounded,
  KeyboardArrowRightRounded,
  LocationOnRounded,
  MilitaryTechRounded,
  PauseRounded,
  PlayArrowRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import { getTournaments } from "../api/tournamentApi";
import { getPublicPlayers } from "../../players/api/playerApi";
import NyxLoading from "../../../core/components/NyxLoading";
import PublicReveal from "../../../core/components/PublicReveal";
import PublicErrorState from "../../../core/components/PublicErrorState";
import usePrefersReducedMotion from "../../../core/hooks/usePrefersReducedMotion";
import { resolveApiAssetUrl } from "../../../core/api/apiClient";

const DEFAULT_TOURNAMENT_IMAGE =
  "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1400&q=85";
const SLIDESHOW_INTERVAL_MS = 5000;
const PLAYER_SLIDESHOW_INTERVAL_MS = 4500;

function ShuttleIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M26.5 36.5 11.5 10.5c5.6-3 13.5-4.3 20.5-4.3s14.9 1.3 20.5 4.3L37.5 36.5Z"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M18.3 17.2h27.4M15.3 24.8h33.4M22.2 32.4h19.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity=".42"
      />
      <path
        d="M26.5 36.5c0 8.2 3.4 14.3 5.5 17 2.1-2.7 5.5-8.8 5.5-17Z"
        fill="currentColor"
        fillOpacity=".11"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M29 42.5h6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity=".55"
      />
    </svg>
  );
}

function CourtLines({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="10"
        y="10"
        width="380"
        height="200"
        rx="4"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        d="M10 25h380M10 195h380M32 10v200M368 10v200M144 10v200M256 10v200M10 110h134M256 110h134"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M200 4v212"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeDasharray="7 9"
      />
    </svg>
  );
}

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

export default function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tournaments, setTournaments] = useState([]);
  const [tournamentLoadError, setTournamentLoadError] = useState("");
  const [activeTournament, setActiveTournament] = useState(0);
  const [slideshowPlaying, setSlideshowPlaying] = useState(true);
  const [carouselHovered, setCarouselHovered] = useState(false);
  const [tournamentReloadKey, setTournamentReloadKey] = useState(0);
  const [players, setPlayers] = useState([]);
  const [playersError, setPlayersError] = useState("");
  const [playerReloadKey, setPlayerReloadKey] = useState(0);
  const [activePlayer, setActivePlayer] = useState(0);
  const [playerSlideshowPlaying, setPlayerSlideshowPlaying] = useState(true);
  const [playerCarouselHovered, setPlayerCarouselHovered] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    let cancelled = false;

    async function loadPlayers() {
      setPlayersError("");
      try {
        const result = await getPublicPlayers();
        if (cancelled) return;
        setPlayers(result);
        setActivePlayer(0);
      } catch (error) {
        if (!cancelled) {
          setPlayers([]);
          setActivePlayer(0);
          setPlayersError(
            error instanceof Error
              ? error.message
              : "Unable to load player profiles.",
          );
        }
      }
    }

    loadPlayers();
    return () => {
      cancelled = true;
    };
  }, [playerReloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadTournaments() {
      setLoading(true);
      setTournamentLoadError("");
      try {
        const result = await getTournaments({ page: 1, pageSize: 20 });
        if (cancelled) return;
        const publishedTournaments = result.tournaments
          .filter(
            (item) =>
              (item.publicationStatus || "").toLowerCase() === "published",
          )
          .map((item) => {
            const startDate = formatTournamentDate(item.startDate);
            const endDate = formatTournamentDate(item.endDate);
            const venues = (item.venues || [])
              .map((venue) =>
                [venue.venueName, venue.address].filter(Boolean).join(", "),
              )
              .filter(Boolean);
            const rankingPoints = Number(item.rankingPointsPool);

            return {
              id: item.id,
              title: item.title || "Untitled Tournament",
              date:
                startDate === endDate
                  ? startDate
                  : `${startDate} – ${endDate}`,
              location: venues.join(" · ") || "Location to be announced",
              prize:
                Number.isFinite(rankingPoints) && rankingPoints > 0
                  ? `${rankingPoints.toLocaleString()} PTS`
                  : "Points TBA",
              description: item.description || "Tournament details coming soon.",
              image: item.bannerUrl
                ? resolveApiAssetUrl(item.bannerUrl)
                : DEFAULT_TOURNAMENT_IMAGE,
            };
          });
        setTournaments(publishedTournaments);
        setActiveTournament(0);
      } catch (error) {
        if (!cancelled) {
          setTournaments([]);
          setActiveTournament(0);
          setTournamentLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load published tournaments.",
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
  }, [tournamentReloadKey]);

  // Advance the featured tournament carousel unless it is paused or hovered.
  useEffect(() => {
    if (
      tournaments.length < 2 ||
      !slideshowPlaying ||
      carouselHovered ||
      prefersReducedMotion
    ) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setActiveTournament((current) => (current + 1) % tournaments.length);
    }, SLIDESHOW_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [
    activeTournament,
    carouselHovered,
    prefersReducedMotion,
    slideshowPlaying,
    tournaments.length,
  ]);

  useEffect(() => {
    if (
      players.length < 2 ||
      !playerSlideshowPlaying ||
      playerCarouselHovered ||
      prefersReducedMotion
    ) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setActivePlayer((current) => (current + 1) % players.length);
    }, PLAYER_SLIDESHOW_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [
    activePlayer,
    playerCarouselHovered,
    playerSlideshowPlaying,
    players.length,
    prefersReducedMotion,
  ]);

  const tournament = tournaments[activeTournament];
  const player = players[activePlayer];
  const slideshowPaused =
    !slideshowPlaying || carouselHovered || prefersReducedMotion;

  const scrollToTournament = () => {
    document.getElementById("nyx-tournament")?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const changeTournament = (direction) => {
    if (tournaments.length < 2) return;
    setActiveTournament((current) => {
      return (current + direction + tournaments.length) % tournaments.length;
    });
  };
  const changePlayer = (direction) => {
    if (players.length < 2) return;
    setActivePlayer(
      (current) => (current + direction + players.length) % players.length,
    );
  };

  const playerInitials = player
    ? player.name
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  if (loading) {
    return (
      <div className="nyx-page">
        <div className="nyx-container">
          <NyxLoading label="Loading tournaments..." fullPage />
        </div>
      </div>
    );
  }

  return (
    <div className="nyx-page">
      <style>{inlineStyles}</style>
      <div className="nyx-container">
        {/* Hero Section */}
        <section className="nyx-hero nyx-hero-primary">
          <div className="nyx-hero-bg" aria-hidden="true">
            <span className="nyx-hero-glow nyx-hero-glow-a" />
            <span className="nyx-hero-glow nyx-hero-glow-b" />
            <div className="nyx-hero-grid" />
            <CourtLines className="nyx-hero-court" />
          </div>

          <div className="nyx-hero-content">
            <div
              className="nyx-eyebrow nyx-hero-enter"
              style={{ "--nyx-order": 0 }}
            >
              <span className="nyx-live-dot" />
              REGISTRATION OPEN FOR SEASON 2026
            </div>

            <h1
              className="nyx-hero-title nyx-hero-enter"
              style={{ "--nyx-order": 1 }}
            >
              Elevate Your Badminton Game with{" "}
              <span className="nyx-brand-name">nyx</span>
            </h1>

            <p
              className="nyx-hero-description nyx-hero-enter"
              style={{ "--nyx-order": 2 }}
            >
              Enroll in premier tournaments, track live match brackets in
              real-time, and climb the verified player leaderboard.
            </p>

            <div
              className="nyx-hero-actions nyx-hero-enter"
              style={{ "--nyx-order": 3 }}
            >
              <button
                className="nyx-button nyx-button-red"
                onClick={scrollToTournament}
              >
                Explore Tournaments <ArrowForwardRounded />
              </button>

              <button
                className="nyx-button nyx-button-ghost-light"
                onClick={() => navigate("/login")}
              >
                Register Player
              </button>
            </div>

            <ul
              className="nyx-hero-perks nyx-hero-enter"
              style={{ "--nyx-order": 4 }}
            >
              <li>
                <CheckCircleRounded /> Real-time brackets
              </li>
              <li>
                <CheckCircleRounded /> Verified rankings
              </li>
              <li>
                <CheckCircleRounded /> Official points
              </li>
            </ul>
          </div>

          <div
            className="nyx-hero-visual nyx-hero-enter"
            style={{ "--nyx-order": 2 }}
            aria-hidden="true"
          >
            <div className="nyx-hero-orbit nyx-hero-orbit-wide">
              <span className="nyx-hero-orbit-dot" />
            </div>
            <div className="nyx-hero-orbit nyx-hero-orbit-tight">
              <span className="nyx-hero-orbit-dot" />
            </div>

            <div className="nyx-hero-emblem">
              <span className="nyx-hero-emblem-glow" />
              <div className="nyx-hero-shuttle">
                <ShuttleIcon />
              </div>
            </div>

            {players.length > 0 && (
              <div className="nyx-hero-stat nyx-hero-stat-players">
                <span className="nyx-hero-stat-icon">
                  <GroupsRounded />
                </span>
                <span>
                  <strong>{players.length}</strong>
                  <small>Registered players</small>
                </span>
              </div>
            )}

            {tournaments.length > 0 && (
              <div className="nyx-hero-stat nyx-hero-stat-events">
                <span className="nyx-hero-stat-icon nyx-hero-stat-icon-gold">
                  <EmojiEventsRounded />
                </span>
                <span>
                  <strong>{tournaments.length}</strong>
                  <small>Published events</small>
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Featured Tournament */}
        {tournament ? (
          <section
            className="nyx-featured"
            id="nyx-tournament"
            aria-roledescription="carousel"
            aria-label="Featured tournaments"
            onMouseEnter={() => setCarouselHovered(true)}
            onMouseLeave={() => setCarouselHovered(false)}
          >
            <div className="nyx-featured-media">
              <img
                key={`image-${tournament.id}`}
                className="nyx-featured-image nyx-kenburns"
                src={tournament.image}
                alt={tournament.title}
              />

              <div className="nyx-featured-shade" aria-hidden="true" />

              <span
                className="nyx-featured-date"
                key={`date-${tournament.id}`}
              >
                <CalendarMonthRounded /> {tournament.date}
              </span>

              {tournaments.length > 1 && (
                <>
                  <button
                    type="button"
                    className="nyx-featured-arrow nyx-featured-arrow-left"
                    onClick={() => changeTournament(-1)}
                    aria-label="Previous tournament"
                  >
                    <KeyboardArrowLeftRounded />
                  </button>

                  <button
                    type="button"
                    className="nyx-featured-arrow nyx-featured-arrow-right"
                    onClick={() => changeTournament(1)}
                    aria-label="Next tournament"
                  >
                    <KeyboardArrowRightRounded />
                  </button>
                </>
              )}
            </div>

            <div className="nyx-featured-panel">
              <div className="nyx-featured-top">
                <span className="nyx-label">
                  <span className="nyx-live-dot" />
                  FEATURED EVENT
                </span>

                <span className="nyx-points">
                  <EmojiEventsRounded /> {tournament.prize}
                </span>
              </div>

              <div
                className="nyx-featured-copy nyx-slide-copy"
                key={`copy-${tournament.id}`}
              >
                <h2>{tournament.title}</h2>

                <p className="nyx-featured-description">
                  {tournament.description}
                </p>

                <div className="nyx-featured-meta">
                  <div className="nyx-meta-item">
                    <span className="nyx-meta-icon">
                      <LocationOnRounded />
                    </span>
                    <span>
                      <small>Venue</small>
                      <strong>{tournament.location}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="nyx-featured-footer">
                <div className="nyx-featured-actions">
                  <button
                    className="nyx-button nyx-button-red"
                    onClick={() =>
                      navigate(`/tournament-details/${tournament.id}`)
                    }
                  >
                    <VisibilityRounded /> View Details
                  </button>
                  <button
                    className="nyx-button nyx-button-ghost-dark"
                    onClick={() => navigate("/tournaments")}
                  >
                    All Tournaments <ArrowForwardRounded />
                  </button>
                </div>

                {tournaments.length > 1 && (
                  <div className="nyx-featured-controls">
                    {!prefersReducedMotion && (
                      <button
                        type="button"
                        className="nyx-icon-btn"
                        onClick={() =>
                          setSlideshowPlaying((isPlaying) => !isPlaying)
                        }
                        aria-label={
                          slideshowPlaying
                            ? "Pause featured tournament slideshow"
                            : "Play featured tournament slideshow"
                        }
                        title={
                          slideshowPlaying
                            ? "Pause slideshow"
                            : "Play slideshow"
                        }
                      >
                        {slideshowPlaying ? (
                          <PauseRounded />
                        ) : (
                          <PlayArrowRounded />
                        )}
                      </button>
                    )}

                    <div
                      className="nyx-dots"
                      role="group"
                      aria-label="Choose a featured tournament"
                    >
                      {tournaments.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`nyx-dot ${
                            index === activeTournament ? "is-active" : ""
                          }`}
                          onClick={() => setActiveTournament(index)}
                          aria-label={`Show featured tournament ${index + 1}: ${item.title}`}
                          aria-current={
                            index === activeTournament ? "true" : undefined
                          }
                        />
                      ))}
                    </div>

                    <span className="nyx-featured-index" aria-live="polite">
                      <strong>
                        {String(activeTournament + 1).padStart(2, "0")}
                      </strong>{" "}
                      / {String(tournaments.length).padStart(2, "0")}
                    </span>
                  </div>
                )}
              </div>

              {tournaments.length > 1 && !prefersReducedMotion && (
                <div className="nyx-progress" aria-hidden="true">
                  <span
                    key={`${tournament.id}-${
                      slideshowPaused ? "paused" : "playing"
                    }`}
                    className={`nyx-progress-fill ${
                      slideshowPaused ? "is-paused" : ""
                    }`}
                  />
                </div>
              )}
            </div>
          </section>
        ) : tournamentLoadError ? (
          <PublicErrorState
            id="nyx-tournament"
            className="nyx-home-error"
            title="Featured tournaments couldn't load"
            description={tournamentLoadError}
            retryLabel="Reload tournaments"
            onRetry={() => setTournamentReloadKey((key) => key + 1)}
          />
        ) : (
          <section className="nyx-featured-empty" id="nyx-tournament">
            <span className="nyx-label">FEATURED EVENT</span>
            <h2>No events published yet</h2>
            <p role="status" className="nyx-featured-description">
              There are no published tournaments to feature yet.
            </p>
            <button
              className="nyx-button nyx-button-red"
              onClick={() => navigate("/tournaments")}
            >
              Browse Tournaments <ArrowForwardRounded />
            </button>
          </section>
        )}

        {/* Players Community */}
        <section
          className="nyx-community"
          aria-roledescription="carousel"
          aria-label="Featured player profiles"
          onMouseEnter={() => setPlayerCarouselHovered(true)}
          onMouseLeave={() => setPlayerCarouselHovered(false)}
        >
          <div className="nyx-community-intro">
            <span className="nyx-label">MEET THE NYX PLAYERS</span>
            <h2 className="nyx-section-title">
              Players <span className="nyx-brand-name">Community</span>
            </h2>
            <p className="nyx-section-copy">
              Get to know the players competing across NYX.
            </p>

            {player && (
              <div className="nyx-community-nav">
                {players.length > 1 && (
                  <>
                    {!prefersReducedMotion && (
                      <button
                        type="button"
                        className="nyx-round-btn"
                        onClick={() =>
                          setPlayerSlideshowPlaying((isPlaying) => !isPlaying)
                        }
                        aria-label={
                          playerSlideshowPlaying
                            ? "Pause player slideshow"
                            : "Play player slideshow"
                        }
                        title={
                          playerSlideshowPlaying
                            ? "Pause slideshow"
                            : "Play slideshow"
                        }
                      >
                        {playerSlideshowPlaying ? (
                          <PauseRounded />
                        ) : (
                          <PlayArrowRounded />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      className="nyx-round-btn"
                      onClick={() => changePlayer(-1)}
                      aria-label="Previous player"
                    >
                      <KeyboardArrowLeftRounded />
                    </button>
                    <button
                      type="button"
                      className="nyx-round-btn"
                      onClick={() => changePlayer(1)}
                      aria-label="Next player"
                    >
                      <KeyboardArrowRightRounded />
                    </button>
                  </>
                )}
                <span className="nyx-player-count" aria-live="polite">
                  <strong>{String(activePlayer + 1).padStart(2, "0")}</strong> /{" "}
                  {String(players.length).padStart(2, "0")}
                </span>
              </div>
            )}
          </div>

          <div className="nyx-community-stage">
            {player ? (
              <article className="nyx-player-spotlight" key={player.id}>
                <div
                  className="nyx-player-photo"
                  role="img"
                  aria-label={`${player.name} profile`}
                >
                  <span className="nyx-player-initials">{playerInitials}</span>
                  {player.profileImageUrl && (
                    <img
                      src={resolveApiAssetUrl(player.profileImageUrl)}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                  <span className="nyx-player-photo-badge">NYX PLAYER</span>
                </div>

                <div className="nyx-player-details">
                  <span className="nyx-player-watermark" aria-hidden="true">
                    {String(activePlayer + 1).padStart(2, "0")}
                  </span>
                  <span className="nyx-player-eyebrow">SPOTLIGHT PROFILE</span>
                  <h3>{player.name}</h3>
                  <dl className="nyx-player-facts">
                    <div>
                      <dt>Age</dt>
                      <dd>
                        {player.age == null ? "Not provided" : player.age}
                      </dd>
                    </div>
                    <div>
                      <dt>Club</dt>
                      <dd>{player.clubName || "Club not listed"}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ) : playersError ? (
              <div className="nyx-community-status" role="alert">
                <span>{playersError}</span>
                <button
                  type="button"
                  onClick={() => setPlayerReloadKey((key) => key + 1)}
                >
                  Try again
                </button>
              </div>
            ) : (
              <p className="nyx-community-status" role="status">
                No player profiles are available yet.
              </p>
            )}
          </div>
        </section>

        {/* Match Day & Rankings */}
        <div className="nyx-pulse-grid">
          <PublicReveal
            as="section"
            className="nyx-pulse-card nyx-pulse-card-dark"
            id="nyx-matches"
          >
            <div className="nyx-pulse-bg" aria-hidden="true">
              <span className="nyx-pulse-glow nyx-pulse-glow-red" />
              <CourtLines className="nyx-pulse-court" />
            </div>

            <div className="nyx-pulse-content">
              <div className="nyx-pulse-head">
                <span className="nyx-icon-badge nyx-icon-badge-red">
                  <BoltRounded />
                </span>
                <span className="nyx-eyebrow">MATCH DAY AT NYX</span>
              </div>

              <h2>
                Catch the Match Day Action at{" "}
                <span className="nyx-brand-name">nyx</span>
              </h2>

              <p>
                Explore tournaments, follow match updates, and stay close to
                every game.
              </p>

              <div className="nyx-pulse-actions">
                <button
                  className="nyx-button nyx-button-red"
                  onClick={() => navigate("/matches")}
                >
                  View All Matches <ArrowForwardRounded />
                </button>
                <button
                  className="nyx-button nyx-button-ghost-light"
                  onClick={scrollToTournament}
                >
                  Explore Tournaments
                </button>
              </div>
            </div>
          </PublicReveal>

          <PublicReveal
            as="section"
            className="nyx-pulse-card nyx-pulse-card-gold"
            delay={80}
          >
            <div className="nyx-pulse-bg" aria-hidden="true">
              <span className="nyx-pulse-glow nyx-pulse-glow-gold" />
              <CourtLines className="nyx-pulse-court nyx-pulse-court-gold" />
            </div>

            <div className="nyx-pulse-content">
              <div className="nyx-pulse-head">
                <span className="nyx-icon-badge nyx-icon-badge-gold">
                  <MilitaryTechRounded />
                </span>
                <span className="nyx-eyebrow">OFFICIAL PLAYER RANKINGS</span>
              </div>

              <h2>
                Top Players <span className="nyx-brand-name">Leaderboard</span>
              </h2>

              <p>
                Official player rankings based on NYX points. Follow the
                athletes leading the competition.
              </p>

              <div className="nyx-pulse-actions">
                <button
                  className="nyx-button nyx-button-dark"
                  onClick={() => navigate("/leaderboard")}
                >
                  Full Rankings <ArrowForwardRounded />
                </button>
                <button
                  className="nyx-button nyx-button-light"
                  onClick={() => navigate("/matches")}
                >
                  View All Matches
                </button>
              </div>
            </div>
          </PublicReveal>
        </div>
      </div>
    </div>
  );
}

const inlineStyles = `
@import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap");

.nyx-page {
  --nyx-primary: #e63950;
  --nyx-primary-bright: #ff4d6d;
  --nyx-primary-dark: #c11f3b;
  --nyx-primary-soft: #fff0f3;
  --nyx-navy: #0b132b;
  --nyx-navy-700: #14213d;
  --nyx-ink: #172131;
  --nyx-text: #1a2434;
  --nyx-muted: #647084;
  --nyx-border: #e8ecf2;
  --nyx-surface: #ffffff;
  --nyx-bg: #f3f5f9;
  --nyx-gold: #d99a1f;
  --nyx-gold-soft: #fff7e8;
  --nyx-shadow: 0 26px 60px -32px rgba(15, 23, 42, 0.32);
  --nyx-radius: 24px;
  min-height: 100vh;
  padding: 14px 10px 48px;
  overflow-x: hidden;
  background:
    radial-gradient(1100px 460px at 88% -6%, rgba(230, 57, 80, 0.07), transparent 62%),
    linear-gradient(180deg, #f6f7fb 0%, #f1f3f8 100%);
  color: var(--nyx-text);
  font-family: "DM Sans", sans-serif;
  font-size: 14.5px;
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

.nyx-page *,
.nyx-page *::before,
.nyx-page *::after {
  box-sizing: border-box;
}

.nyx-page .nyx-container {
  width: 100%;
  max-width: 1260px;
  margin: 0 auto;
}

/* ---------- Shared bits ---------- */

.nyx-page .nyx-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 13px;
  margin-bottom: 18px;
  border: 1px solid #f6d9df;
  border-radius: 999px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1.2;
}

.nyx-page .nyx-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border: 1px solid #f6d9df;
  border-radius: 999px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1.2;
}

.nyx-page .nyx-live-dot {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--nyx-primary);
}

.nyx-page .nyx-live-dot::after {
  position: absolute;
  inset: -4px;
  border: 1px solid rgba(230, 57, 80, 0.45);
  border-radius: 50%;
  content: "";
  animation: nyxPulse 1.9s ease-out infinite;
}

.nyx-page .nyx-brand-name {
  color: var(--nyx-primary);
  font-weight: 800;
}

.nyx-page .nyx-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 22px;
  border: 1px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.005em;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  white-space: nowrap;
  transition:
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.24s ease,
    background 0.24s ease,
    border-color 0.24s ease,
    color 0.24s ease;
}

.nyx-page .nyx-button:hover {
  transform: translateY(-2px);
}

.nyx-page .nyx-button:active {
  transform: translateY(0) scale(0.985);
}

.nyx-page .nyx-button:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

.nyx-page .nyx-button svg {
  width: 18px;
  height: 18px;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.nyx-page .nyx-button:hover svg:last-child {
  transform: translateX(3px);
}

.nyx-page .nyx-button-red {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 16px 32px -14px rgba(230, 57, 80, 0.75);
}

.nyx-page .nyx-button-red:hover {
  background: linear-gradient(135deg, #ff5d7b 0%, #ee2f53 100%);
  box-shadow: 0 20px 38px -14px rgba(230, 57, 80, 0.85);
}

.nyx-page .nyx-button-dark {
  border-color: var(--nyx-navy-700);
  background: var(--nyx-navy-700);
  color: #ffffff;
  box-shadow: 0 14px 28px -16px rgba(20, 33, 61, 0.8);
}

.nyx-page .nyx-button-dark:hover {
  background: #1e3054;
  border-color: #1e3054;
}

.nyx-page .nyx-button-light {
  border-color: #dde4ee;
  background: #f3f5f9;
  color: #2b3850;
}

.nyx-page .nyx-button-light:hover {
  border-color: #cfd8e5;
  background: #e9edf5;
}

.nyx-page .nyx-button-ghost-light {
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.07);
  color: #ffffff;
  backdrop-filter: blur(6px);
}

.nyx-page .nyx-button-ghost-light:hover {
  border-color: rgba(255, 255, 255, 0.36);
  background: rgba(255, 255, 255, 0.14);
}

.nyx-page .nyx-button-ghost-dark {
  border-color: #dde4ee;
  background: transparent;
  color: #2b3850;
}

.nyx-page .nyx-button-ghost-dark:hover {
  border-color: #cfd8e5;
  background: #f4f6fa;
}

/* ---------- Hero ---------- */

.nyx-page .nyx-hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 500px;
  margin-bottom: 26px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: var(--nyx-radius);
  background: linear-gradient(118deg, #080f22 0%, #0f1c3a 46%, #1f1530 100%);
  box-shadow: 0 40px 80px -40px rgba(6, 12, 28, 0.85);
  color: #ffffff;
  isolation: isolate;
}

.nyx-page .nyx-hero-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.nyx-page .nyx-hero-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
}

.nyx-page .nyx-hero-glow-a {
  top: -140px;
  right: 4%;
  width: 460px;
  height: 460px;
  background: rgba(230, 57, 80, 0.42);
  animation: nyxGlowDrift 12s ease-in-out infinite alternate;
}

.nyx-page .nyx-hero-glow-b {
  bottom: -180px;
  left: 26%;
  width: 380px;
  height: 380px;
  background: rgba(64, 92, 255, 0.2);
  animation: nyxGlowDrift 15s ease-in-out -4s infinite alternate-reverse;
}

.nyx-page .nyx-hero-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 58px 58px;
  -webkit-mask-image: radial-gradient(circle at 72% 42%, #000 8%, transparent 70%);
  mask-image: radial-gradient(circle at 72% 42%, #000 8%, transparent 70%);
}

.nyx-page .nyx-hero-court {
  position: absolute;
  top: 50%;
  right: -60px;
  width: 620px;
  height: 342px;
  color: rgba(255, 255, 255, 0.11);
  transform: translateY(-50%) rotate(-9deg);
}

.nyx-page .nyx-hero-content {
  position: relative;
  z-index: 3;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-start;
  width: 60%;
  padding: 56px 24px 56px 56px;
}

.nyx-page .nyx-hero .nyx-eyebrow {
  border-color: rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.07);
  color: #ffc4cf;
  backdrop-filter: blur(8px);
}

.nyx-page .nyx-hero-title {
  max-width: 620px;
  margin: 0;
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: clamp(34px, 4.5vw, 58px);
  font-weight: 800;
  line-height: 1.07;
  letter-spacing: -1.8px;
}

.nyx-page .nyx-hero-title .nyx-brand-name {
  display: inline-block;
  color: #ff5c7a;
  text-shadow: 0 8px 34px rgba(255, 77, 109, 0.45);
  animation: nyxBrandGlow 4.5s ease-in-out infinite;
}

.nyx-page .nyx-hero-description {
  max-width: 500px;
  margin: 18px 0 0;
  color: rgba(226, 232, 240, 0.78);
  font-size: 15px;
  line-height: 1.75;
}

.nyx-page .nyx-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.nyx-page .nyx-hero-perks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin: 30px 0 0;
  padding: 0;
  list-style: none;
}

.nyx-page .nyx-hero-perks li {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: rgba(226, 232, 240, 0.78);
  font-size: 12.5px;
  font-weight: 600;
}

.nyx-page .nyx-hero-perks svg {
  width: 16px;
  height: 16px;
  color: #ff6b86;
}

.nyx-page .nyx-hero-visual {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  display: grid;
  width: 42%;
  place-items: center;
  pointer-events: none;
}

.nyx-page .nyx-hero-orbit {
  position: absolute;
  border-radius: 50%;
}

.nyx-page .nyx-hero-orbit-wide {
  width: 390px;
  height: 390px;
  border: 1px dashed rgba(255, 255, 255, 0.18);
  animation: nyxOrbitSpin 38s linear infinite;
}

.nyx-page .nyx-hero-orbit-tight {
  width: 272px;
  height: 272px;
  border: 1px solid rgba(255, 92, 122, 0.32);
  animation: nyxOrbitSpin 24s linear infinite reverse;
}

.nyx-page .nyx-hero-orbit-dot {
  position: absolute;
  top: -5px;
  left: 50%;
  width: 10px;
  height: 10px;
  margin-left: -5px;
  border-radius: 50%;
  background: #ff5c7a;
  box-shadow: 0 0 18px rgba(255, 92, 122, 0.9);
}

.nyx-page .nyx-hero-orbit-tight .nyx-hero-orbit-dot {
  top: -4px;
  width: 8px;
  height: 8px;
  margin-left: -4px;
  background: #ffc266;
  box-shadow: 0 0 16px rgba(255, 194, 102, 0.85);
}

.nyx-page .nyx-hero-emblem {
  position: relative;
  display: grid;
  width: 172px;
  height: 172px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 50%;
  background: radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.05) 56%, rgba(255, 255, 255, 0.02));
  box-shadow:
    inset 0 0 44px rgba(255, 255, 255, 0.07),
    0 34px 60px -22px rgba(0, 0, 0, 0.7),
    0 0 70px -14px rgba(230, 57, 80, 0.6);
  backdrop-filter: blur(8px);
  place-items: center;
}

.nyx-page .nyx-hero-emblem-glow {
  position: absolute;
  inset: -26px;
  border: 1px solid rgba(255, 92, 122, 0.28);
  border-radius: 50%;
  animation: nyxEmblemHalo 3.8s ease-out infinite;
}

.nyx-page .nyx-hero-shuttle {
  display: grid;
  width: 86px;
  height: 86px;
  color: #ffffff;
  filter: drop-shadow(0 10px 18px rgba(230, 57, 80, 0.45));
  animation: nyxFloat 5.6s ease-in-out infinite;
  place-items: center;
}

.nyx-page .nyx-hero-shuttle svg {
  width: 100%;
  height: 100%;
  transform: rotate(-32deg);
}

.nyx-page .nyx-hero-stat {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px 10px 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  background: rgba(8, 15, 34, 0.62);
  box-shadow: 0 22px 34px -18px rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(14px);
  animation: nyxFloat 6.8s ease-in-out infinite;
}

.nyx-page .nyx-hero-stat strong {
  display: block;
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: 19px;
  font-weight: 800;
  line-height: 1.05;
}

.nyx-page .nyx-hero-stat small {
  display: block;
  margin-top: 2px;
  color: rgba(226, 232, 240, 0.68);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.nyx-page .nyx-hero-stat-icon {
  display: grid;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: rgba(255, 77, 109, 0.2);
  color: #ff8ba1;
  place-items: center;
}

.nyx-page .nyx-hero-stat-icon svg {
  width: 20px;
  height: 20px;
}

.nyx-page .nyx-hero-stat-icon-gold {
  background: rgba(255, 194, 102, 0.16);
  color: #ffd08a;
}

.nyx-page .nyx-hero-stat-players {
  top: 15%;
  right: 7%;
}

.nyx-page .nyx-hero-stat-events {
  bottom: 14%;
  left: 2%;
  animation-delay: -2.6s;
}

/* ---------- Featured tournament ---------- */

.nyx-page .nyx-featured {
  --nyx-slide-ms: 5000ms;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  min-height: 440px;
  margin-bottom: 26px;
  overflow: hidden;
  border: 1px solid #eef1f6;
  border-radius: var(--nyx-radius);
  background: #ffffff;
  box-shadow: var(--nyx-shadow);
}

.nyx-page .nyx-featured-media {
  position: relative;
  min-height: 420px;
  overflow: hidden;
  background: #101d3a;
}

.nyx-page .nyx-featured-image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 42%;
}

.nyx-page .nyx-featured-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(8, 14, 30, 0.44) 0%, transparent 32%, rgba(8, 14, 30, 0.34) 100%);
  pointer-events: none;
}

.nyx-page .nyx-featured-date {
  position: absolute;
  top: 18px;
  left: 18px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: calc(100% - 36px);
  padding: 8px 14px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 999px;
  background: rgba(10, 17, 34, 0.55);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  backdrop-filter: blur(10px);
}

.nyx-page .nyx-featured-date svg {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: #ff9ab0;
}

.nyx-page .nyx-featured-arrow {
  position: absolute;
  top: 50%;
  z-index: 3;
  display: grid;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.36);
  border-radius: 50%;
  background: rgba(10, 17, 34, 0.46);
  color: #ffffff;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transform: translateY(-50%);
  transition:
    background 0.22s ease,
    border-color 0.22s ease,
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  place-items: center;
}

.nyx-page .nyx-featured-arrow:hover {
  border-color: var(--nyx-primary);
  background: var(--nyx-primary);
  transform: translateY(-50%) scale(1.07);
}

.nyx-page .nyx-featured-arrow:focus-visible {
  outline: 3px solid #ffd0d9;
  outline-offset: 2px;
}

.nyx-page .nyx-featured-arrow svg {
  width: 24px;
  height: 24px;
}

.nyx-page .nyx-featured-arrow-left {
  left: 16px;
}

.nyx-page .nyx-featured-arrow-right {
  right: 16px;
}

.nyx-page .nyx-featured-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  min-width: 0;
  padding: 30px 32px 26px;
  background: linear-gradient(160deg, #ffffff 0%, #fbfcfe 100%);
}

.nyx-page .nyx-featured-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.nyx-page .nyx-points {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid #f5e3bd;
  border-radius: 999px;
  background: var(--nyx-gold-soft);
  color: #8f6208;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.1;
  white-space: nowrap;
}

.nyx-page .nyx-points svg {
  width: 15px;
  height: 15px;
  transform-origin: 50% 55%;
  animation: nyxTrophyNudge 5s ease-in-out infinite;
}

.nyx-page .nyx-featured-copy h2 {
  margin: 0;
  color: var(--nyx-text);
  font-family: "Outfit", sans-serif;
  font-size: clamp(26px, 2.8vw, 38px);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -1px;
  overflow-wrap: anywhere;
}

.nyx-page .nyx-featured-description {
  display: -webkit-box;
  max-width: 560px;
  margin: 12px 0 0;
  overflow: hidden;
  color: var(--nyx-muted);
  font-size: 14px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.nyx-page .nyx-featured-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}

.nyx-page .nyx-meta-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid #eef1f6;
  border-radius: 14px;
  background: #f9fafc;
}

.nyx-page .nyx-meta-icon {
  display: grid;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  place-items: center;
}

.nyx-page .nyx-meta-icon svg {
  width: 19px;
  height: 19px;
}

.nyx-page .nyx-meta-item small {
  display: block;
  margin-bottom: 2px;
  color: #8b94a5;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.9px;
  line-height: 1.2;
  text-transform: uppercase;
}

.nyx-page .nyx-meta-item strong {
  display: block;
  color: var(--nyx-text);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.nyx-page .nyx-featured-footer {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nyx-page .nyx-featured-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.nyx-page .nyx-featured-actions .nyx-button {
  flex: 1 1 auto;
  min-height: 46px;
  padding: 0 16px;
  font-size: 13px;
}

.nyx-page .nyx-featured-actions .nyx-button-red {
  flex: 1.35 1 auto;
}

.nyx-page .nyx-featured-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nyx-page .nyx-icon-btn {
  display: grid;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid #e2e7ef;
  border-radius: 50%;
  background: #ffffff;
  color: #44506a;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
  place-items: center;
}

.nyx-page .nyx-icon-btn:hover {
  border-color: var(--nyx-primary);
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  transform: translateY(-1px);
}

.nyx-page .nyx-icon-btn:focus-visible {
  outline: 2px solid var(--nyx-primary);
  outline-offset: 2px;
}

.nyx-page .nyx-icon-btn svg {
  width: 18px;
  height: 18px;
}

.nyx-page .nyx-dots {
  display: flex;
  align-items: center;
  gap: 2px;
}

.nyx-page .nyx-dot {
  display: grid;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  place-items: center;
}

.nyx-page .nyx-dot::before {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #ccd4e0;
  content: "";
  transition:
    width 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.3s ease;
}

.nyx-page .nyx-dot:hover::before,
.nyx-page .nyx-dot:focus-visible::before {
  background: #93a0b6;
}

.nyx-page .nyx-dot.is-active::before {
  width: 21px;
  background: var(--nyx-primary);
}

.nyx-page .nyx-dot:focus-visible {
  outline: 2px solid var(--nyx-primary);
  outline-offset: 1px;
}

.nyx-page .nyx-featured-index {
  margin-left: auto;
  color: var(--nyx-muted);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.nyx-page .nyx-featured-index strong {
  color: var(--nyx-text);
  font-size: 14px;
}

.nyx-page .nyx-progress {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  overflow: hidden;
  background: #eef1f6;
}

.nyx-page .nyx-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #ff9ab0, var(--nyx-primary));
  transform-origin: left center;
  animation: nyxCarouselProgress var(--nyx-slide-ms, 5000ms) linear backwards;
}

.nyx-page .nyx-progress-fill.is-paused {
  animation-play-state: paused;
}

.nyx-page .nyx-featured-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 26px;
  padding: 40px;
  border: 1px solid #eef1f6;
  border-radius: var(--nyx-radius);
  background: #ffffff;
  box-shadow: var(--nyx-shadow);
}

.nyx-page .nyx-featured-empty h2 {
  margin: 14px 0 0;
  font-family: "Outfit", sans-serif;
  font-size: clamp(24px, 2.8vw, 34px);
  font-weight: 800;
  letter-spacing: -0.8px;
}

.nyx-page .nyx-featured-empty .nyx-featured-description {
  display: block;
  margin: 10px 0 20px;
  -webkit-line-clamp: unset;
  line-clamp: unset;
}

/* ---------- Players community ---------- */

.nyx-page .nyx-community {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.36fr);
  gap: 34px;
  align-items: stretch;
  margin-bottom: 26px;
  padding: 32px;
  overflow: hidden;
  border: 1px solid #eef1f6;
  border-radius: var(--nyx-radius);
  background:
    radial-gradient(420px 260px at 0% 100%, rgba(230, 57, 80, 0.07), transparent 70%),
    #ffffff;
  box-shadow: var(--nyx-shadow);
}

.nyx-page .nyx-community-intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
}

.nyx-page .nyx-section-title {
  margin: 16px 0 0;
  color: var(--nyx-text);
  font-family: "Outfit", sans-serif;
  font-size: clamp(27px, 3vw, 38px);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -1px;
}

.nyx-page .nyx-section-copy {
  max-width: 300px;
  margin: 12px 0 0;
  color: var(--nyx-muted);
  font-size: 14px;
  line-height: 1.7;
}

.nyx-page .nyx-community-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 26px;
}

.nyx-page .nyx-round-btn {
  display: grid;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid #e2e7ef;
  border-radius: 50%;
  background: #ffffff;
  color: #26334a;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  place-items: center;
}

.nyx-page .nyx-round-btn:hover {
  border-color: var(--nyx-navy);
  background: var(--nyx-navy);
  color: #ffffff;
  transform: translateY(-2px);
}

.nyx-page .nyx-round-btn:focus-visible {
  outline: 2px solid var(--nyx-primary);
  outline-offset: 2px;
}

.nyx-page .nyx-round-btn svg {
  width: 21px;
  height: 21px;
}

.nyx-page .nyx-player-count {
  margin-left: 6px;
  color: var(--nyx-muted);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.nyx-page .nyx-player-count strong {
  color: var(--nyx-text);
  font-size: 15px;
}

.nyx-page .nyx-community-stage {
  display: flex;
  min-width: 0;
}

.nyx-page .nyx-player-spotlight {
  position: relative;
  display: grid;
  flex: 1;
  grid-template-columns: 196px minmax(0, 1fr);
  gap: 26px;
  align-items: stretch;
  min-width: 0;
  padding: 18px;
  overflow: hidden;
  border: 1px solid #eef1f6;
  border-radius: 20px;
  background: linear-gradient(120deg, #fff5f7 0%, #ffffff 52%, #f6f8fc 100%);
  animation: nyxPlayerEnter 0.4s ease both;
}

.nyx-page .nyx-player-photo {
  position: relative;
  display: grid;
  min-height: 224px;
  overflow: hidden;
  border-radius: 16px;
  background: radial-gradient(circle at 24% 18%, #ff6b86 0%, #c9233b 44%, #14213d 100%);
  color: #ffffff;
  place-items: center;
}

.nyx-page .nyx-player-photo::after {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(115deg, rgba(255, 255, 255, 0.09) 0 1px, transparent 1px 18px);
  content: "";
  pointer-events: none;
}

.nyx-page .nyx-player-initials {
  font-family: "Outfit", sans-serif;
  font-size: clamp(46px, 5vw, 68px);
  font-weight: 800;
  letter-spacing: -2px;
  text-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
}

.nyx-page .nyx-player-photo img {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.nyx-page .nyx-player-photo-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 999px;
  background: rgba(11, 19, 43, 0.55);
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1;
  backdrop-filter: blur(8px);
}

.nyx-page .nyx-player-details {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 8px 8px 8px 0;
}

.nyx-page .nyx-player-watermark {
  position: absolute;
  top: 0;
  right: 2px;
  color: rgba(20, 33, 61, 0.055);
  font-family: "Outfit", sans-serif;
  font-size: clamp(58px, 6vw, 84px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -4px;
  user-select: none;
  pointer-events: none;
}

.nyx-page .nyx-player-eyebrow {
  color: var(--nyx-primary-dark);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 1.2px;
  line-height: 1.2;
}

.nyx-page .nyx-player-details h3 {
  margin: 10px 0 0;
  color: var(--nyx-text);
  font-family: "Outfit", sans-serif;
  font-size: clamp(24px, 2.6vw, 35px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.7px;
  overflow-wrap: anywhere;
}

.nyx-page .nyx-player-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 22px 0 0;
}

.nyx-page .nyx-player-facts > div {
  flex: 1 1 128px;
  min-width: 0;
  padding: 12px 16px;
  border: 1px solid #e9edf3;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 8px 18px -14px rgba(15, 23, 42, 0.3);
}

.nyx-page .nyx-player-facts dt {
  margin-bottom: 4px;
  color: #8b94a5;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.9px;
  line-height: 1.2;
  text-transform: uppercase;
}

.nyx-page .nyx-player-facts dd {
  margin: 0;
  color: var(--nyx-text);
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.nyx-page .nyx-community-status {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 260px;
  margin: 0;
  padding: 28px;
  border: 1px dashed #d8e0eb;
  border-radius: 20px;
  background: #fafbfd;
  color: var(--nyx-muted);
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
}

.nyx-page .nyx-community-status button {
  padding: 10px 18px;
  border: 1px solid var(--nyx-primary);
  border-radius: 10px;
  background: var(--nyx-primary);
  color: #ffffff;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  transition: background 0.2s ease, transform 0.2s ease;
}

.nyx-page .nyx-community-status button:hover {
  background: var(--nyx-primary-dark);
  transform: translateY(-1px);
}

.nyx-page .nyx-community-status button:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.3);
  outline-offset: 2px;
}

/* ---------- Match day & leaderboard ---------- */

.nyx-page .nyx-pulse-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.nyx-page .nyx-pulse-card {
  position: relative;
  display: flex;
  min-height: 372px;
  padding: 36px;
  overflow: hidden;
  border-radius: var(--nyx-radius);
  isolation: isolate;
}

.nyx-page .nyx-pulse-card-dark {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: linear-gradient(126deg, #080f22 0%, #12203f 55%, #25142a 100%);
  box-shadow: 0 36px 70px -38px rgba(6, 12, 28, 0.9);
  color: #ffffff;
}

.nyx-page .nyx-pulse-card-gold {
  border: 1px solid #f0e4cc;
  background: linear-gradient(142deg, #fffdf8 0%, #ffffff 46%, #fff6e6 100%);
  box-shadow: var(--nyx-shadow);
  color: var(--nyx-text);
}

.nyx-page .nyx-pulse-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.nyx-page .nyx-pulse-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(64px);
}

.nyx-page .nyx-pulse-glow-red {
  right: -90px;
  bottom: -120px;
  width: 320px;
  height: 320px;
  background: rgba(230, 57, 80, 0.34);
}

.nyx-page .nyx-pulse-glow-gold {
  top: -110px;
  right: -90px;
  width: 320px;
  height: 320px;
  background: rgba(217, 154, 31, 0.24);
}

.nyx-page .nyx-pulse-court {
  position: absolute;
  right: -74px;
  bottom: -64px;
  width: 390px;
  height: 215px;
  color: rgba(255, 255, 255, 0.11);
  transform: rotate(-11deg);
}

.nyx-page .nyx-pulse-court-gold {
  color: rgba(160, 112, 24, 0.13);
}

.nyx-page .nyx-pulse-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  max-width: 450px;
  min-width: 0;
}

.nyx-page .nyx-pulse-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.nyx-page .nyx-pulse-head .nyx-eyebrow {
  margin-bottom: 0;
}

.nyx-page .nyx-pulse-card-dark .nyx-eyebrow {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #ffbfcb;
  backdrop-filter: blur(6px);
}

.nyx-page .nyx-icon-badge {
  display: grid;
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  place-items: center;
}

.nyx-page .nyx-icon-badge svg {
  width: 24px;
  height: 24px;
}

.nyx-page .nyx-icon-badge-red {
  background: linear-gradient(135deg, #ff5d7b, #d92043);
  box-shadow: 0 12px 24px -10px rgba(230, 57, 80, 0.8);
  color: #ffffff;
}

.nyx-page .nyx-icon-badge-gold {
  background: linear-gradient(135deg, #ffdc85, #d99a1f);
  box-shadow: 0 12px 24px -10px rgba(217, 154, 31, 0.65);
  color: #5b3c00;
}

.nyx-page .nyx-pulse-card h2 {
  margin: 0;
  font-family: "Outfit", sans-serif;
  font-size: clamp(26px, 2.7vw, 36px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.9px;
}

.nyx-page .nyx-pulse-card-dark h2 {
  color: #ffffff;
}

.nyx-page .nyx-pulse-card-gold h2 {
  color: var(--nyx-text);
}

.nyx-page .nyx-pulse-card-dark .nyx-brand-name {
  color: #ff5c7a;
  text-shadow: 0 6px 24px rgba(255, 77, 109, 0.4);
}

.nyx-page .nyx-pulse-card p {
  max-width: 400px;
  margin: 14px 0 0;
  font-size: 14px;
  line-height: 1.72;
}

.nyx-page .nyx-pulse-card-dark p {
  color: rgba(226, 232, 240, 0.76);
}

.nyx-page .nyx-pulse-card-gold p {
  color: var(--nyx-muted);
}

.nyx-page .nyx-pulse-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 26px;
}

.nyx-page .nyx-pulse-card-dark .nyx-button:focus-visible {
  outline-color: rgba(255, 255, 255, 0.65);
}

/* ---------- Motion ---------- */

.nyx-page .nyx-hero-enter {
  animation: nyxHeroEnter 0.78s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: calc(var(--nyx-order, 0) * 105ms + 90ms);
}

.nyx-page .nyx-kenburns {
  animation: nyxKenBurns 0.9s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.nyx-page .nyx-slide-copy {
  animation: nyxSlideCopy 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.nyx-page .nyx-featured-date {
  animation: nyxSlideCopy 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes nyxPulse {
  0% {
    opacity: 0.85;
    transform: scale(0.65);
  }
  100% {
    opacity: 0;
    transform: scale(1.9);
  }
}

@keyframes nyxBrandGlow {
  0%,
  100% {
    text-shadow: 0 8px 34px rgba(255, 77, 109, 0.35);
  }
  50% {
    text-shadow: 0 10px 44px rgba(255, 77, 109, 0.65);
  }
}

@keyframes nyxHeroEnter {
  from {
    opacity: 0;
    transform: translate3d(0, 22px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes nyxGlowDrift {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(-22px, 24px, 0) scale(1.1);
  }
}

@keyframes nyxOrbitSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes nyxFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-12px);
  }
}

@keyframes nyxEmblemHalo {
  0% {
    opacity: 0.75;
    transform: scale(0.94);
  }
  100% {
    opacity: 0;
    transform: scale(1.34);
  }
}

@keyframes nyxTrophyNudge {
  0%,
  84%,
  100% {
    transform: rotate(0deg);
  }
  88% {
    transform: rotate(-12deg);
  }
  93% {
    transform: rotate(9deg);
  }
}

@keyframes nyxKenBurns {
  from {
    filter: saturate(0.85) blur(2px);
    opacity: 0.6;
    transform: scale(1.06);
  }
  to {
    filter: saturate(1) blur(0);
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes nyxSlideCopy {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes nyxCarouselProgress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes nyxPlayerEnter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ---------- Responsive ---------- */

@media (max-width: 1080px) {
  .nyx-page .nyx-hero-content {
    width: 64%;
    padding: 48px 20px 48px 40px;
  }
  .nyx-page .nyx-hero-visual {
    width: 40%;
  }
  .nyx-page .nyx-hero-orbit-wide {
    width: 330px;
    height: 330px;
  }
  .nyx-page .nyx-hero-orbit-tight {
    width: 232px;
    height: 232px;
  }
  .nyx-page .nyx-hero-emblem {
    width: 148px;
    height: 148px;
  }
  .nyx-page .nyx-hero-stat-players {
    right: 4%;
  }
  .nyx-page .nyx-community {
    gap: 26px;
    padding: 26px;
  }
  .nyx-page .nyx-player-spotlight {
    grid-template-columns: 168px minmax(0, 1fr);
    gap: 20px;
  }
  .nyx-page .nyx-pulse-card {
    padding: 30px;
    min-height: 350px;
  }
}

@media (max-width: 920px) {
  .nyx-page .nyx-hero {
    min-height: 0;
  }
  .nyx-page .nyx-hero-content {
    width: 100%;
    padding: 40px 30px;
  }
  .nyx-page .nyx-hero-visual {
    display: none;
  }
  .nyx-page .nyx-hero-court {
    right: -140px;
    opacity: 0.7;
  }
  .nyx-page .nyx-featured {
    grid-template-columns: minmax(0, 1fr);
  }
  .nyx-page .nyx-featured-media {
    min-height: 280px;
  }
  .nyx-page .nyx-featured-panel {
    padding: 26px 26px 24px;
  }
  .nyx-page .nyx-community {
    grid-template-columns: minmax(0, 1fr);
  }
  .nyx-page .nyx-section-copy {
    max-width: 460px;
  }
  .nyx-page .nyx-pulse-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .nyx-page .nyx-pulse-card {
    min-height: 300px;
  }
  .nyx-page .nyx-pulse-content {
    max-width: 560px;
  }
}

@media (max-width: 600px) {
  .nyx-page {
    padding: 10px 4px 34px;
  }
  .nyx-page .nyx-hero {
    margin-bottom: 18px;
    border-radius: 20px;
  }
  .nyx-page .nyx-hero-content {
    padding: 30px 20px;
  }
  .nyx-page .nyx-hero-title {
    font-size: clamp(30px, 9vw, 40px);
    letter-spacing: -1.1px;
  }
  .nyx-page .nyx-hero-description {
    font-size: 14px;
  }
  .nyx-page .nyx-hero-actions {
    width: 100%;
    margin-top: 22px;
  }
  .nyx-page .nyx-hero-actions .nyx-button {
    flex: 1 1 100%;
  }
  .nyx-page .nyx-hero-perks {
    gap: 8px 16px;
    margin-top: 22px;
  }
  .nyx-page .nyx-featured {
    margin-bottom: 18px;
    border-radius: 20px;
  }
  .nyx-page .nyx-featured-media {
    min-height: 220px;
  }
  .nyx-page .nyx-featured-date {
    top: 12px;
    left: 12px;
    padding: 7px 11px;
    font-size: 11px;
  }
  .nyx-page .nyx-featured-arrow {
    width: 38px;
    height: 38px;
  }
  .nyx-page .nyx-featured-arrow-left {
    left: 10px;
  }
  .nyx-page .nyx-featured-arrow-right {
    right: 10px;
  }
  .nyx-page .nyx-featured-panel {
    padding: 20px 18px 22px;
  }
  .nyx-page .nyx-featured-actions {
    flex-direction: column;
  }
  .nyx-page .nyx-featured-actions .nyx-button {
    width: 100%;
  }
  .nyx-page .nyx-featured-empty {
    padding: 26px 20px;
    border-radius: 20px;
  }
  .nyx-page .nyx-community {
    gap: 20px;
    margin-bottom: 18px;
    padding: 20px 16px;
    border-radius: 20px;
  }
  .nyx-page .nyx-player-spotlight {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding: 12px;
  }
  .nyx-page .nyx-player-photo {
    min-height: 190px;
  }
  .nyx-page .nyx-player-details {
    padding: 2px 4px 6px;
  }
  .nyx-page .nyx-player-facts {
    margin-top: 16px;
  }
  .nyx-page .nyx-player-watermark {
    font-size: 58px;
  }
  .nyx-page .nyx-pulse-grid {
    gap: 18px;
  }
  .nyx-page .nyx-pulse-card {
    min-height: 0;
    padding: 26px 20px;
    border-radius: 20px;
  }
  .nyx-page .nyx-pulse-head {
    flex-wrap: wrap;
    gap: 10px;
  }
  .nyx-page .nyx-pulse-actions {
    width: 100%;
  }
  .nyx-page .nyx-pulse-actions .nyx-button {
    flex: 1 1 100%;
  }
}

@media (max-width: 380px) {
  .nyx-page .nyx-hero-content {
    padding: 26px 16px;
  }
  .nyx-page .nyx-featured-panel {
    padding: 18px 14px 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-page .nyx-hero-enter,
  .nyx-page .nyx-hero-glow-a,
  .nyx-page .nyx-hero-glow-b,
  .nyx-page .nyx-hero-orbit,
  .nyx-page .nyx-hero-emblem-glow,
  .nyx-page .nyx-hero-shuttle,
  .nyx-page .nyx-hero-stat,
  .nyx-page .nyx-hero-title .nyx-brand-name,
  .nyx-page .nyx-live-dot::after,
  .nyx-page .nyx-points svg,
  .nyx-page .nyx-kenburns,
  .nyx-page .nyx-slide-copy,
  .nyx-page .nyx-featured-date,
  .nyx-page .nyx-progress-fill,
  .nyx-page .nyx-player-spotlight {
    animation: none !important;
  }
  .nyx-page .nyx-kenburns,
  .nyx-page .nyx-slide-copy,
  .nyx-page .nyx-featured-date {
    filter: none;
    opacity: 1;
    transform: none;
  }
  .nyx-page .nyx-progress {
    display: none;
  }
  .nyx-page .nyx-button,
  .nyx-page .nyx-button svg,
  .nyx-page .nyx-round-btn,
  .nyx-page .nyx-icon-btn,
  .nyx-page .nyx-featured-arrow {
    transition: none;
  }
}
`;
