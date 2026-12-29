import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowBackRounded,
  CalendarMonthOutlined,
  EmojiEventsOutlined,
  FormatListNumberedOutlined,
  InfoOutlined,
  LocationOnOutlined,
  PersonOutlined,
} from "@mui/icons-material";
import Overview from "./PublicOverviewPage";
import Events from "./EventsPage";
import BracketsSchedule from "../../draws/pages/BracketsPage";
import { getTournament } from "../api/tournamentApi";
import { resolveApiAssetUrl } from "../../../core/api/apiClient";
import NyxLoading from "../../../core/components/NyxLoading";
import PublicErrorState from "../../../core/components/PublicErrorState";
import { PUBLIC_PAGE_CSS } from "../../../core/components/PublicPageKit";
import PageCourtLines from "../../../core/components/PageCourtLines";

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

function mapTournamentDetails(data) {
  const categories = data.categories || [];
  const venues = data.venues || [];
  const entryStatuses = categories.map((item) => item.entryStatus);
  const startDate = formatTournamentDate(data.startDate);
  const endDate = formatTournamentDate(data.endDate);
  const registrationStatus = entryStatuses.includes("open")
    ? "Registration Open"
    : entryStatuses.includes("closing_soon")
      ? "Registration Closing Soon"
      : "Registration Closed";

  return {
    ...data,
    categories,
    venues,
    rules: data.rules || [],
    image: resolveApiAssetUrl(data.bannerUrl),
    status: registrationStatus,
    discipline:
      categories
        .map((item) => `${item.categoryName} (${item.categoryCode})`)
        .join(", ") || "No categories",
    date: startDate === endDate ? startDate : `${startDate} – ${endDate}`,
    court: venues
      .map((venue) => [venue.venueName, venue.address].filter(Boolean).join(", "))
      .filter(Boolean)
      .join(" · "),
    points: `${Number(data.rankingPointsPool || 0).toLocaleString()} PTS`,
    entryFee: `${Number(categories[0]?.entryFee || 0).toLocaleString()} MMK`,
  };
}

function getStatusTone(status = "") {
  const normalized = String(status).toLowerCase();
  if (normalized.includes("closing soon")) return "is-soon";
  if (normalized.includes("open")) return "is-open";
  return "is-closed";
}

const DETAIL_TABS = [
  { id: "overview", label: "Overview", icon: InfoOutlined },
  {
    id: "categories",
    label: "Events & Categories",
    icon: FormatListNumberedOutlined,
  },
  {
    id: "brackets",
    label: "Brackets & Schedule",
    icon: CalendarMonthOutlined,
  },
];

