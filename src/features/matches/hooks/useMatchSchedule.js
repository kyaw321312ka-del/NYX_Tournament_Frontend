import { useState } from "react";
import {
  getMatchScheduleHistory,
  saveMatchSchedule,
} from "../api/matchesApi";

function toLocalDateTimeInput(value) {
  if (!value) return { date: "", time: "" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  return { date: localDate.slice(0, 10), time: localDate.slice(11, 16) };
}

function messageFrom(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export function useMatchSchedule() {
  const [match, setMatch] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [reason, setReason] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function openScheduleEditor(drawId, selectedMatch) {
    const matchId = selectedMatch?.id ?? selectedMatch?.matchId;
    if (!drawId || matchId == null) {
      setError("This match has no ID; its schedule cannot be changed.");
      return;
    }

    const localDateTime = toLocalDateTimeInput(selectedMatch.scheduledAt);
    setMatch(selectedMatch);
    setDate(localDateTime.date);
    setTime(localDateTime.time);
    setLocation(selectedMatch.location || "");
    setReason("");
    setHistory([]);
    setHistoryError("");
    setError("");
    setHistoryLoading(true);
    try {
      setHistory(await getMatchScheduleHistory(drawId, matchId));
    } catch (requestError) {
      setHistoryError(
        messageFrom(requestError, "Unable to load schedule history."),
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  async function saveSchedule(drawId, onSaved) {
    if (!match || !drawId) return false;
    const matchId = match.id ?? match.matchId;
    const isReschedule = Boolean(match.scheduledAt);
    if (!date || !time || !location.trim()) {
      setError("Enter the match date, start time, and location.");
      return false;
    }
    if (isReschedule && !reason.trim()) {
      setError("Enter a reason for rescheduling this match.");
      return false;
    }

    const scheduledAt = new Date(`${date}T${time}`);
    if (Number.isNaN(scheduledAt.getTime())) {
      setError("Enter a valid match date and start time.");
      return false;
    }

    setSaving(true);
    setError("");
    try {
      await saveMatchSchedule(
        drawId,
        matchId,
        {
          scheduledAt: scheduledAt.toISOString(),
          location: location.trim(),
          ...(isReschedule ? { changeReason: reason.trim() } : {}),
        },
        isReschedule,
      );
      await onSaved?.();
      setMatch(null);
      return true;
    } catch (requestError) {
      setError(
        messageFrom(requestError, "Unable to save the match schedule."),
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    match,
    setMatch,
    date,
    setDate,
    time,
    setTime,
    location,
    setLocation,
    reason,
    setReason,
    history,
    historyLoading,
    historyError,
    error,
    saving,
    openScheduleEditor,
    saveSchedule,
  };
}
