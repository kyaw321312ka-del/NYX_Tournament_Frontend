import {
  InfoOutlined,
  EmojiEventsOutlined,
  FormatListNumberedOutlined,
  LocationOnOutlined,
} from "@mui/icons-material";
import { getAgeGroupLabel } from "../utils/ageGroup";

function getCategoryCode(category) {
  return category.categoryCode || category.code || "";
}

function getEntryLabel(entryStatus) {
  if (entryStatus === "closing_soon") return "Closing Soon";
  if (entryStatus === "closed") return "Closed";
  return "Open";
}

function getEntryTone(entryStatus) {
  if (entryStatus === "closing_soon") return "is-soon";
  if (entryStatus === "closed") return "is-closed";
  return "is-open";
}

export default function Overview({ tournament }) {
  const categories = tournament.categories || [];
  const rules = tournament.rules || [];

  return (
    <div className="td-overview">
      <div className="td-col">
        {/* Tournament Overview & Official Rules */}
        <section
          className="td-card nyx-enter"
          style={{ "--nyx-enter-order": 0 }}
          aria-labelledby="td-overview-heading"
        >
          <div className="td-card-head">
            <span className="td-card-icon" aria-hidden="true">
              <InfoOutlined />
            </span>
            <div>
              <h2 id="td-overview-heading" className="td-card-title">
                Tournament Overview &amp; Official Rules
              </h2>
            </div>
          </div>

          <p className="td-prose">{tournament.description}</p>

          {rules.length > 0 ? (
            <div className="td-rules">
              {rules.map((rule, idx) => (
                <article
                  key={rule.id || `${rule.title}-${idx}`}
                  className="td-rule"
                >
                  <span className="td-rule-num" aria-hidden="true">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h4>{rule.title}</h4>
                    <p>{rule.description}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="td-empty">
              No official rules have been added to this tournament.
            </p>
          )}
        </section>

        {/* Leaderboard Points Allocation */}
        <section
          className="td-card nyx-enter"
          style={{ "--nyx-enter-order": 1 }}
          aria-labelledby="td-points-heading"
        >
          <div className="td-card-head td-card-head-split">
            <div className="td-card-head-main">
              <span className="td-card-icon" aria-hidden="true">
                <EmojiEventsOutlined />
              </span>
              <div>
                <h2 id="td-points-heading" className="td-card-title">
                  Leaderboard Points Allocation
                </h2>
              </div>
            </div>
            <span className="td-tag is-red">Pure Ranking Points</span>
          </div>

          {categories.length > 0 ? (
            <div className="td-points-body">
              {categories.map((category, categoryIndex) => (
                <div
                  key={category.id || `${category.categoryCode}-${categoryIndex}`}
                  className="td-points-group"
                >
                  <div className="td-points-head">
                    <h4>
                      {category.categoryName} ({category.categoryCode})
                    </h4>
                    <span className="td-tag">
                      Age group: {getAgeGroupLabel(category)}
                    </span>
                  </div>

                  {(category.pointTiers || []).length === 0 ? (
                    <p className="td-empty">
                      No leaderboard points configured.
                    </p>
                  ) : (
                    <div className="td-tier-list">
                      {category.pointTiers.map((tier, tierIndex) => (
                        <div
                          key={tier.id || `${tier.position}-${tierIndex}`}
                          className="td-tier"
                        >
                          <span className="td-tier-label">
                            <EmojiEventsOutlined aria-hidden="true" />
                            {tier.label}
                          </span>
                          <span className="td-tier-pts">
                            {Number(tier.points || 0).toLocaleString()} PTS
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="td-empty">No leaderboard points are configured.</p>
          )}
        </section>
      </div>

      <div className="td-col">
        {/* Included Categories & Draw Caps */}
        <section
          className="td-card nyx-enter"
          style={{ "--nyx-enter-order": 2 }}
          aria-labelledby="td-categories-heading"
        >
          <div className="td-card-head td-card-head-split">
            <div className="td-card-head-main">
              <span className="td-card-icon" aria-hidden="true">
                <FormatListNumberedOutlined />
              </span>
              <div>
                <h2 id="td-categories-heading" className="td-card-title">
                  Included Categories
                </h2>
              </div>
            </div>
            <span className="td-tag">{categories.length} Events Active</span>
          </div>

          {categories.length > 0 ? (
            <div className="td-cat-list">
              {categories.map((cat, idx) => (
                <article key={cat.id || idx} className="td-cat-tile">
                  <div className="td-cat-tile-top">
                    <span className="td-code-chip">{getCategoryCode(cat)}</span>
                    <span
                      className={`td-entry-pill ${getEntryTone(cat.entryStatus)}`}
                    >
                      {getEntryLabel(cat.entryStatus)}
                    </span>
                  </div>
                  <h4>{cat.categoryName}</h4>
                  <p>
                    {cat.pairingType} • {cat.seedCount} seeded positions
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="td-empty">
              No categories are configured for this tournament.
            </p>
          )}
        </section>

        {/* Location Address */}
        <section
          className="td-card nyx-enter"
          style={{ "--nyx-enter-order": 3 }}
          aria-labelledby="td-location-heading"
        >
          <div className="td-card-head">
            <span className="td-card-icon" aria-hidden="true">
              <LocationOnOutlined />
            </span>
            <div>
              <h2 id="td-location-heading" className="td-card-title">
                Location Address
              </h2>
            </div>
          </div>
          <p className="td-prose" style={{ marginBottom: 0, fontWeight: 600 }}>
            {tournament.court}
          </p>
        </section>
      </div>
    </div>
  );
}
