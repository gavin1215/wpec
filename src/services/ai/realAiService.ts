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
 * Real AI Service (v0.5 + v1.16 hardened)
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

// ---- v1.16: Feedback shape validation ----

function sanitizeFeedback(raw: GenerateFeedbackOutput, mode?: string): GenerateFeedbackOutput {
  const warn = (field: string) => console.warn(`[RealAiService] Feedback missing field: ${field}, using fallback`);

  if (!raw.overallComment) warn('overallComment');
  if (!raw.improvedAnswer) warn('improvedAnswer');
  if (!Array.isArray(raw.keyImprovements)) warn('keyImprovements');

  const result: GenerateFeedbackOutput = {
    mode: (raw.mode as 'concise' | 'detailed') || (mode as 'concise' | 'detailed') || 'detailed',
    overallComment: typeof raw.overallComment === 'string' ? raw.overallComment : '你的回答传达了基本信息，以下是改进建议。',
    improvedAnswer: typeof raw.improvedAnswer === 'string' ? raw.improvedAnswer : 'Consider using more natural, professional expressions.',
    keyImprovements: Array.isArray(raw.keyImprovements) ? raw.keyImprovements.filter(Boolean).map(String) : ['补充具体项目细节和数据'],
    usefulPhrase: typeof raw.usefulPhrase === 'string' ? raw.usefulPhrase : 'Let me provide you with an update on the current status.',
    followUpSuggestion: typeof raw.followUpSuggestion === 'string' ? raw.followUpSuggestion : '建议继续练习此场景。',
    customerRisk: typeof raw.customerRisk === 'string' ? raw.customerRisk : undefined,
    speakableVersion: typeof raw.speakableVersion === 'string' ? raw.speakableVersion : undefined,
    nextReplyStrategy: typeof raw.nextReplyStrategy === 'string' ? raw.nextReplyStrategy : undefined,
  };

  if (mode === 'detailed' || raw.mode === 'detailed') {
    result.grammarNotes = Array.isArray(raw.grammarNotes) ? raw.grammarNotes.filter(Boolean).map(String) : undefined;
    result.naturalExpressionNotes = Array.isArray(raw.naturalExpressionNotes) ? raw.naturalExpressionNotes.filter(Boolean).map(String) : undefined;
    result.pmCommunicationNotes = Array.isArray(raw.pmCommunicationNotes) ? raw.pmCommunicationNotes.filter(Boolean).map(String) : undefined;
    result.customerToneNotes = Array.isArray(raw.customerToneNotes) ? raw.customerToneNotes.filter(Boolean).map(String) : undefined;
    result.keyVocabulary = Array.isArray(raw.keyVocabulary) ? raw.keyVocabulary.filter(Boolean).map(String) : undefined;
  }

  if (raw.spokenReview && typeof raw.spokenReview === 'object') {
    result.spokenReview = {
      spokenComment: typeof raw.spokenReview.spokenComment === 'string' ? raw.spokenReview.spokenComment : '',
      spokenStrengths: Array.isArray(raw.spokenReview.spokenStrengths) ? raw.spokenReview.spokenStrengths.map(String) : [],
      spokenIssues: Array.isArray(raw.spokenReview.spokenIssues) ? raw.spokenReview.spokenIssues.map(String) : [],
      spokenVersion: typeof raw.spokenReview.spokenVersion === 'string' ? raw.spokenReview.spokenVersion : '',
      spokenTips: Array.isArray(raw.spokenReview.spokenTips) ? raw.spokenReview.spokenTips.map(String) : [],
      oralClarityScore: typeof raw.spokenReview.oralClarityScore === 'number' ? raw.spokenReview.oralClarityScore : undefined,
      customerToneScore: typeof raw.spokenReview.customerToneScore === 'number' ? raw.spokenReview.customerToneScore : undefined,
    };
  }

  return result;
}

function sanitizeSummary(raw: GenerateSummaryOutput): GenerateSummaryOutput {
  return {
    strengths: Array.isArray(raw.strengths) ? raw.strengths.filter(Boolean).map(String) : ['积极回应了客户提问'],
    weaknesses: Array.isArray(raw.weaknesses) ? raw.weaknesses.filter(Boolean).map(String) : ['表达可以更自然'],
    recommendedPractice: Array.isArray(raw.recommendedPractice) ? raw.recommendedPractice.filter(Boolean).map(String) : ['建议继续练习此场景。'],
    scenarioScore: typeof raw.scenarioScore === 'number' ? raw.scenarioScore : undefined,
    communicationScore: typeof raw.communicationScore === 'number' ? raw.communicationScore : undefined,
    vocabularyScore: typeof raw.vocabularyScore === 'number' ? raw.vocabularyScore : undefined,
    nextScenarioSuggestion: typeof raw.nextScenarioSuggestion === 'string' ? raw.nextScenarioSuggestion : undefined,
    savedPhraseSuggestion: typeof raw.savedPhraseSuggestion === 'string' ? raw.savedPhraseSuggestion : undefined,
  };
}

function sanitizeCoachInsight(raw: CoachInsightOutput): CoachInsightOutput {
  return {
    coachSummary: typeof raw.coachSummary === 'string' ? raw.coachSummary : '继续坚持训练。',
    priorityFocus: typeof raw.priorityFocus === 'string' ? raw.priorityFocus : '建议多练习客户沟通场景。',
    suggestedMindset: typeof raw.suggestedMindset === 'string' ? raw.suggestedMindset : '把每次训练当作真实客户会议。',
    nextPracticeAdvice: typeof raw.nextPracticeAdvice === 'string' ? raw.nextPracticeAdvice : '关注口语自然度和专业术语的平衡。',
    encouragement: typeof raw.encouragement === 'string' ? raw.encouragement : '每一次练习都在积累进步。',
    risksToAvoid: typeof raw.risksToAvoid === 'string' ? raw.risksToAvoid : '避免过于生硬的表达。',
  };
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
      const question = typeof data.question === 'string' ? data.question.trim() : '';
      if (!question) {
        console.warn('[RealAiService] Empty question from backend, using mock fallback');
        return mockAiService.generateCustomerQuestion(input);
      }
      return question;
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
      return sanitizeFeedback(data, input.mode);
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
      return sanitizeSummary(data);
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
      return sanitizeCoachInsight(data);
    } catch (error) {
      console.warn('[RealAiService] generateCoachInsight failed, fallback to Mock:', error);
      notifyAiFallback();
      return mockAiService.generateCoachInsight(input);
    }
  },
};
