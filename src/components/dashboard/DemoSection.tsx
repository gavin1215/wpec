import SectionCard from '../common/SectionCard';

interface Props {
  demoLoaded: boolean;
  onLoad: () => void;
  onClear: () => void;
}

export function DemoModeBanner({ demoLoaded }: { demoLoaded: boolean }) {
  if (!demoLoaded) return null;
  return (
    <div className="bg-amber-50 rounded-lg border border-amber-200 p-2 mb-4 text-xs text-amber-700 flex items-center gap-2">
      <span className="font-medium">演示模式已启用</span>
      <span className="text-amber-500">|</span>
      <span>当前数据为本地演示数据，不会调用 AI，不影响真实数据。</span>
    </div>
  );
}

export function DemoWalkthrough({ onClear }: { onClear: () => void }) {
  return (
    <SectionCard title="演示路径">
      <ol className="space-y-2 text-xs text-slate-600">
        <li>1. 查看 Dashboard 弱点追踪和低分场景</li>
        <li>2. 浏览 3 次训练计划，点击计划项开始训练</li>
        <li>3. 生成 AI 教练建议，查看个性化学习方向</li>
        <li>4. 完成一次推荐训练：选择场景 → 客户角色 → 英文回答 → 查看反馈</li>
        <li>5. 训练结束后查看 TrainingSummary，返回 Dashboard 查看进度更新</li>
        <li>6. 打开 PhraseLibrary 查看已保存的话术和口语表达</li>
        <li>7. 打开 TrainingHistory 回顾训练记录</li>
      </ol>
      <div className="flex gap-2 mt-3">
        <button onClick={onClear} className="btn btn-secondary btn-xs">清除演示数据</button>
      </div>
    </SectionCard>
  );
}

export default function DemoSection({ demoLoaded, onLoad, onClear }: Props) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-slate-300 p-4 mb-2">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase">Demo Mode</span>
          <p className="text-xs text-slate-400 mt-0.5">加载本地演示数据，查看完整产品效果。不会覆盖真实数据。</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {!demoLoaded && (
            <button onClick={onLoad} className="btn btn-secondary btn-xs">加载演示数据</button>
          )}
          {demoLoaded && (
            <button onClick={onClear} className="btn btn-secondary btn-xs">清除演示数据</button>
          )}
        </div>
      </div>
    </div>
  );
}
