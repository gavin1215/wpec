import { Scenario, difficultyLabels, categoryLabels } from '../types';
import scenarios from '../data/scenarios.json';

interface Props {
  onSelect: (id: string) => void;
  onBack: () => void;
}

const allScenarios = scenarios as Scenario[];

export default function ScenarioSelection({ onSelect, onBack }: Props) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-600 transition-colors text-sm">
          &larr; 返回
        </button>
        <h1 className="text-2xl font-bold text-slate-800">选择训练场景</h1>
      </div>
      <p className="text-slate-500 mb-6">选择一个你想练习的 PM 工作场景，每个场景模拟真实的外国客户沟通情境。</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {allScenarios.map((scenario) => (
          <button
            key={scenario.id}
            onClick={() => onSelect(scenario.id)}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                {scenario.title}
              </h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ml-2 ${
                scenario.difficulty === 'beginner' ? 'bg-green-50 text-green-600' :
                scenario.difficulty === 'intermediate' ? 'bg-yellow-50 text-yellow-600' :
                'bg-red-50 text-red-600'
              }`}>
                {difficultyLabels[scenario.difficulty]}
              </span>
            </div>
            <p className="text-sm text-slate-500 mb-3">{scenario.description}</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {scenario.keyVocabulary.slice(0, 4).map((v) => (
                <span key={v} className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                  {v}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{categoryLabels[scenario.category] || scenario.category}</span>
              <span>·</span>
              <span>{scenario.trainingGoals.length} 项训练目标</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
