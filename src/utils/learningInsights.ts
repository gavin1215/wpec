import { TrainingRecord, PlanItem } from '../types';
import { Scenario } from '../types';
import scenariosData from '../data/scenarios.json';

const allScenarios = scenariosData as Scenario[];

export interface LearningInsights {
  topWeaknesses: string[];
  lowScoreScenarios: { title: string; avgScenarioScore: number; avgCommunicationScore: number; avgVocabularyScore: number; scenarioId: string }[];
  recentRecommendations: string[];
  recommendedScenarioId: string | null;
  recommendedScenarioTitle: string | null;
  recommendationReason: string;
  practiceFocus: string[];
  relatedWeaknesses: string[];
  totalRecords: number;
  hasEnoughData: boolean;
}

export function analyzeLearningInsights(records: TrainingRecord[]): LearningInsights {
  const totalRecords = records.length;
  const recentRecords = records.slice(0, 10);

  // 1. 词频统计 weaknesses
  const weaknessCount: Record<string, number> = {};
  recentRecords.forEach((r) => {
    (r.summary?.weaknesses || []).forEach((w) => {
      weaknessCount[w] = (weaknessCount[w] || 0) + 1;
    });
  });
  const topWeaknesses = Object.entries(weaknessCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);

  // 2. 按场景统计平均分
  const scenarioScores: Record<string, { totalS: number; totalC: number; totalV: number; count: number; title: string }> = {};
  recentRecords.forEach((r) => {
    const id = r.scenarioId;
    if (!scenarioScores[id]) {
      scenarioScores[id] = { totalS: 0, totalC: 0, totalV: 0, count: 0, title: r.scenarioTitle };
    }
    const s = scenarioScores[id];
    s.totalS += r.summary?.scenarioScore ?? 0;
    s.totalC += r.summary?.communicationScore ?? 0;
    s.totalV += r.summary?.vocabularyScore ?? 0;
    s.count += 1;
  });
  const lowScoreScenarios = Object.entries(scenarioScores)
    .map(([id, s]) => ({
      title: s.title,
      avgScenarioScore: Math.round(s.totalS / s.count),
      avgCommunicationScore: Math.round(s.totalC / s.count),
      avgVocabularyScore: Math.round(s.totalV / s.count),
      scenarioId: id,
    }))
    .sort((a, b) => a.avgScenarioScore - b.avgScenarioScore)
    .slice(0, 2);

  // 3. 收集最近 recommendedPractice
  const recentRecommendations = recentRecords
    .map((r) => {
      const rp = r.summary?.recommendedPractice;
      return Array.isArray(rp) ? rp : rp ? [rp] : [];
    })
    .flat()
    .slice(0, 5);

  // 4. 推荐场景：优先最近 nextScenarioSuggestion，fallback 最低分场景
  const lastSuggestion = recentRecords.find((r) => r.summary?.nextScenarioSuggestion)?.summary?.nextScenarioSuggestion;
  const lowestScenario = lowScoreScenarios[0];

  let recommendedScenarioId: string | null = null;
  let recommendedScenarioTitle: string | null = null;

  if (lowestScenario) {
    recommendedScenarioId = lowestScenario.scenarioId;
    recommendedScenarioTitle = lowestScenario.title;
  }

  // 5. 推荐理由、练习重点、相关薄弱点
  let recommendationReason = '';
  let practiceFocus: string[] = [];
  let relatedWeaknesses: string[] = [];

  if (lowestScenario) {
    const avgC = lowestScenario.avgCommunicationScore || 0;
    const avgV = lowestScenario.avgVocabularyScore || 0;
    if (avgC < 60) {
      recommendationReason = `你在「${lowestScenario.title}」场景中的沟通表达评分较低（${avgC}/100），建议针对性练习。`;
    } else if (avgV < 60) {
      recommendationReason = `你在「${lowestScenario.title}」中的专业术语使用偏弱（${avgV}/100），可加强词汇训练。`;
    } else {
      recommendationReason = `「${lowestScenario.title}」是你最近训练中综合评分最低的场景，值得巩固。`;
    }

    practiceFocus = recentRecommendations.slice(0, 3);
    if (practiceFocus.length === 0) {
      practiceFocus = ['练习使用自然口语表达', '补充具体数据和下一步计划', '保持主动专业的 PM 沟通语气'];
    }

    relatedWeaknesses = topWeaknesses.slice(0, 3);
  }

  return {
    topWeaknesses,
    lowScoreScenarios,
    recentRecommendations: [...new Set(recentRecommendations)].slice(0, 4),
    recommendedScenarioId,
    recommendedScenarioTitle,
    recommendationReason,
    practiceFocus,
    relatedWeaknesses,
    totalRecords,
    hasEnoughData: totalRecords >= 2,
  };
}

