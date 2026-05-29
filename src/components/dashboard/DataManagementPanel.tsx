import { getDataHealthSummary } from '../../utils/dataHealth';
import { exportAllData, downloadAsJson, importFromJson, clearAllWpecData, downloadTrialNotes, exportTrialNotes } from '../../utils/dataBackup';

interface Props {
  demoLoaded: boolean;
  onClearDemo: () => void;
}

export default function DataManagementPanel({ demoLoaded, onClearDemo }: Props) {
  const healthSummary = getDataHealthSummary();
  const isHealthy = healthSummary.includes('正常');
  const hasTrialNotes = !!exportTrialNotes();

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 mt-8 mb-8">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase">数据管理</span>
          <p className="text-xs text-slate-400 mt-0.5">导出备份或导入恢复本地数据。不影响 MiMo API 配置。</p>
        </div>
      </div>
      <div className={`text-xs rounded-lg p-1.5 mb-3 ${isHealthy ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
        {healthSummary}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { downloadAsJson(exportAllData()); }} className="btn btn-secondary btn-xs">导出数据</button>
        {hasTrialNotes && (
          <button onClick={downloadTrialNotes} className="btn btn-secondary btn-xs">导出试练笔记</button>
        )}
        <button onClick={() => {
          const input = document.createElement('input');
          input.type = 'file'; input.accept = '.json';
          input.onchange = async (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;
            try {
              const text = await file.text();
              const result = importFromJson(text);
              if (result.success) { alert('导入成功！页面将刷新以加载数据。'); window.location.reload(); }
              else { alert(`导入失败: ${result.error}`); }
            } catch { alert('文件读取失败，请检查文件是否损坏。'); }
          };
          input.click();
        }} className="btn btn-secondary btn-xs">导入数据</button>
        {demoLoaded && (
          <button onClick={onClearDemo} className="btn btn-secondary btn-xs">清除演示数据</button>
        )}
        <button onClick={() => {
          if (confirm('确定要清空全部 WPEC 本地数据吗？此操作不可恢复！训练记录、话术库、训练计划、教练建议缓存将全部删除。建议先导出备份。')) {
            clearAllWpecData(); alert('数据已清空，页面将刷新。'); window.location.reload();
          }
        }} className="btn btn-xs text-xs text-red-500 hover:bg-red-50 border border-red-200">清空全部数据</button>
      </div>
    </div>
  );
}
