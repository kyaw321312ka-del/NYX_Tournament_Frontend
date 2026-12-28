import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowForward,
  CalendarMonth,
  EmojiEvents,
  LocationOn,
  Visibility,
  KeyboardArrowLeft,
  KeyboardArrowRight,
  MilitaryTech,
  BoltRounded,
  PauseRounded,
  PlayArrowRounded,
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

function HeroArtwork({ icon, variant = "default" }) {
  return (
    <div
      className={`nyx-hero-decoration nyx-hero-art ${
        variant === "match" ? "nyx-hero-art-match" : ""
      }`}
      aria-hidden="true"
    >
      <span className="nyx-art-glow nyx-art-glow-a" />
      <span className="nyx-art-glow nyx-art-glow-b" />
      <div className="nyx-court-grid" />
      <div className="nyx-orbit nyx-orbit-wide">
        <span className="nyx-orbit-dot" />
      </div>
      <div className="nyx-orbit nyx-orbit-tight">
        <span className="nyx-orbit-dot" />
      </div>
      <span className="nyx-art-spark nyx-spark-one" />
      <span className="nyx-art-spark nyx-spark-two" />
      <div className="nyx-floating-ball">{icon}</div>
      <div className="nyx-decoration-ring" />
    </div>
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
  const changeTournament = (direction) => {
    if (tournaments.length < 2) return;
    setActiveTournament((current) => {
      return (current + direction + tournaments.length) % tournaments.length;
    });
  };
  const changePlayer = (direction) => {
    if (players.length < 2) return;
    setActivePlayer((current) => (current + direction + players.length) % players.length);
  };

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
                className="nyx-button nyx-button-dark"
                onClick={() =>
                  document
                    .getElementById("nyx-tournament")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Explore Tournaments <ArrowForward />
              </button>

              <button
                className="nyx-button nyx-button-light"
                onClick={() => navigate("/login")}
              >
                Register Player
              </button>
            </div>
          </div>

          <HeroArtwork icon={<ShuttleIcon />} />
        </section>

        <section
          className="nyx-player-carousel"
          aria-roledescription="carousel"
          aria-label="Featured player profiles"
          onMouseEnter={() => setPlayerCarouselHovered(true)}
          onMouseLeave={() => setPlayerCarouselHovered(false)}
        >
          <div className="nyx-player-carousel-heading">
            <div>
              <span className="nyx-label">MEET THE NYX PLAYERS</span>
              <h2>Players <span className="nyx-brand-name">Community</span></h2>
              <p>Get to know the players competing across NYX.</p>
            </div>
            {player && (
              <span className="nyx-player-count" aria-live="polite">
                {activePlayer + 1} / {players.length}
              </span>
            )}
          </div>

          {player ? (
            <div className="nyx-player-slide" key={player.id}>
              <div
                className="nyx-player-slide-photo"
                role="img"
                aria-label={`${player.name} profile`}
              >
                <span>
                  {player.name
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                {player.profileImageUrl && (
                  <img
                    src={resolveApiAssetUrl(player.profileImageUrl)}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>
              <div className="nyx-player-slide-info">
                <span className="nyx-player-slide-eyebrow">NYX PLAYER</span>
                <h3>{player.name}</h3>
                <dl>
                  <div>
                    <dt>Age</dt>
                    <dd>{player.age == null ? "Not provided" : player.age}</dd>
                  </div>
                  <div>
                    <dt>Club</dt>
                    <dd>{player.clubName || "Club not listed"}</dd>
                  </div>
                </dl>
              </div>

              {players.length > 1 && (
                <div className="nyx-player-carousel-controls">
                  {!prefersReducedMotion && (
                    <button
                      type="button"
                      className="nyx-player-carousel-toggle"
                      onClick={() =>
                        setPlayerSlideshowPlaying((isPlaying) => !isPlaying)
                      }
                      aria-label={
                        playerSlideshowPlaying
                          ? "Pause player slideshow"
                          : "Play player slideshow"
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
                    className="nyx-player-carousel-button"
                    onClick={() => changePlayer(-1)}
                    aria-label="Previous player"
                  >
                    <KeyboardArrowLeft />
                  </button>
                  <button
                    type="button"
                    className="nyx-player-carousel-button"
                    onClick={() => changePlayer(1)}
                    aria-label="Next player"
                  >
                    <KeyboardArrowRight />
                  </button>
                </div>
              )}
            </div>
          ) : playersError ? (
            <div className="nyx-player-carousel-status" role="alert">
              <span>{playersError}</span>
              <button
                type="button"
                onClick={() => setPlayerReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          ) : (
            <p className="nyx-player-carousel-status" role="status">
              No player profiles are available yet.
            </p>
          )}
        </section>

        {/* Featured Tournament Card */}
        {tournament ? (
          <section
            className="nyx-feature-card"
            id="nyx-tournament"
            aria-roledescription="carousel"
            aria-label="Featured tournaments"
            onMouseEnter={() => setCarouselHovered(true)}
            onMouseLeave={() => setCarouselHovered(false)}
          >
            <div className="nyx-feature-top">
              <span className="nyx-label">FEATURED EVENT</span>

              <span className="nyx-prize">
                <EmojiEvents /> {tournament.prize}
              </span>
            </div>

            <div className="nyx-feature-image-wrap">
              <img
                key={`image-${tournament.id}`}
                className="nyx-feature-image nyx-kenburns"
                src={tournament.image}
                alt={tournament.title}
              />

              <div className="nyx-image-overlay" />

              <span
                className="nyx-image-category"
                key={`date-${tournament.id}`}
              >
                {tournament.date}
              </span>

              {tournaments.length > 1 && (
                <>
                  {!prefersReducedMotion && (
                    <button
                      type="button"
                      className="nyx-carousel-toggle"
                      onClick={() =>
                        setSlideshowPlaying((isPlaying) => !isPlaying)
                      }
                      aria-label={
                        slideshowPlaying
                          ? "Pause featured tournament slideshow"
                          : "Play featured tournament slideshow"
                      }
                      title={
                        slideshowPlaying ? "Pause slideshow" : "Play slideshow"
                      }
                    >
                      {slideshowPlaying ? (
                        <PauseRounded />
                      ) : (
                        <PlayArrowRounded />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    className="nyx-carousel-button nyx-carousel-left"
                    onClick={() => changeTournament(-1)}
                    aria-label="Previous tournament"
                  >
                    <KeyboardArrowLeft />
                  </button>

                  <button
                    type="button"
                    className="nyx-carousel-button nyx-carousel-right"
                    onClick={() => changeTournament(1)}
                    aria-label="Next tournament"
                  >
                    <KeyboardArrowRight />
                  </button>

                  <div
                    className="nyx-carousel-dots"
                    role="group"
                    aria-label="Choose a featured tournament"
                  >
                    {tournaments.map((item, index) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`nyx-carousel-dot ${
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

                  {!prefersReducedMotion && (
                    <div
                      className="nyx-carousel-progress"
                      aria-hidden="true"
                    >
                      <span
                        key={`${tournament.id}-${
                          slideshowPaused ? "paused" : "playing"
                        }`}
                        className={`nyx-carousel-progress-fill ${
                          slideshowPaused ? "is-paused" : ""
                        }`}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div
              className="nyx-feature-info nyx-slide-copy"
              key={`copy-${tournament.id}`}
            >
              <h2>{tournament.title}</h2>

              <p className="nyx-feature-description">
                {tournament.description}
              </p>

              <div className="nyx-feature-meta">
                <span>
                  <LocationOn /> {tournament.location}
                </span>

                <span>
                  <CalendarMonth /> {tournament.date}
                </span>
              </div>

              <div className="nyx-feature-actions">
                <button
                  className="nyx-button nyx-button-red nyx-enroll-btn"
                  onClick={() =>
                    navigate(`/tournament-details/${tournament.id}`)
                  }
                >
                  <Visibility /> View Details
                </button>
              </div>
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
          <section className="nyx-feature-card" id="nyx-tournament">
            <span className="nyx-label">FEATURED EVENT</span>
            <p role="status" className="nyx-feature-description">
              There are no published tournaments to feature yet.
            </p>
            <button
              className="nyx-button nyx-button-red"
              onClick={() => navigate("/tournaments")}
            >
              Browse Tournaments <ArrowForward />
            </button>
          </section>
        )}

        {/* Today's Matches Hero */}
        <PublicReveal
          as="section"
          className="nyx-hero nyx-match-hero"
          id="nyx-matches"
        >
          <div className="nyx-hero-content">
            <div className="nyx-eyebrow">
              MATCH DAY AT NYX
            </div>

            <h2 className="nyx-hero-title">
              Catch the Match Day Action at{" "}
              <span className="nyx-brand-name">nyx</span>
            </h2>

            <p className="nyx-hero-description">
              Explore tournaments, follow match updates, and stay close to
              every game.
            </p>

            <div className="nyx-hero-actions">
              <button
                className="nyx-button nyx-button-dark"
                onClick={() => navigate("/matches")}
              >
                View All Matches <ArrowForward />
              </button>
              <button
                className="nyx-button nyx-button-light"
                onClick={() =>
                  document
                    .getElementById("nyx-tournament")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Explore Tournaments
              </button>
            </div>
          </div>
          <HeroArtwork icon={<BoltRounded />} variant="match" />
        </PublicReveal>

        {/* Top Players Leaderboard */}
        <PublicReveal
          as="section"
          className="nyx-leaderboard-section"
          delay={80}
        >
          <div className="nyx-hero nyx-leaderboard-hero">
            <div className="nyx-hero-content">
              <div className="nyx-eyebrow">
                <span className="nyx-live-dot" />
                OFFICIAL PLAYER RANKINGS
              </div>
              <h2 className="nyx-hero-title">
                Top Players <span className="nyx-brand-name">Leaderboard</span>
              </h2>
              <p className="nyx-hero-description">
                Official player rankings based on NYX points. Follow the
                athletes leading the competition.
              </p>
              <div className="nyx-hero-actions">
                <button
                  className="nyx-button nyx-button-dark"
                  onClick={() => navigate("/leaderboard")}
                >
                  Full Rankings <ArrowForward />
                </button>
                <button
                  className="nyx-button nyx-button-light"
                  onClick={() => navigate("/matches")}
                >
                  View All Matches
                </button>
              </div>
            </div>
            <HeroArtwork icon={<MilitaryTech />} />
          </div>

        </PublicReveal>

      </div>
    </div>
  );
}

const inlineStyles = `
@import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap");

.nyx-page {
  --nyx-primary: #e63950;
  --nyx-primary-dark: #c9233b;
  --nyx-primary-light: #fff0f2;
  --nyx-navy: #14202e;
  --nyx-text: #19212d;
  --nyx-muted: #89919e;
  --nyx-border: #edf0f4;
  --nyx-surface: #ffffff;
  --nyx-background: #f5f7fa;
  --nyx-success: #16a875;
  --nyx-shadow: 0 12px 36px rgba(25, 33, 45, 0.055);
  min-height: 100vh;
  padding: 20px 14px 45px;
  overflow-x: hidden;
  background: var(--nyx-background);
  color: var(--nyx-text);
  font-family: "DM Sans", sans-serif;
  font-size: 14.5px;
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

.nyx-page *, .nyx-page *::before, .nyx-page *::after {
  box-sizing: border-box;
}

.nyx-page .nyx-container {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
}

.nyx-page .nyx-hero {
  position: relative;
  display: flex;
  min-height: 350px;
  margin-bottom: 24px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-left: 5px solid #a83b4d;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: var(--nyx-shadow);
  isolation: isolate;
}

.nyx-page .nyx-hero-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  width: 65%;
  padding: 28px 24px;
}

.nyx-page .nyx-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  margin-bottom: 14px;
  border: 1px solid #f8e1e5;
  border-radius: 30px;
  background: #fff0f2;
  color: #a72b40;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.8px;
}

.nyx-page .nyx-live-dot {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--nyx-primary);
}

.nyx-page .nyx-live-dot::after {
  position: absolute;
  inset: -4px;
  border: 1px solid rgba(230, 57, 80, 0.4);
  border-radius: 50%;
  content: "";
  animation: nyxPulse 1.7s ease-out infinite;
}

.nyx-page .nyx-hero-title {
  max-width: 660px;
  margin: 0;
  color: var(--nyx-text);
  font-family: "Outfit", sans-serif;
  font-size: clamp(26px, 4vw, 46px);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -1.2px;
}

.nyx-page .nyx-brand-name {
  display: inline-block;
  color: var(--nyx-primary);
  font-size: clamp(34px, 5vw, 56px);
  animation: nyxBrandGlow 4s ease-in-out infinite;
}

.nyx-page .nyx-hero-description {
  max-width: 510px;
  margin: 14px 0 20px;
  color: #646d7b;
  font-size: 14px;
  line-height: 1.7;
}

.nyx-page .nyx-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.nyx-page .nyx-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 18px;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  text-decoration: none;
  transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease, border-color 0.25s ease, color 0.25s ease;
}

.nyx-page .nyx-button:hover {
  transform: translateY(-2px);
}

.nyx-page .nyx-button svg {
  width: 17px;
  height: 17px;
}

.nyx-page .nyx-button-dark {
  border-color: var(--nyx-navy);
  background: var(--nyx-navy);
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(20, 32, 46, 0.13);
}

.nyx-page .nyx-button-dark:hover {
  background: #27384d;
}

.nyx-page .nyx-button-light {
  border-color: #eceef2;
  background: #f5f6f8;
  color: #394252;
}

.nyx-page .nyx-button-light:hover {
  border-color: #f0cbd1;
  background: #fff0f2;
  color: var(--nyx-primary-dark);
}

.nyx-page .nyx-button-red {
  border-color: var(--nyx-primary);
  background: var(--nyx-primary);
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(230, 57, 80, 0.17);
}

.nyx-page .nyx-button-red:hover {
  background: var(--nyx-primary-dark);
}

.nyx-page .nyx-hero-decoration {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 34%;
  overflow: hidden;
  border-left: 1px solid rgba(225, 229, 235, 0.6);
  background: radial-gradient(circle at 65% 30%, rgba(230, 57, 80, 0.08), transparent 40%), linear-gradient(135deg, #fff 0%, #fbf8f9 100%);
}

.nyx-page .nyx-court-grid {
  position: absolute;
  inset: 18% -15% -15% 0;
  background-image: linear-gradient(to right, transparent calc(50% - 1px), #e9eaf0 calc(50% - 1px), #e9eaf0 calc(50% + 1px), transparent calc(50% + 1px)), linear-gradient(to bottom, transparent calc(50% - 1px), #e9eaf0 calc(50% - 1px), #e9eaf0 calc(50% + 1px), transparent calc(50% + 1px));
  background-size: 100% 100%;
  opacity: 0.8;
}

.nyx-page .nyx-floating-ball {
  position: absolute;
  top: 25%;
  left: 33%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  border: 1px solid rgba(230, 57, 80, 0.12);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: var(--nyx-primary);
  box-shadow: 0 15px 40px rgba(230, 57, 80, 0.1);
  animation: nyxFloat 5s ease-in-out infinite;
}

.nyx-page .nyx-floating-ball svg {
  width: 38px;
  height: 38px;
  transform: rotate(-35deg);
}

.nyx-page .nyx-decoration-ring {
  position: absolute;
  right: -45px;
  bottom: -65px;
  width: 210px;
  height: 210px;
  border: 1px solid rgba(230, 57, 80, 0.17);
  border-radius: 50%;
  animation: nyxRotate 25s linear infinite;
}

.nyx-page .nyx-feature-card {
  padding: 16px;
  margin-bottom: 36px;
  overflow: hidden;
  border: 1px solid #ffffff;
  border-left: 5px solid #a83b4d;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: var(--nyx-shadow);
}

.nyx-page .nyx-player-carousel {
  position: relative;
  padding: 22px;
  margin-bottom: 24px;
  overflow: hidden;
  border: 1px solid #ffffff;
  border-left: 5px solid #a83b4d;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: var(--nyx-shadow);
}

.nyx-page .nyx-player-carousel-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.nyx-page .nyx-player-carousel-heading .nyx-label {
  margin-bottom: 10px;
}

.nyx-page .nyx-player-carousel-heading h2 {
  margin: 0;
  font-family: "Outfit", sans-serif;
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 800;
  letter-spacing: -0.8px;
}

.nyx-page .nyx-player-carousel-heading .nyx-brand-name {
  font-size: inherit;
}

.nyx-page .nyx-player-carousel-heading p {
  margin: 7px 0 0;
  color: #646d7b;
}

.nyx-page .nyx-player-count {
  flex-shrink: 0;
  color: #727987;
  font-size: 13px;
  font-weight: 800;
}

.nyx-page .nyx-player-slide {
  position: relative;
  display: grid;
  grid-template-columns: minmax(180px, 250px) minmax(0, 1fr);
  align-items: center;
  gap: 28px;
  max-width: 860px;
  min-height: 235px;
  padding: 18px;
  border: 1px solid #edf0f4;
  border-radius: 14px;
  background: linear-gradient(120deg, #fff8f9, #ffffff 65%);
  animation: nyxPlayerEnter 0.35s ease both;
}

.nyx-page .nyx-player-slide-photo {
  position: relative;
  display: grid;
  min-height: 198px;
  overflow: hidden;
  border-radius: 11px;
  background: linear-gradient(135deg, #f8dfe3, #f1f3f6);
  color: #a72b40;
  font-family: "Outfit", sans-serif;
  font-size: 42px;
  font-weight: 800;
  place-items: center;
}

.nyx-page .nyx-player-slide-photo img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.nyx-page .nyx-player-slide-info {
  min-width: 0;
  padding-right: 100px;
}

.nyx-page .nyx-player-slide-eyebrow {
  color: #a72b40;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

.nyx-page .nyx-player-slide-info h3 {
  margin: 8px 0 18px;
  overflow-wrap: anywhere;
  font-family: "Outfit", sans-serif;
  font-size: clamp(25px, 3vw, 36px);
  font-weight: 800;
  line-height: 1.15;
}

.nyx-page .nyx-player-slide-info dl {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin: 0;
}

.nyx-page .nyx-player-slide-info dl > div {
  min-width: 90px;
}

.nyx-page .nyx-player-slide-info dt {
  margin-bottom: 4px;
  color: #89919e;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
}

.nyx-page .nyx-player-slide-info dd {
  margin: 0;
  color: #19212d;
  font-size: 14px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.nyx-page .nyx-player-carousel-controls {
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: flex;
  gap: 7px;
}

.nyx-page .nyx-player-carousel-controls button {
  display: grid;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid #e8ebf0;
  border-radius: 50%;
  background: #ffffff;
  color: #394252;
  cursor: pointer;
  place-items: center;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.nyx-page .nyx-player-carousel-controls button:hover {
  border-color: var(--nyx-primary);
  background: var(--nyx-primary);
  color: #ffffff;
}

.nyx-page .nyx-player-carousel-controls svg {
  width: 21px;
  height: 21px;
}

.nyx-page .nyx-player-carousel-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 72px;
  margin: 0;
  color: #646d7b;
}

.nyx-page .nyx-player-carousel-status button {
  padding: 8px 12px;
  border: 1px solid #e8ebf0;
  border-radius: 8px;
  background: #ffffff;
  color: #a72b40;
  cursor: pointer;
  font: inherit;
  font-weight: 800;
}

.nyx-page .nyx-feature-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.nyx-page .nyx-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: #f1f3f6;
  color: #5d6572;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.9px;
}

.nyx-page .nyx-prize {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border: 1px solid #e6ecf6;
  border-radius: 7px;
  background: #f1f6ff;
  color: #2b4b7c;
  font-size: 10.5px;
  font-weight: 800;
  white-space: nowrap;
}

.nyx-page .nyx-prize svg {
  width: 15px;
  height: 15px;
}

.nyx-page .nyx-feature-image-wrap {
  position: relative;
  height: clamp(200px, 30vw, 340px);
  overflow: hidden;
  border-radius: 10px;
  background: #e8ebf0;
}

.nyx-page .nyx-feature-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 45%;
}

.nyx-page .nyx-image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 17, 28, 0.3) 0%, transparent 40%, rgba(10, 17, 28, 0.12) 100%);
  pointer-events: none;
}

.nyx-page .nyx-image-category {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 6px;
  background: rgba(168, 35, 54, 0.93);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.6px;
  backdrop-filter: blur(8px);
}

.nyx-page .nyx-carousel-button {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: var(--nyx-navy);
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.13);
  transform: translateY(-50%);
  transition: background 0.25s ease, color 0.25s ease, transform 0.25s ease;
}

.nyx-page .nyx-carousel-button:hover {
  background: var(--nyx-primary);
  color: #ffffff;
  transform: translateY(-50%) scale(1.08);
}

.nyx-page .nyx-carousel-button svg {
  width: 22px;
  height: 22px;
}

.nyx-page .nyx-carousel-left {
  left: 12px;
}

.nyx-page .nyx-carousel-right {
  right: 12px;
}

.nyx-page .nyx-feature-info {
  padding: 16px 12px 4px;
}

.nyx-page .nyx-feature-info h2 {
  margin: 0;
  color: var(--nyx-text);
  font-family: "Outfit", sans-serif;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.4px;
}

.nyx-page .nyx-feature-description {
  max-width: 780px;
  margin: 8px 0 12px;
  color: #636d7d;
  font-size: 13px;
  line-height: 1.7;
}

.nyx-page .nyx-feature-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-top: 8px;
}

.nyx-page .nyx-feature-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #727a87;
  font-size: 11.5px;
  font-weight: 600;
}

.nyx-page .nyx-feature-meta svg {
  width: 15px;
  height: 15px;
  color: #d56b79;
}

.nyx-page .nyx-feature-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}

.nyx-page .nyx-feature-actions .nyx-button {
  flex: 1;
  font-size: 12px;
  padding: 0 12px;
  white-space: nowrap;
}

.nyx-page .nyx-match-hero {
  margin-bottom: 36px;
}

.nyx-page .nyx-match-hero .nyx-hero-content {
  flex: 1;
  width: 100%;
  padding: 40px;
}

.nyx-page .nyx-match-hero .nyx-hero-title {
  font-size: clamp(26px, 3.2vw, 40px);
}

.nyx-page .nyx-leaderboard-section {
  margin-bottom: 40px;
}

.nyx-page .nyx-leaderboard-hero {
  min-height: 270px;
  margin-bottom: 16px;
}

.nyx-page .nyx-leaderboard-hero .nyx-hero-content {
  width: 72%;
  padding: 32px;
}

.nyx-page .nyx-leaderboard-hero .nyx-hero-title {
  font-size: clamp(26px, 3vw, 38px);
}

.nyx-page .nyx-leaderboard-hero .nyx-brand-name {
  font-size: clamp(28px, 3.4vw, 42px);
}

@keyframes nyxFloat {
  0%, 100% { transform: translateY(0) rotate(-5deg); }
  50% { transform: translateY(-14px) rotate(7deg); }
}

@keyframes nyxRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes nyxPulse {
  0% { opacity: 0.8; transform: scale(0.65); }
  100% { opacity: 0; transform: scale(1.8); }
}

@keyframes nyxBrandGlow {
  0%, 100% { text-shadow: 0 0 0 rgba(230, 57, 80, 0); }
  50% { text-shadow: 0 5px 20px rgba(230, 57, 80, 0.18); }
}

@keyframes nyxPlayerEnter {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 900px) {
  .nyx-page .nyx-hero {
    min-height: 320px;
  }
  .nyx-page .nyx-leaderboard-hero {
    min-height: 260px;
  }
  .nyx-page .nyx-hero-content {
    width: 100%;
    padding: 24px 20px;
  }
  .nyx-page .nyx-hero-decoration {
    display: none;
  }
}

@media (max-width: 600px) {
  .nyx-page {
    padding: 12px 5px 30px;
  }
  .nyx-page .nyx-leaderboard-hero .nyx-hero-content {
    width: 100%;
    padding: 24px 20px;
  }
  .nyx-page .nyx-feature-actions {
    flex-direction: column;
  }
  .nyx-page .nyx-feature-actions .nyx-button {
    width: 100%;
  }
  .nyx-page .nyx-player-carousel {
    padding: 16px;
  }
  .nyx-page .nyx-player-slide {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 12px;
  }
  .nyx-page .nyx-player-slide-photo {
    min-height: 190px;
  }
  .nyx-page .nyx-player-slide-info {
    padding: 0 4px 54px;
  }
  .nyx-page .nyx-player-carousel-heading {
    align-items: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-page .nyx-player-slide {
    animation: none;
  }
}
`;
