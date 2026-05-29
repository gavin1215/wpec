import { TrainingRecord, Phrase, PersistedPlan, PlanItem, CoachInsightOutput, CoachInsightCache, TrialFeedback } from '../types';

export const WPEC_STORAGE_KEYS = {
  savedPhrases: 'wpec_saved_phrases',
  trainingRecords: 'wpec_training_records',
  currentPlan: 'wpec_current_training_plan',
  coachInsight: 'wpec_coach_insight',
  trialState: 'wpec_trial_state',
  trialFeedback: 'wpec_trial_feedback',
};

const STORAGE_KEYS = WPEC_STORAGE_KEYS;

// ---- Trial state ----

export interface TrialState {
  started: boolean;
  startedAt?: string;
  completedScenarios: string[];
}

export function getTrialState(): TrialState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.trialState);
    return raw ? JSON.parse(raw) : { started: false, completedScenarios: [] };
  } catch {
    return { started: false, completedScenarios: [] };
  }
}

export function markTrialStarted(): void {
  const state = getTrialState();
  if (state.started) return;
  localStorage.setItem(STORAGE_KEYS.trialState, JSON.stringify({
    started: true,
    startedAt: new Date().toISOString(),
    completedScenarios: [],
  }));
}

export function markTrialScenarioCompleted(scenarioId: string): void {
  const state = getTrialState();
  if (!state.completedScenarios.includes(scenarioId)) {
    state.completedScenarios.push(scenarioId);
    localStorage.setItem(STORAGE_KEYS.trialState, JSON.stringify(state));
  }
}

export function isTrialStarted(): boolean {
  return getTrialState().started;
}

export function hasTrialData(): boolean {
  return localStorage.getItem(STORAGE_KEYS.trialState) !== null;
}

// ---- Trial feedback ----

export function getTrialFeedback(): TrialFeedback[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.trialFeedback);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTrialFeedback(feedback: TrialFeedback): void {
  const existing = getTrialFeedback();
  existing.push(feedback);
  localStorage.setItem(STORAGE_KEYS.trialFeedback, JSON.stringify(existing));
}

export function hasTrialFeedback(): boolean {
  return getTrialFeedback().length > 0;
}

// ---- Saved phrases ----

export function getSavedPhrases(): Phrase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedPhrases);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePhrase(phrase: Phrase): void {
  const existing = getSavedPhrases();
  if (existing.find((p) => p.id === phrase.id)) return;
  existing.push(phrase);
  localStorage.setItem(STORAGE_KEYS.savedPhrases, JSON.stringify(existing));
}

export function removePhrase(phraseId: string): void {
  const existing = getSavedPhrases();
  const filtered = existing.filter((p) => p.id !== phraseId);
  localStorage.setItem(STORAGE_KEYS.savedPhrases, JSON.stringify(filtered));
}

export function isPhraseSaved(phraseId: string): boolean {
  return getSavedPhrases().some((p) => p.id === phraseId);
}

export function saveTrainingRecord(record: TrainingRecord): void {
  const existing = getTrainingRecords();
  const filtered = existing.filter((r) => r.id !== record.id);
  filtered.unshift(record);
  localStorage.setItem(STORAGE_KEYS.trainingRecords, JSON.stringify(filtered.slice(0, 50)));
}

export function getTrainingRecords(): TrainingRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.trainingRecords);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// v0.5: save AI-generated useful phrase
export function saveUsefulPhrase(text: string, scenarioId: string): string {
  const existing = getSavedPhrases();
  if (existing.some((p) => p.english === text)) return '';

  const id = `useful-${Date.now()}`;
  const phrase: Phrase = {
    id,
    category: scenarioId,
    english: text,
    chinese: '',
    scenario: scenarioId,
    tags: ['ai-generated'],
    difficulty: 'intermediate',
    reusablePattern: text,
  };
  savePhrase(phrase);
  return id;
}

// v0.7.2: save spokenVersion to phrase library
export function saveSpokenPhrase(english: string, chinese: string, scenarioId: string): string {
  const existing = getSavedPhrases();
  if (existing.some((p) => p.english === english)) return '';

  const id = `spoken-${Date.now()}`;
  const phrase: Phrase = {
    id,
    category: scenarioId,
    english,
    chinese,
    scenario: scenarioId,
    tags: ['spoken', 'voice', 'ai-generated'],
    difficulty: 'intermediate',
    reusablePattern: english,
  };
  savePhrase(phrase);
  return id;
}

// ---- v1.2: current training plan persistence ----

export function getCurrentPlan(): PersistedPlan | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.currentPlan);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveCurrentPlan(items: PlanItem[], isDemo?: boolean): void {
  const existing = getCurrentPlan();
  const plan: PersistedPlan = {
    id: existing?.id || `plan-${Date.now()}`,
    version: (existing?.version || 0) + 1,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items,
    source: 'local-insights',
    isDemo,
  };
  localStorage.setItem(STORAGE_KEYS.currentPlan, JSON.stringify(plan));
}

export function clearCurrentPlan(): void {
  localStorage.removeItem(STORAGE_KEYS.currentPlan);
}

export function updatePlanStatus(plan: PersistedPlan, records: TrainingRecord[]): PersistedPlan {
  const recentRecords = records.slice(0, 10);
  plan.items.forEach((item) => {
    const matched = recentRecords.find((r) => r.scenarioId === item.scenarioId);
    if (matched) {
      item.status = 'practiced-recently';
      item.lastPracticedAt = matched.date;
      const today = new Date().toISOString().slice(0, 10);
      item.statusLabel = matched.date === today ? '今天已练习' : `最近练习: ${matched.date}`;
    } else {
      item.status = 'not-started';
      item.lastPracticedAt = null;
      item.statusLabel = '未开始';
    }
  });
  return plan;
}

// ---- v1.3: coach insight cache ----

const COACH_CACHE_KEY = 'wpec_coach_insight';

export function getCoachInsightCache(): CoachInsightCache | null {
  try {
    const raw = localStorage.getItem(COACH_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveCoachInsightCache(data: CoachInsightOutput, basedOnRecordCount: number): void {
  const cache: CoachInsightCache = {
    generatedAt: new Date().toISOString(),
    basedOnRecordCount,
    data,
  };
  localStorage.setItem(COACH_CACHE_KEY, JSON.stringify(cache));
}
