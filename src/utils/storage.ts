import type { AngleMode } from './calcEngine';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawValue: number;
  timestamp: number;
}

const KEYS = {
  history: 'kalkyl:history:v1',
  theme: 'kalkyl:theme:v1',
  angleMode: 'kalkyl:angle:v1',
  memory: 'kalkyl:memory:v1',
};

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(KEYS.history, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(KEYS.theme);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadAngleMode(): AngleMode {
  try {
    const raw = localStorage.getItem(KEYS.angleMode);
    if (raw === 'DEG' || raw === 'RAD') return raw;
  } catch {
    // ignore
  }
  return 'DEG';
}

export function saveAngleMode(mode: AngleMode): void {
  try {
    localStorage.setItem(KEYS.angleMode, mode);
  } catch {
    // ignore
  }
}

export function loadMemory(): number {
  try {
    const raw = localStorage.getItem(KEYS.memory);
    if (raw === null) return 0;
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

export function saveMemory(value: number): void {
  try {
    localStorage.setItem(KEYS.memory, String(Number.isFinite(value) ? value : 0));
  } catch {
    // ignore
  }
}
