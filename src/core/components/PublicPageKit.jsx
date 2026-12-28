import PageCourtLines from "./PageCourtLines";

/**
 * Shared foundation for the NYX public inner pages (tournaments, matches,
 * leaderboard, login, register). Keeps typography, colour tokens, hero bands,
 * buttons, form controls and loading skeletons consistent with the new home
 * page while staying scoped under `.nyx-pg`.
 */
export const PUBLIC_PAGE_CSS = `
@import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap");

.nyx-pg {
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
  --nyx-green: #0f9d76;
  --nyx-green-soft: #e7f8f2;
  --nyx-shadow: 0 26px 60px -32px rgba(15, 23, 42, 0.32);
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

.nyx-pg *,
.nyx-pg *::before,
.nyx-pg *::after {
  box-sizing: border-box;
}

.nyx-pg .nyx-pg-container {
  width: 100%;
  max-width: 1260px;
  margin: 0 auto;
}

/* ---------- Hero band ---------- */

.nyx-pg .nyx-pg-hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 20px;
  padding: 38px 44px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 24px;
  background: linear-gradient(118deg, #080f22 0%, #0f1c3a 48%, #1f1530 100%);
  box-shadow: 0 36px 76px -40px rgba(6, 12, 28, 0.85);
  color: #ffffff;
  isolation: isolate;
}

.nyx-pg .nyx-pg-hero-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.nyx-pg .nyx-pg-hero-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
}

.nyx-pg .nyx-pg-hero-glow-a {
  top: -150px;
  right: 2%;
  width: 420px;
  height: 420px;
  background: rgba(230, 57, 80, 0.42);
  animation: nyxPgGlowDrift 12s ease-in-out infinite alternate;
}

.nyx-pg .nyx-pg-hero-glow-b {
  bottom: -190px;
  left: 22%;
  width: 360px;
  height: 360px;
  background: rgba(64, 92, 255, 0.2);
  animation: nyxPgGlowDrift 15s ease-in-out -4s infinite alternate-reverse;
}

.nyx-pg .nyx-pg-hero-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 58px 58px;
  -webkit-mask-image: radial-gradient(circle at 78% 42%, #000 8%, transparent 72%);
  mask-image: radial-gradient(circle at 78% 42%, #000 8%, transparent 72%);
}

.nyx-pg .nyx-pg-hero-court {
  position: absolute;
  top: 50%;
  right: -50px;
  width: 560px;
  height: 308px;
  color: rgba(255, 255, 255, 0.1);
  transform: translateY(-50%) rotate(-9deg);
}

.nyx-pg .nyx-pg-hero-copy {
  position: relative;
  z-index: 2;
  min-width: 0;
  max-width: 700px;
}

.nyx-pg .nyx-pg-eyebrow {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 7px 13px;
  margin-bottom: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: #ffc4cf;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1.2;
  backdrop-filter: blur(8px);
}

.nyx-pg .nyx-pg-eyebrow-tag {
  padding-left: 9px;
  margin-left: 2px;
  border-left: 1px solid rgba(255, 255, 255, 0.22);
  color: rgba(255, 255, 255, 0.72);
}

.nyx-pg .nyx-pg-live-dot {
  position: relative;
  display: inline-block;
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--nyx-primary-bright);
}

.nyx-pg .nyx-pg-live-dot::after {
  position: absolute;
  inset: -4px;
  border: 1px solid rgba(255, 77, 109, 0.55);
  border-radius: 50%;
  content: "";
  animation: nyxPgPulse 1.9s ease-out infinite;
}

.nyx-pg .nyx-pg-hero-title {
  margin: 0;
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: clamp(30px, 4vw, 48px);
  font-weight: 800;
  line-height: 1.07;
  letter-spacing: -1.6px;
}

.nyx-pg .nyx-pg-title-accent {
  color: #ff5c7a;
  text-shadow: 0 8px 34px rgba(255, 77, 109, 0.45);
}

.nyx-pg .nyx-pg-hero-desc {
  max-width: 560px;
  margin: 14px 0 0;
  color: rgba(226, 232, 240, 0.78);
  font-size: 14.5px;
  line-height: 1.7;
}

.nyx-pg .nyx-pg-hero-side {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 216px;
  flex-shrink: 0;
}

.nyx-pg .nyx-pg-hero-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(10px);
}

.nyx-pg .nyx-pg-hero-stat-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  background: rgba(230, 57, 80, 0.24);
  color: #ff8fa3;
}

.nyx-pg .nyx-pg-hero-stat-icon svg {
  font-size: 19px;
}

.nyx-pg .nyx-pg-hero-stat strong {
  display: block;
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.1;
}

.nyx-pg .nyx-pg-hero-stat small {
  display: block;
  margin-top: 2px;
  color: rgba(226, 232, 240, 0.68);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.nyx-pg .nyx-pg-hero-progress {
  min-width: 216px;
  padding: 13px 15px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(10px);
}

.nyx-pg .nyx-pg-hero-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  color: rgba(226, 232, 240, 0.75);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.nyx-pg .nyx-pg-hero-progress-head strong {
  color: #ffffff;
  font-size: 12px;
}

.nyx-pg .nyx-pg-hero-progress-track {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
}

.nyx-pg .nyx-pg-hero-progress-track span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #ff4d6d, #ffb35c);
}

/* ---------- Buttons ---------- */

.nyx-pg .nyx-pg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 20px;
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
    color 0.24s ease,
    opacity 0.24s ease;
}

.nyx-pg .nyx-pg-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.nyx-pg .nyx-pg-btn:active:not(:disabled) {
  transform: translateY(0) scale(0.985);
}

.nyx-pg .nyx-pg-btn:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

.nyx-pg .nyx-pg-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.nyx-pg .nyx-pg-btn svg {
  width: 18px;
  height: 18px;
  font-size: 18px;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.nyx-pg .nyx-pg-btn:hover:not(:disabled) svg:last-child {
  transform: translateX(3px);
}

.nyx-pg .nyx-pg-btn-red {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 16px 32px -14px rgba(230, 57, 80, 0.75);
}

.nyx-pg .nyx-pg-btn-red:hover:not(:disabled) {
  background: linear-gradient(135deg, #ff5d7b 0%, #ee2f53 100%);
  box-shadow: 0 20px 38px -14px rgba(230, 57, 80, 0.85);
}

/* ---------- Form primitives ---------- */

.nyx-pg .nyx-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.nyx-pg .nyx-field-label {
  display: block;
  margin: 0;
  color: #39465c;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.5px;
  line-height: 1.3;
  text-transform: uppercase;
}

.nyx-pg .nyx-req {
  color: var(--nyx-primary);
}

.nyx-pg .nyx-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.nyx-pg .nyx-input-icon {
  position: absolute;
  left: 14px;
  color: #8a95a8;
  font-size: 19px !important;
  pointer-events: none;
}

.nyx-pg .nyx-input {
  width: 100%;
  height: 48px;
  min-width: 0;
  padding: 0 14px;
  border: 1px solid #dfe6f0;
  border-radius: 12px;
  outline: none;
  background: #f7f9fc;
  color: var(--nyx-ink);
  font: inherit;
  font-size: 13.5px;
  font-weight: 500;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.nyx-pg .nyx-input::placeholder {
  color: #98a3b5;
}

.nyx-pg .nyx-input:hover {
  border-color: #cdd7e5;
}

.nyx-pg .nyx-input:focus {
  border-color: var(--nyx-primary);
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.11);
}

.nyx-pg .nyx-input-has-icon {
  padding-left: 42px;
}

.nyx-pg .nyx-input-has-action {
  padding-right: 46px;
}

.nyx-pg .nyx-input-action {
  position: absolute;
  right: 6px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #7c889c;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.nyx-pg .nyx-input-action:hover {
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-pg .nyx-input-action:focus-visible {
  outline: 2px solid rgba(230, 57, 80, 0.45);
  outline-offset: 1px;
}

.nyx-pg .nyx-input-action svg {
  font-size: 19px;
}

.nyx-pg .nyx-link-btn {
  padding: 0;
  border: 0;
  background: none;
  color: var(--nyx-primary-dark);
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: color 0.2s ease;
}

.nyx-pg .nyx-link-btn:hover {
  color: var(--nyx-primary);
  text-decoration: underline;
}

.nyx-pg .nyx-link-btn:focus-visible {
  outline: 2px solid rgba(230, 57, 80, 0.45);
  outline-offset: 2px;
  border-radius: 4px;
}

/* ---------- Skeletons / keyframes ---------- */

.nyx-pg .nyx-pg-skeleton {
  border-radius: 10px;
  background: linear-gradient(100deg, #e9edf3 20%, #f7f9fc 40%, #e9edf3 60%);
  background-size: 200% 100%;
  animation: nyxPgShimmer 1.4s linear infinite;
}

@keyframes nyxPgShimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}

@keyframes nyxPgPulse {
  0% { transform: scale(0.72); opacity: 0.9; }
  70% { transform: scale(1.6); opacity: 0; }
  100% { opacity: 0; }
}

@keyframes nyxPgGlowDrift {
  from { transform: translate3d(-18px, -10px, 0) scale(1); }
  to { transform: translate3d(18px, 14px, 0) scale(1.08); }
}

/* ---------- Responsive ---------- */

@media (max-width: 900px) {
  .nyx-pg .nyx-pg-hero {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
    padding: 30px 26px;
  }

  .nyx-pg .nyx-pg-hero-side {
    flex-direction: row;
    flex-wrap: wrap;
    min-width: 0;
  }

  .nyx-pg .nyx-pg-hero-stat,
  .nyx-pg .nyx-pg-hero-progress {
    flex: 1 1 180px;
    min-width: 0;
  }
}

@media (max-width: 600px) {
  .nyx-pg {
    padding: 10px 4px 36px;
  }

  .nyx-pg .nyx-pg-hero {
    margin-bottom: 16px;
    padding: 26px 20px;
    border-radius: 20px;
  }

  .nyx-pg .nyx-pg-hero-title {
    font-size: 30px;
    letter-spacing: -1px;
  }

  .nyx-pg .nyx-pg-hero-desc {
    font-size: 13.5px;
    line-height: 1.65;
  }

  .nyx-pg .nyx-pg-hero-court {
    right: -190px;
    width: 460px;
  }

  .nyx-pg .nyx-pg-hero-stat {
    padding: 10px 12px;
  }

  .nyx-pg .nyx-pg-hero-stat strong {
    font-size: 17px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-pg .nyx-pg-live-dot::after,
  .nyx-pg .nyx-pg-skeleton,
  .nyx-pg .nyx-pg-hero-glow {
    animation: none;
  }

  .nyx-pg .nyx-pg-btn {
    transition: none;
  }

  .nyx-pg .nyx-pg-btn:hover:not(:disabled) {
    transform: none;
  }
}
`;

export function PageHero({
  eyebrow,
  tag,
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section className={`nyx-pg-hero ${className}`.trim()}>
      <div className="nyx-pg-hero-bg" aria-hidden="true">
        <span className="nyx-pg-hero-glow nyx-pg-hero-glow-a" />
        <span className="nyx-pg-hero-glow nyx-pg-hero-glow-b" />
        <div className="nyx-pg-hero-grid" />
        <PageCourtLines className="nyx-pg-hero-court" />
      </div>

      <div className="nyx-pg-hero-copy">
        <div className="nyx-pg-eyebrow">
          <span className="nyx-pg-live-dot" />
          {eyebrow}
          {tag ? <span className="nyx-pg-eyebrow-tag">{tag}</span> : null}
        </div>

        <h1 className="nyx-pg-hero-title">{title}</h1>

        {description ? (
          <p className="nyx-pg-hero-desc">{description}</p>
        ) : null}
      </div>

      {children ? <div className="nyx-pg-hero-side">{children}</div> : null}
    </section>
  );
}
