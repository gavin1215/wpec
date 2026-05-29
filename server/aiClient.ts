/**
 * AI Client — OpenAI-compatible Provider（v1.9.3 通用兼容层）
 *
 * 支持环境变量（优先级 AI_* > MIMO_*）：
 *   AI_API_KEY / MIMO_API_KEY
 *   AI_BASE_URL / MIMO_BASE_URL
 *   AI_MODEL / MIMO_MODEL
 *   AI_AUTH_HEADER / MIMO_AUTH_HEADER
 *   AI_CUSTOM_AUTH_HEADER_NAME
 */

import 'dotenv/config';

// ---- Provider Config (AI_* priority, MIMO_* fallback) ----

function env(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

const API_KEY = env('AI_API_KEY', process.env.MIMO_API_KEY || '');
const MODEL = env('AI_MODEL', process.env.MIMO_MODEL || 'mimo-v2.5-pro');
const BASE_URL = env('AI_BASE_URL', process.env.MIMO_BASE_URL || 'https://api.xiaomimimo.com/v1').replace(/\/+$/, '');
const CHAT_ENDPOINT = `${BASE_URL}/chat/completions`;
const MAX_COMPLETION_TOKENS = Number(process.env.MIMO_MAX_COMPLETION_TOKENS || 4096);
const THINKING_TYPE = (process.env.MIMO_THINKING || 'disabled') as 'disabled' | 'enabled';
const AUTH_HEADER_TYPE = (env('AI_AUTH_HEADER', process.env.MIMO_AUTH_HEADER || 'api-key')) as string;
const CUSTOM_AUTH_HEADER_NAME = process.env.AI_CUSTOM_AUTH_HEADER_NAME || '';

export function isAiConfigured(): boolean {
  return Boolean(API_KEY && API_KEY.length > 10 && API_KEY !== 'your_mimo_api_key_here');
}

export function getAiProviderConfig() {
  return {
    provider: process.env.AI_PROVIDER || 'mimo',
    model: MODEL,
    baseUrl: BASE_URL,
    endpoint: CHAT_ENDPOINT,
    apiKey: API_KEY ? `${API_KEY.slice(0, 6)}...${API_KEY.slice(-3)}` : '(not set)',
    authHeaderType: AUTH_HEADER_TYPE,
    isTokenPlan: API_KEY.startsWith('tp-'),
    isPayPerUse: API_KEY.startsWith('sk-'),
  };
}

export function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (AUTH_HEADER_TYPE === 'bearer') {
    headers['Authorization'] = `Bearer ${API_KEY}`;
  } else if (AUTH_HEADER_TYPE === 'custom') {
    if (!CUSTOM_AUTH_HEADER_NAME) throw new Error('AI_CUSTOM_AUTH_HEADER_NAME is required when AI_AUTH_HEADER=custom');
    headers[CUSTOM_AUTH_HEADER_NAME] = API_KEY;
  } else {
    headers['api-key'] = API_KEY;
  }
  return headers;
}

export function validateMimoConfig(): string[] {
  const warnings: string[] = [];
  const isTokenPlan = API_KEY.startsWith('tp-');
  const isPayPerUse = API_KEY.startsWith('sk-');
  const urlIsTokenPlan = BASE_URL.includes('token-plan');

  if (!isAiConfigured()) return warnings;

  if (isTokenPlan && !urlIsTokenPlan) {
    warnings.push(
      `当前 AI_API_KEY 是 Token Plan 密钥（tp- 开头），但 AI_BASE_URL 不是 token-plan 地址。请使用 https://token-plan-cn.xiaomimimo.com/v1 或小米 MiMo 订阅管理页面展示的专属 Base URL。`
    );
  }

  if (isPayPerUse && urlIsTokenPlan) {
    warnings.push(
      `当前 AI_API_KEY 是按量付费密钥（sk- 开头），但 AI_BASE_URL 包含 token-plan。请使用 https://api.xiaomimimo.com/v1。`
    );
  }

  if (AUTH_HEADER_TYPE === 'custom' && !CUSTOM_AUTH_HEADER_NAME) {
    warnings.push('AI_AUTH_HEADER=custom 但 AI_CUSTOM_AUTH_HEADER_NAME 为空，请求将失败。');
  }

  return warnings;
}

