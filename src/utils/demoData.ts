import { TrainingRecord, Phrase } from '../types';
import { getTrainingRecords, saveTrainingRecord } from './storage';

const DEMO_RECORDS: TrainingRecord[] = [
  {
    id: 'demo-session-1',
    scenarioId: 'scenario-progress-report',
    scenarioTitle: '项目进度汇报',
    roleId: 'demanding-customer',
    roleName: 'Demanding Buyer',
    date: '2026-06-08',
    isDemo: true,
    turns: [
      { question: 'What is the current project status?', userAnswer: 'We are in DVT phase now. Most things going well.', improvedAnswer: "We're currently in the DVT phase. The tooling is complete and we've started building the first batch of samples. Overall, we're on track.", note: '补充具体阶段和进度百分比', usefulPhrase: "We're currently in the DVT phase.", inputMethod: 'typed' },
      { question: 'Are we still on track for the original timeline?', userAnswer: 'Maybe small delay but we will try.', improvedAnswer: "We're mostly on track. There's a minor delay with the battery supplier, but we've already activated our backup. I expect the overall timeline to hold.", note: '不要用maybe和try，给出具体信息和方案', usefulPhrase: "We're mostly on track. There's a minor delay, but we've already...", inputMethod: 'typed' },
      { question: 'When can we expect the DVT samples?', userAnswer: 'Next week we will send.', improvedAnswer: "The DVT samples are scheduled to ship on the 15th — 20 units total. I'll send you the tracking number the same day.", note: '给出具体日期和数量', usefulPhrase: 'Scheduled to ship on the 15th.', inputMethod: 'voice' },
    ],
    summary: {
      strengths: ['直接回应了客户问题', '传达了进度信息'],
      weaknesses: ['表达不够具体，缺少数据和日期', '口头表达偏书面化'],
      recommendedPractice: '多使用具体日期和数字增强说服力',
      scenarioScore: 62,
      communicationScore: 55,
      vocabularyScore: 60,
      nextScenarioSuggestion: '练习使用更多专业术语和具体数据',
    },
  },
  {
    id: 'demo-session-2',
    scenarioId: 'scenario-sample-issue',
    scenarioTitle: '样品问题解释',
    roleId: 'technical-customer',
    roleName: 'Technical Engineer',
    date: '2026-06-09',
    isDemo: true,
    turns: [
      { question: 'Can you walk me through the waterproof test results?', userAnswer: 'The waterproof test found some problem. 3 units have water inside.', improvedAnswer: "During the waterproof test, we found that 3 out of 20 units had minor leakage. Our initial finding points to an inconsistent seal on the watch case.", note: '用数据说话,主动说明排查进展', usefulPhrase: 'Our initial finding points to an inconsistent seal.', inputMethod: 'mixed' },
      { question: 'What was the exact failure rate?', userAnswer: 'About 15 percent units failed, only waterproof.', improvedAnswer: "The failure rate was 15% — 3 out of 20 units. The failures were all in the waterproof seal area. Every other test item passed without issues.", note: '给出精确数字,强调问题已隔离', usefulPhrase: 'The failures were all in one area. Every other test item passed.', inputMethod: 'typed' },
      { question: 'Has this issue appeared in previous projects?', userAnswer: 'No, this is first time we see this.', improvedAnswer: "This is the first time we've seen this particular issue, so we're treating it as a priority. We've already added this test case to our pre-shipment checklist.", note: '诚实说明并展示预防措施', usefulPhrase: "This is the first time we've seen this issue, so we're treating it as a priority.", inputMethod: 'mixed' },
    ],
    summary: {
      strengths: ['诚实面对问题', '给出具体数据'],
      weaknesses: ['表达可以更主动', '缺少已采取行动的具体说明'],
      recommendedPractice: '在解释问题时同步给出已采取的措施',
      scenarioScore: 58,
      communicationScore: 52,
      vocabularyScore: 56,
      nextScenarioSuggestion: '练习问题解释场景,重点练习root cause analysis的表达',
      savedPhraseSuggestion: 'Our initial finding points to...',
    },
  },
  {
    id: 'demo-session-3',
    scenarioId: 'scenario-schedule-delay',
    scenarioTitle: '交期延迟说明',
    roleId: 'demanding-customer',
    roleName: 'Demanding Buyer',
    date: '2026-06-10',
    isDemo: true,
    turns: [
      { question: 'Why is the schedule delayed?', userAnswer: 'Sorry about the delay. The battery supplier had a quality problem so we need more time.', improvedAnswer: "I understand your concern. Our battery supplier had a quality issue with their latest batch — we rejected the whole batch rather than risk using subpar cells. We've already sourced from a backup supplier.", note: '先共情,再解释,带方案', usefulPhrase: "I understand your concern. We've already sourced from a backup supplier.", inputMethod: 'voice', spokenReview: { spokenComment: '口头表达直接但可以更流畅。先共情再解释的结构正确,可以在过渡时增加缓冲。', spokenStrengths: ['先表达理解客户担忧', '给出了原因和行动'], spokenIssues: ['口头表达有些停顿和重复', '缺少具体时间节点'], spokenVersion: "I understand the frustration. Our battery supplier had a quality issue — we rejected that batch entirely. We've already switched to a backup supplier and expect to ship by the 10th.", spokenTips: ['练习共情句型的自然过渡', '口头表达时控制句子长度'], oralClarityScore: 65, customerToneScore: 60 } },
      { question: 'When can we realistically expect delivery now?', userAnswer: 'Maybe end of next week. We try.', improvedAnswer: "Our revised delivery estimate is June 18th, based on the backup supplier's shipping schedule. I've also added a buffer of two days in case of any customs delays.", note: '不要maybe/try,给具体日期和buffer', usefulPhrase: 'Our revised delivery estimate is June 18th.', inputMethod: 'voice', spokenReview: { spokenComment: '简短回答了核心问题,但可以更具体自信。', spokenStrengths: ['直接回应了时间问题'], spokenIssues: ['maybe和try让回答显得不自信', '缺少具体日期'], spokenVersion: "Our revised delivery estimate is June 18th, based on the backup supplier's confirmed schedule.", spokenTips: ['去掉maybe和try,给出确定日期', '说明日期来源增强可信度'], oralClarityScore: 58, customerToneScore: 55 } },
    ],
    summary: {
      strengths: ['使用了共情开头', '解释了延迟原因'],
      weaknesses: ['缺少具体时间节点和buffer', '表达不够自信'],
      recommendedPractice: '练习高压场景下的共情+方案+时间的三段式表达',
      scenarioScore: 55,
      communicationScore: 50,
      vocabularyScore: 54,
      nextScenarioSuggestion: '继续练习交期延迟说明场景',
    },
  },
  {
    id: 'demo-session-4',
    scenarioId: 'scenario-customer-visit',
    scenarioTitle: '客户来访接待',
    roleId: 'friendly-customer',
    roleName: 'Friendly Buyer',
    date: '2026-06-11',
    isDemo: true,
    turns: [
      { question: 'How long have you been working here?', userAnswer: 'I have been working here 3 years. I am PM for smartwatch.', improvedAnswer: "I've been with the company for about three years. I started as a project coordinator and now I'm the PM for wearable device projects.", note: '口语化表达,补充背景建立信任', usefulPhrase: "I've been with the company for about three years.", inputMethod: 'typed' },
      { question: 'Will we be able to see the production line today?', userAnswer: 'Yes, we arranged factory tour after lunch. You will see our line.', improvedAnswer: "Yes, definitely. We've arranged a factory tour after lunch. You'll see our SMT line and the assembly area for wearable products.", note: '主动说明会看到什么具体内容', usefulPhrase: "We've arranged a factory tour. You'll see our SMT line and assembly area.", inputMethod: 'mixed' },
    ],
    summary: {
      strengths: ['态度积极热情', '回应直接'],
      weaknesses: ['表达偏生硬,缺少口语化缩写', '细节不够丰富'],
      recommendedPractice: '多用缩写和自然表达,每次回答加一个具体细节',
      scenarioScore: 70,
      communicationScore: 65,
      vocabularyScore: 68,
      nextScenarioSuggestion: '练习客户接待场景,添加更多闲聊和暖场表达',
    },
  },
];

