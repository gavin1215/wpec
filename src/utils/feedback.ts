import { FeedbackTemplate } from '../types';

// 场景化反馈模板：根据 scenarioId 返回不同的反馈侧重点
const templates: Record<string, FeedbackTemplate> = {
  'scenario-progress-report': {
    overallComment:
      '作为 PM 汇报项目进度，需要做到：说明当前阶段、已完成事项、待完成事项，并主动提醒风险和下一步计划。你的回答可以更加结构化。',
    improvements: [
      '明确当前项目阶段（如 EVT / DVT / PVT），使用 on track / behind schedule 等标准表达。',
      '补充具体数据和已完成的关键节点，让客户感受到你对项目的掌握。',
      '主动提及风险和下一步时间节点——PM 汇报的黄金规则是：状态 + 时间 + 风险。',
    ],
    strengthsHint: ['积极回应项目状态询问', '表达了项目在推进中'],
    weaknessesHint: ['缺少具体阶段名称和节点说明', '没有主动同步风险和下一步'],
    recommendedPractice:
      '建议继续练习「项目进度汇报」场景，重点关注：用 We are currently at the EVT phase 替代笼统的 doing well，每次回答包含一个具体里程碑和一个风险提示。',
  },

  'scenario-sample-issue': {
    overallComment:
      '面对样品问题，客户最需要的是具体信息和解决计划。你的回答需要包含：问题现象描述、根因分析进展、修复方案和时间。',
    improvements: [
      '用具体术语描述问题（如 interference、antenna placement、firmware bug），不要说 "some problem"。',
      '提到 root cause analysis 和 engineering team 正在排查——这展现专业度和行动力。',
      '给出修复后的验证计划和时间节点，用 We expect to ship updated samples by... 的表达。',
    ],
    strengthsHint: ['诚实面对问题不回避', '表达了正在处理的态度'],
    weaknessesHint: ['问题描述不够具体', '缺少根因分析和修复时间'],
    recommendedPractice:
      '建议重点练习「样品问题解释」场景，核心技术词汇包括 root cause、bench test、corrective action、updated samples。',
  },

  'scenario-schedule-delay': {
    overallComment:
      '交期延迟是 PM 最难的沟通场景。关键原则是：先共情（理解客户不满），再诚实说明原因，最后带方案沟通。不要只道歉不解释，也不要只解释不共情。',
    improvements: [
      '先用 I understand your frustration / I want to give you full transparency 共情开头，再解释原因。',
      '具体说明 delay 原因（如 supplier quality issue、tooling delay），不要笼统说 "some problems"。',
      '给出 updated delivery estimate 和你已采取的补救措施，展现你在主动解决问题。',
    ],
    strengthsHint: ['主动通知客户延迟', '没有回避问题'],
    weaknessesHint: ['缺少共情表达', '原因说明不够具体', '没有给出新交付时间'],
    recommendedPractice:
      '建议用 I understand... 和 I want to give you full transparency... 开头练习高压场景沟通，搭配具体的补救措施说明。',
  },

  'scenario-lab-testing': {
    overallComment:
      '介绍实验室和测试场景时，需要有条理地说明测试项目、测试目的和测试标准。要使用专业术语（如 waterproof test、reliability test、IP68），但不要过于技术化。',
    improvements: [
      '使用具体测试名称（如 water resistance test、drop test、battery safety test）替代笼统的 "testing"。',
      '说明每个测试的目的和标准——客户想知道的不只是 what you test，还有 why 和 to what standard。',
      '区分内部测试和外部认证测试（FCC/CE/RoHS 等），展现测试体系的完整性。',
    ],
    strengthsHint: ['愿意介绍测试能力', '表达了测试相关的信息'],
    weaknessesHint: ['测试名称不够专业', '缺少测试标准和目的说明'],
    recommendedPractice:
      '建议熟悉穿戴产品测试的核心词汇：reliability test、water resistance、IP68、5ATM、drop test、battery safety、certification。',
  },

  'scenario-customer-visit': {
    overallComment:
      '客户接待最重要的是自然、亲切、有条理。不需要复杂句子，但需要让客户感到被欢迎、行程被安排好。',
    improvements: [
      '使用 Let me... / We\'ve arranged... / Feel free to... 等句型，让接待听起来更主动。',
      '主动提供实用信息（Wi-Fi、茶水、洗手间位置等），展现服务意识。',
      '简要说明当天 agenda，让客户有掌控感。',
    ],
    strengthsHint: ['表达了欢迎态度', '回应了客户的基本问题'],
    weaknessesHint: ['表达不够自然口语化', '缺少主动提供帮助的句型'],
    recommendedPractice:
      '建议背诵 Let me... 和 Feel free to... 开头的句型模板，它们是客户接待场景中最高频的句型。',
  },

  'scenario-company-intro': {
    overallComment:
      '公司/团队介绍要自信但不夸大。关键信息：主营业务、团队规模、穿戴产品经验、海外客户合作经历。',
    improvements: [
      '用 We specialize in wearable device manufacturing 替代笼统的 "we make products"。',
      '给出具体的项目经验数据（如 delivered 10+ wearable projects），建立信任。',
      '明确你在项目中的角色（main point of contact / PM），让客户知道找谁。',
    ],
    strengthsHint: ['表达了公司基本业务', '介绍了团队情况'],
    weaknessesHint: ['缺乏具体数据支撑', '表达偏笼统'],
    recommendedPractice:
      '建议练习用 We specialize in... 和 We\'ve delivered... 句型介绍公司和团队经验。',
  },

  'scenario-requirement-change': {
    overallComment:
      '面对客户需求变更，核心是：不说「做不到」，而是说「可以做，但有影响」。然后清楚地列出时间、成本和可行性的 trade-off。',
    improvements: [
      '先肯定可行性（This is technically possible），再说影响（but it will affect...）。',
      '具体说明对 timeline 和 BOM cost 的影响，用数字而非感觉。',
      '给出替代方案（如 phased approach、keep current spec for first batch），展现你在帮客户权衡。',
    ],
    strengthsHint: ['没有直接拒绝客户需求', '愿意评估变更'],
    weaknessesHint: ['缺少具体的影响量化', '没有提供替代方案'],
    recommendedPractice:
      '建议练习 This change is technically possible, but... 的句型结构，学习如何用 trade-off 的方式沟通需求变更。',
  },

  'scenario-mass-production': {
    overallComment:
      '量产/交付沟通需要具体的数据和时间节点。客户最关心：什么时候出货、每天产能多少、质量怎么保证。',
    improvements: [
      '用具体数字说明产能（如 daily output 5,000 units、pilot run 500 units），而不是 "we can make a lot"。',
      '说明 quality gate 和 yield rate 等质量管控措施，让客户对量产质量有信心。',
      '给出明确的 first shipment date 和 after-sales 流程，覆盖客户关心的全链路。',
    ],
    strengthsHint: ['表达了量产准备情况', '说明了出货计划'],
    weaknessesHint: ['缺少具体产能数字', '质量管控说明不够具体'],
    recommendedPractice:
      '建议练习用具体数字描述产能和出货：daily output、pilot run、first shipment、yield rate。',
  },
};

// 默认通用反馈模板
const defaultTemplate: FeedbackTemplate = {
  overallComment: '你的回答传达了基本意思。以下是一些改进建议，帮助你的表达更自然、更专业。',
  improvements: [
    '使用缩写和口语化表达（如 I\'ve 而非 I have）让英语听起来更自然。',
    '补充具体细节和上下文，让客户感受到你对项目的掌握程度。',
    '保持主动沟通的语气——不只回答问题，还要给出下一步行动。',
    '注意使用穿戴设备行业的专业术语，如 EVT/DVT、yield rate、pilot run 等。',
  ],
  strengthsHint: ['积极回应客户提问', '表达了基本信息'],
  weaknessesHint: ['表达可以更自然', '可以补充更多细节'],
  recommendedPractice: '建议阅读话术库中对应场景的表达，继续练习同一场景。',
};

export function getFeedbackTemplate(scenarioId: string): FeedbackTemplate {
  return templates[scenarioId] || defaultTemplate;
}
