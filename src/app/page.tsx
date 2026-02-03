"use client";

import { useEffect, useMemo, useState } from "react";
import { FocusEntry, FocusState } from "@/types/focus";
import { getState, startFocus, stopFocus, updateNotes } from "@/services/focusService";
import { formatDuration, getElapsedMs } from "@/services/timerService";

const emptyState: FocusState = { focuses: [], activeFocusId: null };

export default function Home() {
  const [focusState, setFocusState] = useState<FocusState>(emptyState);
  const [title, setTitle] = useState("");
  const [activeNotes, setActiveNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setFocusState(getState());
  }, []);

  const activeFocus = useMemo(() => {
    return (
      focusState.focuses.find((focus) => focus.id === focusState.activeFocusId) ??
      null
    );
  }, [focusState]);

  useEffect(() => {
    setActiveNotes(activeFocus?.notes ?? "");
  }, [activeFocus?.id]);

  useEffect(() => {
    if (!activeFocus) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTick((value) => value + 1);
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [activeFocus?.id]);

  const focusTimeline = useMemo(() => {
    return [...focusState.focuses].sort((left, right) => {
      return (
        new Date(right.startTime).getTime() - new Date(left.startTime).getTime()
      );
    });
  }, [focusState.focuses]);

  /**
   * formatTime(value: string): string
   * Форматирует время в формате HH:MM.
   */
  const formatTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  /**
   * getRangeLabel(focus: FocusEntry): string
   * Возвращает интервал времени для фокуса.
   */
  const getRangeLabel = (focus: FocusEntry) => {
    const startLabel = formatTime(focus.startTime);
    const endLabel = focus.endTime
      ? formatTime(focus.endTime)
      : formatTime(new Date().toISOString());

    return `${startLabel}-${endLabel}`;
  };

  /**
   * getFocusColor(focusId: string): string
   * Возвращает цвет карточки фокуса на основе идентификатора.
   */
  const getFocusColor = (focusId: string) => {
    let hash = 0;
    for (let i = 0; i < focusId.length; i += 1) {
      hash = (hash << 5) - hash + focusId.charCodeAt(i);
      hash |= 0;
    }

    const hue = Math.abs(hash) % 360;
    return `hsl(${hue} 75% 88%)`;
  };

  /**
   * formatDateLabel(value: string): string
   * Форматирует дату для группировки ленты.
   */
  const formatDateLabel = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
    }).format(date);
  };

  /**
   * isSameDay(first: Date, second: Date): boolean
   * Проверяет принадлежность дат одному дню.
   */
  const isSameDay = (first: Date, second: Date) => {
    return (
      first.getFullYear() === second.getFullYear() &&
      first.getMonth() === second.getMonth() &&
      first.getDate() === second.getDate()
    );
  };

  /**
   * getDayGroups(entries: FocusEntry[]): { label: string; items: FocusEntry[] }[]
   * Группирует фокусы по датам для ленты.
   */
  const getDayGroups = (entries: FocusEntry[]) => {
    const groups: { label: string; items: FocusEntry[] }[] = [];
    entries.forEach((entry) => {
      const entryDate = new Date(entry.startTime);
      const lastGroup = groups[groups.length - 1];

      if (!lastGroup) {
        groups.push({ label: formatDateLabel(entry.startTime), items: [entry] });
        return;
      }

      const lastEntryDate = new Date(lastGroup.items[0].startTime);
      if (isSameDay(entryDate, lastEntryDate)) {
        lastGroup.items.push(entry);
      } else {
        groups.push({ label: formatDateLabel(entry.startTime), items: [entry] });
      }
    });

    return groups;
  };

  /**
   * getMinutesLabel(durationMs: number): string
   * Возвращает длительность в минутах.
   */
  const getMinutesLabel = (durationMs: number) => {
    const minutes = Math.max(1, Math.round(durationMs / 60000));
    return `${minutes}m`;
  };

  /**
   * getSummaryStats(entries: FocusEntry[]): {
   *   todayCount: number;
   *   todayDuration: number;
   *   totalCount: number;
   *   totalDuration: number;
   * }
   * Считает статистику фокусов для карточек обзора.
   */
  const getSummaryStats = (entries: FocusEntry[]) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let todayCount = 0;
    let todayDuration = 0;
    let totalDuration = 0;

    entries.forEach((entry) => {
      const duration = entry.durationMs ?? getElapsedMs(entry.startTime, entry.endTime);
      totalDuration += duration;

      const entryDate = new Date(entry.startTime);
      if (entryDate >= todayStart) {
        todayCount += 1;
        todayDuration += duration;
      }
    });

    return {
      todayCount,
      todayDuration,
      totalCount: entries.length,
      totalDuration,
    };
  };

  const summaryStats = useMemo(
    () => getSummaryStats(focusState.focuses),
    [focusState.focuses, focusState.activeFocusId, tick],
  );

  const dayGroups = useMemo(() => getDayGroups(focusTimeline), [focusTimeline]);

  /**
   * handleStart(): void
   * Стартует фокус после проверки обязательного описания.
   */
  const handleStart = () => {
    const preparedTitle = title.trim();
    if (!preparedTitle) {
      setError("Опишите, чем вы занимаетесь сейчас.");
      return;
    }

    const nextState = startFocus({ title: preparedTitle });
    setFocusState(nextState);
    setTitle("");
    setError(null);
  };

  /**
   * handleStop(): void
   * Останавливает активный фокус и сохраняет заметки.
   */
  const handleStop = () => {
    if (!activeFocus) {
      return;
    }

    if (activeNotes !== activeFocus.notes) {
      setFocusState(updateNotes(activeFocus.id, activeNotes));
    }

    setFocusState(stopFocus(activeFocus.id));
  };

  /**
   * handleSaveNotes(): void
   * Сохраняет заметки активного фокуса.
   */
  const handleSaveNotes = () => {
    if (!activeFocus) {
      return;
    }

    setFocusState(updateNotes(activeFocus.id, activeNotes));
  };

  /**
   * getFocusDuration(focus: FocusEntry): string
   * Возвращает длительность фокуса в читаемом формате.
   */
  const getFocusDuration = (focus: FocusEntry) => {
    const durationMs = focus.durationMs ?? getElapsedMs(focus.startTime, focus.endTime);
    return formatDuration(durationMs);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <main className="mx-auto flex w-full min-w-[320px] max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-blue-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 3h6" />
                <path d="M10 7h4" />
                <circle cx="12" cy="14" r="7" />
                <path d="M12 14l3 3" />
              </svg>
            </span>
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Focus</p>
              <h1 className="text-2xl font-semibold">Тайм-менеджмент</h1>
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="flex flex-col gap-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
              <p className="text-xs text-slate-500">Фокус</p>
              <div className="mt-8 flex flex-col items-center gap-6">
                <div className="flex h-60 w-60 items-center justify-center rounded-full border-4 border-slate-200 text-4xl font-semibold text-slate-800">
                  {activeFocus ? getFocusDuration(activeFocus) : "00:00:00"}
                </div>
                {activeFocus ? (
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-sm text-slate-600">{activeFocus.title}</p>
                    <button
                      type="button"
                      onClick={handleStop}
                      className="rounded-full bg-slate-900 px-10 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Стоп
                    </button>
                  </div>
                ) : (
                  <div className="flex w-full max-w-md flex-col gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs text-slate-500" htmlFor="focus-title">
                        Что вы делаете сейчас
                      </label>
                      <input
                        id="focus-title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Например: пишу отчет, читаю документацию"
                        className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                      />
                    </div>
                    {error ? <p className="text-xs text-rose-500">{error}</p> : null}
                    <button
                      type="button"
                      onClick={handleStart}
                      className="self-center rounded-full bg-blue-500 px-10 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
                    >
                      Начать
                    </button>
                  </div>
                )}
              </div>
            </div>

            {activeFocus ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold">Заметки</h2>
                <div className="mt-4 flex flex-col gap-2">
                  <label className="text-xs text-slate-500" htmlFor="active-notes">
                    Заметки по ходу работы
                  </label>
                  <textarea
                    id="active-notes"
                    value={activeNotes}
                    onChange={(event) => setActiveNotes(event.target.value)}
                    className="min-h-[140px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="w-fit rounded-full border border-slate-200 px-4 py-2 text-xs text-slate-600 transition hover:border-slate-300"
                  >
                    Сохранить заметки
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Обзор</h2>
                <span className="text-xs text-slate-400">Сегодня</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Фокусов сегодня</p>
                  <p className="mt-2 text-xl font-semibold text-slate-800">
                    {summaryStats.todayCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Длительность сегодня</p>
                  <p className="mt-2 text-xl font-semibold text-slate-800">
                    {formatDuration(summaryStats.todayDuration)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Всего фокусов</p>
                  <p className="mt-2 text-xl font-semibold text-slate-800">
                    {summaryStats.totalCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Общая длительность</p>
                  <p className="mt-2 text-xl font-semibold text-slate-800">
                    {formatDuration(summaryStats.totalDuration)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Запись концентрации</h2>
              </div>
              {dayGroups.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Пока нет записей. Начните первый фокус.
                </p>
              ) : (
                <div className="mt-4 grid gap-6">
                  {dayGroups.map((group) => (
                    <div key={group.label} className="grid gap-3">
                      <p className="text-xs font-semibold text-slate-500">{group.label}</p>
                      <div className="grid gap-5">
                        {group.items.map((focus) => {
                          const durationMs =
                            focus.durationMs ?? getElapsedMs(focus.startTime, focus.endTime);
                          return (
                            <article
                              key={focus.id}
                              className="grid grid-cols-[56px_1fr] items-start gap-4"
                            >
                              <div className="flex items-start gap-3 pt-1 text-xs text-slate-500">
                                <span>{formatTime(focus.startTime)}</span>
                                <span className="text-slate-300">-</span>
                              </div>
                              <div className="relative border-l border-slate-200 pl-4">
                                <span className="absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full border border-blue-400 bg-white" />
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-medium text-slate-900">
                                      {focus.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {getRangeLabel(focus)}
                                    </p>
                                    {focus.notes ? (
                                      <p className="mt-1 text-[11px] text-slate-500">
                                        {focus.notes}
                                      </p>
                                    ) : null}
                                  </div>
                                  <span className="text-[11px] text-slate-400">
                                    {getMinutesLabel(durationMs)}
                                  </span>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
