import { useState, useEffect, useRef } from 'react';
import { Scenario, CustomerRole, AnswerRecord, InputMethod, TrainingContext } from '../types';
import { FeedbackMode } from '../services/ai/types';
import { aiService } from '../services/ai/aiService';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import scenarios from '../data/scenarios.json';
import roles from '../data/customer-roles.json';

interface Props {
  scenarioId: string;
  roleId: string;
  answers: AnswerRecord[];
  totalRounds: number;
  onSubmit: (answer: AnswerRecord) => void;
  onBack: () => void;
  trainingContext?: TrainingContext;
}

const allScenarios = scenarios as Scenario[];
const allRoles = roles as CustomerRole[];

export default function ConversationPractice({ scenarioId, roleId, answers, totalRounds, onSubmit, onBack, trainingContext }: Props) {
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('detailed');
  const scenario = allScenarios.find((s) => s.id === scenarioId);
  const role = allRoles.find((r) => r.id === roleId);

  // v0.6: voice input
  const voice = useSpeechRecognition({ lang: 'en-US' });

  // v0.6.1: inputMethod tracking
  // voiceUsedRef: 本轮是否使用过语音输入
  // hadPriorContentRef: 语音写入前 textarea 是否已有内容
  // manualEditRef: 语音写入后用户是否手动编辑过 textarea
  const voiceUsedRef = useRef(false);
  const hadPriorContentRef = useRef(false);
  const manualEditRef = useRef(false);

  // Reset tracking on new round
  useEffect(() => {
    voiceUsedRef.current = false;
    hadPriorContentRef.current = false;
    manualEditRef.current = false;
  }, [answers.length]);

  // 语音识别结束后，追加到输入框（不通过 onChange，避免误判为 manual edit）
  useEffect(() => {
    if (voice.transcript && !voice.isListening && !voice.isProcessing) {
      voiceUsedRef.current = true;
      setUserInput((prev) => {
        const trimmed = prev.trim();
        if (trimmed) {
          // 语音写入前已有文字 → 标记为 mixed（先打字后语音）
          hadPriorContentRef.current = true;
          return trimmed + ' ' + voice.transcript;
        }
        return voice.transcript;
      });
    }
  }, [voice.transcript, voice.isListening, voice.isProcessing]);

  // 区分用户手动编辑和程序写入：
  // onChange 只由用户键盘输入触发，语音写入走 setUserInput（不触发 onChange）
  const handleInputChange = (val: string) => {
    if (voiceUsedRef.current) {
      manualEditRef.current = true;
    }
    setUserInput(val);
  };

  if (!scenario || !role) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <p className="text-slate-500">数据未找到。</p>
        <button onClick={onBack} className="mt-4 text-blue-600 hover:underline">返回</button>
      </div>
    );
  }

  const currentIndex = answers.length;
  const nextQuestions = scenario.sampleQuestions.slice(currentIndex);
  const question = nextQuestions[0] || role.sampleQuestions[currentIndex % role.sampleQuestions.length] || 'Can you give me an update?';
  const isLastQuestion = currentIndex >= totalRounds - 1;

  const handleSubmit = async () => {
    if (!userInput.trim()) return;
    setError(null);

    // v0.6.1: determine input method
    // typed: 完全没有使用语音
    // voice: 纯语音，无任何手动输入
    // mixed: 语音 + 手动输入（先打字后语音、语音后编辑、或两者都有）
    const inputMethod: InputMethod = voiceUsedRef.current
      ? (manualEditRef.current || hadPriorContentRef.current ? 'mixed' : 'voice')
      : 'typed';

    try {
      setLoading(true);
      const feedback = await aiService.generateFeedback({
        scenario,
        customerRole: role,
        customerQuestion: question,
        userAnswer: userInput.trim(),
        previousTurns: answers.map((a) => ({
          question: a.question,
          userAnswer: a.userAnswer,
          improvedAnswer: a.improvedAnswer,
          note: a.note,
          usefulPhrase: a.usefulPhrase,
        })),
        mode: feedbackMode,
        inputMethod,
      });

      const answer: AnswerRecord = {
        question,
        userAnswer: userInput.trim(),
        improvedAnswer: feedback.improvedAnswer,
        note: feedback.keyImprovements.join('; '),
        usefulPhrase: feedback.usefulPhrase,
        inputMethod,
        spokenReview: feedback.spokenReview,
      };
      onSubmit(answer);
      setUserInput('');
    } catch (err) {
      console.error('[ConversationPractice] 提交失败:', err);
      setError('提交失败，请重试。如果持续出现此问题，请检查 AI 服务配置。');

      const recAnswer = scenario.recommendedAnswers[currentIndex] || scenario.recommendedAnswers[0];
      const answer: AnswerRecord = {
        question,
        userAnswer: userInput.trim(),
        improvedAnswer: recAnswer?.answer || 'Your answer is acceptable. Consider using more natural expressions.',
        note: recAnswer?.note || 'Try to use more specific terms and natural spoken English.',
        usefulPhrase: recAnswer?.answer?.split('.')[0] + '.' || 'Let me provide you with more details.',
        inputMethod,
      };
      onSubmit(answer);
      setUserInput('');
    } finally {
      setLoading(false);
    }
  };

  const modeLabel = feedbackMode === 'concise' ? '简评' : '详细';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="back-link">
            &larr; 退出
          </button>
          <span className="text-sm text-slate-400">
            第 {currentIndex + 1} / {totalRounds} 轮
          </span>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="badge badge-blue">{scenario.titleZh}</span>
          <span className="badge badge-purple">{role.name}</span>
          {aiService.mode === 'api' && <span className="badge badge-yellow">API</span>}
        </div>
      </div>

      {/* Feedback Mode Toggle */}
      <div className="flex items-center gap-2 mb-4 p-2 bg-slate-50 rounded-lg text-xs">
        <span className="text-slate-500">反馈模式：</span>
        <button
          onClick={() => setFeedbackMode('concise')}
          className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
            feedbackMode === 'concise'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-500 border border-slate-200 hover:border-blue-300'
          }`}
        >
          简评
        </button>
        <button
          onClick={() => setFeedbackMode('detailed')}
          className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
            feedbackMode === 'detailed'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-500 border border-slate-200 hover:border-blue-300'
          }`}
        >
          详细
        </button>
      </div>

      {trainingContext && (
        <div className={`rounded-lg border p-2 mb-4 text-xs ${trainingContext.coachInsight ? 'bg-blue-50 border-blue-100 text-blue-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
          {trainingContext.coachInsight ? (
            <>教练重点：{trainingContext.coachInsight.priorityFocus} | {trainingContext.coachInsight.nextPracticeAdvice}</>
          ) : (
            <>练习重点：{trainingContext.practiceFocus.slice(0, 3).join(' / ')}</>
          )}
        </div>
      )}

      <div className="space-y-4 mb-6">
        {answers.map((a, i) => (
          <div key={i}>
            <div className="chat-row">
              <div className="chat-avatar customer">C</div>
              <div className="chat-bubble customer">{a.question}</div>
            </div>
            <div className="chat-row user">
              <div className="chat-bubble user">{a.userAnswer}</div>
              <div className="chat-avatar user">U</div>
            </div>
          </div>
        ))}

        <div className="chat-row">
          <div className="chat-avatar customer">C</div>
          <div className="chat-bubble customer">{question}</div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* v0.6.1: voice error with dismiss */}
      {voice.error && (
        <div className="voice-error-banner">
          <span>{voice.error}</span>
          <button onClick={voice.dismissError} className="voice-error-dismiss">&times;</button>
        </div>
      )}

      <div className="chat-input-area">
        <div className="text-xs text-slate-400 mb-2">
          用英文输入你的回答（{modeLabel}反馈）：
          {voice.interimTranscript && (
            <span className="text-blue-500 ml-2 italic">识别中: {voice.interimTranscript}</span>
          )}
        </div>
        <textarea
          value={userInput}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          className="w-full border border-slate-200 rounded-lg p-3 text-slate-700 resize-none focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
          rows={3}
          placeholder="在这里输入你的英文回答..."
          disabled={loading}
        />
        <div className="chat-input-footer">
          <div className="flex items-center gap-2">
            <span className="chat-hint">按 Enter 发送，Shift+Enter 换行</span>

            {/* v0.6.1: voice button with processing/completed states */}
            <button
              type="button"
              onClick={voice.isListening ? voice.stopListening : voice.startListening}
              disabled={!voice.isSupported || loading || voice.isProcessing}
              className={`voice-btn ${voice.isListening ? 'voice-btn-listening' : ''} ${voice.isProcessing ? 'voice-btn-processing' : ''} ${!voice.isSupported ? 'voice-btn-unsupported' : ''}`}
              title={
                !voice.isSupported
                  ? '浏览器不支持语音识别（请使用 Chrome 或 Edge）'
                  : voice.isProcessing
                    ? '识别处理中...'
                    : voice.isListening
                      ? '停止录音'
                      : '点击开始英文语音输入'
              }
            >
              {voice.isProcessing ? (
                <span className="voice-spinner" />
              ) : voice.isListening ? (
                <span className="voice-pulse" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              )}
            </button>

            {/* v0.6.1: completed indicator */}
            {voice.hasCompleted && (
              <span className="voice-done">识别完成</span>
            )}
          </div>
          <button
            onClick={handleSubmit}
            disabled={!userInput.trim() || loading}
            className={`btn ${userInput.trim() && !loading ? 'btn-primary' : 'btn-secondary'} ${loading ? 'opacity-50' : ''}`}
          >
            {loading ? '生成反馈中...' : isLastQuestion ? '提交回答并查看总结' : '提交回答'}
          </button>
        </div>
      </div>

      {/* v0.6.1: browser compatibility hint */}
      {!voice.isSupported && (
        <p className="voice-browser-hint">
          Voice input works best in Chrome or Edge.
        </p>
      )}
    </div>
  );
}
