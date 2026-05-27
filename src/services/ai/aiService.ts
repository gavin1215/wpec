import { AiService } from './types';
import { mockAiService } from './mockAiService';
import { realAiService } from './realAiService';

// ---- AI Service v0.5 — with fallback tracking ----

let configuredMode: 'mock' | 'api' = 'mock';
let hasFallenBack = false;

function resolveAiService(): AiService {
  const mode = import.meta.env.VITE_AI_MODE as string | undefined;

  if (mode === 'api') {
    console.log('[AiService] Configured: API (via local backend proxy)');
    configuredMode = 'api';
    return realAiService;
  }

  console.log('[AiService] Configured: Mock (local static data)');
  configuredMode = 'mock';
  return mockAiService;
}

export const aiService: AiService = resolveAiService();

// Deprecated: kept for backward compat
export function getAiMode(): string {
  return hasFallenBack ? 'mock' : configuredMode;
}

// v0.5: enhanced status
export function notifyAiFallback(): void {
  if (!hasFallenBack) {
    console.warn('[AiService] API unavailable, falling back to Mock');
    hasFallenBack = true;
  }
}

export function getAiStatus(): {
  configuredMode: 'mock' | 'api';
  actualMode: 'mock' | 'api';
  hasFallenBack: boolean;
} {
  return {
    configuredMode,
    actualMode: hasFallenBack ? 'mock' : configuredMode,
    hasFallenBack,
  };
}
