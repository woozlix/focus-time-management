import { FocusState } from "@/types/focus";

const STORAGE_KEY = "focus_state_v1";

const emptyState: FocusState = { focuses: [], activeFocusId: null };

/**
 * isBrowserEnv(): boolean
 * Проверяет доступность localStorage в браузере.
 */
export function isBrowserEnv(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/**
 * loadState(): FocusState
 * Загружает состояние фокусов из localStorage.
 */
export function loadState(): FocusState {
  if (!isBrowserEnv()) {
    return emptyState;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return emptyState;
  }

  try {
    const parsed = JSON.parse(raw) as FocusState;
    if (!parsed || !Array.isArray(parsed.focuses)) {
      return emptyState;
    }

    const activeFocusId =
      typeof parsed.activeFocusId === "string" ? parsed.activeFocusId : null;

    return {
      focuses: parsed.focuses,
      activeFocusId,
    };
  } catch {
    return emptyState;
  }
}

/**
 * saveState(state: FocusState): void
 * Сохраняет состояние фокусов в localStorage.
 */
export function saveState(state: FocusState): void {
  if (!isBrowserEnv()) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
