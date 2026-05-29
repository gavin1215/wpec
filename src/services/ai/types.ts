import { Scenario, CustomerRole, TurnRecord, InputMethod, SpokenReview } from '../../types';

// ---- AI 服务输入类型 ----

export interface GenerateQuestionInput {
  scenario: Scenario;
  customerRole: CustomerRole;
  previousTurns: TurnRecord[];
  currentRound: number;
}

export type FeedbackMode = 'concise' | 'detailed';

export interface GenerateFeedbackInput {
  scenario: Scenario;
  customerRole: CustomerRole;
  customerQuestion: string;
  userAnswer: string;
  previousTurns: TurnRecord[];
  mode?: FeedbackMode;
  inputMethod?: InputMethod;
}

export interface GenerateFeedbackOutput {
  mode?: FeedbackMode;
  overallComment: string;
  improvedAnswer: string;
  keyImprovements: string[];
  usefulPhrase: string;
  followUpSuggestion: string;
  // detailed mode only
  grammarNotes?: string[];
  naturalExpressionNotes?: string[];
  pmCommunicationNotes?: string[];
  customerToneNotes?: string[];
  keyVocabulary?: string[];
  customerRisk?: string;
  speakableVersion?: string;
  nextReplyStrategy?: string;
  // v0.7: spoken review (voice/mixed only)
  spokenReview?: SpokenReview;
}

// Re-export for convenience
export type { SpokenReview };

// v1.3: AI coach insight
export interface GenerateCoachInsightInput {
  recentWeaknesses: string[];
  lowScoreScenarios: { title: string; avgScenarioScore: number; avgCommunicationScore: number; avgVocabularyScore: number }[];
  planItems: { title: string; scenarioTitle: string; planType: string }[];
  voiceUsageRatio: number;
  savedPhrasesCount: number;
  totalRecords: number;
}

import type { CoachInsightOutput } from '../../types';
export type { CoachInsightOutput };

export interface GenerateSummaryInput {
  scenario: Scenario;
  customerRole: CustomerRole;
  turns: TurnRecord[];
}

export interface GenerateSummaryOutput {
  strengths: string[];
  weaknesses: string[];
  recommendedPractice: string[];
  scenarioScore?: number;
  communicationScore?: number;
  vocabularyScore?: number;
  nextScenarioSuggestion?: string;
  savedPhraseSuggestion?: string;
}

// ---- AI 服务统一接口 ----

export interface AiService {
  readonly mode: 'mock' | 'api';
  generateCustomerQuestion(input: GenerateQuestionInput): Promise<string>;
  generateFeedback(input: GenerateFeedbackInput): Promise<GenerateFeedbackOutput>;
  generateTrainingSummary(input: GenerateSummaryInput): Promise<GenerateSummaryOutput>;
  generateCoachInsight(input: GenerateCoachInsightInput): Promise<CoachInsightOutput>;
}

