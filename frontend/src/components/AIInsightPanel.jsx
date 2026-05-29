import { useState } from 'react';
import { Sparkles, RefreshCw, Bot, ExternalLink } from 'lucide-react';

function renderMarkdown(text) {
  if (!text) return null;
  const lines = text.split('\n');
  const elements = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="text-sm font-bold text-slate-800 mt-4 mb-1.5 flex items-center gap-1.5">
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="text-base font-bold text-slate-900 mt-5 mb-2">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('#### ')) {
      elements.push(
        <h4 key={i} className="text-sm font-semibold text-slate-700 mt-3 mb-1">{line.slice(5)}</h4>
      );
    } else if (line.startsWith('* ') || line.startsWith('- ')) {
      const content = line.slice(2);
      elements.push(
        <div key={i} className="flex gap-2 mb-1.5">
          <span className="text-sky-500 mt-0.5 shrink-0">•</span>
          <p className="text-sm text-slate-600 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formatInline(content) }} />
        </div>
      );
    } else if (line.startsWith('---')) {
      elements.push(<hr key={i} className="border-slate-200 my-3" />);
    } else if (line.trim() !== '') {
      elements.push(
        <p key={i} className="text-sm text-slate-600 leading-relaxed mb-2"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
      );
    }
    i++;
  }
  return elements;
}

function formatInline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-slate-800 font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

export default function AIInsightPanel({ content, source, loading, onRegenerate, timestamp }) {
  const [spinning, setSpinning] = useState(false);

  const handleRegenerate = async () => {
    setSpinning(true);
    await onRegenerate?.();
    setSpinning(false);
  };

  return (
    <div className="glass-card overflow-hidden">
      {/* Gradient top border */}
      <div className="h-0.5 w-full" style={{ background: 'linear-gradient(90deg,#0EA5E9,#8B5CF6)' }} />

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center">
            <Sparkles size={15} className="text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">AI Analysis</h3>
            {source && (
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Bot size={10} />
                {source}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={handleRegenerate}
          disabled={loading || spinning}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-lg transition-all duration-150 disabled:opacity-60"
        >
          <RefreshCw size={12} className={spinning || loading ? 'animate-spin' : ''} />
          Regenerate
        </button>
      </div>

      {/* Content */}
      <div className="px-5 py-4 min-h-[120px]">
        {loading || spinning ? (
          <div className="space-y-3">
            {[100, 90, 75, 95, 80].map((w, i) => (
              <div key={i} className={`skeleton-loader h-4 rounded`} style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : content ? (
          <div className="prose-sm max-w-none">
            {renderMarkdown(content)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Sparkles size={28} className="text-slate-300 mb-3" />
            <p className="text-sm text-slate-400">Click Regenerate to generate AI insights</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {timestamp && !loading && !spinning && (
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
          <p className="text-xs text-slate-400">
            Last generated: {new Date(timestamp).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}
