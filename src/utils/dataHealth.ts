import { WPEC_STORAGE_KEYS } from './storage';

export interface DataHealthResult {
  healthy: boolean;
  issues: string[];
  details: { key: string; healthy: boolean; message: string }[];
}

export function checkLocalDataHealth(): DataHealthResult {
  const issues: string[] = [];
  const details: { key: string; healthy: boolean; message: string }[] = [];

  function checkArray(key: string, label: string) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) { details.push({ key, healthy: true, message: `${label}: 无数据` }); return; }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        issues.push(`${label}格式异常，应为数组`);
        details.push({ key, healthy: false, message: `${label}: 格式错误` });
      } else {
        details.push({ key, healthy: true, message: `${label}: ${parsed.length} 条` });
      }
    } catch {
      issues.push(`${label}无法解析`);
      details.push({ key, healthy: false, message: `${label}: JSON 解析失败` });
    }
  }

  function checkObject(key: string, label: string) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) { details.push({ key, healthy: true, message: `${label}: 无数据` }); return; }
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) {
        issues.push(`${label}格式异常`);
        details.push({ key, healthy: false, message: `${label}: 格式错误` });
      } else {
        details.push({ key, healthy: true, message: `${label}: 已存在` });
      }
    } catch {
      issues.push(`${label}无法解析`);
      details.push({ key, healthy: false, message: `${label}: JSON 解析失败` });
    }
  }

  checkArray(WPEC_STORAGE_KEYS.trainingRecords, '训练记录');
  checkArray(WPEC_STORAGE_KEYS.savedPhrases, '保存话术');
  checkObject(WPEC_STORAGE_KEYS.currentPlan, '当前训练计划');
  checkObject(WPEC_STORAGE_KEYS.coachInsight, 'AI 教练缓存');

  return {
    healthy: issues.length === 0,
    issues,
    details,
  };
}

export function getDataHealthSummary(): string {
  const health = checkLocalDataHealth();
  if (health.healthy) return '本地数据状态正常';
  return `检测到 ${health.issues.length} 个数据异常，建议导出备份或清理演示数据。`;
}