const DEMO_PHRASES: Phrase[] = [
  { id: 'demo-phrase-1', category: 'project-status-update', english: "We're currently in the DVT phase and the first batch of samples is being built.", chinese: '我们当前在DVT阶段,第一批样品正在组装。', scenario: 'scenario-progress-report', tags: ['spoken', 'voice', 'ai-generated'], difficulty: 'intermediate', reusablePattern: "We're currently in the ___ phase.", isDemo: true },
  { id: 'demo-phrase-2', category: 'sample-issue-explanation', english: 'Our initial finding points to an inconsistent seal on the watch case.', chinese: '初步排查发现表壳密封不均匀。', scenario: 'scenario-sample-issue', tags: ['spoken', 'voice', 'ai-generated'], difficulty: 'intermediate', reusablePattern: 'Our initial finding points to ___.', isDemo: true },
  { id: 'demo-phrase-3', category: 'schedule-delay-risk', english: "I understand your concern. We've already sourced from a backup supplier and expect to ship by the 10th.", chinese: '理解您的担忧。已启用备份供应商,预计10号发货。', scenario: 'scenario-schedule-delay', tags: ['spoken', 'voice', 'ai-generated'], difficulty: 'intermediate', reusablePattern: "I understand your concern. We've already ___.", isDemo: true },
];

