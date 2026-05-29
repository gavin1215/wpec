import { useState } from 'react';
import { TrialFeedback } from '../../types';
import { saveTrialFeedback, hasTrialFeedback, getTrialFeedback } from '../../utils/storage';

function StarRating({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled: boolean }) {
  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star-btn ${n <= value ? 'star-active' : ''}`}
          onClick={() => !disabled && onChange(n)}
          disabled={disabled}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function TrialFeedbackPanel() {
  const [submitted, setSubmitted] = useState(hasTrialFeedback);
  const [scenarioRealistic, setScenarioRealistic] = useState(0);
  const [feedbackUseful, setFeedbackUseful] = useState(0);
  const [mostValuable, setMostValuable] = useState('');
  const [confusing, setConfusing] = useState('');
  const [wouldUseWeekly, setWouldUseWeekly] = useState<boolean | null>(null);
  const [freeComment, setFreeComment] = useState('');

  const canSubmit = scenarioRealistic > 0 && feedbackUseful > 0 && wouldUseWeekly !== null;

  const handleSubmit = () => {
    if (!canSubmit) return;
    const feedback: TrialFeedback = {
      id: `feedback-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      scenarioRealistic,
      feedbackUseful,
      mostValuableFeature: mostValuable,
      confusingParts: confusing,
      wouldUseWeekly: wouldUseWeekly!,
      freeComment,
    };
    saveTrialFeedback(feedback);
    setSubmitted(true);
  };

  const handleExport = () => {
    const data = getTrialFeedback();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wpec-trial-feedback-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportText = () => {
    const data = getTrialFeedback();
    const lines = data.map((f, i) => [
      `--- 反馈 #${i + 1} (${f.submittedAt}) ---`,
      `场景真实性: ${f.scenarioRealistic}/5`,
      `反馈有用性: ${f.feedbackUseful}/5`,
      `最有价值功能: ${f.mostValuableFeature || '-'}`,
      `困惑点: ${f.confusingParts || '-'}`,
      `每周使用意愿: ${f.wouldUseWeekly ? '是' : '否'}`,
      `自由评论: ${f.freeComment || '-'}`,
      '',
    ].join('\n'));
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wpec-trial-feedback-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (submitted) {
    return (
      <div className="trial-feedback-card trial-feedback-done">
        <h3 className="trial-feedback-title">感谢你的反馈！</h3>
        <p className="trial-feedback-subtitle">你的意见将帮助我们改进产品。</p>
        <div className="flex gap-2 mt-3">
          <button onClick={handleExport} className="btn btn-secondary btn-sm">导出 JSON</button>
          <button onClick={handleExportText} className="btn btn-secondary btn-sm">导出文本</button>
        </div>
      </div>
    );
  }

  return (
    <div className="trial-feedback-card">
      <h3 className="trial-feedback-title">试练反馈</h3>
      <p className="trial-feedback-subtitle">完成试练后花 1 分钟告诉我们你的感受，帮助我们改进产品。</p>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">场景是否真实？</label>
        <StarRating value={scenarioRealistic} onChange={setScenarioRealistic} disabled={false} />
      </div>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">AI 反馈是否有用？</label>
        <StarRating value={feedbackUseful} onChange={setFeedbackUseful} disabled={false} />
      </div>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">最有价值的功能是什么？</label>
        <textarea
          className="trial-feedback-textarea"
          value={mostValuable}
          onChange={(e) => setMostValuable(e.target.value)}
          placeholder="例如：AI 给出的优化表达让我学到很多"
          rows={2}
        />
      </div>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">哪里让你感到困惑？</label>
        <textarea
          className="trial-feedback-textarea"
          value={confusing}
          onChange={(e) => setConfusing(e.target.value)}
          placeholder="例如：不确定怎么切换场景"
          rows={2}
        />
      </div>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">你会每周使用这个工具吗？</label>
        <div className="trial-feedback-radio-group">
          <label className="trial-feedback-radio">
            <input type="radio" name="weekly" checked={wouldUseWeekly === true} onChange={() => setWouldUseWeekly(true)} />
            <span>会</span>
          </label>
          <label className="trial-feedback-radio">
            <input type="radio" name="weekly" checked={wouldUseWeekly === false} onChange={() => setWouldUseWeekly(false)} />
            <span>不会</span>
          </label>
        </div>
      </div>

      <div className="trial-feedback-field">
        <label className="trial-feedback-label">其他建议（选填）</label>
        <textarea
          className="trial-feedback-textarea"
          value={freeComment}
          onChange={(e) => setFreeComment(e.target.value)}
          placeholder="任何想法都可以写在这里"
          rows={3}
        />
      </div>

      <button onClick={handleSubmit} className="btn btn-primary" disabled={!canSubmit}>提交反馈</button>
    </div>
  );
}
