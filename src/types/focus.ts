export type FocusEntry = {
  id: string;
  title: string;
  notes: string;
  startTime: string;
  endTime?: string;
  durationMs?: number;
};

export type FocusState = {
  focuses: FocusEntry[];
  activeFocusId: string | null;
};
