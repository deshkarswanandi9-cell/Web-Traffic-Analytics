const CONFIG = {
  Passive:       { bg: 'bg-slate-100',   text: 'text-slate-600'   },
  Casual:        { bg: 'bg-blue-100',    text: 'text-blue-700'    },
  Engaged:       { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  'Highly Engaged': { bg: 'bg-purple-100', text: 'text-purple-700' },
};

function getLabel(score) {
  if (score <= 25) return 'Passive';
  if (score <= 50) return 'Casual';
  if (score <= 75) return 'Engaged';
  return 'Highly Engaged';
}

export default function EngagementBadge({ score }) {
  const label = getLabel(Number(score) || 0);
  const { bg, text } = CONFIG[label];
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${bg} ${text}`}>
      {label}
    </span>
  );
}
