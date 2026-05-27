import { useState } from 'react';
import { getTrainingRecords } from '../utils/storage';
import { TrainingRecord } from '../types';

interface Props {
  onBack: () => void;
}

export default function TrainingHistory({ onBack }: Props) {
  const records = getTrainingRecords();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="back-link">
          &larr; 返回
        </button>
        <h1 className="text-2xl font-bold text-slate-800">训练记录</h1>
      </div>

      {records.length === 0 && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-10 text-center">
          <p className="text-slate-400 text-lg mb-2">还没有训练记录</p>
          <p className="text-slate-400 text-sm">完成一次训练后，每轮问答、反馈和评分会自动保存在这里。</p>
          <button onClick={onBack} className="btn btn-primary mt-4">
            去开始训练
          </button>
        </div>
      )}

      <div className="space-y-4">
        {records.map((record: TrainingRecord) => (
          <div key={record.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button
              onClick={() => toggleExpand(record.id)}
              className="w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="badge badge-blue">{record.scenarioTitle}</span>
                    <span className="badge badge-purple">{record.roleName}</span>
                    <span className="text-xs text-slate-400">{record.turns.length} 轮对话</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>{record.date}</span>
                    {record.summary?.recommendedPractice && (
                      <span className="text-slate-500 truncate max-w-md">
                        建议：{(Array.isArray(record.summary.recommendedPractice) ? record.summary.recommendedPractice[0] : record.summary.recommendedPractice).slice(0, 50)}...
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs text-slate-400 shrink-0 ml-4">
                  {expandedId === record.id ? '收起 ▲' : '展开 ▼'}
                </span>
              </div>
            </button>

            {expandedId === record.id && (
              <div className="px-5 pb-5 border-t border-slate-100">
                {record.summary && (
                  <div className="strength-weak mt-4 mb-4">
                    <div className="strength-box">
                      <h3>本次优点</h3>
                      <ul className="list-disc list-inside text-sm space-y-1" style={{ color: '#16a34a' }}>
                        {record.summary.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="weak-box">
                      <h3>改进方向</h3>
                      <ul className="list-disc list-inside text-sm space-y-1" style={{ color: '#ea580c' }}>
                        {record.summary.weaknesses.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <div className="text-sm font-semibold text-slate-500 mb-2">逐轮回放</div>
                  <div className="space-y-2">
                    {record.turns.map((turn, i) => (
                      <details key={i} className="round-detail" open={record.turns.length <= 3}>
                        <summary className="cursor-pointer font-medium text-slate-700 text-sm">
                          第 {i + 1} 轮：{turn.question.slice(0, 60)}...
                        </summary>
                        <div className="detail-content mt-2">
                          <div className="text-xs text-slate-400">客户提问：</div>
                          <div className="text-sm italic mb-2">{turn.question}</div>
                          <div className="text-xs text-slate-400">你的回答：</div>
                          <div className="text-sm text-slate-600 mb-2">{turn.userAnswer}</div>
                          <div className="text-xs text-slate-400">优化表达：</div>
                          <div className="text-sm text-blue-600 mb-1">{turn.improvedAnswer}</div>
                          {turn.inputMethod && (
                            <div className="mt-2">
                              <span className={`badge ${turn.inputMethod === 'voice' ? 'badge-blue' : turn.inputMethod === 'mixed' ? 'badge-purple' : 'badge-slate'}`}>
                                {turn.inputMethod === 'voice' ? '语音' : turn.inputMethod === 'mixed' ? '语音+编辑' : '打字'}
                              </span>
                            </div>
                          )}
                          {turn.spokenReview && (
                            <div className="spoken-replay-card mt-2">
                              <span className="text-xs font-medium text-amber-700">口语复盘</span>
                              <p className="text-xs text-slate-600 mt-0.5">{turn.spokenReview.spokenComment}</p>
                              <div className="flex gap-4 mt-1 text-xs text-slate-400">
                                {turn.spokenReview.oralClarityScore != null && <span>清晰度 {turn.spokenReview.oralClarityScore}/100</span>}
                                {turn.spokenReview.customerToneScore != null && <span>客户语气 {turn.spokenReview.customerToneScore}/100</span>}
                              </div>
                              {turn.spokenReview.spokenVersion && (
                                <p className="text-xs text-slate-500 mt-1">可说版本: {turn.spokenReview.spokenVersion}</p>
                              )}
                              {turn.spokenReview.spokenTips && turn.spokenReview.spokenTips.length > 0 && (
                                <div className="mt-1 text-xs text-slate-500">
                                  {turn.spokenReview.spokenTips.slice(0, 2).map((tip, i) => (
                                    <div key={i}>- {tip}</div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          {turn.usefulPhrase && (
                            <div className="text-xs text-slate-400 mt-1">
                              可复用句型：<span className="text-green-600">{turn.usefulPhrase}</span>
                            </div>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>

                {record.summary?.recommendedPractice && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-xs font-semibold text-blue-600 mb-1">建议下次练习</div>
                    <p className="text-sm text-blue-700">{Array.isArray(record.summary.recommendedPractice) ? record.summary.recommendedPractice.join('；') : record.summary.recommendedPractice}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {records.length > 0 && (
        <div className="text-center mt-6">
          <button onClick={onBack} className="btn btn-secondary">
            返回首页
          </button>
        </div>
      )}
    </div>
  );
}
