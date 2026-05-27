import { useState, useRef, useCallback, useEffect } from 'react';

// ---- 最小 SpeechRecognition 类型声明（不引入外部依赖） ----

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

function createRecognition(): SpeechRecognition | null {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.continuous = false;
  rec.interimResults = true;
  return rec;
}

// ---- Hook ----

interface UseSpeechRecognitionOptions {
  lang?: string;
}

interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  isProcessing: boolean;
  hasCompleted: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  dismissError: () => void;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isSupported = useRef<boolean>(false);
  const resultHandledRef = useRef(false); // v0.6.1: 追踪 onresult 是否已处理 final transcript

  // 初始化：检测支持
  useEffect(() => {
    const rec = createRecognition();
    if (rec) {
      isSupported.current = true;
      rec.lang = options.lang || 'en-US';
      recognitionRef.current = rec;
    }
    return () => {
      rec?.abort();
    };
  }, [options.lang]);

  // error 自动消失：8 秒后清除
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 8000);
    return () => clearTimeout(timer);
  }, [error]);

  // hasCompleted 自动重置：2 秒后清除
  useEffect(() => {
    if (!hasCompleted) return;
    const timer = setTimeout(() => setHasCompleted(false), 2500);
    return () => clearTimeout(timer);
  }, [hasCompleted]);

  const startListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) {
      setError('浏览器不支持语音识别，请使用 Chrome 或 Edge。');
      return;
    }

    setError(null);
    setTranscript('');
    setInterimTranscript('');
    setIsProcessing(false);
    setHasCompleted(false);
    resultHandledRef.current = false;

    rec.onresult = (ev: SpeechRecognitionEvent) => {
      let final = '';
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) {
          final += r[0]?.transcript || '';
        } else {
          interim += r[0]?.transcript || '';
        }
      }
      if (final) {
        resultHandledRef.current = true;
        setTranscript(final);
        setIsProcessing(false);
        setHasCompleted(true);
      }
      if (interim) setInterimTranscript(interim);
    };

    rec.onerror = (ev: SpeechRecognitionErrorEvent) => {
      const messages: Record<string, string> = {
        'not-allowed': '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问。',
        'no-speech': '未检测到语音，请重试。',
        'audio-capture': '未找到麦克风设备。',
        'network': '语音识别需要网络连接，请检查网络。',
        'aborted': '',
      };
      const msg = messages[ev.error] || `语音识别错误: ${ev.error}`;
      if (msg) setError(msg);
      setIsListening(false);
      setIsProcessing(false);
    };

    rec.onend = () => {
      setIsListening(false);
      // onresult 和 onend 的先后顺序因浏览器而异。
      // resultHandledRef 追踪 onresult 是否已收到 final transcript：
      // - 如果 onresult 先触发（Chrome）：不设 processing，无 flicker
      // - 如果 onend 先触发（部分浏览器）：设 processing + 800ms 看门狗
      if (!resultHandledRef.current) {
        setIsProcessing(true);
        const fallbackTimer = setTimeout(() => setIsProcessing(false), 800);
        // 如果 onresult 在 onend 之后触发，取消看门狗
        const origOnresult = rec.onresult;
        rec.onresult = (ev: SpeechRecognitionEvent) => {
          clearTimeout(fallbackTimer);
          origOnresult?.call(rec, ev);
        };
      }
    };

    try {
      rec.start();
      setIsListening(true);
    } catch {
      setError('无法启动语音识别，请刷新页面后重试。');
    }
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setIsProcessing(true);
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
  }, []);

  return {
    isSupported: isSupported.current,
    isListening,
    isProcessing,
    hasCompleted,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    dismissError,
  };
}
