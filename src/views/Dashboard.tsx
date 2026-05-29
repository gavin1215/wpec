import { useState } from 'react';
import { TrainingContext, CoachInsightOutput } from '../types';
import { getTrainingRecords, getCurrentPlan, saveCurrentPlan, clearCurrentPlan, updatePlanStatus, getCoachInsightCache, saveCoachInsightCache, getTrialState, markTrialStarted, isTrialStarted, hasTrialFeedback } from '../utils/storage';
import { analyzeLearningInsights, generateTrainingPlan } from '../utils/learningInsights';
import { seedDemoData, clearDemoData } from '../utils/demoData';
import { aiService } from '../services/ai/aiService';

import DashboardEmptyState from '../components/common/DashboardEmptyState';
import { DemoModeBanner, DemoWalkthrough, default as DemoSection } from '../components/dashboard/DemoSection';
import LearningInsightsCard from '../components/dashboard/LearningInsightsCard';
import TrainingPlanCard from '../components/dashboard/TrainingPlanCard';
import CoachInsightCard from '../components/dashboard/CoachInsightCard';
import DataManagementPanel from '../components/dashboard/DataManagementPanel';
import TrialEntryCard from '../components/dashboard/TrialEntryCard';
import TrialFeedbackPanel from '../components/dashboard/TrialFeedbackPanel';

interface Props {
  onStart: () => void;
  onStartScenario: (scenarioId: string, context: TrainingContext) => void;
  onViewPhrases: () => void;
  onViewHistory: () => void;
}

