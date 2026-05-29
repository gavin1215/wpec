import { AnswerRecord, Scenario, CustomerRole, TrainingRecord, TrainingContext } from '../types';
import { GenerateSummaryOutput } from '../services/ai/types';
import { saveTrainingRecord, savePhrase, isPhraseSaved, markTrialScenarioCompleted } from '../utils/storage';
import { getAiStatus } from '../services/ai/aiService';
import { aiService } from '../services/ai/aiService';
import { useState, useEffect } from 'react';
import scenarios from '../data/scenarios.json';
import roles from '../data/customer-roles.json';
import phrasesData from '../data/phrases.json';
import { Phrase } from '../types';

interface Props {
  scenarioId: string;
  roleId: string;
  answers: AnswerRecord[];
  onHome: () => void;
  onViewPhrases: () => void;
  onViewHistory: () => void;
  trainingContext?: TrainingContext;
}

const allScenarios = scenarios as Scenario[];
const allRoles = roles as CustomerRole[];
const allPhrases = phrasesData as Phrase[];

function normalizePractice(rp: string | string[]): string[] {
  return Array.isArray(rp) ? rp : [rp];
}

export default function TrainingSummary({ scenarioId, roleId, answers, onHome, onViewPhrases, onViewHistory, trainingContext }: Props) {
  const scenario = allScenarios.find((s) => s.id === scenarioId);
  const role = allRoles.find((r) => r.id === roleId);
  const [savedPhraseIds, setSavedPhraseIds] = useState<Set<string>>(new Set());
  const [recordSaved, setRecordSaved] = useState(false);
  const [summary, setSummary] = useState<GenerateSummaryOutput | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const status = getAiStatus();

  useEffect(() => {
    if (!scenario || !role) return;
    let cancelled = false;

    aiService.generateTrainingSummary({
      scenario,
      customerRole: role,
      turns: answers.map((a) => ({
        question: a.question,
        userAnswer: a.userAnswer,
        improvedAnswer: a.improvedAnswer,
        note: a.note,
        usefulPhrase: a.usefulPhrase,
        inputMethod: a.inputMethod,
        spokenReview: a.spokenReview,
      })),
    }).then((result) => {
      if (!cancelled) {
        setSummary(result);
        setSummaryLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setSummaryLoading(false);
    });

    return () => { cancelled = true; };
  }, [scenario, role, answers]);

  if (!scenario || !role) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <p className="text-slate-500">数据未找到。</p>
        <button onClick={onHome} className="mt-4 text-blue-600 hover:underline">返回首页</button>
      </div>
    );
  }

  const displaySummary = summary || {
    strengths: ['积极回应客户所有提问', '回答方向正确，传达了基本信息'],
    weaknesses: ['表达可以更自然', '可以补充更多细节'],
    recommendedPractice: ['建议继续练习同一场景，尝试不同的客户角色。'],
  };

  // Score bars (0-100)
  const scores = [
    { label: '场景应对', value: displaySummary.scenarioScore ?? 0 },
    { label: '沟通表达', value: displaySummary.communicationScore ?? 0 },
    { label: '词汇术语', value: displaySummary.vocabularyScore ?? 0 },
  ];

  const practices = normalizePractice(displaySummary.recommendedPractice);

  const handleSaveRecord = () => {
    if (recordSaved) return;
    const record: TrainingRecord = {
      id: `session-${Date.now()}`,
      scenarioId,
      scenarioTitle: scenario.titleZh,
      roleId,
      roleName: role.name,
      date: new Date().toISOString().slice(0, 10),
      turns: answers.map((a) => ({
        question: a.question,
        userAnswer: a.userAnswer,
        improvedAnswer: a.improvedAnswer,
        note: a.note,
        usefulPhrase: a.usefulPhrase,
        inputMethod: a.inputMethod,
        spokenReview: a.spokenReview,
      })),
      summary: {
        strengths: displaySummary.strengths,
        weaknesses: displaySummary.weaknesses,
        recommendedPractice: displaySummary.recommendedPractice,
        scenarioScore: displaySummary.scenarioScore,
        communicationScore: displaySummary.communicationScore,
        vocabularyScore: displaySummary.vocabularyScore,
        nextScenarioSuggestion: displaySummary.nextScenarioSuggestion,
        savedPhraseSuggestion: displaySummary.savedPhraseSuggestion,
      },
    };
    saveTrainingRecord(record);
    markTrialScenarioCompleted(scenarioId);
    setRecordSaved(true);
  };

  const handleSavePhrase = (_answer: AnswerRecord) => {
    const phrase = allPhrases.find((p) => p.scenario === scenarioId);
    if (phrase && !isPhraseSaved(phrase.id)) {
      savePhrase(phrase);
      setSavedPhraseIds((prev) => new Set(prev).add(phrase.id));
    }
  };

  const allPhrasesSaved = answers.length > 0 && answers.every(() => {
    const p = allPhrases.find((ph) => ph.scenario === scenarioId);
    return p ? isPhraseSaved(p.id) : true;
  });

  const modeLabel = status.hasFallenBack
    ? 'Mock 模式 (已降级)'
    : status.configuredMode === 'api'
      ? 'AI 生成 (小米 MiMo)'
      : 'Mock 生成';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-slate-800">训练总结</h1>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          status.actualMode === 'api' && !status.hasFallenBack ? 'bg-yellow-50 text-yellow-600' : 'bg-slate-100 text-slate-500'
        }`}>
          {modeLabel}
        </span>
      </div>
      <p className="text-slate-500 mb-6">以下是本次训练的完整回顾。</p>

      {trainingContext && (
        <>
          <div className="bg-amber-50 rounded-lg border border-amber-200 p-3 mb-4">
            <span className="text-xs font-medium text-amber-700">
              {trainingContext.coachInsight ? 'AI 教练推荐回顾' : '推荐训练回顾'}
            </span>
            <p className="text-xs text-amber-600 mt-0.5">{trainingContext.recommendationReason}</p>
            <div className="text-xs text-slate-500 mt-1">
              练习重点：{trainingContext.practiceFocus.slice(0, 2).join(' / ')}
            </div>
            {trainingContext.coachInsight && (
              <div className="text-xs text-blue-600 mt-1">
                教练鼓励：{trainingContext.coachInsight.encouragement}
              </div>
            )}
          </div>
          <div className="bg-green-50 rounded-lg border border-green-200 p-4 mb-6">
            <span className="text-sm font-medium text-green-700">
              {trainingContext.coachInsight ? 'AI 教练推荐训练已完成' : '本次推荐训练已完成'}
            </span>
            <div className="text-xs text-green-600 mt-1">
              练习重点：{trainingContext.practiceFocus.slice(0, 2).join(' / ')}
            </div>
            {trainingContext.relatedWeaknesses.length > 0 && (
              <div className="text-xs text-green-600 mt-0.5">
                相关薄弱点：{trainingContext.relatedWeaknesses.slice(0, 2).join(' / ')}
              </div>
            )}
            <button onClick={onHome} className="btn btn-primary btn-sm text-xs mt-3">
              返回 Dashboard 查看训练计划进度
            </button>
          </div>
        </>
      )}

      {summaryLoading && (
        <div className="text-center py-6">
          <div className="animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-48 mx-auto mb-2" />
            <div className="h-3 bg-slate-100 rounded w-64 mx-auto" />
          </div>
          <p className="text-slate-400 text-sm mt-3">正在生成训练总结...</p>
        </div>
      )}

      <div className="summary-card mb-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="badge badge-blue">{scenario.titleZh}</span>
          <span className="badge badge-purple">{role.name}</span>
          <span className="text-sm text-slate-400">{answers.length} 轮对话</span>
          <span className="text-sm text-slate-400">{new Date().toISOString().slice(0, 10)}</span>
        </div>

        {/* Score Bars */}
        <div className="mb-6 space-y-3">
          {scores.map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="text-sm text-slate-500 w-16 shrink-0">{s.label}</span>
              <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${s.value}%` }}
                />
              </div>
              <span className="text-sm font-medium text-slate-600 w-8 text-right">{s.value}</span>
            </div>
          ))}
        </div>

        {/* Round-by-round replay */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">逐轮回放（共 {answers.length} 轮）</h2>
          <div className="space-y-3">
            {answers.map((a, i) => (
              <details key={i} className="round-detail" open={i === 0}>
                <summary className="cursor-pointer font-medium text-slate-700">
                  第 {i + 1} 轮：{a.question.slice(0, 60)}...
                </summary>
                <div className="detail-content">
                  <div><span className="text-slate-400">客户提问：</span><span className="italic">{a.question}</span></div>
                  <div><span className="text-slate-400">你的回答：</span><span>{a.userAnswer}</span></div>
                  <div><span className="text-slate-400">优化版本：</span><span className="text-blue-600">{a.improvedAnswer}</span></div>
                  <div><span className="text-slate-400">笔记：</span><span>{a.note}</span></div>
                  {a.inputMethod && (
                    <div className="mt-1">
                      <span className={`badge ${a.inputMethod === 'voice' ? 'badge-blue' : a.inputMethod === 'mixed' ? 'badge-purple' : 'badge-slate'}`}>
                        {a.inputMethod === 'voice' ? '语音' : a.inputMethod === 'mixed' ? '语音+编辑' : '打字'}
                      </span>
                    </div>
                  )}
                  {a.spokenReview && (
                    <div className="spoken-replay-card mt-2">
                      <span className="text-xs font-medium text-amber-700">口语复盘</span>
                      <p className="text-xs text-slate-600 mt-0.5">{a.spokenReview.spokenComment}</p>
                      <div className="flex gap-4 mt-1 text-xs text-slate-400">
                        {a.spokenReview.oralClarityScore != null && <span>清晰度 {a.spokenReview.oralClarityScore}/100</span>}
                        {a.spokenReview.customerToneScore != null && <span>客户语气 {a.spokenReview.customerToneScore}/100</span>}
                      </div>
                      {a.spokenReview.spokenVersion && (
                        <p className="text-xs text-slate-500 mt-1">可说版本: {a.spokenReview.spokenVersion}</p>
                      )}
                      {a.spokenReview.spokenTips && a.spokenReview.spokenTips.length > 0 && (
                        <div className="mt-1 text-xs text-slate-500">
                          {a.spokenReview.spokenTips.slice(0, 2).map((tip, i) => (
                            <div key={i}>- {tip}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="strength-weak">
          <div className="strength-box">
            <h3>本次优点</h3>
            <ul className="list-disc list-inside text-sm space-y-1" style={{ color: '#16a34a' }}>
              {displaySummary.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="weak-box">
            <h3>改进方向</h3>
            <ul className="list-disc list-inside text-sm space-y-1" style={{ color: '#ea580c' }}>
              {displaySummary.weaknesses.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Recommended Practice */}
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-800 mb-2">建议练习方向</h2>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
            {practices.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>

        {/* Next Scenario Suggestion */}
        {displaySummary.nextScenarioSuggestion && (
          <div className="mb-4 bg-purple-50 rounded-lg p-3">
            <span className="text-xs font-semibold text-purple-600">下次训练建议</span>
            <p className="text-sm text-purple-700 mt-1">{displaySummary.nextScenarioSuggestion}</p>
          </div>
        )}

        {/* Phrase Suggestion */}
        {displaySummary.savedPhraseSuggestion && (
          <div className="mb-4 bg-green-50 rounded-lg p-3">
            <span className="text-xs font-semibold text-green-600">话术收藏建议</span>
            <p className="text-sm text-green-700 mt-1">{displaySummary.savedPhraseSuggestion}</p>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={() => {
            handleSaveRecord();
            answers.forEach((a) => handleSavePhrase(a));
          }}
          disabled={recordSaved && allPhrasesSaved}
          className={`btn ${recordSaved ? 'btn-secondary' : 'btn-primary'}`}
        >
          {recordSaved ? (allPhrasesSaved ? '全部已保存' : '部分已保存') : '保存训练记录和话术'}
        </button>
        <button onClick={onViewPhrases} className="btn btn-secondary">
          查看话术库
        </button>
        <button onClick={onViewHistory} className="btn btn-secondary">
          查看训练记录
        </button>
        <button onClick={onHome} className="btn btn-secondary">
          返回首页
        </button>
      </div>
    </div>
  );
}

