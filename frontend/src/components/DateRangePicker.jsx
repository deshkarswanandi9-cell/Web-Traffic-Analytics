import { useState } from 'react';

const PRESETS = [
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: 'All', days: null },
];

function getRange(days) {
  if (!days) return { startDate: '', endDate: '' };
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

export default function DateRangePicker({ onChange }) {
  const [active, setActive] = useState('30D');

  const handleClick = (preset) => {
    setActive(preset.label);
    onChange(getRange(preset.days));
  };

  return (
    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
      {PRESETS.map((preset) => (
        <button
          key={preset.label}
          onClick={() => handleClick(preset)}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-150 ${
            active === preset.label
              ? 'bg-sky-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
          }`}
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
