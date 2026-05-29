export default function FunnelChart({ steps = [], loading = false }) {
  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="skeleton-loader h-16 rounded-xl" style={{ width: `${100 - i * 8}%`, margin: '0 auto' }} />
        ))}
      </div>
    );
  }

  if (!steps.length) return null;

  const maxUsers = steps[0]?.users || 1;

  const dropoffColor = (pct) => {
    if (pct < 20) return { bg: '#10B981', light: '#D1FAE5', text: '#065F46' };
    if (pct < 40) return { bg: '#F59E0B', light: '#FEF3C7', text: '#92400E' };
    if (pct < 60) return { bg: '#F97316', light: '#FFEDD5', text: '#9A3412' };
    return { bg: '#EF4444', light: '#FEE2E2', text: '#991B1B' };
  };

  return (
    <div className="flex flex-col items-center gap-0 py-4 px-2">
      {steps.map((step, idx) => {
        const widthPct = maxUsers > 0 ? (step.users / maxUsers) * 100 : 100;
        const drop = idx > 0 ? steps[idx - 1].dropoffPct || 0 : 0;
        const colors = dropoffColor(drop);
        const isFirst = idx === 0;

        return (
          <div key={idx} className="w-full flex flex-col items-center">
            {/* Connector with drop-off info */}
            {!isFirst && (
              <div className="flex items-center gap-3 my-1 w-full justify-center">
                <div className="flex-1 h-px bg-slate-200 max-w-[100px]" />
                <div
                  className="px-3 py-1 rounded-full text-xs font-bold"
                  style={{ background: colors.light, color: colors.text }}
                >
                  ↓ {step.users.toLocaleString()} users &nbsp;|&nbsp; −{steps[idx-1].dropoffPct?.toFixed(1) ?? 0}% dropped
                </div>
                <div className="flex-1 h-px bg-slate-200 max-w-[100px]" />
              </div>
            )}

            {/* Funnel step bar */}
            <div
              className="relative rounded-xl py-4 px-5 transition-all duration-500 group cursor-default"
              style={{
                width: `${Math.max(widthPct, 25)}%`,
                background: isFirst ? '#0EA5E9' : colors.bg,
                boxShadow: `0 2px 12px ${isFirst ? '#0EA5E930' : colors.bg + '40'}`,
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-bold text-sm">{step.name}</p>
                  <p className="text-white/70 text-xs mt-0.5">
                    {step.avgTime ? `Avg ${Math.round(step.avgTime)}s on step` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-white font-extrabold text-lg leading-none">
                    {step.users.toLocaleString()}
                  </p>
                  <p className="text-white/70 text-xs">
                    {maxUsers > 0 ? ((step.users / maxUsers) * 100).toFixed(1) : 0}%
                  </p>
                </div>
              </div>

              {/* Hover tooltip for drop-off destination */}
              {step.dropoffDestination && (
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden group-hover:block z-10 w-52 bg-slate-900 text-white text-xs rounded-lg p-3 shadow-xl">
                  <p className="font-semibold mb-1">Drop-off goes to:</p>
                  <p className="text-slate-300">{step.dropoffDestination}</p>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Conversion summary */}
      {steps.length >= 2 && (
        <div className="mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
          <span className="text-emerald-700 font-bold text-sm">
            Overall Conversion: {((steps[steps.length - 1].users / maxUsers) * 100).toFixed(2)}%
          </span>
          <span className="text-emerald-500 text-xs">
            ({steps[steps.length - 1].users.toLocaleString()} of {maxUsers.toLocaleString()} reached final step)
          </span>
        </div>
      )}
    </div>
  );
}
