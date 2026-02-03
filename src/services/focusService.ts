import { FocusEntry, FocusState } from "@/types/focus";
import { sanitizeNotes } from "@/services/notesService";
import { loadState, saveState } from "@/services/storageService";
import { getElapsedMs } from "@/services/timerService";

/**
 * createFocusId(): string
 * Генерирует идентификатор фокуса.
 */
export function createFocusId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `focus_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/**
 * startFocus(params: { title: string; notes?: string }): FocusState
 * Создает новый фокус и сохраняет его в кэше.
 */
export function startFocus(params: { title: string; notes?: string }): FocusState {
  const state = loadState();
  const title = params.title.trim();
  const notes = sanitizeNotes(params.notes ?? "");

  const newFocus: FocusEntry = {
    id: createFocusId(),
    title,
    notes,
    startTime: new Date().toISOString(),
  };

  const nextState: FocusState = {
    focuses: [newFocus, ...state.focuses],
    activeFocusId: newFocus.id,
  };

  saveState(nextState);
  return nextState;
}

/**
 * stopFocus(focusId: string): FocusState
 * Останавливает активный фокус и сохраняет длительность.
 */
export function stopFocus(focusId: string): FocusState {
  const state = loadState();
  const nowIso = new Date().toISOString();

  const focuses = state.focuses.map((focus) => {
    if (focus.id !== focusId) {
      return focus;
    }

    const durationMs = getElapsedMs(focus.startTime, nowIso);

    return {
      ...focus,
      endTime: nowIso,
      durationMs,
    };
  });

  const nextState: FocusState = {
    focuses,
    activeFocusId: null,
  };

  saveState(nextState);
  return nextState;
}

/**
 * updateNotes(focusId: string, notes: string): FocusState
 * Обновляет заметки выбранного фокуса.
 */
export function updateNotes(focusId: string, notes: string): FocusState {
  const state = loadState();
  const sanitized = sanitizeNotes(notes);

  const focuses = state.focuses.map((focus) =>
    focus.id === focusId ? { ...focus, notes: sanitized } : focus,
  );

  const nextState: FocusState = {
    focuses,
    activeFocusId: state.activeFocusId,
  };

  saveState(nextState);
  return nextState;
}

/**
 * getState(): FocusState
 * Возвращает текущее состояние фокусов.
 */
export function getState(): FocusState {
  return loadState();
}
