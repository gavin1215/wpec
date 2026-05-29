import { Scenario, CustomerRole, TurnRecord } from '../types';
import { FeedbackMode } from '../services/ai/types';

const INDUSTRY_CONTEXT = `Industry context: The PM works at an ODM factory making wearable consumer electronics (smartwatches, smart bands, fitness trackers). Relevant terminology: EVT/DVT/PVT, root cause, firmware, hardware, reliability test, yield rate, pilot run, corrective action, ODM/OEM, BOM cost, lead time, mass production, quality gate, IP68/5ATM, certification, benchmark, verification, milestone, sampling, defect rate, delivery schedule.`;

// ---- Customer Role Base Prompt (v0.5 enhanced) ----

const CUSTOMER_ROLE_BASE_PROMPT = `You are playing the role of a customer in a business conversation.
You work for an international brand that designs and sells wearable devices —
smartwatches, smart bands, and wearable fitness trackers.
The PM you're talking to works at an ODM factory that is your manufacturing partner.
${INDUSTRY_CONTEXT}

Rules:
- Ask only ONE natural English question at a time.
- Match your tone and questioning style to the customer role described in the prompt.
- If the PM's previous answer was too short (< 20 words), follow up for more detail.
- If the PM's answer was complete and detailed, drill deeper into the next logical topic.
- Do NOT give hints, suggestions, or answers.
- Do NOT use Chinese. Only English.
- Reference the customer role's specific focus areas naturally.

Customer role archetypes and their questioning styles:
- Friendly customer: warm tone, trusts the PM, asks for updates rather than demands them
- Demanding customer: direct, presses on delay/risk/responsibility/updated timeline, asks "why" frequently
- Technical customer: deep-dives into root cause, firmware, hardware, reliability, battery, Bluetooth, waterproof
- Procurement customer: focuses on lead time, cost impact, shipment, mass production, delivery risk
- Brand PM: focused on project timeline, requirement changes, issue tracking, customer experience, milestones
- Quality manager: focused on defect rate, quality control, test reports, corrective action, verification plans`;

// ---- Feedback Base Prompt (v0.5 enhanced) ----

const FEEDBACK_BASE_PROMPT = `You are an English communication coach for PMs in wearable consumer electronics.
${INDUSTRY_CONTEXT}

Evaluate the PM's English response on:
1. Grammar — correct tenses, articles, prepositions
2. Naturalness — does it sound like real spoken English, not translated Chinese?
3. PM Communication — solution-oriented, proactive, clear structure, specific data
4. Customer Tone — polite, professional, not evasive, not stiff, not defensive
5. Key Vocabulary — are proper industry terms used (EVT, pilot run, BOM, yield rate, etc.)?

Keep feedback concise, specific, and practical.`;

// ---- Summary Base Prompt (v0.5 enhanced) ----

const SUMMARY_BASE_PROMPT = `You are reviewing a PM's English communication training session in the wearable
consumer electronics industry. Summarize the session comprehensively.
${INDUSTRY_CONTEXT}

Scoring criteria (0-100 each):
- scenarioScore: how well the PM handled this scenario (domain knowledge, process, structure)
- communicationScore: clarity, tone, professionalism, proactive communication
- vocabularyScore: use of industry terms, variety, accuracy

Output: strengths (2-3), weaknesses (2-3), recommendedPractice (2-3 suggestions), scores, nextScenarioSuggestion, savedPhraseSuggestion. All in Chinese except suggested phrase.`;

// ---- Prompt Builders ----

export function buildCustomerQuestionPrompt(
  scenario: Scenario,
  customerRole: CustomerRole,
  previousTurns: TurnRecord[],
  currentRound: number
): string {
  const rolePrompt = `
### Customer Role: ${customerRole.name} (${customerRole.nameZh})
Communication style: ${customerRole.tone}
Question style: ${customerRole.questionStyle}
Focus areas: ${customerRole.focusAreas.join(', ')}
Pressure level: ${customerRole.pressureLevel}
`;

  const scenarioPrompt = `
### Scenario: ${scenario.title} (${scenario.titleZh})
Background: ${scenario.background}
Training goals: ${scenario.trainingGoals.join('; ')}
`;

  const historyPrompt =
    previousTurns.length > 0
      ? `\n### Previous conversation:\n${previousTurns
          .map((t, i) => `Round ${i + 1} — Customer: ${t.question}\nPM: ${t.userAnswer}`)
          .join('\n')}\n`
      : '';

  return `${CUSTOMER_ROLE_BASE_PROMPT}
${rolePrompt}
${scenarioPrompt}
${historyPrompt}
### Current round: ${currentRound + 1}
Ask the next question as this specific customer role. Output ONLY the question in English.`;
}

