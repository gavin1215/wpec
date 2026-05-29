import {
  AiService,
  GenerateQuestionInput,
  GenerateFeedbackInput,
  GenerateFeedbackOutput,
  GenerateSummaryInput,
  GenerateSummaryOutput,
  GenerateCoachInsightInput,
  CoachInsightOutput,
} from './types';
import { Phrase } from '../../types';
import phrasesData from '../../data/phrases.json';
import { getFeedbackTemplate } from '../../utils/feedback';

const allPhrases = phrasesData as Phrase[];

/**
 * Mock AI Service (v0.5)
 *
 * 使用本地静态数据模拟 AI 行为。支持 concise/detailed 两种反馈模式。
 */
export const mockAiService: AiService = {
  mode: 'mock',

  async generateCustomerQuestion(input: GenerateQuestionInput): Promise<string> {
    const { scenario, customerRole, currentRound } = input;

    const scenarioQuestion = scenario.sampleQuestions[currentRound];
    if (scenarioQuestion) return scenarioQuestion;

    const roleQuestions = customerRole.sampleQuestions;
    if (roleQuestions.length > 0) {
      return roleQuestions[currentRound % roleQuestions.length];
    }

    return 'Can you give me an update on the project?';
  },

  async generateFeedback(input: GenerateFeedbackInput): Promise<GenerateFeedbackOutput> {
    const { scenario, mode } = input;
    const template = getFeedbackTemplate(scenario.id);

    const recAnswer = scenario.recommendedAnswers[0];
    const improvedAnswer =
      recAnswer?.answer ||
      "I've been working on this. Let me provide you with more details about the current status.";

    const matchingPhrase = allPhrases.find((p) => p.scenario === scenario.id);
    const usefulPhrase = matchingPhrase?.english || improvedAnswer.split('.')[0] + '.';

    const result: GenerateFeedbackOutput = {
      mode: mode || 'detailed',
      overallComment: template.overallComment,
      improvedAnswer,
      keyImprovements: mode === 'concise'
        ? template.improvements.slice(0, 2)
        : template.improvements,
      usefulPhrase,
      followUpSuggestion: template.recommendedPractice,
      customerRisk: '客户可能担心交期或质量风险，需要给出具体数据和时间承诺。',
      speakableVersion: improvedAnswer,
      nextReplyStrategy: '准备具体的下一步计划、责任人和时间节点。',
    };

    if (mode !== 'concise') {
      result.grammarNotes = ['检查时态一致性，确保主从句时态匹配', '注意冠词使用（a/an/the）'];
      result.naturalExpressionNotes = ['多用缩写和口语化表达让英语更自然', '避免直译中文语序'];
      result.pmCommunicationNotes = ['补充具体项目阶段和数据增强可信度', '主动提及下一步计划和风险'];
      result.customerToneNotes = ['保持礼貌同时展现专业性', '对负面信息不要过度道歉，带方案沟通'];
      result.keyVocabulary = scenario.keyVocabulary.slice(0, 5);
    }

    // v0.7: spoken review for voice/mixed input
    const isSpoken = input.inputMethod === 'voice' || input.inputMethod === 'mixed';
    if (isSpoken) {
      result.spokenReview = {
        spokenComment: '你的回答传达了基本信息。作为口头客户沟通，可以增加更多口语化表达和自然缓冲词，让对话更流畅。',
        spokenStrengths: ['直接回应了客户问题', '表达了核心信息'],
        spokenIssues: ['表达偏书面风格，口头说起来可能不够自然', '缺少口语缓冲词和自然过渡'],
        spokenVersion: result.improvedAnswer,
        spokenTips: ['尝试用 "So..." / "Actually..." / "To be honest..." 等口语连接词开头', '口头表达控制在每句 15-20 词以内，更易跟上'],
        oralClarityScore: 72,
        customerToneScore: 68,
      };
    }

    return result;
  },

  async generateTrainingSummary(input: GenerateSummaryInput): Promise<GenerateSummaryOutput> {
    const { scenario } = input;
    const template = getFeedbackTemplate(scenario.id);

    return {
      strengths: template.strengthsHint,
      weaknesses: template.weaknessesHint,
      recommendedPractice: [template.recommendedPractice],
      scenarioScore: 75,
      communicationScore: 70,
      vocabularyScore: 65,
      nextScenarioSuggestion: `建议继续练习「${scenario.titleZh}」场景的进阶难度，或尝试与不同客户角色进行对话。`,
      savedPhraseSuggestion: '建议将本次训练中出现的高频表达添加到话术库，方便日后复习。',
    };
  },

  async generateCoachInsight(): Promise<CoachInsightOutput> {
    return {
      coachSummary: '你已经在多个 PM 工作场景中完成了训练。薄弱点集中在沟通表达和专业术语两方面，建议有针对性的专项练习。',
      priorityFocus: '优先提升客户追问应对和风险同步表达，这是你的主要短板。',
      suggestedMindset: '把每次练习当作真实客户会议，先构思再开口，不急不慌。',
      nextPracticeAdvice: '接下来重点练习交期延迟说明和样品问题解释场景，注意口语自然度和语气把控。',
      encouragement: '坚持练习，每一次都在变得更专业。',
      risksToAvoid: '避免过度书面化表达导致口语僵硬；避免在高压场景下直接给结论而不做铺垫。',
    };
  },
};

