import DateRangePicker from './DateRangePicker';

export default function GlobalFilters({ filters, onFiltersChange }) {
  const handleDateChange = (range) => {
    onFiltersChange({
      ...filters,
      startDate: range.startDate,
      endDate: range.endDate,
    });
  };

  const handleSourceChange = (e) => {
    onFiltersChange({
      ...filters,
      source: e.target.value,
    });
  };

  const handleDeviceChange = (e) => {
    onFiltersChange({
      ...filters,
      device: e.target.value,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Date Range Preset Selector */}
      <DateRangePicker onChange={handleDateChange} />

      {/* Traffic Source Filter */}
      <select
        value={filters.source || 'All'}
        onChange={handleSourceChange}
        className="custom-input text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors cursor-pointer py-1.5 px-3"
        style={{ height: '36px' }}
      >
        <option value="All">All Sources</option>
        <option value="organic">Organic</option>
        <option value="direct">Direct</option>
        <option value="paid">Paid</option>
        <option value="social">Social</option>
        <option value="email">Email</option>
      </select>

      {/* Device Type Filter */}
      <select
        value={filters.device || 'All'}
        onChange={handleDeviceChange}
        className="custom-input text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors cursor-pointer py-1.5 px-3"
        style={{ height: '36px' }}
      >
        <option value="All">All Devices</option>
        <option value="desktop">Desktop</option>
        <option value="mobile">Mobile</option>
        <option value="tablet">Tablet</option>
      </select>
    </div>
  );
}