// ---- AI Usage Logging (v0.5.1) ----

export interface AiUsageRecord {
  id: string;
  timestamp: string;
  endpoint: string;
  model: string;
  mode: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  reasoningTokens: number;
  cachedTokens: number;
  fallback: boolean;
  errorMessage: string;
}

const usageRecords: AiUsageRecord[] = [];
const MAX_USAGE_RECORDS = 200;

function recordUsage(
  endpoint: string,
  mode: string,
  usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number; reasoning_tokens?: number; cached_tokens?: number } | null,
  fallback: boolean,
  errorMessage: string
): void {
  const record: AiUsageRecord = {
    id: `usage-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    endpoint,
    model: MODEL,
    mode,
    promptTokens: usage?.prompt_tokens ?? 0,
    completionTokens: usage?.completion_tokens ?? 0,
    totalTokens: usage?.total_tokens ?? 0,
    reasoningTokens: usage?.reasoning_tokens ?? 0,
    cachedTokens: usage?.cached_tokens ?? 0,
    fallback,
    errorMessage,
  };

  usageRecords.push(record);
  if (usageRecords.length > MAX_USAGE_RECORDS) {
    usageRecords.shift();
  }

  // Console log — compact, no secrets
  const parts = [
    `endpoint=${endpoint}`,
    `model=${MODEL}`,
    `promptTokens=${record.promptTokens}`,
    `completionTokens=${record.completionTokens}`,
    `totalTokens=${record.totalTokens}`,
    `fallback=${fallback}`,
  ];
  if (record.reasoningTokens > 0) parts.push(`reasoningTokens=${record.reasoningTokens}`);
  if (record.cachedTokens > 0) parts.push(`cachedTokens=${record.cachedTokens}`);
  if (errorMessage) parts.push(`error=${errorMessage.slice(0, 80)}`);

  console.log(`[AI Usage] ${parts.join(' ')}`);
}

export function getUsageRecords(): AiUsageRecord[] {
  return [...usageRecords];
}

export function getUsageSummary() {
  const apiCalls = usageRecords.filter((r) => !r.fallback);
  const fallbackCalls = usageRecords.filter((r) => r.fallback);
  return {
    totalCalls: usageRecords.length,
    apiCalls: apiCalls.length,
    fallbackCalls: fallbackCalls.length,
    totalPromptTokens: usageRecords.reduce((s, r) => s + r.promptTokens, 0),
    totalCompletionTokens: usageRecords.reduce((s, r) => s + r.completionTokens, 0),
    totalTokens: usageRecords.reduce((s, r) => s + r.totalTokens, 0),
  };
}

export function clearUsageRecords(): void {
  usageRecords.length = 0;
}

// ---- Core ----

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface MiMoResponse {
  choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    reasoning_tokens?: number;
    cached_tokens?: number;
  };
}

async function callMimoChat(messages: ChatMessage[], endpoint: string, mode: string): Promise<string> {
  if (!isAiConfigured()) {
    const msg = 'MIMO_API_KEY not configured';
    recordUsage(endpoint, mode, null, true, msg);
    throw new Error(msg);
  }

  try {
    const response = await fetch(CHAT_ENDPOINT, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        model: MODEL,
        messages,
        max_completion_tokens: MAX_COMPLETION_TOKENS,
        temperature: 0.7,
        top_p: 0.95,
        stream: false,
        thinking: { type: THINKING_TYPE },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      const msg = `MiMo API error ${response.status}: ${errorText.slice(0, 300)}`;
      recordUsage(endpoint, mode, null, true, msg);
      throw new Error(`MiMo API error ${response.status}: ${errorText.slice(0, 500)}`);
    }

    const data = await response.json() as MiMoResponse;

    // Record usage from response
    recordUsage(endpoint, mode, data.usage ?? null, false, '');

    const message = data?.choices?.[0]?.message;
    const content = message?.content || message?.reasoning_content;
    if (!content) {
      const msg = 'MiMo response has no content';
      recordUsage(endpoint, mode, data.usage ?? null, true, msg);
      throw new Error(`MiMo response has no content. Raw: ${JSON.stringify(data).slice(0, 300)}`);
    }

    return content;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('MiMo API error')) {
      throw error; // already recorded
    }
    if (error instanceof Error && error.message === 'MIMO_API_KEY not configured') {
      throw error; // already recorded
    }
    // Network or unexpected errors
    const msg = error instanceof Error ? error.message : 'Unknown error';
    recordUsage(endpoint, mode, null, true, msg);
    throw error;
  }
}

function parseJsonSafe(raw: string): Record<string, unknown> {
  try { return JSON.parse(raw); } catch { /* continue */ }

  const codeMatch = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeMatch) {
    try { return JSON.parse(codeMatch[1]); } catch { /* continue */ }
  }

  const braceMatch = raw.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    try { return JSON.parse(braceMatch[0]); } catch { /* continue */ }
  }

  console.warn('[aiClient] Failed to parse JSON, returning raw text wrapper');
  return { _raw: raw };
}

// ===== Industry terminology =====

const INDUSTRY_CONTEXT = `Industry: wearable consumer electronics (smartwatches, smart bands, fitness trackers).
Key terms: EVT/DVT/PVT, root cause, firmware, hardware, reliability test, yield rate, pilot run,
corrective action, ODM/OEM, BOM cost, lead time, mass production, quality gate, IP68, 5ATM,
certification, benchmark, verification, timeline, milestone, sampling, defect rate.`;

// ===== Three AI capabilities =====

export async function generateCustomerQuestion(prompt: string): Promise<{ question: string }> {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: `You are a customer in the wearable consumer electronics industry, talking to a PM at your ODM factory partner.
${INDUSTRY_CONTEXT}

Rules:
- Ask ONE natural English question at a time — no hints, no Chinese, no explanations.
- Match your tone and question style to the customer role described in the prompt.
- If the PM's previous answer was too short (< 20 words), ask for more detail.
- If the PM's answer was complete, drill deeper into the topic.
- Reference the role's focus areas and industry terminology naturally.

Output ONLY valid JSON: {"question":"..."}. No markdown.`,
    },
    { role: 'user', content: prompt },
  ];

  const raw = await callMimoChat(messages, 'customer-question', 'default');
  const parsed = parseJsonSafe(raw);
  return {
    question: (parsed.question as string) || 'Can you give me an update on the project?',
  };
}

// ---- Feedback (mode-aware) ----

type FeedbackMode = 'concise' | 'detailed';

const CONCISE_FEEDBACK_SYSTEM = `You are an English coach for PMs in wearable consumer electronics.
${INDUSTRY_CONTEXT}

Evaluate: grammar, naturalness, PM professionalism, customer tone, key vocabulary.

Return ONLY this JSON (no markdown, no code block, no extra text):
{"overallComment":"≤80 Chinese chars","improvedAnswer":"natural professional English rewrite","keyImprovements":["Chinese tip 1","Chinese tip 2"],"usefulPhrase":"reusable English sentence","followUpSuggestion":"≤80 Chinese chars","customerRisk":"≤60 Chinese chars: what misunderstanding or concern the customer may have","speakableVersion":"a more natural spoken English version the PM can say directly","nextReplyStrategy":"≤60 Chinese chars: how to answer the next customer follow-up"}`;

const DETAILED_FEEDBACK_SYSTEM = `You are an English coach for PMs in wearable consumer electronics.
${INDUSTRY_CONTEXT}

Evaluate on these dimensions:
1. Grammar — correct tenses, articles, prepositions
2. Naturalness — sounds like real spoken English, not translated Chinese
3. PM Communication — solution-oriented, proactive, clear structure
4. Customer Tone — polite, professional, not evasive or stiff
5. Key Vocabulary — uses industry terms (EVT, pilot run, BOM, yield rate, etc.)

Return ONLY this JSON (no markdown, no code block, no extra text):
{"overallComment":"≤80 Chinese chars overall assessment","improvedAnswer":"natural professional rewrite","keyImprovements":["Chinese tip 1","Chinese tip 2","Chinese tip 3","Chinese tip 4"],"usefulPhrase":"reusable English sentence","followUpSuggestion":"≤80 Chinese chars","customerRisk":"≤60 Chinese chars: what misunderstanding or concern the customer may have","speakableVersion":"a more natural spoken English version the PM can say directly","nextReplyStrategy":"≤60 Chinese chars: how to answer the next customer follow-up","grammarNotes":["specific grammar fix"],"naturalExpressionNotes":["how to sound more natural"],"pmCommunicationNotes":["how to improve PM communication"],"customerToneNotes":["tone adjustment suggestion"],"keyVocabulary":["useful industry term 1","useful industry term 2"]}`;

export async function generateFeedback(
  prompt: string,
  mode: FeedbackMode = 'detailed'
): Promise<{
  mode: FeedbackMode;
  overallComment: string;
  improvedAnswer: string;
  keyImprovements: string[];
  usefulPhrase: string;
  customerRisk?: string;
    speakableVersion?: string;
    nextReplyStrategy?: string;
    followUpSuggestion: string;
  grammarNotes?: string[];
  naturalExpressionNotes?: string[];
  pmCommunicationNotes?: string[];
  customerToneNotes?: string[];
  keyVocabulary?: string[];
}> {
  const systemPrompt = mode === 'concise' ? CONCISE_FEEDBACK_SYSTEM : DETAILED_FEEDBACK_SYSTEM;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ];

  const raw = await callMimoChat(messages, 'feedback', mode);
  const parsed = parseJsonSafe(raw);
  const fallbackImproved = 'Consider using more natural, professional expressions with specific project details.';

  const result = {
    mode,
    overallComment: (parsed.overallComment as string) || '你的回答传达了基本信息，以下是改进建议。',
    improvedAnswer: (parsed.improvedAnswer as string) || fallbackImproved,
    keyImprovements: Array.isArray(parsed.keyImprovements)
      ? parsed.keyImprovements.map(String)
      : ['使用缩写和口语化表达让英语更自然', '补充具体项目细节和数据', '保持主动沟通的语气'],
    usefulPhrase: (parsed.usefulPhrase as string) || 'Let me provide you with an update on the current status.',
    followUpSuggestion: (parsed.followUpSuggestion as string) || '建议继续练习此场景，重点关注自然度和专业术语使用。',
      customerRisk: (parsed.customerRisk as string) || '',
      speakableVersion: (parsed.speakableVersion as string) || '',
      nextReplyStrategy: (parsed.nextReplyStrategy as string) || '',
  };

  if (mode === 'detailed') {
    return {
      ...result,
      grammarNotes: Array.isArray(parsed.grammarNotes) ? parsed.grammarNotes.map(String) : ['检查时态、冠词和介词使用'],
      naturalExpressionNotes: Array.isArray(parsed.naturalExpressionNotes) ? parsed.naturalExpressionNotes.map(String) : ['多用缩写和口语化表达'],
      pmCommunicationNotes: Array.isArray(parsed.pmCommunicationNotes) ? parsed.pmCommunicationNotes.map(String) : ['补充具体数据和下一步计划'],
      customerToneNotes: Array.isArray(parsed.customerToneNotes) ? parsed.customerToneNotes.map(String) : ['保持礼貌同时展现专业度'],
      keyVocabulary: Array.isArray(parsed.keyVocabulary) ? parsed.keyVocabulary.map(String) : ['timeline', 'milestone', 'testing phase'],
    };
  }

  return result;
}

// ---- Summary (enhanced) ----

export async function generateSummary(prompt: string): Promise<{
  strengths: string[];
  weaknesses: string[];
  recommendedPractice: string[];
  scenarioScore?: number;
  communicationScore?: number;
  vocabularyScore?: number;
  nextScenarioSuggestion?: string;
  savedPhraseSuggestion?: string;
}> {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: `You are reviewing a PM's English communication training session in the wearable consumer electronics industry.
${INDUSTRY_CONTEXT}

Scoring criteria (0-100):
- scenarioScore: how well the PM handled this specific scenario (domain knowledge, process understanding)
- communicationScore: clarity, tone, professionalism, structure
- vocabularyScore: use of industry terminology, variety, accuracy

Return ONLY this JSON (no markdown, no extra text):
{"strengths":["Chinese strength 1","Chinese strength 2"],"weaknesses":["Chinese weakness 1","Chinese weakness 2"],"recommendedPractice":["Chinese suggestion 1","Chinese suggestion 2"],"scenarioScore":75,"communicationScore":70,"vocabularyScore":65,"nextScenarioSuggestion":"Chinese: suggest next training scenario","savedPhraseSuggestion":"Chinese: suggest phrases worth saving"}`,
    },
    { role: 'user', content: prompt },
  ];

  const raw = await callMimoChat(messages, 'summary', 'default');
  const parsed = parseJsonSafe(raw);

  return {
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map(String)
      : ['积极回应了客户提问', '表达了基本信息'],
    weaknesses: Array.isArray(parsed.weaknesses)
      ? parsed.weaknesses.map(String)
      : ['表达可以更自然口语化', '缺少具体专业细节'],
    recommendedPractice: Array.isArray(parsed.recommendedPractice)
      ? parsed.recommendedPractice.map(String)
      : ['建议继续练习此场景，关注自然度和关键术语的使用。'],
    scenarioScore: clampScore(parsed.scenarioScore),
    communicationScore: clampScore(parsed.communicationScore),
    vocabularyScore: clampScore(parsed.vocabularyScore),
    nextScenarioSuggestion: (parsed.nextScenarioSuggestion as string) || '',
    savedPhraseSuggestion: (parsed.savedPhraseSuggestion as string) || '',
  };
}

// v1.3: AI coach insight
export async function generateCoachInsight(prompt: string): Promise<{
  coachSummary: string;
  priorityFocus: string;
  suggestedMindset: string;
  nextPracticeAdvice: string;
  encouragement: string;
  risksToAvoid: string;
}> {
  if (!isAiConfigured()) {
    throw new Error('MIMO_API_KEY not configured');
  }

  const messages: Array<{ role: string; content: string }> = [
    {
      role: 'system',
      content: `You are an experienced PM communication coach for wearable consumer electronics PMs who practice English. ${INDUSTRY_CONTEXT}`,
    },
    { role: 'user', content: prompt },
  ];

  const raw = await callMimoChat(messages, 'coach', 'default');
  const parsed = parseJsonSafe(raw);

  return {
    coachSummary: (parsed.coachSummary as string) || '继续坚持训练，你的 PM 沟通能力正在逐步提升。',
    priorityFocus: (parsed.priorityFocus as string) || '建议多练习客户追问应对和风险同步表达。',
    suggestedMindset: (parsed.suggestedMindset as string) || '把每次训练当作真实的客户会议，建立表达信心。',
    nextPracticeAdvice: (parsed.nextPracticeAdvice as string) || '接下来多关注口语自然度和专业术语的平衡。',
    encouragement: (parsed.encouragement as string) || '每一次练习都在积累，坚持下去就能看到进步。',
    risksToAvoid: (parsed.risksToAvoid as string) || '避免在客户沟通中过于生硬或直接给结论，先铺垫再给出方案。',
  };
}

function clampScore(value: unknown): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