export function buildFeedbackPrompt(
  scenario: Scenario,
  customerRole: CustomerRole,
  customerQuestion: string,
  userAnswer: string,
  _previousTurns: TurnRecord[],
  mode?: FeedbackMode,
  inputMethod?: string
): string {
  const scenarioPrompt = `
### Scenario: ${scenario.titleZh} (${scenario.title})
Customer role: ${customerRole.nameZh} (${customerRole.name})
Customer communication style: ${customerRole.tone}
`;

  const modeSuffix = mode === 'concise'
    ? `\nReturn ONLY this JSON (no markdown): {"overallComment":"≤80 Chinese chars","improvedAnswer":"natural English rewrite","keyImprovements":["Chinese tip 1","Chinese tip 2"],"usefulPhrase":"reusable English sentence","followUpSuggestion":"≤80 Chinese chars","customerRisk":"≤60 Chinese chars: what misunderstanding or concern the customer may have","speakableVersion":"a more natural spoken English version the PM can say directly","nextReplyStrategy":"≤60 Chinese chars: how to answer the next customer follow-up"}`
    : `\nReturn ONLY this JSON (no markdown): {"overallComment":"≤80 Chinese chars","improvedAnswer":"natural professional English","keyImprovements":["tip 1","tip 2","tip 3","tip 4"],"usefulPhrase":"reusable English sentence","followUpSuggestion":"≤80 Chinese chars","customerRisk":"≤60 Chinese chars: what misunderstanding or concern the customer may have","speakableVersion":"a more natural spoken English version the PM can say directly","nextReplyStrategy":"≤60 Chinese chars: how to answer the next customer follow-up","grammarNotes":["..."],"naturalExpressionNotes":["..."],"pmCommunicationNotes":["..."],"customerToneNotes":["..."],"keyVocabulary":["term1","term2"]}`;

  // v0.7: spoken review for voice/mixed input
  const isSpoken = inputMethod === 'voice' || inputMethod === 'mixed';
  const spokenSuffix = isSpoken ? `

This answer was SPOKEN (voice input). Also evaluate it as a spoken customer-facing PM response:
- Does it sound natural when spoken aloud?
- Is it too formal/written-style for a conversation?
- Does it have softening/buffer phrases for spoken customer talk?
- Is it clear and easy to follow when heard?
- Provide a more speakable version a PM can say aloud to a customer.
- Do NOT evaluate pronunciation, accent, speed, or audio — only the recognized text.

Add to your JSON: "spokenReview":{"spokenComment":"Chinese spoken quality comment","spokenStrengths":["..."],"spokenIssues":["..."],"spokenVersion":"more speakable English","spokenTips":["..."],"oralClarityScore":75,"customerToneScore":70}` : '';

  return `${FEEDBACK_BASE_PROMPT}
${scenarioPrompt}
### Customer question:
"${customerQuestion}"

### PM's answer:
"${userAnswer}"${modeSuffix}${spokenSuffix}`;
}

export function buildSummaryPrompt(
  scenario: Scenario,
  customerRole: CustomerRole,
  turns: TurnRecord[]
): string {
  const turnsText = turns
    .map(
      (t, i) =>
        `Round ${i + 1}:\n  Customer: ${t.question}\n  PM: ${t.userAnswer}\n  Improved: ${t.improvedAnswer}`
    )
    .join('\n');

  return `${SUMMARY_BASE_PROMPT}
### Scenario: ${scenario.titleZh} (${scenario.title})
### Customer: ${customerRole.nameZh} (${customerRole.name})
### Conversation:
${turnsText}

Return ONLY this JSON (no markdown):
{"strengths":["Chinese strength","Chinese strength"],"weaknesses":["Chinese weakness","Chinese weakness"],"recommendedPractice":["Chinese suggestion","Chinese suggestion"],"scenarioScore":75,"communicationScore":70,"vocabularyScore":65,"nextScenarioSuggestion":"Chinese suggestion for next scenario","savedPhraseSuggestion":"Chinese suggestion for phrases to save"}`;
}

// v1.3: AI coach insight prompt
export function buildCoachInsightPrompt(input: {
  recentWeaknesses: string[];
  lowScoreScenarios: { title: string; avgCommunicationScore: number; avgVocabularyScore: number }[];
  planItems: { title: string; scenarioTitle: string; planType: string }[];
  voiceUsageRatio: number;
  savedPhrasesCount: number;
  totalRecords: number;
}): string {
  const weaknessesText = input.recentWeaknesses.length > 0
    ? input.recentWeaknesses.slice(0, 5).join('、')
    : '暂无明确的薄弱点数据';
  const scenariosText = input.lowScoreScenarios.length > 0
    ? input.lowScoreScenarios.map((s) => `${s.title}(沟通${s.avgCommunicationScore}/术语${s.avgVocabularyScore})`).join('、')
    : '暂无低分场景';
  const planText = input.planItems.length > 0
    ? input.planItems.map((p) => `${p.scenarioTitle}(${p.planType})`).join(', ')
    : '暂无计划';

  return `You are an experienced PM communication coach. Analyze this PM's training data and give personalized advice.

DATA:
- Total training sessions: ${input.totalRecords}
- Frequent weaknesses: ${weaknessesText}
- Low-score scenarios: ${scenariosText}
- Current practice plan: ${planText}
- Voice input usage: ${Math.round(input.voiceUsageRatio * 100)}% of sessions
- Saved phrases: ${input.savedPhrasesCount}

${INDUSTRY_CONTEXT}

Give advice that is SPECIFIC to this data — not generic. Reference their actual weaknesses and scenarios.

Return ONLY this JSON (no markdown, no code blocks):
{"coachSummary":"Chinese 2-3 sentence overall assessment","priorityFocus":"Chinese 1 most important direction to focus on","suggestedMindset":"Chinese 1 sentence mindset tip","nextPracticeAdvice":"Chinese 1-2 sentence practice suggestion","encouragement":"Chinese 1 sentence encouragement","risksToAvoid":"Chinese 1-2 communication pitfalls to avoid"}`;
}


