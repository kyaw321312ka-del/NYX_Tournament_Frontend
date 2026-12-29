import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HomeIcon from "@mui/icons-material/Home";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ScoreboardIcon from "@mui/icons-material/Scoreboard";
import LeaderboardIcon from "@mui/icons-material/Leaderboard";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import NotificationBell from "../features/notifications/components/NotificationBell";
import LogoImg from "../assets/hero.png";
import { useAuth } from "../features/auth/hooks/useAuth";
import { resolveApiAssetUrl } from "../core/api/apiClient";

const NAV_LINKS = [
  { name: "Home", path: "/", icon: <HomeIcon style={{ fontSize: 18 }} /> },
  {
    name: "Tournaments",
    path: "/tournaments",
    icon: <EmojiEventsIcon style={{ fontSize: 18 }} />,
  },
  {
    name: "Matches",
    path: "/matches",
    icon: <ScoreboardIcon style={{ fontSize: 18 }} />,
  },
  {
    name: "Leaderboard",
    path: "/leaderboard",
    icon: <LeaderboardIcon style={{ fontSize: 18 }} />,
  },
];

function isNavLinkActive(pathname, path) {
  if (path === "/") return pathname === "/";
  if (path === "/tournaments") {
    return (
      pathname === "/tournaments" || pathname.startsWith("/tournament-details")
    );
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

export default function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const [showName, setShowName] = useState(false);
  const [brokenImageUrl, setBrokenImageUrl] = useState("");

  const displayName = session?.user?.name?.trim() || "Player";
  const profileImageUrl = resolveApiAssetUrl(session?.user?.profileImageUrl);
  const avatarImageUrl =
    profileImageUrl && profileImageUrl !== brokenImageUrl
      ? profileImageUrl
      : "";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "P";

  const pathname = location.pathname;
  const isTournamentDetails = pathname.startsWith("/tournament-details");
  const isEnrollPage = pathname === "/enroll";
  const isAdminPage = pathname.startsWith("/admin");

  const showBackIcon = isTournamentDetails || isEnrollPage;
  const hideNavTabs = isEnrollPage || isTournamentDetails || isAdminPage;

  const handleBack = () => {
    // If a visitor opened this page directly, there is no in-app history to
    // return to, so send them home instead of leaving the site.
    if (location.key === "default") {
      navigate("/");
    } else {
      navigate(-1);
    }
  };

  return (
    <>
      <style>{`
        .nyx-topbar {
          background: linear-gradient(90deg, #080f22 0%, #0c1631 52%, #0b132b 100%);
          color: #ffffff;
          position: sticky;
          top: 0;
          z-index: 50;
          border-bottom: 1px solid #1e293b;
          width: 100%;
          box-sizing: border-box;
        }

        .nyx-topbar *,
        .nyx-topbar *::before,
        .nyx-topbar *::after {
          box-sizing: border-box;
        }

        .nyx-topbar-container {
          max-width: 1312px;
          margin: 0 auto;
          padding: 0 26px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .nyx-topbar-left {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .nyx-topbar-back {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #e2e8f0;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          padding: 0;
          border-radius: 9px;
          transition:
            background 180ms ease,
            border-color 180ms ease,
            color 180ms ease,
            transform 180ms ease;
        }

        .nyx-topbar-back:hover {
          background: rgba(255, 51, 102, 0.18);
          border-color: rgba(255, 51, 102, 0.45);
          color: #ffffff;
          transform: translateX(-1px);
        }

        .nyx-topbar-back:active {
          transform: scale(0.94);
        }

        .nyx-topbar-brand {
          display: flex;
          align-items: center;
          text-decoration: none;
          flex-shrink: 0;
          border-radius: 8px;
        }

        .nyx-topbar-brand:focus-visible,
        .nyx-topbar-back:focus-visible,
        .nyx-nav-link:focus-visible,
        .nyx-topbar-login:focus-visible,
        .nyx-topbar-register:focus-visible,
        .nyx-user-btn:focus-visible {
          outline: 2px solid #ff4775;
          outline-offset: 2px;
        }

        .nyx-logo-img {
          height: 34px;
          width: auto;
          object-fit: contain;
          border-radius: 6px;
          display: block;
        }

        .nyx-nav-links {
          display: flex;
          align-items: center;
          gap: 2px;
          background: rgba(7, 11, 25, 0.9);
          padding: 4px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.16);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
          min-width: 0;
        }

        .nyx-nav-link {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 34px;
          padding: 7px 13px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 700;
          line-height: 1;
          text-decoration: none;
          white-space: nowrap;
          transition:
            background-color 200ms ease,
            color 200ms ease,
            box-shadow 200ms ease;
          background-color: transparent;
          color: #94a3b8;
        }

        .nyx-nav-icon {
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
        }

        .nyx-topbar-admin {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 13px;
          border-radius: 999px;
          background: rgba(255, 51, 102, 0.1);
          border: 1px solid rgba(255, 51, 102, 0.32);
          color: #ff819b;
          font-size: 11.5px;
          font-weight: 800;
          letter-spacing: 0.08em;
          white-space: nowrap;
        }

        .nyx-topbar-admin-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ff3366;
          box-shadow: 0 0 0 3px rgba(255, 51, 102, 0.18);
          flex-shrink: 0;
        }

        .nyx-topbar-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .nyx-topbar-login {
          color: #e2e8f0;
          font-size: 12.5px;
          font-weight: 700;
          padding: 8px 12px;
          border-radius: 8px;
          text-decoration: none;
          white-space: nowrap;
          transition:
            background-color 180ms ease,
            color 180ms ease;
        }

        .nyx-topbar-login:hover {
          background: rgba(255, 255, 255, 0.07);
          color: #ffffff;
        }

        .nyx-topbar-register {
          background: linear-gradient(135deg, #ff4775, #e62652);
          border-radius: 9px;
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 800;
          padding: 9px 14px;
          text-decoration: none;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(255, 51, 102, 0.22);
        }

        .nyx-user-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          padding: 3px 8px 3px 3px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #ffffff;
          font: inherit;
          transition:
            background-color 180ms ease,
            border-color 180ms ease;
        }

        .nyx-user-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 51, 102, 0.45);
        }

        .nyx-profile-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, #ff4775, #ae1236);
          color: #ffffff;
          display: grid;
          place-items: center;
          font-size: 12px;
          font-weight: 900;
          box-shadow: 0 2px 6px rgba(174, 18, 54, 0.4);
          overflow: hidden;
          flex-shrink: 0;
        }

        .nyx-user-name {
          font-size: 12px;
          font-weight: 800;
          color: #ffffff;
          padding-right: 4px;
          white-space: nowrap;
        }

        @media (max-width: 820px) {
          .nyx-topbar-container {
            padding: 0 16px;
            gap: 8px;
          }
        }

        @media (max-width: 640px) {
          .nyx-topbar-container {
            padding: 0 8px !important;
            height: 54px !important;
            gap: 4px !important;
          }
          .nyx-topbar-left {
            gap: 4px;
          }
          .nyx-topbar-back {
            width: 28px;
            height: 28px;
            border-radius: 8px;
          }
          .nyx-nav-links {
            padding: 2px !important;
            gap: 1px !important;
            min-width: 0 !important;
            flex-shrink: 1 !important;
          }
          .nyx-nav-link {
            padding: 6px !important;
            min-height: 32px;
            gap: 4px !important;
            font-size: 10.5px !important;
          }
          /* Inactive tabs show only their icon to save horizontal space. */
          .nyx-nav-link:not(.nyx-tab-active) .nyx-nav-text {
            display: none !important;
          }
          /* The active tab shows its label instead of its icon. */
          .nyx-nav-link.nyx-tab-active .nyx-nav-icon {
            display: none !important;
          }
          .nyx-logo-img {
            height: 26px !important;
          }
          .nyx-profile-avatar {
            width: 28px !important;
            height: 28px !important;
          }
          .nyx-user-btn {
            padding: 2px;
          }
          .nyx-user-name {
            display: none;
          }
          .nyx-topbar-login {
            padding: 7px 6px !important;
            font-size: 11px !important;
          }
          .nyx-topbar-register {
            padding: 7px 10px !important;
            font-size: 11px !important;
          }
          .nyx-topbar-admin {
            padding: 6px 10px;
            font-size: 10.5px;
          }
        }

        @media (max-width: 380px) {
          .nyx-topbar-container {
            padding: 0 5px !important;
          }
          .nyx-logo-img {
            height: 22px !important;
          }
          .nyx-nav-link {
            padding: 5px !important;
          }
          .nyx-topbar-login {
            padding: 6px 3px !important;
          }
          .nyx-topbar-register {
            padding: 6px 8px !important;
          }
        }
      `}</style>
      <header className={isAdminPage ? undefined : "nyx-topbar"}>
        <div className="nyx-topbar-container">
          {/* Left: back button and brand */}
          <div className="nyx-topbar-left">
            {showBackIcon && (
              <button
                type="button"
                className="nyx-topbar-back"
                onClick={handleBack}
                aria-label="Go back"
                title="Go back"
              >
                <ChevronLeftRoundedIcon
                  style={{ fontSize: 20 }}
                  aria-hidden="true"
                />
              </button>
            )}

            <Link
              to="/"
              className="nyx-topbar-brand"
              aria-label="NYX Badminton home"
            >
              <img
                src={LogoImg}
                alt="NYX Badminton"
                className="nyx-logo-img"
                draggable={false}
              />
            </Link>
          </div>

          {/* Center: primary navigation */}
          {!hideNavTabs && (
            <nav className="nyx-nav-links" aria-label="Primary navigation">
              {NAV_LINKS.map((link) => {
                const isActive = isNavLinkActive(pathname, link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`nyx-nav-link ${isActive ? "nyx-tab-active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <span className="nyx-nav-icon" aria-hidden="true">
                      {link.icon}
                    </span>
                    <span className="nyx-nav-text">{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {isAdminPage && (
            <div className="nyx-topbar-admin">
              <span className="nyx-topbar-admin-dot" aria-hidden="true" />
              ADMIN PANEL
            </div>
          )}

          {!isAdminPage && !session && (
            <div className="nyx-topbar-actions">
              <Link to="/login" className="nyx-topbar-login">
                Login
              </Link>
              <Link to="/register" className="nyx-topbar-register">
                Register
              </Link>
            </div>
          )}

          {!isAdminPage && session && (
            <div className="nyx-topbar-actions">
              <NotificationBell dark />
              <button
                type="button"
                className="nyx-user-btn"
                onClick={() => navigate("/profile")}
                onMouseEnter={() => setShowName(true)}
                onMouseLeave={() => setShowName(false)}
                onFocus={() => setShowName(true)}
                onBlur={() => setShowName(false)}
                aria-label={`Open profile for ${displayName}`}
                title="View profile"
              >
                <span className="nyx-profile-avatar" aria-hidden="true">
                  {avatarImageUrl ? (
                    <img
                      src={avatarImageUrl}
                      alt=""
                      onError={() => setBrokenImageUrl(avatarImageUrl)}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : (
                    initials
                  )}
                </span>
                {showName && (
                  <span className="nyx-user-name">{displayName}</span>
                )}
              </button>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