const DETAILS_CSS = `
/* ---------- Tournament details shell ---------- */
.nyx-pg .td-container {
  max-width: 1260px;
}

.nyx-pg .td-hero {
  min-height: 300px;
  padding: 42px 46px;
}

.nyx-pg .td-hero .nyx-pg-hero-copy {
  max-width: 720px;
}

.nyx-pg .td-hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: tdHeroImgIn 1400ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.nyx-pg .td-hero-veil {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(102deg, rgba(6, 11, 25, 0.96) 0%, rgba(8, 16, 36, 0.88) 46%, rgba(12, 20, 42, 0.66) 100%),
    radial-gradient(680px 340px at 82% 18%, rgba(230, 57, 80, 0.28), transparent 70%);
}

.nyx-pg .td-hero .nyx-pg-hero-title {
  max-width: 780px;
  overflow-wrap: anywhere;
}

.nyx-pg .td-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 13px;
  padding: 5px 12px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.5px;
  line-height: 1.35;
  text-transform: uppercase;
  backdrop-filter: blur(8px);
}

.nyx-pg .td-status::before {
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  border-radius: 50%;
  background: currentColor;
  content: "";
}

.nyx-pg .td-status.is-open {
  border-color: rgba(52, 211, 153, 0.4);
  background: rgba(15, 157, 118, 0.22);
  color: #6ee7b7;
}

.nyx-pg .td-status.is-soon {
  border-color: rgba(251, 191, 36, 0.42);
  background: rgba(217, 154, 31, 0.24);
  color: #fcd34d;
}

.nyx-pg .td-status.is-closed {
  border-color: rgba(255, 77, 109, 0.42);
  background: rgba(230, 57, 80, 0.24);
  color: #ffa1b3;
}

.nyx-pg .td-hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin-top: 16px;
  color: rgba(226, 232, 240, 0.86);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
}

.nyx-pg .td-hero-meta span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-pg .td-hero-meta svg {
  flex-shrink: 0;
  color: #ff7a92;
  font-size: 18px;
}

.nyx-pg .td-hero-side {
  gap: 12px;
  min-width: 230px;
}

.nyx-pg .td-hero .nyx-pg-hero-stat {
  padding: 14px 16px;
}

.nyx-pg .td-hero-stat-copy {
  display: block;
  min-width: 0;
}

.nyx-pg .td-hero .nyx-pg-hero-stat strong {
  font-size: 20px;
  overflow-wrap: anywhere;
}

.nyx-pg .td-hero .nyx-pg-hero-stat small {
  letter-spacing: 0.5px;
}

/* ---------- Tabs ---------- */
.nyx-pg .td-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 18px;
  padding: 6px;
  overflow-x: auto;
  border: 1px solid var(--nyx-border);
  border-radius: 16px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -38px rgba(15, 23, 42, 0.42);
  scrollbar-width: none;
}

.nyx-pg .td-tabs::-webkit-scrollbar {
  display: none;
}

.nyx-pg .td-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex: 1 0 auto;
  padding: 12px 18px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: #5c687c;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.22s ease,
    color 0.22s ease,
    box-shadow 0.22s ease,
    transform 0.22s ease;
}

.nyx-pg .td-tab svg {
  font-size: 18px;
}

.nyx-pg .td-tab:hover {
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-pg .td-tab.is-active {
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 12px 24px -14px rgba(230, 57, 80, 0.82);
}

.nyx-pg .td-tab:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

/* ---------- Shared cards & pieces ---------- */
.nyx-pg .td-card {
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-pg .td-card-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.nyx-pg .td-card-head-split {
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
}

.nyx-pg .td-card-head-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.nyx-pg .td-card-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: 1px solid #f6d9df;
  border-radius: 12px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-pg .td-card-icon svg {
  font-size: 20px;
}

.nyx-pg .td-card-title {
  margin: 0 0 4px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.2px;
}

.nyx-pg .td-card-desc {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12.5px;
  line-height: 1.55;
}

.nyx-pg .td-prose {
  margin: 0 0 16px;
  color: #4a566b;
  font-size: 13.5px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.nyx-pg .td-empty {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12.5px;
  line-height: 1.6;
}

.nyx-pg .td-tag {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border: 1px solid #e4e9f1;
  border-radius: 999px;
  background: #ffffff;
  color: #52607a;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.25;
  white-space: nowrap;
}

.nyx-pg .td-tag.is-red {
  border-color: #f6d9df;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

/* ---------- Overview tab ---------- */
.nyx-pg .td-overview {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
}

.nyx-pg .td-col {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.nyx-pg .td-rules {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.nyx-pg .td-rule {
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 14px;
  border: 1px solid #edf1f6;
  border-radius: 14px;
  background: #f8fafc;
}

.nyx-pg .td-rule-num {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 9px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font-size: 10.5px;
  font-weight: 800;
}

.nyx-pg .td-rule h4 {
  margin: 0 0 3px;
  color: var(--nyx-ink);
  font-size: 13px;
  font-weight: 800;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.nyx-pg .td-rule p {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.nyx-pg .td-points-body {
  display: grid;
  gap: 10px;
  max-height: min(60vh, 480px);
  padding-right: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.nyx-pg .td-points-group {
  padding: 14px;
  border: 1px solid #edf1f6;
  border-radius: 14px;
  background: #f8fafc;
}

.nyx-pg .td-points-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  margin-bottom: 10px;
}

.nyx-pg .td-points-head h4 {
  margin: 0;
  color: var(--nyx-ink);
  font-size: 13.5px;
  font-weight: 800;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.nyx-pg .td-tier-list {
  display: grid;
  gap: 6px;
}

.nyx-pg .td-tier {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid #edf1f6;
  border-radius: 10px;
  background: #ffffff;
}

.nyx-pg .td-tier-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--nyx-ink);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
}

.nyx-pg .td-tier-label svg {
  flex-shrink: 0;
  color: var(--nyx-gold);
  font-size: 17px;
}

.nyx-pg .td-tier-pts {
  flex-shrink: 0;
  color: var(--nyx-primary-dark);
  font-family: "Outfit", sans-serif;
  font-size: 13.5px;
  font-weight: 800;
  white-space: nowrap;
}

.nyx-pg .td-cat-list {
  display: grid;
  gap: 10px;
}

.nyx-pg .td-cat-tile {
  min-width: 0;
  padding: 13px 14px;
  border: 1px solid #edf1f6;
  border-radius: 14px;
  background: #f8fafc;
}

.nyx-pg .td-cat-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.nyx-pg .td-code-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 7px;
  background: var(--nyx-navy);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.5px;
  line-height: 1.4;
  white-space: nowrap;
}

.nyx-pg .td-entry-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  line-height: 1.3;
  white-space: nowrap;
}

.nyx-pg .td-entry-pill.is-open {
  border-color: #c9efe1;
  background: var(--nyx-green-soft);
  color: #0b7a5c;
}

.nyx-pg .td-entry-pill.is-soon {
  border-color: #f4e0b6;
  background: var(--nyx-gold-soft);
  color: #9a6a0c;
}

.nyx-pg .td-entry-pill.is-closed {
  border-color: #f8c9d3;
  background: #feecef;
  color: #a11433;
}

.nyx-pg .td-cat-tile h4 {
  margin: 0 0 3px;
  color: var(--nyx-ink);
  font-size: 13.5px;
  font-weight: 800;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.nyx-pg .td-cat-tile p {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

/* ---------- Events tab ---------- */
.nyx-pg .td-events {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.nyx-pg .td-events-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 20px 22px;
}

.nyx-pg .td-events-head .td-card-head {
  margin-bottom: 0;
}

.nyx-pg .td-count-badge {
  display: inline-flex;
  align-items: center;
  padding: 8px 14px;
  border-radius: 10px;
  background: var(--nyx-navy);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.2;
  white-space: nowrap;
}

.nyx-pg .td-event-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 18px;
}

.nyx-pg .td-event-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.nyx-pg .td-event-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.nyx-pg .td-event-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.nyx-pg .td-event-code {
  display: grid;
  place-items: center;
  min-width: 48px;
  height: 38px;
  padding: 0 12px;
  flex-shrink: 0;
  border-radius: 11px;
  background: var(--nyx-navy);
  color: #ffffff;
  font-family: "Outfit", sans-serif;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.4px;
}

.nyx-pg .td-event-title {
  margin: 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.nyx-pg .td-fact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 14px;
  border: 1px solid #edf1f6;
  border-radius: 14px;
  background: #f8fafc;
}

.nyx-pg .td-fact {
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid #eef2f7;
  border-radius: 11px;
  background: #ffffff;
}

.nyx-pg .td-fact.is-wide {
  grid-column: 1 / -1;
}

.nyx-pg .td-fact-label {
  margin-bottom: 4px;
  color: #7b8799;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.7px;
  line-height: 1.3;
}

.nyx-pg .td-fact-value {
  color: var(--nyx-ink);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.nyx-pg .td-fact-value.is-points {
  color: var(--nyx-primary-dark);
}

.nyx-pg .td-fact-value.is-entry {
  color: #0b7a5c;
}

.nyx-pg .td-fact-value.is-entry.is-closed {
  color: #a11433;
}

.nyx-pg .td-fact-value.is-entry.is-soon {
  color: #9a6a0c;
}

.nyx-pg .td-tier-mini {
  display: grid;
  gap: 5px;
  margin-top: 2px;
}

.nyx-pg .td-tier-mini-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: var(--nyx-ink);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.4;
}

.nyx-pg .td-tier-mini-row span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-pg .td-tier-mini-row span:last-child {
  flex-shrink: 0;
  color: var(--nyx-primary-dark);
  font-weight: 800;
  white-space: nowrap;
}

.nyx-pg .td-event-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid #eef2f7;
}

.nyx-pg .td-enroll-btn {
  min-height: 44px;
  padding: 0 20px;
  font-size: 12.5px;
  letter-spacing: 0.2px;
  white-space: normal;
}

.nyx-pg .td-enroll-btn:disabled {
  border-color: transparent;
  background: #9ca3af;
  box-shadow: none;
  opacity: 0.82;
}

.nyx-pg .td-ineligible {
  color: #b91c1c;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.4;
}

/* ---------- Brackets & schedule tab ---------- */
.nyx-pg .td-brackets {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.nyx-pg .td-brackets-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px 18px;
  padding: 20px 22px;
}

.nyx-pg .td-brackets-toolbar .td-card-head {
  flex: 1 1 300px;
  margin-bottom: 0;
}

.nyx-pg .td-brackets-controls {
  display: flex;
  flex: 0 1 auto;
  align-items: flex-end;
  flex-wrap: nowrap;
  gap: 10px;
}

.nyx-pg .td-select-field {
  flex: 0 1 240px;
  min-width: 190px;
}

.nyx-pg .td-select-wrap select {
  padding-right: 38px;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}

.nyx-pg .td-select-wrap select:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.nyx-pg .td-select-caret {
  position: absolute;
  right: 11px;
  color: #7c889c;
  font-size: 20px !important;
  pointer-events: none;
}

.nyx-pg .td-ghost-btn {
  min-height: 48px;
  padding: 0 16px;
  border: 1px solid #dfe6f0;
  background: #f7f9fc;
  color: #39465c;
  font-size: 12.5px;
}

.nyx-pg .td-ghost-btn:hover:not(:disabled) {
  border-color: #f0b9c5;
  background: #fff6f8;
  color: var(--nyx-primary-dark);
}

.nyx-pg .td-ghost-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.nyx-pg .td-state-card {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 26px;
  text-align: center;
}

.nyx-pg .td-empty-card {
  display: block;
  margin: 0;
  padding: 24px;
  border: 1px dashed #d8e0eb;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--nyx-muted);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.55;
  text-align: center;
}

.nyx-pg .td-round-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.nyx-pg .td-round-chip {
  display: inline-flex;
  align-items: center;
  padding: 8px 14px;
  border: 1px solid #dfe6f0;
  border-radius: 999px;
  background: #ffffff;
  color: #4c5a70;
  font: inherit;
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.2;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.nyx-pg .td-round-chip:hover {
  border-color: #f0b9c5;
  background: #fff6f8;
  color: var(--nyx-primary-dark);
  transform: translateY(-1px);
}

.nyx-pg .td-round-chip.is-active {
  border-color: transparent;
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 10px 20px -12px rgba(230, 57, 80, 0.8);
}

.nyx-pg .td-round-chip:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

.nyx-pg .td-round-section {
  padding: 20px 22px;
}

.nyx-pg .td-round-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-bottom: 14px;
}

.nyx-pg .td-round-head h3 {
  margin: 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.3;
}

.nyx-pg .td-match-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.nyx-pg .td-match-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid #edf1f6;
  border-radius: 14px;
  background: #f8fafc;
}

.nyx-pg .td-match-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  margin-bottom: 10px;
  color: #6b7789;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.4;
}

.nyx-pg .td-match-no {
  color: var(--nyx-primary-dark);
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.nyx-pg .td-match-meta {
  font-weight: 700;
  overflow-wrap: anywhere;
  text-transform: capitalize;
}

.nyx-pg .td-match-sides {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.nyx-pg .td-match-side {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid #e8edf4;
  border-radius: 10px;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

.nyx-pg .td-match-side.is-winner {
  border-color: #bfe9da;
  background: #eafaf4;
  color: #0b6b51;
  font-weight: 800;
}

.nyx-pg .td-match-player {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-pg .td-match-scores {
  display: inline-flex;
  gap: 8px;
  flex-shrink: 0;
  color: #5d6b80;
  font-size: 11.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.nyx-pg .td-match-side.is-winner .td-match-scores {
  color: #0b6b51;
}

.nyx-pg .td-match-scores span {
  min-width: 18px;
  text-align: right;
}

/* ---------- Loading / error states ---------- */
.nyx-pg .td-state {
  display: grid;
  min-height: 66vh;
  place-items: center;
  padding: 24px 0 40px;
}

.nyx-pg .td-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 66vh;
  padding: 36px 0 48px;
}

.nyx-pg .td-error .nyx-error-state {
  width: 100%;
  max-width: 780px;
}

.nyx-pg .td-back-btn {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid #dfe6f0;
  background: #ffffff;
  color: #39465c;
  font-size: 12.5px;
}

.nyx-pg .td-back-btn:hover {
  border-color: #f0b9c5;
  background: #fff6f8;
  color: var(--nyx-primary-dark);
}

.nyx-pg .td-back-btn:hover svg {
  transform: translateX(-3px);
}

@keyframes tdHeroImgIn {
  from {
    opacity: 0.75;
    transform: scale(1.06);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* ---------- Responsive ---------- */
@media (max-width: 1080px) {
  .nyx-pg .td-event-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1020px) {
  .nyx-pg .td-overview {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .nyx-pg .td-hero {
    padding: 34px 28px;
  }

  .nyx-pg .td-hero-side {
    flex-direction: row;
    flex-wrap: wrap;
    min-width: 0;
  }

  .nyx-pg .td-hero-side .nyx-pg-hero-stat {
    flex: 1 1 200px;
    min-width: 0;
  }

  .nyx-pg .td-match-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .nyx-pg .td-hero {
    padding: 28px 20px;
  }

  .nyx-pg .td-hero .nyx-pg-hero-title {
    font-size: 30px;
    letter-spacing: -1px;
  }

  .nyx-pg .td-hero-meta {
    gap: 8px 16px;
    font-size: 12.5px;
  }

  .nyx-pg .td-card {
    padding: 16px;
    border-radius: 18px;
  }

  .nyx-pg .td-events-head,
  .nyx-pg .td-brackets-toolbar,
  .nyx-pg .td-round-section {
    padding: 16px;
  }

  .nyx-pg .td-rules {
    grid-template-columns: 1fr;
  }

  .nyx-pg .td-tab {
    padding: 11px 14px;
    font-size: 12.5px;
  }

  .nyx-pg .td-event-card {
    gap: 14px;
  }

  .nyx-pg .td-brackets-controls {
    flex: 1 1 100%;
    flex-wrap: wrap;
  }

  .nyx-pg .td-select-field {
    flex: 1 1 100%;
    min-width: 0;
  }

  .nyx-pg .td-ghost-btn {
    flex: 1 1 100%;
  }
}

@media (max-width: 600px) {
  .nyx-pg .td-tabs {
    flex-direction: column;
    gap: 5px;
    overflow-x: visible;
  }

  .nyx-pg .td-tab {
    justify-content: flex-start;
    width: 100%;
    padding: 11px 14px;
    font-size: 12.5px;
  }
}

@media (max-width: 520px) {
  .nyx-pg .td-fact-grid {
    grid-template-columns: 1fr;
    padding: 10px;
  }

  .nyx-pg .td-event-title {
    font-size: 16px;
  }

  .nyx-pg .td-event-title-wrap {
    align-items: flex-start;
  }

  .nyx-pg .td-event-foot {
    flex-direction: column;
    align-items: stretch;
  }

  .nyx-pg .td-enroll-btn {
    width: 100%;
  }

  .nyx-pg .td-count-badge {
    padding: 7px 12px;
  }

  .nyx-pg .td-points-body {
    max-height: 420px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-pg .td-hero-img,
  .nyx-pg .td-tab,
  .nyx-pg .td-round-chip {
    animation: none;
    transition: none;
  }

  .nyx-pg .td-tab:hover,
  .nyx-pg .td-round-chip:hover,
  .nyx-pg .td-back-btn:hover svg {
    transform: none;
  }
}
`;

