import { useNavigate } from "react-router-dom";
import { FormatListNumberedOutlined } from "@mui/icons-material";
import { useAuth } from "../../auth/hooks/useAuth";
import { getAgeGroupLabel } from "../utils/ageGroup";
import { getPlayerCategoryIneligibility } from "../utils/playerCategoryEligibility";

function formatEntryFee(value) {
  if (value == null || value === "") return "Not specified";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${amount.toLocaleString()} MMK`
    : "Not specified";
}

function getPointFormatLabel(category) {
  const scoringRules =
    category.scoringRules ||
    category.configuration?.scoringRules ||
    category;
  const pointsToWin = Number(scoringRules.pointsToWin);
  const winningMargin = Number(scoringRules.winningMargin);
  const maxPoints = Number(scoringRules.maxPoints);

  if (
    !Number.isFinite(pointsToWin) ||
    !Number.isFinite(winningMargin) ||
    !Number.isFinite(maxPoints)
  ) {
    return "Not specified";
  }

  if (pointsToWin === 21 && winningMargin === 2 && maxPoints === 30) {
    return "Standard badminton (21 / 2 / 30)";
  }
  if (pointsToWin === 15 && winningMargin === 2 && maxPoints === 21) {
    return "Short format (15 / 2 / 21)";
  }
  return `Custom (${pointsToWin} / ${winningMargin} / ${maxPoints})`;
}

function getCategoryPointTiers(category) {
  if (!Array.isArray(category.pointTiers)) return [];
  return [...category.pointTiers].sort((first, second) => {
    const firstPosition = Number(first.position) || 0;
    const secondPosition = Number(second.position) || 0;
    return firstPosition - secondPosition;
  });
}

function getEntryTone(entryStatus) {
  if (entryStatus === "closed") return "is-closed";
  if (entryStatus === "closing_soon") return "is-soon";
  return "is-open";
}

export default function Events({ tournament }) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const isAuthenticated = Boolean(session?.token);
  const isPlayer = ["player", "user"].includes(
    session?.user?.role?.toLowerCase(),
  );

  const categoriesList = (tournament.categories || []).map((category) => ({
    id: category.id,
    code: category.categoryCode,
    name: category.categoryName,
    ageGroup: getAgeGroupLabel(category),
    entryFee: formatEntryFee(category.entryFee),
    eligibility: category.eligibilityCriteria || "Not specified",
    pointsPool: `${Number(category.pointsPool || 0).toLocaleString()} PTS`,
    pointFormat: getPointFormatLabel(category),
    pointTiers: getCategoryPointTiers(category),
    matchFormat: category.matchFormat || category.format || "Not specified",
    officialShuttle: [
      category.shuttleName,
      category.shuttleSpeed ? `Speed ${category.shuttleSpeed}` : "",
    ]
      .filter(Boolean)
      .join(" - ") || "Not specified",
    seedsProtected: category.seedCount
      ? `${category.seedCount} Seeded Positions`
      : "",
    pairingType: category.pairingType || "",
    ineligibilityReason: getPlayerCategoryIneligibility(
      category,
      session?.user,
    ),
    sourceCategory: category,
    entryStatus:
      category.entryStatus === "closed"
        ? "Enrollment Closed"
        : category.entryStatus === "closing_soon"
          ? "Closing Soon"
          : "Enrollment Open",
    entryTone: getEntryTone(category.entryStatus),
    btnText: `Enroll for ${category.categoryCode}`,
    isClosed: category.entryStatus === "closed",
  }));

  const handleEnrollClick = (category) => {
    if (!isPlayer || category.ineligibilityReason) return;
    navigate("/enroll", {
      state: { tournament, category: category.sourceCategory },
    });
  };

  return (
    <div className="td-events">
      {/* Header Bar with Dynamic Count */}
      <section
        className="td-card td-events-head nyx-enter"
        style={{ "--nyx-enter-order": 0 }}
        aria-labelledby="td-events-heading"
      >
        <div className="td-card-head">
          <span className="td-card-icon" aria-hidden="true">
            <FormatListNumberedOutlined />
          </span>
          <div>
            <h2 id="td-events-heading" className="td-card-title">
              Event Categories
            </h2>
            <p className="td-card-desc">
              Select an event category to inspect quota capacities, seed
              rankings, and entry requirements.
            </p>
          </div>
        </div>
        <span className="td-count-badge">
          {categoriesList.length} Categories
        </span>
      </section>

      {/* Categories Cards List */}
      {categoriesList.length === 0 ? (
        <p role="status" className="td-empty-card">
          No categories are configured for this tournament.
        </p>
      ) : (
        <div className="td-event-grid">
          {categoriesList.map((cat, idx) => (
            <article
              key={cat.id ?? idx}
              className="td-card td-event-card nyx-enter"
              style={{ "--nyx-enter-order": idx + 1 }}
            >
              {/* Top Title & Code */}
              <header className="td-event-head">
                <div className="td-event-title-wrap">
                  <span className="td-event-code">{cat.code}</span>
                  <h3 className="td-event-title">{cat.name}</h3>
                </div>
                <span className={`td-entry-pill ${cat.entryTone}`}>
                  {cat.entryStatus}
                </span>
              </header>

              {/* Category facts */}
              <div className="td-fact-grid">
                <div className="td-fact">
                  <div className="td-fact-label">AGE GROUP</div>
                  <div className="td-fact-value">{cat.ageGroup}</div>
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">ELIGIBILITY CRITERIA</div>
                  <div className="td-fact-value">{cat.eligibility}</div>
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">POINTS POOL</div>
                  <div className="td-fact-value is-points">
                    {cat.pointsPool}
                  </div>
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">POINT FORMAT</div>
                  <div className="td-fact-value">{cat.pointFormat}</div>
                </div>
                <div className="td-fact is-wide">
                  <div className="td-fact-label">CATEGORY POINT TIERS</div>
                  {cat.pointTiers.length === 0 ? (
                    <div className="td-fact-value">
                      No point tiers configured
                    </div>
                  ) : (
                    <div className="td-tier-mini">
                      {cat.pointTiers.map((tier, tierIndex) => {
                        const points =
                          tier.points == null || tier.points === ""
                            ? Number.NaN
                            : Number(tier.points);
                        return (
                          <div
                            key={
                              tier.id ??
                              `${tier.position ?? tierIndex}-${tier.label || tier.place || ""}`
                            }
                            className="td-tier-mini-row"
                          >
                            <span>
                              {tier.label ||
                                tier.place ||
                                `Place ${tierIndex + 1}`}
                            </span>
                            <span>
                              {Number.isFinite(points)
                                ? `${points.toLocaleString()} PTS`
                                : "Not specified"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">MATCH FORMAT</div>
                  <div className="td-fact-value">{cat.matchFormat}</div>
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">
                    CATEGORY ENTRY FEE (MMK)
                  </div>
                  <div className="td-fact-value">{cat.entryFee}</div>
                </div>
                <div className="td-fact">
                  <div className="td-fact-label">OFFICIAL SHUTTLE</div>
                  <div className="td-fact-value">{cat.officialShuttle}</div>
                </div>
                {cat.seedsProtected && (
                  <div className="td-fact">
                    <div className="td-fact-label">SEEDS PROTECTED</div>
                    <div className="td-fact-value">{cat.seedsProtected}</div>
                  </div>
                )}
                {cat.pairingType && (
                  <div className="td-fact">
                    <div className="td-fact-label">PAIRING TYPE</div>
                    <div className="td-fact-value">{cat.pairingType}</div>
                  </div>
                )}
                {cat.earlyVerify && (
                  <div className="td-fact">
                    <div className="td-fact-label">EARLY VERIFY</div>
                    <div className="td-fact-value">{cat.earlyVerify}</div>
                  </div>
                )}
                {cat.pairRule && (
                  <div className="td-fact">
                    <div className="td-fact-label">PAIR RULE</div>
                    <div className="td-fact-value">{cat.pairRule}</div>
                  </div>
                )}
                <div className="td-fact">
                  <div className="td-fact-label">ENTRY STATUS</div>
                  <div
                    className={`td-fact-value is-entry ${cat.entryTone}`}
                  >
                    {cat.entryStatus}
                  </div>
                </div>
              </div>

              {/* Enroll Button Row */}
              <footer className="td-event-foot">
                <button
                  type="button"
                  onClick={() => handleEnrollClick(cat)}
                  disabled={
                    cat.isClosed ||
                    !isPlayer ||
                    Boolean(cat.ineligibilityReason)
                  }
                  title={
                    !isAuthenticated
                      ? "Log in to enroll in this event."
                      : !isPlayer
                        ? "Tournament enrollment is available to player accounts only."
                        : cat.ineligibilityReason || undefined
                  }
                  className="nyx-pg-btn nyx-pg-btn-red td-enroll-btn"
                >
                  {cat.isClosed
                    ? "Enrollment Closed"
                    : !isAuthenticated
                      ? "Log in to Enroll"
                      : !isPlayer
                        ? "Players Only"
                        : cat.ineligibilityReason
                          ? "Not Eligible"
                          : cat.btnText}
                </button>
                {isPlayer && cat.ineligibilityReason && (
                  <span role="status" className="td-ineligible">
                    {cat.ineligibilityReason}
                  </span>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
