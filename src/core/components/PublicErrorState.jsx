import { CloudOffRounded, RefreshRounded } from "@mui/icons-material";

/**
 * Friendly, animated error panel for public pages.
 * Pass `onRetry` whenever the failed request can safely be repeated.
 */
export default function PublicErrorState({
  title = "We couldn't load this right now",
  description = "The NYX service didn't respond. Check your internet connection and try again.",
  onRetry,
  retryLabel = "Try again",
  compact = false,
  className = "",
  id,
}) {
  return (
    <div
      id={id}
      className={`nyx-error-state ${compact ? "is-compact" : ""} ${className}`.trim()}
      role="alert"
      aria-atomic="true"
    >
      <div className="nyx-error-art" aria-hidden="true">
        <span className="nyx-error-wave nyx-error-wave-a" />
        <span className="nyx-error-wave nyx-error-wave-b" />
        <span className="nyx-error-dot nyx-error-dot-a" />
        <span className="nyx-error-dot nyx-error-dot-b" />
        <span className="nyx-error-orb">
          <CloudOffRounded />
        </span>
      </div>

      <div className="nyx-error-copy">
        <span className="nyx-error-kicker">Connection interrupted</span>
        <p className="nyx-error-title">{title}</p>
        <p className="nyx-error-description">{description}</p>

        {onRetry && (
          <button type="button" className="nyx-error-retry" onClick={onRetry}>
            <RefreshRounded aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
