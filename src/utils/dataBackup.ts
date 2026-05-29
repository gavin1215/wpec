import { WpecExportData } from '../types';
import type { TrialNotesExport } from '../types';
import { WPEC_STORAGE_KEYS, getTrialFeedback, getTrialState, getTrainingRecords, getSavedPhrases } from './storage';

export function exportAllData(): WpecExportData {
  const read = (key: string) => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
  };

  return {
    metadata: {
      appName: 'Wearable PM English Coach',
      exportVersion: 1,
      exportedAt: new Date().toISOString(),
      source: 'localStorage',
    },
    data: {
      trainingRecords: read(WPEC_STORAGE_KEYS.trainingRecords) || [],
      savedPhrases: read(WPEC_STORAGE_KEYS.savedPhrases) || [],
      currentPlan: read(WPEC_STORAGE_KEYS.currentPlan),
      coachInsightCache: read(WPEC_STORAGE_KEYS.coachInsight),
      trialFeedback: read(WPEC_STORAGE_KEYS.trialFeedback) || [],
    },
  };
}

export function downloadAsJson(data: WpecExportData): void {
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wearable-pm-english-coach-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateImportData(data: unknown): { valid: boolean; error?: string } {
  if (!data || typeof data !== 'object') return { valid: false, error: '无效的 JSON 文件，请确认文件是 WPEC 备份 JSON。' };
  const d = data as Record<string, unknown>;
  if (!d.metadata || typeof d.metadata !== 'object') return { valid: false, error: '缺少 metadata 字段，此文件可能不是 WPEC 导出备份。' };
  const meta = d.metadata as Record<string, unknown>;
  const validNames = ['Wearable PM English Coach', 'WPEC', 'wpec'];
  if (typeof meta.appName !== 'string' || !validNames.includes(meta.appName)) {
    return { valid: false, error: `appName 不匹配: "${meta.appName}"，请确认文件来自 WPEC 导出。` };
  }
  if (!d.data || typeof d.data !== 'object') return { valid: false, error: '缺少 data 字段，备份文件可能已损坏。' };
  return { valid: true };
}

export function importFromJson(jsonString: string): { success: boolean; error?: string } {
  let data: unknown;
  try {
    data = JSON.parse(jsonString);
  } catch {
    return { success: false, error: 'JSON 解析失败，文件格式不正确。请确认文件是 WPEC 备份 JSON。' };
  }

  const validation = validateImportData(data);
  if (!validation.valid) return { success: false, error: validation.error };

  const d = data as WpecExportData;
  try {
    if (d.data.trainingRecords) {
      localStorage.setItem(WPEC_STORAGE_KEYS.trainingRecords, JSON.stringify(d.data.trainingRecords));
    }
    if (d.data.savedPhrases) {
      localStorage.setItem(WPEC_STORAGE_KEYS.savedPhrases, JSON.stringify(d.data.savedPhrases));
    }
    if (d.data.currentPlan) {
      localStorage.setItem(WPEC_STORAGE_KEYS.currentPlan, JSON.stringify(d.data.currentPlan));
    }
    if (d.data.coachInsightCache) {
      localStorage.setItem(WPEC_STORAGE_KEYS.coachInsight, JSON.stringify(d.data.coachInsightCache));
    }
    if (d.data.trialFeedback) {
      localStorage.setItem(WPEC_STORAGE_KEYS.trialFeedback, JSON.stringify(d.data.trialFeedback));
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: `写入 localStorage 失败: ${e instanceof Error ? e.message : 'unknown'}` };
  }
}

export function exportTrialNotes(): TrialNotesExport | null {
  const feedback = getTrialFeedback();
  const trialState = getTrialState();
  if (feedback.length === 0 && !trialState.started) return null;

  const records = getTrainingRecords();
  const phrases = getSavedPhrases();

  return {
    exportedAt: new Date().toISOString(),
    trialFeedback: feedback,
    trainingCount: records.length,
    completedScenarios: trialState.completedScenarios,
    savedPhrasesCount: phrases.length,
  };
}

export function downloadTrialNotes(): void {
  const data = exportTrialNotes();
  if (!data) return;
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wpec-trial-notes-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function clearAllWpecData(): void {
  Object.values(WPEC_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}
