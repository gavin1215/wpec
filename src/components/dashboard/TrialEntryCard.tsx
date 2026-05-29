import SectionCard from '../common/SectionCard';
import { TrialState } from '../../utils/storage';

interface Props {
  trialState: TrialState;
  onStartScenario: (scenarioId: string) => void;
}

const TRIAL_SCENARIOS = [
  {
    id: 'scenario-progress-report',
    title: '项目进度汇报',
    titleEn: 'Project Progress Report',
    description: '向客户汇报 EVT/DVT/PVT 阶段进展',
    difficulty: '中级',
    duration: '约 5 分钟',
  },
  {
    id: 'scenario-sample-issue',
    title: '样品问题解释',
    titleEn: 'Sample Issue Explanation',
    description: '向客户说明样品问题的根因和修复方案',
    difficulty: '高级',
    duration: '约 5 分钟',
  },
  {
    id: 'scenario-schedule-delay',
    title: '交期延迟沟通',
    titleEn: 'Delivery Delay Explanation',
    description: '向客户解释交期延迟并提出补救措施',
    difficulty: '高级',
    duration: '约 5 分钟',
  },
];

const difficultyColor: Record<string, string> = {
  '中级': 'badge-blue',
  '高级': 'badge-orange',
};

export default function TrialEntryCard({ trialState, onStartScenario }: Props) {
  const completedCount = trialState.completedScenarios.length;

  return (
    <div className="trial-entry-card">
      <div className="trial-entry-header">
        <div className="trial-entry-icon">⏱</div>
        <div>
          <h2 className="trial-entry-title">15 分钟快速试练</h2>
          <p className="trial-entry-subtitle">
            {completedCount === 0
              ? '从以下 3 个真实 PM 场景中选一个开始，体验完整训练流程。'
              : `已完成 ${completedCount}/3 个试练场景，继续练习或查看训练记录。`}
          </p>
        </div>
      </div>

      <div className="trial-scenario-list">
        {TRIAL_SCENARIOS.map((s) => {
          const done = trialState.completedScenarios.includes(s.id);
          return (
            <div key={s.id} className={`trial-scenario-item ${done ? 'trial-scenario-done' : ''}`}>
              <div className="trial-scenario-info">
                <div className="trial-scenario-title-row">
                  <span className="trial-scenario-title">{s.title}</span>
                  <span className={`badge ${difficultyColor[s.difficulty] || 'badge-blue'}`}>{s.difficulty}</span>
                  {done && <span className="badge badge-green">已完成</span>}
                </div>
                <div className="trial-scenario-desc">{s.description}</div>
                <div className="trial-scenario-meta">{s.duration}</div>
              </div>
              <button
                onClick={() => onStartScenario(s.id)}
                className={`btn btn-sm ${done ? 'btn-secondary' : 'btn-primary'}`}
              >
                {done ? '再练一次' : '开始试练'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
