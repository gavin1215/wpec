import { CustomerRole, pressureLabels } from '../types';
import roles from '../data/customer-roles.json';

interface Props {
  onSelect: (id: string) => void;
  onBack: () => void;
}

const allRoles = roles as CustomerRole[];

export default function CustomerRoleSelection({ onSelect, onBack }: Props) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-600 transition-colors text-sm">
          &larr; 返回
        </button>
        <h1 className="text-2xl font-bold text-slate-800">选择客户角色</h1>
      </div>
      <p className="text-slate-500 mb-6">选择本次训练中 AI 模拟的外国客户类型。不同客户有不同的沟通风格和追问方式。</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {allRoles.map((role) => (
          <button
            key={role.id}
            onClick={() => onSelect(role.id)}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {role.name}
                </h3>
                <p className="text-sm text-slate-400 mt-0.5">{role.nameZh}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ml-2 ${
                role.pressureLevel === 'low' ? 'bg-green-50 text-green-600' :
                role.pressureLevel === 'medium' ? 'bg-yellow-50 text-yellow-600' :
                'bg-red-50 text-red-600'
              }`}>
                压力: {pressureLabels[role.pressureLevel]}
              </span>
            </div>
            <p className="text-sm text-slate-500 mb-3">{role.description}</p>
            <div className="mb-2">
              <span className="text-xs text-slate-400">沟通风格：</span>
              <span className="text-xs text-slate-600">{role.tone}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {role.focusAreas.map((f) => (
                <span key={f} className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                  {f}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