export default function Dashboard({ onStart, onStartScenario, onViewPhrases, onViewHistory }: Props) {
  const records = getTrainingRecords();
  const insights = analyzeLearningInsights(records);
  const dynamicPlan = generateTrainingPlan(records);

  const savedPlan = getCurrentPlan();
  const activePlan = savedPlan ? updatePlanStatus(savedPlan, records).items : dynamicPlan;
  const plan = activePlan;
  const hasSavedPlan = !!savedPlan;

  const completedCount = plan.filter((p) => p.status === 'practiced-recently').length;
  const totalCount = plan.length;
  const nextFocus = plan.find((p) => p.status === 'not-started') || (completedCount < totalCount ? plan[0] : null);
  const allDone = completedCount > 0 && completedCount >= totalCount;

  const [demoLoaded, setDemoLoaded] = useState(records.some((r) => r.isDemo));

  const coachCache = getCoachInsightCache();
  const coachStale = coachCache && coachCache.basedOnRecordCount !== records.length;
  const [coachInsight, setCoachInsight] = useState<CoachInsightOutput | null>(coachCache?.data || null);
  const [coachLoading, setCoachLoading] = useState(false);
  const coachPlanItem = plan.find((p) => p.status === 'not-started') || plan[0];

  const lastRecord = records[0];

  // Trial state
  const [trialState, setTrialState] = useState(getTrialState);
  const showTrial = records.length === 0 || trialState.started;
  const showFeedback = trialState.completedScenarios.length > 0;

  const handleDemoLoad = () => { try { seedDemoData(); setDemoLoaded(true); } catch { alert('演示数据加载失败，请重试。'); } };
  const handleDemoClear = () => { try { clearDemoData(); setDemoLoaded(false); } catch { alert('清除演示数据失败，请先导出备份后重试。'); } };

  const handleSavePlan = () => { saveCurrentPlan(plan); window.location.reload(); };
  const handleRebuildPlan = () => { saveCurrentPlan(dynamicPlan); window.location.reload(); };
  const handleClearPlan = () => { clearCurrentPlan(); window.location.reload(); };

  const handleTrialScenario = (scenarioId: string) => {
    if (!isTrialStarted()) {
      markTrialStarted();
      setTrialState(getTrialState());
    }
    onStartScenario(scenarioId, {
      recommendationReason: '试练推荐场景',
      practiceFocus: ['客户沟通实战'],
      relatedWeaknesses: [],
      scenarioTitle: '',
    });
  };

  const handleGenerateCoach = async (input: Parameters<typeof aiService.generateCoachInsight>[0]): Promise<CoachInsightOutput> => {
    setCoachLoading(true);
    const fallback: CoachInsightOutput = { coachSummary: '', priorityFocus: '', suggestedMindset: '', nextPracticeAdvice: '', encouragement: '', risksToAvoid: '' };
    try {
      const result = await aiService.generateCoachInsight(input);
      setCoachInsight(result);
      saveCoachInsightCache(result, records.length);
      return result;
    } catch { /* keep existing */ return fallback; }
    finally { setCoachLoading(false); }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-slate-800 mb-3">Wearable PM English Coach</h1>
        <p className="text-slate-500 text-lg">面向穿戴类消费电子 PM 的客户沟通英语训练平台</p>
      </div>

      <DemoModeBanner demoLoaded={demoLoaded} />

      <div className="stats-row">
        <div className="stat-card"><div className="stat-number">{records.length}</div><div className="stat-label">训练次数</div></div>
        <div className="stat-card"><div className="stat-number">{records.reduce((sum, r) => sum + r.turns.length, 0)}</div><div className="stat-label">对话轮次</div></div>
        <div className="stat-card"><div className="stat-number">{[...new Set(records.map((r) => r.scenarioId))].length}</div><div className="stat-label">完成场景</div></div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
        <button onClick={onStart} className="px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors text-lg">开始新训练</button>
        <button onClick={onViewPhrases} className="px-8 py-3 bg-white text-slate-700 rounded-lg font-medium border border-slate-300 hover:bg-slate-50 transition-colors text-lg">查看话术库</button>
      </div>

      {showTrial && (
        <TrialEntryCard trialState={trialState} onStartScenario={handleTrialScenario} />
      )}

      {showFeedback && !hasTrialFeedback() && (
        <TrialFeedbackPanel />
      )}

      {lastRecord && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-8">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">最近训练</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-slate-800">{lastRecord.scenarioTitle}</div>
              <div className="text-sm text-slate-500 mt-1">客户角色：{lastRecord.roleName} · {lastRecord.turns.length} 轮对话 · {lastRecord.date}</div>
            </div>
            <span className="badge badge-green">已完成</span>
          </div>
          {lastRecord.summary?.recommendedPractice && (
            <div className="mt-3 text-xs text-slate-400 bg-slate-50 rounded-lg p-2">
              {(Array.isArray(lastRecord.summary.recommendedPractice) ? lastRecord.summary.recommendedPractice[0] : lastRecord.summary.recommendedPractice).slice(0, 80)}...
            </div>
          )}
        </div>
      )}

      {!lastRecord && !demoLoaded && !trialState.started && (
        <DashboardEmptyState onStartTrial={() => handleTrialScenario('scenario-progress-report')} onStart={onStart} />
      )}

      <LearningInsightsCard insights={insights} onStart={onStart} />

      {!insights.hasEnoughData && records.length > 0 && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 text-center mb-8">
          <p className="text-slate-400 text-sm">完成几次训练后将生成弱点追踪</p>
        </div>
      )}

      <TrainingPlanCard
        plan={plan} hasSavedPlan={hasSavedPlan} completedCount={completedCount}
        totalCount={totalCount} allDone={allDone} nextFocus={nextFocus}
        onStartScenario={onStartScenario}
        onSavePlan={handleSavePlan} onRebuildPlan={handleRebuildPlan} onClearPlan={handleClearPlan}
      />

      {plan.length === 0 && records.length > 0 && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 text-center mb-8">
          <p className="text-slate-400 text-sm">完成更多训练后将生成 3 次训练计划</p>
        </div>
      )}

      <CoachInsightCard
        coachInsight={coachInsight} coachCache={coachCache} coachStale={coachStale}
        coachLoading={coachLoading} coachPlanItem={coachPlanItem}
        insights={{ topWeaknesses: insights.topWeaknesses, lowScoreScenarios: insights.lowScoreScenarios }}
        plan={plan} records={records} totalRecords={records.length}
        hasEnoughData={insights.hasEnoughData || !!coachInsight}
        onGenerateCoach={handleGenerateCoach}
        onStartScenario={onStartScenario}
      />

      {demoLoaded && <DemoWalkthrough onClear={handleDemoClear} />}

      <DemoSection demoLoaded={demoLoaded} onLoad={handleDemoLoad} onClear={handleDemoClear} />
      <DataManagementPanel demoLoaded={demoLoaded} onClearDemo={handleDemoClear} />
    </div>
  );
}
