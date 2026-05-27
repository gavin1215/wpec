import { useState } from 'react';
import { Phrase, phraseCategoryLabels } from '../types';
import phrasesData from '../data/phrases.json';
import { getSavedPhrases, removePhrase, isPhraseSaved, savePhrase } from '../utils/storage';

interface Props {
  onBack: () => void;
}

const allPhrases = phrasesData as Phrase[];

export default function PhraseLibrary({ onBack }: Props) {
  const [filter, setFilter] = useState<string>('all');
  const [tab, setTab] = useState<'all' | 'saved'>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const savedPhrases = getSavedPhrases();
  const categories = [...new Set(allPhrases.map((p) => p.category))];

  const isSpokenFilter = filter === 'spoken';
  const phrasePool = tab === 'saved' ? savedPhrases : allPhrases;
  const displayPhrases = phrasePool.filter((p) => {
    if (filter === 'all') return true;
    if (isSpokenFilter) return p.tags && (p.tags.includes('spoken') || p.tags.includes('voice'));
    return p.category === filter;
  });

  const handleToggleSave = (phrase: Phrase) => {
    if (isPhraseSaved(phrase.id)) {
      removePhrase(phrase.id);
    } else {
      savePhrase(phrase);
    }
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="max-w-4xl mx-auto" key={refreshKey}>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-600 transition-colors text-sm">
          &larr; 返回
        </button>
        <h1 className="text-2xl font-bold text-slate-800">话术库</h1>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          系统话术 ({allPhrases.length})
        </button>
        <button
          onClick={() => setTab('saved')}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'saved' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          我的收藏 ({savedPhrases.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`text-xs px-3 py-1 rounded-full transition-colors ${
            filter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
          }`}
        >
          全部
        </button>
        <button
          onClick={() => setFilter('spoken')}
          className={`text-xs px-3 py-1 rounded-full transition-colors ${
            filter === 'spoken' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          口语
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`text-xs px-3 py-1 rounded-full transition-colors ${
              filter === cat ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            {phraseCategoryLabels[cat] || cat}
          </button>
        ))}
      </div>

      {displayPhrases.length === 0 && (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-10 text-center">
          <p className="text-slate-400">
            {isSpokenFilter
              ? '暂无口语话术，完成语音训练后可保存口语表达。'
              : tab === 'saved'
                ? '还没有收藏话术。在 feedback 中点击「保存到话术库」，或在口语复盘中选择「保存口语表达」即可收藏。'
                : '没有匹配的话术。'}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {displayPhrases.map((phrase) => {
          const saved = isPhraseSaved(phrase.id);
          return (
            <div key={phrase.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-200 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-slate-800 font-medium">{phrase.english}</p>
                  <p className="text-sm text-slate-400 mt-1">{phrase.chinese}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                      {phraseCategoryLabels[phrase.category] || phrase.category}
                    </span>
                    {phrase.tags?.some((t) => t === 'spoken' || t === 'voice') && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">口语</span>
                    )}
                    {phrase.reusablePattern && (
                      <span className="text-xs text-blue-500">句型模板</span>
                    )}
                  </div>
                  {phrase.reusablePattern && (
                    <p className="text-xs text-slate-400 mt-2 font-mono bg-slate-50 px-2 py-1 rounded">
                      {phrase.reusablePattern}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleToggleSave(phrase)}
                  className={`shrink-0 text-2xl transition-colors ${
                    saved ? 'text-yellow-500' : 'text-slate-300 hover:text-yellow-400'
                  }`}
                  title={saved ? '取消收藏' : '收藏'}
                >
                  {saved ? '★' : '☆'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
