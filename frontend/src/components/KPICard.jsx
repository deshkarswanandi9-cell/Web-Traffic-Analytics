import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function KPICard({ title, value, change, icon: Icon, isNegativeBetter = false }) {
  const isPositive = change > 0;
  const isGood = isNegativeBetter ? !isPositive : isPositive;
  const hasChange = change !== null && change !== undefined;

  return (
    <div className="glass-card p-5 animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
          {Icon && <Icon size={18} className="text-sky-500" />}
        </div>
        {hasChange && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
            isGood ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
          }`}>
            {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            <span>{isPositive ? '+' : ''}{typeof change === 'number' ? change.toFixed(1) : change}%</span>
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900 leading-none mb-1.5">{value ?? '—'}</p>
      <p className="text-sm text-slate-500 font-medium">{title}</p>
    </div>
  );
}