export default function TournamentDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadTournament() {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getTournament(id);
        if (!cancelled) setTournament(mapTournamentDetails(data));
      } catch (error) {
        if (!cancelled) {
          setTournament(null);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load tournament details.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTournament();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const handleEnroll = () => {
    navigate(`/register`, { state: { tournament } });
  };

  if (loading) {
    return (
      <main className="nyx-pg td-page">
        <style>{`${PUBLIC_PAGE_CSS}\n${DETAILS_CSS}`}</style>
        <div className="nyx-pg-container td-container td-state">
          <NyxLoading label="Loading tournament details..." fullPage />
        </div>
      </main>
    );
  }

  if (loadError || !tournament) {
    return (
      <main className="nyx-pg td-page">
        <style>{`${PUBLIC_PAGE_CSS}\n${DETAILS_CSS}`}</style>
        <div className="nyx-pg-container td-container">
          <div className="td-error">
            <PublicErrorState
              title="Tournament details couldn't load"
              description={
                loadError ||
                "We couldn't find this tournament. It may have been removed or isn't published yet."
              }
              retryLabel="Try again"
              onRetry={() => setReloadKey((key) => key + 1)}
            />
            <button
              type="button"
              className="nyx-pg-btn td-back-btn"
              onClick={() => navigate("/tournaments")}
            >
              <ArrowBackRounded aria-hidden="true" />
              Back to tournaments
            </button>
          </div>
        </div>
      </main>
    );
  }

  const statusTone = getStatusTone(tournament.status);

  return (
    <main className="nyx-pg td-page">
      <style>{`${PUBLIC_PAGE_CSS}\n${DETAILS_CSS}`}</style>

      <div className="nyx-pg-container td-container">
        {/* Hero band */}
        <section className="nyx-pg-hero td-hero nyx-enter">
          <div className="nyx-pg-hero-bg" aria-hidden="true">
            {tournament.image && (
              <img
                className="td-hero-img"
                src={tournament.image}
                alt=""
                loading="eager"
              />
            )}
            {tournament.image && <span className="td-hero-veil" />}
            <span className="nyx-pg-hero-glow nyx-pg-hero-glow-a" />
            <span className="nyx-pg-hero-glow nyx-pg-hero-glow-b" />
            <div className="nyx-pg-hero-grid" />
            <PageCourtLines className="nyx-pg-hero-court" />
          </div>

          <div className="nyx-pg-hero-copy td-hero-copy">
            <div className="nyx-pg-eyebrow">
              <span className="nyx-pg-live-dot" />
              OFFICIAL NYX CIRCUIT
              <span className="nyx-pg-eyebrow-tag">
                {tournament.categories.length} Categories
              </span>
            </div>

            <span className={`td-status ${statusTone}`}>
              {tournament.status}
            </span>

            <h1 className="nyx-pg-hero-title">{tournament.title}</h1>

            <div className="td-hero-meta">
              <span>
                <CalendarMonthOutlined aria-hidden="true" />
                {tournament.date}
              </span>
              {tournament.court ? (
                <span>
                  <LocationOnOutlined aria-hidden="true" />
                  {tournament.court}
                </span>
              ) : null}
            </div>
          </div>

          <div className="nyx-pg-hero-side td-hero-side">
            <div className="nyx-pg-hero-stat td-hero-stat">
              <span className="nyx-pg-hero-stat-icon" aria-hidden="true">
                <EmojiEventsOutlined />
              </span>
              <span className="td-hero-stat-copy">
                <strong>{tournament.points}</strong>
                <small>Ranking pool</small>
              </span>
            </div>
            <div className="nyx-pg-hero-stat td-hero-stat">
              <span className="nyx-pg-hero-stat-icon" aria-hidden="true">
                <PersonOutlined />
              </span>
              <span className="td-hero-stat-copy">
                <strong>{tournament.entryFee}</strong>
                <small>Entry fee · per player</small>
              </span>
            </div>
          </div>
        </section>

        {/* Tournament detail tabs */}
        <div
          className="td-tabs nyx-enter"
          style={{ "--nyx-enter-order": 1 }}
          role="group"
          aria-label="Tournament details sections"
        >
          {DETAIL_TABS.map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`td-tab ${activeTab === tab.id ? "is-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
              >
                <TabIcon aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Dynamic Tab Components */}
        <div key={activeTab} className="nyx-tab-panel nyx-view-enter">
          {activeTab === "overview" && (
            <Overview tournament={tournament} onEnroll={handleEnroll} />
          )}
          {activeTab === "categories" && <Events tournament={tournament} />}
          {activeTab === "brackets" && (
            <BracketsSchedule
              key={String(tournament.id)}
              tournament={tournament}
            />
          )}
        </div>
      </div>
    </main>
  );
}
