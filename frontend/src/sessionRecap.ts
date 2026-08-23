import { SeverityBand } from "./types";

export interface SessionRecapEntry {
  band: SeverityBand;
  checkedAt: string;
  label?: string;
}

const STORAGE_KEY = "ccc_session_recap";
const MAX_ENTRIES = 3;

export function loadSessionRecap(): SessionRecapEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as SessionRecapEntry[];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function pushSessionRecap(entry: SessionRecapEntry): SessionRecapEntry[] {
  const existing = loadSessionRecap();
  const next = [entry, ...existing].slice(0, MAX_ENTRIES);
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}
