// 场景
export interface Scenario {
  id: string;
  title: string;
  titleZh: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  background: string;
  trainingGoals: string[];
  sampleQuestions: string[];
  recommendedAnswers: { question: string; answer: string; note: string }[];
  keyVocabulary: string[];
  commonMistakes: { unnatural: string; better: string; reason: string }[];
}

// 客户角色
export interface CustomerRole {
  id: string;
  name: string;
  nameZh: string;
  description: string;
  tone: string;
  questionStyle: string;
  pressureLevel: 'low' | 'medium' | 'high';
  focusAreas: string[];
  sampleQuestions: string[];
}

// 话术
export interface Phrase {
  id: string;
  category: string;
  english: string;
  chinese: string;
  scenario: string;
  tags: string[];
  difficulty: string;
  reusablePattern: string;
  isDemo?: boolean;
}

// 词汇
export interface VocabularyItem {
  id: string;
  term: string;
  chinese: string;
  category: string;
  exampleSentence: string;
  tags: string[];
}

// 训练轮次
export type InputMethod = 'typed' | 'voice' | 'mixed';

export interface SpokenReview {
  spokenComment: string;
  spokenStrengths: string[];
  spokenIssues: string[];
  spokenVersion: string;
  spokenTips: string[];
  oralClarityScore?: number;
  customerToneScore?: number;
}

export interface TurnRecord {
  question: string;
  userAnswer: string;
  improvedAnswer: string;
  note: string;
  usefulPhrase: string;
  inputMethod?: InputMethod;
  spokenReview?: SpokenReview;
}

// 训练记录（存储在 localStorage）
export interface TrainingRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  roleId: string;
  roleName: string;
  date: string;
  isDemo?: boolean;
  turns: TurnRecord[];
  summary: {
    strengths: string[];
    weaknesses: string[];
    recommendedPractice: string | string[];
    scenarioScore?: number;
    communicationScore?: number;
    vocabularyScore?: number;
    nextScenarioSuggestion?: string;
    savedPhraseSuggestion?: string;
  };
}

// v1.3: AI coach insight
export interface CoachInsightOutput {
  coachSummary: string;
  priorityFocus: string;
  suggestedMindset: string;
  nextPracticeAdvice: string;
  encouragement: string;
  risksToAvoid: string;
}

export interface CoachInsightCache {
  generatedAt: string;
  basedOnRecordCount: number;
  data: CoachInsightOutput;
}

// v1.16: trial feedback
export interface TrialFeedback {
  id: string;
  submittedAt: string;
  scenarioRealistic: number;     // 1-5
  feedbackUseful: number;        // 1-5
  mostValuableFeature: string;
  confusingParts: string;
  wouldUseWeekly: boolean;
  freeComment: string;
}

// v1.16: trial notes export
export interface TrialNotesExport {
  exportedAt: string;
  trialFeedback: TrialFeedback[];
  trainingCount: number;
  completedScenarios: string[];
  savedPhrasesCount: number;
}

// v1.5: data export
export interface WpecExportData {
  metadata: {
    appName: string;
    exportVersion: number;
    exportedAt: string;
    source: string;
  };
  data: {
    trainingRecords: TrainingRecord[];
    savedPhrases: Phrase[];
    currentPlan?: PersistedPlan | null;
    coachInsightCache?: CoachInsightCache | null;
    trialFeedback?: TrialFeedback[];
  };
}

// v1.2: persisted training plan
export interface PersistedPlan {
  id: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  items: PlanItem[];
  source: 'local-insights';
  isDemo?: boolean;
}

// v0.9: training plan item
export interface PlanItem {
  id: string;
  title: string;
  scenarioId: string;
  scenarioTitle: string;
  reason: string;
  focus: string[];
  relatedWeaknesses: string[];
  planType: 'low-score' | 'weakness-focus' | 'spoken-review' | 'consolidation';
  step: number;
  status?: 'not-started' | 'practiced-recently';
  statusLabel?: string;
  lastPracticedAt?: string | null;
}

// v0.8.3: recommended training context
export interface TrainingContext {
  recommendationReason: string;
  practiceFocus: string[];
  relatedWeaknesses: string[];
  scenarioTitle: string;
  // v1.4: coach insight context
  coachInsight?: {
    priorityFocus: string;
    nextPracticeAdvice: string;
    suggestedMindset: string;
    risksToAvoid: string;
    encouragement: string;
  };
}

// 训练状态
export type ViewState =
  | { view: 'dashboard' }
  | { view: 'scenarios' }
  | { view: 'roles'; scenarioId: string; trainingContext?: TrainingContext }
  | { view: 'brief'; scenarioId: string; roleId: string; trainingContext?: TrainingContext }
  | { view: 'conversation'; scenarioId: string; roleId: string; questionIndex: number; answers: AnswerRecord[]; trainingContext?: TrainingContext }
  | { view: 'feedback'; scenarioId: string; roleId: string; questionIndex: number; answers: AnswerRecord[]; currentAnswer: AnswerRecord; trainingContext?: TrainingContext }
  | { view: 'summary'; scenarioId: string; roleId: string; answers: AnswerRecord[]; trainingContext?: TrainingContext }
  | { view: 'phrases' }
  | { view: 'history' };

export interface AnswerRecord {
  question: string;
  userAnswer: string;
  improvedAnswer: string;
  note: string;
  usefulPhrase: string;
  inputMethod?: InputMethod;
  spokenReview?: SpokenReview;
}

// 场景化反馈模板
export interface FeedbackTemplate {
  overallComment: string;
  improvements: string[];
  strengthsHint: string[];
  weaknessesHint: string[];
  recommendedPractice: string;
}

// 类别名称映射
export const categoryLabels: Record<string, string> = {
  'reception': '客户接待',
  'introduction': '公司/项目介绍',
  'reporting': '项目汇报',
  'issue-resolution': '问题解释',
  'negotiation': '需求变更',
  'crisis-communication': '交期延迟',
  'delivery': '量产交付',
};

export const difficultyLabels: Record<string, string> = {
  'beginner': '初级',
  'intermediate': '中级',
  'advanced': '高级',
};

export const pressureLabels: Record<string, string> = {
  'low': '低压',
  'medium': '中压',
  'high': '高压',
};

export const phraseCategoryLabels: Record<string, string> = {
  'customer-reception': '客户接待',
  'company-team-introduction': '公司/项目组介绍',
  'lab-testing-introduction': '实验室/测试介绍',
  'project-status-update': '项目进度汇报',
  'sample-issue-explanation': '样品问题解释',
  'requirement-change': '需求变更沟通',
  'schedule-delay-risk': '交期延迟与风险',
  'mass-production-delivery': '量产/产品交付',
};
