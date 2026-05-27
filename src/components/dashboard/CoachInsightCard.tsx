import { CoachInsightOutput, CoachInsightCache, PlanItem, TrainingContext } from '../../types';
import SectionCard from '../common/SectionCard';

interface Props {
  coachInsight: CoachInsightOutput | null;
  coachCache: CoachInsightCache | null;
  coachStale: boolean;
  coachLoading: boolean;
  coachPlanItem: PlanItem | null;
  insights: {
    topWeaknesses: string[];
    lowScoreScenarios: { title: string; avgScenarioScore: number; avgCommunicationScore: number; avgVocabularyScore: number }[];
  };
  plan: PlanItem[];
  records: { turns?: { inputMethod?: string }[] }[];
  totalRecords: number;
  hasEnoughData: boolean;
  onGenerateCoach: (input: any) => Promise<CoachInsightOutput>;
  onStartScenario: (scenarioId: string, context: TrainingContext) => void;
}

export default function CoachInsightCard({
  coachInsight, coachCache, coachStale, coachLoading, coachPlanItem,
  insights, plan, records, totalRecords, hasEnoughData,
  onGenerateCoach, onStartScenario,
}: Props) {
  if (!hasEnoughData && !coachInsight) return null;

  const generateInput = {
    recentWeaknesses: insights.topWeaknesses,
    lowScoreScenarios: insights.lowScoreScenarios,
    planItems: plan.map((p) => ({ title: p.title, scenarioTitle: p.scenarioTitle, planType: p.planType })),
    voiceUsageRatio: totalRecords > 0 ? records.filter((r) => r.turns?.some((t) => t.inputMethod === 'voice' || t.inputMethod === 'mixed')).length / totalRecords : 0,
    savedPhrasesCount: (() => { try { return JSON.parse(localStorage.getItem('wpec_saved_phrases') || '[]').length; } catch { return 0; } })(),
    totalRecords,
  };

  return (
    <SectionCard title="AI 教练建议">
      {coachInsight ? (
        <>
          <p className="text-slate-700 text-sm mb-3">{coachInsight.coachSummary}</p>
          <div className="bg-blue-50 rounded-lg p-3 mb-3">
            <span className="text-xs font-medium text-blue-600">当前重点</span>
            <p className="text-sm text-blue-700 mt-0.5">{coachInsight.priorityFocus}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3 text-xs">
            <div><span className="text-slate-400">心态</span><p className="text-slate-600 mt-0.5">{coachInsight.suggestedMindset}</p></div>
            <div><span className="text-slate-400">建议</span><p className="text-slate-600 mt-0.5">{coachInsight.nextPracticeAdvice}</p></div>
          </div>
          <p className="text-xs text-green-600 mb-1">{coachInsight.encouragement}</p>
          <p className="text-xs text-orange-600 mb-3">{coachInsight.risksToAvoid}</p>
          {coachPlanItem && (
            <button
              onClick={() => onStartScenario(coachPlanItem.scenarioId, {
                recommendationReason: coachInsight.priorityFocus,
                practiceFocus: [coachInsight.nextPracticeAdvice, coachInsight.suggestedMindset],
                relatedWeaknesses: [],
                scenarioTitle: coachPlanItem.scenarioTitle,
                coachInsight: {
                  priorityFocus: coachInsight.priorityFocus,
                  nextPracticeAdvice: coachInsight.nextPracticeAdvice,
                  suggestedMindset: coachInsight.suggestedMindset,
                  risksToAvoid: coachInsight.risksToAvoid,
                  encouragement: coachInsight.encouragement,
                },
              })}
              className="btn btn-primary btn-sm text-xs mr-2"
            >开始教练推荐训练</button>
          )}
          {coachCache && <p className="text-xs text-slate-400 mt-3">生成于 {new Date(coachCache.generatedAt).toLocaleString('zh-CN')}</p>}
          <button onClick={() => onGenerateCoach(generateInput)} disabled={coachLoading}
            className="btn btn-secondary btn-xs mt-3">
            {coachLoading ? '生成中...' : (coachStale ? '记录已更新，刷新建议' : '刷新建议')}
          </button>
        </>
      ) : (
        <div className="text-center py-4">
          <p className="text-slate-400 text-sm mb-3">基于你的训练记录，生成个性化教练建议。</p>
          <button onClick={() => onGenerateCoach(generateInput)} disabled={coachLoading}
            className="btn btn-primary btn-sm">
            {coachLoading ? '生成中...' : '生成教练建议'}
          </button>
        </div>
      )}
    </SectionCard>
  );
}
