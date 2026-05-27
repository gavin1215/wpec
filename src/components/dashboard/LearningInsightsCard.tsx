import { LearningInsights } from '../../utils/learningInsights';
import SectionCard from '../common/SectionCard';

interface Props {
  insights: LearningInsights;
  onStart: () => void;
}

export default function LearningInsightsCard({ insights, onStart }: Props) {
  if (!insights.hasEnoughData) return null;

  return (
    <SectionCard title="训练弱点追踪">
      {insights.topWeaknesses.length > 0 && (
        <div className="mb-4">
          <span className="text-xs font-medium text-slate-500">常见薄弱点</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {insights.topWeaknesses.slice(0, 3).map((w, i) => (
              <span key={i} className="text-xs px-2 py-0.5 bg-orange-50 text-orange-700 rounded-full">{w}</span>
            ))}
          </div>
        </div>
      )}

      {insights.lowScoreScenarios.length > 0 && (
        <div className="mb-4">
          <span className="text-xs font-medium text-slate-500">低分场景</span>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {insights.lowScoreScenarios.map((s, i) => (
              <div key={i} className="text-xs bg-slate-50 rounded-lg px-3 py-1.5">
                <span className="font-medium text-slate-700">{s.title}</span>
                <span className="text-slate-400 ml-2">
                  S{s.avgScenarioScore} C{s.avgCommunicationScore} V{s.avgVocabularyScore}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {insights.recentRecommendations.length > 0 && (
        <div className="mb-4">
          <span className="text-xs font-medium text-slate-500">近期建议</span>
          <ul className="list-disc list-inside text-xs text-slate-600 mt-1 space-y-0.5">
            {insights.recentRecommendations.slice(0, 3).map((r, i) => (
              <li key={i}>{r.slice(0, 80)}</li>
            ))}
          </ul>
        </div>
      )}

      {insights.recommendedScenarioId && insights.recommendedScenarioTitle && (
        <div className="bg-blue-50 rounded-lg p-3 flex items-center justify-between">
          <div>
            <span className="text-xs text-blue-500">推荐练习：</span>
            <span className="text-sm font-medium text-blue-700 ml-1">{insights.recommendedScenarioTitle}</span>
          </div>
          <button onClick={onStart} className="btn btn-primary btn-sm text-xs">去训练</button>
        </div>
      )}
    </SectionCard>
  );
}
