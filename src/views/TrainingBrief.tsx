import { Scenario, CustomerRole, TrainingContext } from '../types';
import scenarios from '../data/scenarios.json';
import roles from '../data/customer-roles.json';

interface Props {
  scenarioId: string;
  roleId: string;
  onStart: () => void;
  onBack: () => void;
  trainingContext?: TrainingContext;
}

const allScenarios = scenarios as Scenario[];
const allRoles = roles as CustomerRole[];

export default function TrainingBrief({ scenarioId, roleId, onStart, onBack, trainingContext }: Props) {
  const scenario = allScenarios.find((s) => s.id === scenarioId);
  const role = allRoles.find((r) => r.id === roleId);

  if (!scenario || !role) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <p className="text-slate-500">场景或角色数据未找到。</p>
        <button onClick={onBack} className="mt-4 text-blue-600 hover:underline">返回</button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-600 transition-colors text-sm">
          &larr; 返回
        </button>
        <h1 className="text-2xl font-bold text-slate-800">训练任务说明</h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            场景：{scenario.title}
          </span>
          <span className="text-sm font-medium text-purple-600 bg-purple-50 px-3 py-1 rounded-full">
            客户：{role.name}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-800 mb-2">场景背景</h2>
        <p className="text-slate-600 mb-4">{scenario.background}</p>
        <p className="text-sm text-slate-400 mb-6 italic">{scenario.description}</p>

        <h2 className="text-lg font-semibold text-slate-800 mb-2">你的训练任务</h2>
        <ul className="list-disc list-inside text-slate-600 mb-6 space-y-1">
          {scenario.trainingGoals.map((g, i) => (
            <li key={i}>{g}</li>
          ))}
        </ul>

        <h2 className="text-lg font-semibold text-slate-800 mb-2">客户风格提示</h2>
        <p className="text-slate-600 mb-1">{role.description}</p>
        <p className="text-sm text-slate-400">沟通风格：{role.tone}</p>

        <h2 className="text-lg font-semibold text-slate-800 mt-6 mb-2">客户可能会问</h2>
        <ul className="list-disc list-inside text-slate-500 text-sm space-y-0.5">
          {scenario.sampleQuestions.slice(0, 3).map((q, i) => (
            <li key={i} className="italic">{q}</li>
          ))}
        </ul>
      </div>

      {trainingContext && (
        <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 mb-6">
          <span className="text-xs font-medium text-amber-700">
            {trainingContext.coachInsight ? 'AI 教练推荐' : '推荐练习重点'}
          </span>
          <p className="text-xs text-amber-600 mt-1">{trainingContext.recommendationReason}</p>
          {trainingContext.practiceFocus.length > 0 && (
            <ul className="list-disc list-inside text-xs text-slate-600 mt-2 space-y-0.5">
              {trainingContext.practiceFocus.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          )}
          {trainingContext.coachInsight && (
            <div className="mt-2 pt-2 border-t border-amber-200">
              <div className="text-xs text-amber-700 mb-1">心态: {trainingContext.coachInsight.suggestedMindset}</div>
              <div className="text-xs text-amber-700">注意: {trainingContext.coachInsight.risksToAvoid}</div>
            </div>
          )}
          {trainingContext.relatedWeaknesses.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {trainingContext.relatedWeaknesses.map((w, i) => (
                <span key={i} className="text-xs px-2 py-0.5 bg-white text-orange-600 rounded-full">{w}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="text-center">
        <button
          onClick={onStart}
          className="px-10 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors text-lg"
        >
          开始对话训练
        </button>
      </div>
    </div>
  );
}
