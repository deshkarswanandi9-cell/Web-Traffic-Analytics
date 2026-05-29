import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, ArrowUp, ArrowDown, Search, Upload } from 'lucide-react';
import { fetchPages } from '../utils/api';
import EngagementBadge from '../components/EngagementBadge';

const COLS = [
  { key: 'page_title', label: 'Page' },
  { key: 'views', label: 'Views', numeric: true },
  { key: 'unique_views', label: 'Unique Views', numeric: true },
  { key: 'avg_time_on_page', label: 'Avg Time (s)', numeric: true },
  { key: 'avg_scroll_depth', label: 'Scroll Depth', numeric: true },
  { key: 'bounce_rate', label: 'Bounce Rate %', numeric: true },
  { key: 'exit_rate', label: 'Exit Rate %', numeric: true },
  { key: 'cta_click_rate', label: 'CTA Click %', numeric: true },
  { key: 'conversion_rate', label: 'Conv. Rate %', numeric: true },
];

export default function PagesAnalysis() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortCol, setSortCol] = useState('views');
  const [sortDir, setSortDir] = useState('desc');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchPages({})
      .then(r => { if (r.dataLoaded) setPages(r.pages || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSort = (key) => {
    if (sortCol === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(key); setSortDir('desc'); }
  };

  const filtered = pages
    .filter(p => p.page_title?.toLowerCase().includes(search.toLowerCase()) ||
      p.page_url?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const va = a[sortCol] ?? 0, vb = b[sortCol] ?? 0;
      const cmp = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <ArrowUpDown size={12} className="ml-1 text-slate-400" />;
    return sortDir === 'asc'
      ? <ArrowUp size={12} className="ml-1 text-sky-500" />
      : <ArrowDown size={12} className="ml-1 text-sky-500" />;
  };

  if (!loading && !pages.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
          <Upload size={24} className="text-slate-400" />
        </div>
        <p className="text-slate-500 text-sm">No page data yet. Load a dataset first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pages Analysis</h1>
          <p className="text-sm text-slate-500 mt-0.5">{filtered.length} pages tracked</p>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search pages…"
            className="custom-input pl-8 w-60"
          />
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr>
                {COLS.map(col => (
                  <th key={col.key}
                    onClick={() => handleSort(col.key)}
                    className="analytics-table-header cursor-pointer hover:bg-slate-100 transition-colors select-none">
                    <div className="flex items-center">
                      {col.label}
                      <SortIcon col={col.key} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array(8).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {COLS.map((_, j) => (
                      <td key={j} className="py-3 px-4">
                        <div className="skeleton-loader h-4 rounded" style={{ width: j === 0 ? '80%' : '60%' }} />
                      </td>
                    ))}
                  </tr>
                ))
                : filtered.map(page => (
                  <tr key={page.page_url}
                    onClick={() => navigate(`/pages${page.page_url}`)}
                    className="analytics-table-row cursor-pointer">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{page.page_title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 font-mono">{page.page_url}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{page.views?.toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-600">{page.unique_views?.toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-600">{page.avg_time_on_page}s</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5 w-16">
                          <div className="h-full rounded-full bg-sky-500" style={{ width: `${page.avg_scroll_depth}%` }} />
                        </div>
                        <span className="text-slate-600 text-xs">{page.avg_scroll_depth?.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        page.bounce_rate > 60 ? 'bg-red-50 text-red-600' :
                        page.bounce_rate > 30 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                      }`}>{page.bounce_rate?.toFixed(1)}%</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{page.exit_rate?.toFixed(1)}%</td>
                    <td className="py-3 px-4 text-slate-600">{page.cta_click_rate?.toFixed(1)}%</td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-semibold ${page.conversion_rate > 2 ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {page.conversion_rate?.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
