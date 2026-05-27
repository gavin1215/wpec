import {
  AiService,
  GenerateQuestionInput,
  GenerateFeedbackInput,
  GenerateFeedbackOutput,
  GenerateCoachInsightInput,
  CoachInsightOutput,
  GenerateSummaryInput,
  GenerateSummaryOutput,
} from './types';
import { mockAiService } from './mockAiService';
import {
  buildCustomerQuestionPrompt,
  buildFeedbackPrompt,
  buildSummaryPrompt,
  buildCoachInsightPrompt,
} from '../../utils/promptBuilder';
import { notifyAiFallback } from './aiService';

/**
 * Real AI Service (v0.5)
 *
 * 通过本地后端代理调用真实 AI API。
 * 前端只请求 /api/ai/* 接口，不直接暴露 API Key。
 */

async function fetchFromBackend<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(`/api/ai/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as Record<string, unknown>).message as string ||
        `Backend returned ${response.status}`
    );
  }

  return response.json() as Promise<T>;
}

export const realAiService: AiService = {
  mode: 'api',

  async generateCustomerQuestion(input: GenerateQuestionInput): Promise<string> {
    try {
      const prompt = buildCustomerQuestionPrompt(
        input.scenario,
        input.customerRole,
        input.previousTurns,
        input.currentRound
      );

      const data = await fetchFromBackend<{ question: string }>('customer-question', { prompt });
      return data.question || mockAiService.generateCustomerQuestion(input);
    } catch (error) {
      console.warn('[RealAiService] generateCustomerQuestion failed, fallback to Mock:', error);
      notifyAiFallback();
      return mockAiService.generateCustomerQuestion(input);
    }
  },

  async generateFeedback(input: GenerateFeedbackInput): Promise<GenerateFeedbackOutput> {
    try {
      const prompt = buildFeedbackPrompt(
        input.scenario,
        input.customerRole,
        input.customerQuestion,
        input.userAnswer,
        input.previousTurns,
        input.mode,
        input.inputMethod
      );

      const data = await fetchFromBackend<GenerateFeedbackOutput>('feedback', {
        prompt,
        mode: input.mode || 'detailed',
      });
      return data;
    } catch (error) {
      console.warn('[RealAiService] generateFeedback failed, fallback to Mock:', error);
      notifyAiFallback();
      return mockAiService.generateFeedback(input);
    }
  },

  async generateTrainingSummary(input: GenerateSummaryInput): Promise<GenerateSummaryOutput> {
    try {
      const prompt = buildSummaryPrompt(input.scenario, input.customerRole, input.turns);

      const data = await fetchFromBackend<GenerateSummaryOutput>('summary', { prompt });
      return data;
    } catch (error) {
      console.warn('[RealAiService] generateTrainingSummary failed, fallback to Mock:', error);
      notifyAiFallback();
      return mockAiService.generateTrainingSummary(input);
    }
  },

  async generateCoachInsight(input: GenerateCoachInsightInput): Promise<CoachInsightOutput> {
    try {
      const prompt = buildCoachInsightPrompt(input);
      const data = await fetchFromBackend<CoachInsightOutput>('coach-insight', { prompt });
      return data;
    } catch (error) {
      console.warn('[RealAiService] generateCoachInsight failed, fallback to Mock:', error);
      notifyAiFallback();
      return mockAiService.generateCoachInsight(input);
    }
  },
};
