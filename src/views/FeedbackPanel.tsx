import { AnswerRecord, Scenario, Phrase } from '../types';
import { GenerateFeedbackOutput } from '../services/ai/types';
import { saveUsefulPhrase, saveSpokenPhrase, isPhraseSaved } from '../utils/storage';
import { getAiStatus } from '../services/ai/aiService';
import { useState, useEffect, useCallback } from 'react';
import scenarios from '../data/scenarios.json';
import phrasesData from '../data/phrases.json';

interface Props {
  answer: AnswerRecord;
  scenarioId: string;
  currentRound: number;
  totalRounds: number;
  onContinue: () => void;
  onFinish: () => void;
  isLast: boolean;
  fullFeedback?: GenerateFeedbackOutput;
  onRegenerate?: () => Promise<GenerateFeedbackOutput | null>;
}

const allScenarios = scenarios as Scenario[];
const allPhrases = phrasesData as Phrase[];

export default function FeedbackPanel({ answer, scenarioId, currentRound, totalRounds, onContinue, onFinish, isLast, fullFeedback, onRegenerate }: Props) {
  const scenario = allScenarios.find((s) => s.id === scenarioId);
  const [savedPhraseId, setSavedPhraseId] = useState<string>('');
  const [savedSpokenId, setSavedSpokenId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [displayFeedback, setDisplayFeedback] = useState<GenerateFeedbackOutput | undefined>(fullFeedback);

  const status = getAiStatus();
  const improvedAnswer = answer.improvedAnswer;
  const usefulPhrase = displayFeedback?.usefulPhrase || answer.usefulPhrase;
  const feedbackMode = displayFeedback?.mode || 'detailed';
  const isDetailed = feedbackMode === 'detailed';

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(improvedAnswer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text manually
      const ta = document.createElement('textarea');
      ta.value = improvedAnswer;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [improvedAnswer]);

  const handleSavePhrase = useCallback(() => {
    if (savedPhraseId) return;
    const id = saveUsefulPhrase(usefulPhrase, scenarioId);
    if (id) setSavedPhraseId(id);
  }, [usefulPhrase, scenarioId, savedPhraseId]);

  const handleSaveSpoken = useCallback(() => {
    if (savedSpokenId) return;
    const review = displayFeedback?.spokenReview;
    if (!review?.spokenVersion) return;
    const comment = review.spokenComment || '';
    const id = saveSpokenPhrase(review.spokenVersion, comment, scenarioId);
    if (id) setSavedSpokenId(id);
  }, [displayFeedback, scenarioId, savedSpokenId]);

  const handleRegenerate = useCallback(async () => {
    if (!onRegenerate || regenerating) return;
    setRegenerating(true);
    try {
      const newFeedback = await onRegenerate();
      if (newFeedback) setDisplayFeedback(newFeedback);
    } finally {
      setRegenerating(false);
    }
  }, [onRegenerate, regenerating]);

  useEffect(() => {
    if (fullFeedback) setDisplayFeedback(fullFeedback);
  }, [fullFeedback]);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-48 mx-auto mb-4" />
          <div className="h-4 bg-slate-100 rounded w-64 mx-auto mb-2" />
          <div className="h-4 bg-slate-100 rounded w-56 mx-auto" />
        </div>
        <p className="text-slate-400 mt-4">正在分析你的回答...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-slate-800">表达反馈</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400">第 {currentRound} / {totalRounds} 轮</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
            {isDetailed ? '详细' : '简评'}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            status.actualMode === 'api' ? 'bg-yellow-50 text-yellow-600' : 'bg-slate-100 text-slate-500'
          }`}>
            {status.hasFallenBack ? 'Mock (fallback)' : status.actualMode === 'api' ? 'MiMo AI' : 'Mock'}
          </span>
        </div>
      </div>

      <div className="feedback-card mb-6">
        {/* Customer Question + User Answer */}
        <div className="feedback-section">
          <div className="feedback-label">客户提问</div>
          <p className="feedback-quote">&ldquo;{answer.question}&rdquo;</p>
        </div>

        <div className="feedback-section">
          <div className="feedback-label">你的回答</div>
          <p className="feedback-user-answer">{answer.userAnswer}</p>
        </div>

        <hr className="feedback-divider" />

        {/* Overall Comment */}
        <div className="feedback-section">
          <div className="feedback-label" style={{ color: '#2563eb' }}>总体评价</div>
          <p className="text-slate-700">{displayFeedback?.overallComment || answer.note}</p>
        </div>

        {/* Improved Answer + Copy Button */}
        <div className="bg-blue-50 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-1">
            <div className="feedback-label" style={{ color: '#2563eb' }}>优化版回答</div>
            <button
              onClick={handleCopy}
              className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 transition-colors"
            >
              {copied ? '已复制 ✓' : '复制'}
            </button>
          </div>
          <p className="text-slate-800 font-medium">{improvedAnswer}</p>
        </div>

        {/* Key Improvements */}
        <div className="feedback-section">
          <div className="feedback-label">关键改进点</div>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
            {(displayFeedback?.keyImprovements || []).length > 0 ? (
              displayFeedback!.keyImprovements.map((imp, i) => <li key={i}>{imp}</li>)
            ) : (
              <>
                <li>使用缩写和口语化表达让英语更自然。</li>
                <li>补充具体细节和上下文，让客户感受到你对项目的掌握程度。</li>
                <li>保持主动沟通的语气——不只回答问题，还要给出下一步行动。</li>
              </>
            )}
          </ul>
        </div>

        {/* Detailed Mode Sections */}
        {isDetailed && displayFeedback && (
          <>
            <hr className="feedback-divider" />

            {displayFeedback.grammarNotes && displayFeedback.grammarNotes.length > 0 && (
              <details className="feedback-section" open>
                <summary className="feedback-label cursor-pointer" style={{ color: '#7c3aed' }}>语法建议</summary>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 mt-2">
                  {displayFeedback.grammarNotes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </details>
            )}

            {displayFeedback.naturalExpressionNotes && displayFeedback.naturalExpressionNotes.length > 0 && (
              <details className="feedback-section" open>
                <summary className="feedback-label cursor-pointer" style={{ color: '#059669' }}>自然表达建议</summary>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 mt-2">
                  {displayFeedback.naturalExpressionNotes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </details>
            )}

            {displayFeedback.pmCommunicationNotes && displayFeedback.pmCommunicationNotes.length > 0 && (
              <details className="feedback-section">
                <summary className="feedback-label cursor-pointer" style={{ color: '#d97706' }}>PM 沟通建议</summary>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 mt-2">
                  {displayFeedback.pmCommunicationNotes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </details>
            )}

            {displayFeedback.customerToneNotes && displayFeedback.customerToneNotes.length > 0 && (
              <details className="feedback-section">
                <summary className="feedback-label cursor-pointer" style={{ color: '#dc2626' }}>客户语气建议</summary>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 mt-2">
                  {displayFeedback.customerToneNotes.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </details>
            )}

            {displayFeedback.keyVocabulary && displayFeedback.keyVocabulary.length > 0 && (
              <div className="feedback-section">
                <div className="feedback-label" style={{ color: '#0891b2' }}>推荐术语</div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {displayFeedback.keyVocabulary.map((v, i) => (
                    <span key={i} className="text-xs px-2 py-0.5 bg-cyan-50 text-cyan-700 rounded-full">{v}</span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* v0.7: Spoken Answer Review */}
        {displayFeedback?.spokenReview && (
          <>
            <hr className="feedback-divider" />
            <div className="spoken-review-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="feedback-label" style={{ color: '#d97706' }}>口语回答复盘</div>
                <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                  {answer.inputMethod === 'voice' ? '语音' : '语音+编辑'}
                </span>
              </div>

              <p className="text-sm text-slate-700 mb-3">
                {displayFeedback.spokenReview.spokenComment}
              </p>

              {(displayFeedback.spokenReview.oralClarityScore != null || displayFeedback.spokenReview.customerToneScore != null) && (
                <div className="flex gap-6 mb-3 text-xs">
                  {displayFeedback.spokenReview.oralClarityScore != null && (
                    <span className="text-slate-500">表达清晰度 <strong className="text-slate-700">{displayFeedback.spokenReview.oralClarityScore}</strong>/100</span>
                  )}
                  {displayFeedback.spokenReview.customerToneScore != null && (
                    <span className="text-slate-500">客户语气 <strong className="text-slate-700">{displayFeedback.spokenReview.customerToneScore}</strong>/100</span>
                  )}
                </div>
              )}

              {displayFeedback.spokenReview.spokenStrengths?.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs text-green-600 font-medium">做得好的：</span>
                  <ul className="list-disc list-inside text-xs text-green-700 space-y-0.5 mt-1">
                    {displayFeedback.spokenReview.spokenStrengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {displayFeedback.spokenReview.spokenIssues?.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs text-orange-600 font-medium">可改进的：</span>
                  <ul className="list-disc list-inside text-xs text-orange-700 space-y-0.5 mt-1">
                    {displayFeedback.spokenReview.spokenIssues.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {displayFeedback.spokenReview.spokenVersion && (
                <div className="bg-white rounded-lg p-3 mt-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-400">更适合口头表达：</span>
                    <button
                      onClick={handleSaveSpoken}
                      disabled={!!savedSpokenId}
                      className={`text-xs px-2 py-0.5 rounded transition-colors ${
                        savedSpokenId
                          ? 'bg-green-50 text-green-600'
                          : 'bg-white border border-slate-200 text-slate-500 hover:text-amber-600 hover:border-amber-300'
                      }`}
                    >
                      {savedSpokenId ? '已保存' : '保存口语表达'}
                    </button>
                  </div>
                  <p className="text-slate-800 font-medium text-sm mt-1">
                    {displayFeedback.spokenReview.spokenVersion}
                  </p>
                </div>
              )}

              {displayFeedback.spokenReview.spokenTips?.length > 0 && (
                <div className="mt-3">
                  <span className="text-xs text-slate-500">口语建议：</span>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5 mt-1">
                    {displayFeedback.spokenReview.spokenTips.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}

        {(displayFeedback?.customerRisk || displayFeedback?.speakableVersion || displayFeedback?.nextReplyStrategy) && (
          <>
            <hr className="feedback-divider" />

            {displayFeedback.customerRisk && (
              <div className="feedback-section">
                <div className="feedback-label" style={{ color: '#dc2626' }}>客户侧潜在风险</div>
                <p className="text-slate-700 text-sm">{displayFeedback.customerRisk}</p>
              </div>
            )}

            {displayFeedback.speakableVersion && (
              <div className="feedback-section">
                <div className="feedback-label" style={{ color: '#7c3aed' }}>更自然的口头表达</div>
                <p className="text-slate-800 font-medium text-sm">{displayFeedback.speakableVersion}</p>
              </div>
            )}

            {displayFeedback.nextReplyStrategy && (
              <div className="feedback-section">
                <div className="feedback-label" style={{ color: '#0891b2' }}>下一轮应答策略</div>
                <p className="text-slate-700 text-sm">{displayFeedback.nextReplyStrategy}</p>
              </div>
            )}
          </>
        )}

        <hr className="feedback-divider" />

        {/* Useful Phrase + Save Button */}

        <div className="feedback-section">
          <div className="flex items-center justify-between mb-1">
            <div className="feedback-label" style={{ color: '#16a34a' }}>可复用句型</div>
            <button
              onClick={handleSavePhrase}
              disabled={!!savedPhraseId}
              className={`text-xs px-2 py-0.5 rounded transition-colors ${
                savedPhraseId
                  ? 'bg-green-50 text-green-600'
                  : 'bg-white border border-slate-200 text-slate-500 hover:text-green-600 hover:border-green-300'
              }`}
            >
              {savedPhraseId ? '已保存 ✓' : '保存到话术库'}
            </button>
          </div>
          <p className="text-slate-800 font-medium">{usefulPhrase}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-center gap-3 mb-6">
        {onRegenerate && (
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="btn btn-secondary text-sm"
          >
            {regenerating ? '重新生成中...' : '🔄 重新生成反馈'}
          </button>
        )}
        {isLast ? (
          <button onClick={onFinish} className="btn btn-primary btn-lg">
            查看训练总结
          </button>
        ) : (
          <button onClick={onContinue} className="btn btn-primary btn-lg">
            继续下一轮 &rarr;
          </button>
        )}
      </div>
    </div>
  );
}