// v0.9: training plan generation
export function generateTrainingPlan(records: TrainingRecord[]): PlanItem[] {
  const recentRecords = records.slice(0, 10);
  const hasVoice = recentRecords.some((r) => r.turns?.some((t) => t.inputMethod === 'voice' || t.inputMethod === 'mixed'));

  // 按场景统计
  const scenarioMap: Record<string, { title: string; totalS: number; totalC: number; totalV: number; count: number }> = {};
  recentRecords.forEach((r) => {
    const id = r.scenarioId;
    if (!scenarioMap[id]) scenarioMap[id] = { title: r.scenarioTitle, totalS: 0, totalC: 0, totalV: 0, count: 0 };
    const s = scenarioMap[id];
    s.totalS += r.summary?.scenarioScore ?? 0;
    s.totalC += r.summary?.communicationScore ?? 0;
    s.totalV += r.summary?.vocabularyScore ?? 0;
    s.count += 1;
  });

  const ranked = Object.entries(scenarioMap)
    .map(([id, s]) => ({
      scenarioId: id,
      title: s.title,
      avgS: Math.round(s.totalS / s.count),
      avgC: Math.round(s.totalC / s.count),
      avgV: Math.round(s.totalV / s.count),
      count: s.count,
    }))
    .sort((a, b) => a.avgS - b.avgS);

  const practicedIds = new Set(Object.keys(scenarioMap));
  const unpracticed = allScenarios.filter((s) => !practicedIds.has(s.id));
  const lowest = ranked[0];
  const secondLowest = ranked[1];

  const plan: PlanItem[] = [];

  // Step 1: 最低分场景
  if (lowest) {
    plan.push({
      id: 'plan-1',
      title: '补短板训练',
      scenarioId: lowest.scenarioId,
      scenarioTitle: lowest.title,
      reason: `你在「${lowest.title}」中的综合评分最低（S${lowest.avgS} C${lowest.avgC} V${lowest.avgV}），优先巩固。`,
      focus: ['重点练习该场景的标准表达和关键术语', '主动同步进度、风险和下一步'],
      relatedWeaknesses: recentRecords.filter((r) => r.scenarioId === lowest.scenarioId).flatMap((r) => r.summary?.weaknesses || []).slice(0, 3),
      planType: 'low-score',
      step: 1,
    });
  }

  // Step 2: 第二低分或新场景
  if (secondLowest) {
    plan.push({
      id: 'plan-2',
      title: '弱点专项训练',
      scenarioId: secondLowest.scenarioId,
      scenarioTitle: secondLowest.title,
      reason: `「${secondLowest.title}」也是你评分偏低的场景，针对性加强。`,
      focus: ['关注客户语气和沟通技巧', '丰富专业术语表达'],
      relatedWeaknesses: recentRecords.filter((r) => r.scenarioId === secondLowest.scenarioId).flatMap((r) => r.summary?.weaknesses || []).slice(0, 3),
      planType: 'weakness-focus',
      step: 2,
    });
  } else if (unpracticed.length > 0) {
    const next = unpracticed[0];
    plan.push({
      id: 'plan-2',
      title: '新场景探索',
      scenarioId: next.id,
      scenarioTitle: next.titleZh || next.title,
      reason: `你还没有练习过「${next.titleZh || next.title}」，尝试新场景拓展能力。`,
      focus: ['熟悉该场景的背景和常见表达', '尝试使用新学到的术语'],
      relatedWeaknesses: [],
      planType: 'weakness-focus',
      step: 2,
    });
  }

  // Step 3: 口语复盘或新场景
  if (hasVoice && unpracticed.length > 0) {
    plan.push({
      id: 'plan-3',
      title: '口语表达巩固',
      scenarioId: unpracticed[0].id,
      scenarioTitle: unpracticed[0].titleZh || unpracticed[0].title,
      reason: '你使用过语音输入，建议在新场景中继续练习口语表达。',
      focus: ['关注口语流畅度和自然度', '注意口头表达的节奏和停顿'],
      relatedWeaknesses: ['口语表达偏书面', '缺少自然的缓冲词'],
      planType: 'spoken-review',
      step: 3,
    });
  } else if (ranked.length >= 2 && ranked[2]) {
    plan.push({
      id: 'plan-3',
      title: '综合巩固训练',
      scenarioId: ranked[2].scenarioId,
      scenarioTitle: ranked[2].title,
      reason: `巩固「${ranked[2].title}」，复习之前学到的话术和技巧。`,
      focus: ['综合运用已学词汇和句型', '自主复盘之前反馈中的常见问题'],
      relatedWeaknesses: recentRecords.filter((r) => r.scenarioId === ranked[2].scenarioId).flatMap((r) => r.summary?.weaknesses || []).slice(0, 2),
      planType: 'consolidation',
      step: 3,
    });
  }

  // v0.9.1: detect completion status from recent records
  const recentScenarioIds = new Set(recentRecords.map((r) => r.scenarioId));
  plan.forEach((item) => {
    const matched = recentRecords.find((r) => r.scenarioId === item.scenarioId);
    if (matched) {
      item.status = 'practiced-recently';
      item.lastPracticedAt = matched.date;
      const today = new Date().toISOString().slice(0, 10);
      if (matched.date === today) {
        item.statusLabel = '今天已练习';
      } else {
        item.statusLabel = `最近练习: ${matched.date}`;
      }
    } else {
      item.status = 'not-started';
      item.lastPracticedAt = null;
      item.statusLabel = '未开始';
    }
  });

  return plan;
}