export function seedDemoData(): void {
  const existingRecords = getTrainingRecords();
  const existingDemoIds = new Set(existingRecords.filter((r) => r.isDemo).map((r) => r.id));
  const newRecords = DEMO_RECORDS.filter((r) => !existingDemoIds.has(r.id));
  newRecords.forEach((r) => saveTrainingRecord(r));

  const savedKey = 'wpec_saved_phrases';
  const raw = localStorage.getItem(savedKey);
  const saved: Phrase[] = raw ? JSON.parse(raw) : [];
  const existingPhraseIds = new Set(saved.map((p) => p.id));
  const newPhrases = DEMO_PHRASES.filter((p) => !existingPhraseIds.has(p.id));
  if (newPhrases.length > 0) {
    saved.push(...newPhrases);
    localStorage.setItem(savedKey, JSON.stringify(saved));
    window.dispatchEvent(new Event('storage'));
  }
}

export function clearDemoData(): void {
  // Also clear demo current plan
  const planKey = 'wpec_current_training_plan';
  const rawPlan = localStorage.getItem(planKey);
  if (rawPlan) {
    try {
      const plan = JSON.parse(rawPlan);
      if (plan.isDemo) localStorage.removeItem(planKey);
    } catch { /* ignore */ }
  }

  const recordsKey = 'wpec_training_records';
  const raw = localStorage.getItem(recordsKey);
  if (raw) {
    const records: TrainingRecord[] = JSON.parse(raw);
    const filtered = records.filter((r) => !r.isDemo);
    localStorage.setItem(recordsKey, JSON.stringify(filtered));
  }

  const savedKey = 'wpec_saved_phrases';
  const raw2 = localStorage.getItem(savedKey);
  if (raw2) {
    const saved: Phrase[] = JSON.parse(raw2);
    const filtered = saved.filter((p) => !p.isDemo);
    localStorage.setItem(savedKey, JSON.stringify(filtered));
    window.dispatchEvent(new Event('storage'));
  }
}
