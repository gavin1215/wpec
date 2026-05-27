import { PlanItem, TrainingContext } from '../../types';
import SectionCard from '../common/SectionCard';

interface Props {
  plan: PlanItem[];
  hasSavedPlan: boolean;
  completedCount: number;
  totalCount: number;
  allDone: boolean;
  nextFocus: PlanItem | null;
  onStartScenario: (scenarioId: string, context: TrainingContext) => void;
  onSavePlan: () => void;
  onRebuildPlan: () => void;
  onClearPlan: () => void;
}

export default function TrainingPlanCard({
  plan, hasSavedPlan, completedCount, totalCount, allDone, nextFocus,
  onStartScenario, onSavePlan, onRebuildPlan, onClearPlan,
}: Props) {
  if (plan.length === 0) return null;

  return (
    <SectionCard title="3 次训练计划">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          {hasSavedPlan && <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">已固定</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">已完成 {completedCount}/{totalCount}</span>
          {hasSavedPlan ? (
            <>
              <button onClick={onRebuildPlan} className="text-xs text-slate-400 hover:text-blue-600">重建</button>
              <button onClick={onClearPlan} className="text-xs text-slate-400 hover:text-red-600">清除</button>
            </>
          ) : (
            <button onClick={onSavePlan} className="text-xs text-slate-400 hover:text-blue-600">固定为当前计划</button>
          )}
        </div>
      </div>

      {allDone && (
        <div className="bg-green-50 rounded-lg p-2 text-xs text-green-600 text-center mb-2">
          本轮计划已全部练习，可继续巩固或等待记录更新后刷新计划。
        </div>
      )}
      <div className="w-full bg-slate-100 rounded-full h-1.5 mb-4">
        <div className="bg-green-500 h-1.5 rounded-full transition-all"
          style={{ width: `${totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%` }} />
      </div>

      <div className="space-y-3">
        {plan.map((item) => (
          <div key={item.id} className={`rounded-lg p-3 ${nextFocus?.id === item.id ? 'bg-blue-50 border border-blue-200' : 'bg-slate-50'}`}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500">第 {item.step} 次</span>
                {nextFocus?.id === item.id && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 font-medium">下一步重点</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${item.status === 'practiced-recently' ? 'bg-green-50 text-green-600' : 'bg-slate-200 text-slate-500'}`}>
                  {item.statusLabel}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  item.planType === 'low-score' ? 'bg-red-50 text-red-600' :
                  item.planType === 'weakness-focus' ? 'bg-orange-50 text-orange-600' :
                  item.planType === 'spoken-review' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                }`}>{item.title}</span>
              </div>
            </div>
            <p className="text-sm font-medium text-slate-700">{item.scenarioTitle}</p>
            <p className="text-xs text-slate-500 mt-1">{item.reason}</p>
            {item.focus.length > 0 && (
              <div className="text-xs text-slate-500 mt-1">重点: {item.focus.slice(0, 2).join(' / ')}</div>
            )}
            <button
              onClick={() => onStartScenario(item.scenarioId, {
                recommendationReason: item.reason,
                practiceFocus: item.focus,
                relatedWeaknesses: item.relatedWeaknesses || [],
                scenarioTitle: item.scenarioTitle,
              })}
              className="btn btn-primary btn-sm text-xs mt-2"
            >
              {item.status === 'practiced-recently' ? '再练一次' : '开始训练'}
            </button>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
