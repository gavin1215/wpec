interface Props {
  onStartTrial: () => void;
  onStart: () => void;
}

export default function DashboardEmptyState({ onStartTrial, onStart }: Props) {
  return (
    <div className="bg-blue-50 rounded-xl border border-blue-100 p-8 text-center">
      <p className="text-blue-700 font-semibold text-lg mb-2">面向穿戴电子 PM 的英语口语训练平台</p>
      <p className="text-slate-500 text-sm mb-2">模拟真实客户对话，练习 8 种 PM 工作场景。</p>
      <p className="text-slate-500 text-sm mb-4">支持文字和语音输入，AI 实时反馈你的表达质量。</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button onClick={onStartTrial} className="btn btn-primary btn-lg">开始 15 分钟试练</button>
        <button onClick={onStart} className="btn btn-secondary btn-lg">浏览全部场景</button>
      </div>
      <p className="text-xs text-slate-400 mt-3">完成训练后，Dashboard 将展示弱点追踪和练习计划。</p>
    </div>
  );
}
