import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line } from 'recharts';
import { Globe, Users, Target, ArrowUpDown, ShieldAlert } from 'lucide-react';
import GlobalFilters from '../components/GlobalFilters';
import { fetchSources } from '../utils/api';

const COLORS = ['#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

export default function TrafficSources({ filters, onFiltersChange }) {
  const [data, setData] = useState({ sources: [], campaigns: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [sortCol, setSortCol] = useState('sessions');
  const [sortDir, setSortDir] = useState('desc');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchSources(filters);
      if (res.dataLoaded) {
        setData(res);
      } else {
        setData({ sources: [], campaigns: [] });
      }
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load traffic sources data.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSort = (key) => {
    if (sortCol === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(key); setSortDir('desc'); }
  };

  const sortedCampaigns = [...data.campaigns].sort((a, b) => {
    const va = a[sortCol], vb = b[sortCol];
    const cmp = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const hasData = data.sources && data.sources.length > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Globe className="text-sky-500" size={20} />
            Traffic Acquisition & Channels
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Analyze acquisition channels, conversion rates, and campaign performance</p>
        </div>
        <GlobalFilters filters={filters} onFiltersChange={onFiltersChange} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton-loader h-[300px] rounded-xl" />
          <div className="skeleton-loader h-[300px] rounded-xl" />
        </div>
      ) : error ? (
        <div className="glass-card p-8 text-center text-red-500">{error}</div>
      ) : !hasData ? (
        <div className="glass-card p-12 text-center text-slate-500">
          <Globe className="mx-auto text-slate-400 mb-3" size={32} />
          <p className="font-semibold text-slate-800">No acquisition data available</p>
          <p className="text-xs text-slate-400 mt-1">Please load or upload a dataset in the Upload section.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Level KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Top Channel</h4>
              <p className="text-2xl font-black text-slate-800">
                {[...data.sources].sort((a,b)=>b.sessions-a.sessions)[0]?.name || 'N/A'}
              </p>
              <p className="text-xs text-slate-400 mt-1">Sends the highest session volume to your site</p>
            </div>
            <div className="glass-card p-5">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Best Converting Channel</h4>
              <p className="text-2xl font-black text-emerald-600">
                {[...data.sources].sort((a,b)=>b.conversionRate-a.conversionRate)[0]?.name || 'N/A'}
              </p>
              <p className="text-xs text-slate-400 mt-1">Highest lead-to-signup conversion percentage</p>
            </div>
            <div className="glass-card p-5">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Lowest Bounce Channel</h4>
              <p className="text-2xl font-black text-indigo-600">
                {[...data.sources].sort((a,b)=>a.bounceRate-b.bounceRate)[0]?.name || 'N/A'}
              </p>
              <p className="text-xs text-slate-400 mt-1">Highest quality content-match and visitor intent</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Conversion Rate comparison */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">Conversion Rate by Acquisition Channel (%)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.sources} margin={{ left: -10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="conversionRate" fill="#10B981" radius={[6, 6, 0, 0]} name="Conv. Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Bounce Rate comparison */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">Bounce Rate by Acquisition Channel (%)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.sources} margin={{ left: -10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="bounceRate" fill="#EF4444" radius={[6, 6, 0, 0]} name="Bounce Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table: Detailed Channels Breakdown */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-slate-800 mb-4">Channels Performance Ledger</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 px-4">Channel</th>
                    <th className="pb-3 px-4 text-right">Sessions</th>
                    <th className="pb-3 px-4 text-right">Conversions</th>
                    <th className="pb-3 px-4 text-right">Conv. Rate</th>
                    <th className="pb-3 px-4 text-right">Bounce Rate</th>
                    <th className="pb-3 px-4 text-right">Avg Duration</th>
                    <th className="pb-3 px-4 text-right">Pages/Sess</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sources.map((src, i) => (
                    <tr key={src.name} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        {src.name}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-800">{src.sessions?.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">{src.conversions?.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-600">{src.conversionRate}%</td>
                      <td className="py-3 px-4 text-right font-medium text-red-500">{src.bounceRate}%</td>
                      <td className="py-3 px-4 text-right text-slate-500">{Math.floor(src.avgDuration / 60)}m {src.avgDuration % 60}s</td>
                      <td className="py-3 px-4 text-right text-slate-500">{src.avgPages}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* UTM Campaigns Section */}
          {data.campaigns.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Active UTM Campaign Metrics</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider select-none cursor-pointer">
                      <th className="pb-3 px-4" onClick={() => handleSort('name')}>Campaign Name <ArrowUpDown size={10} className="inline ml-1" /></th>
                      <th className="pb-3 px-4" onClick={() => handleSort('source')}>Source <ArrowUpDown size={10} className="inline ml-1" /></th>
                      <th className="pb-3 px-4" onClick={() => handleSort('medium')}>Medium <ArrowUpDown size={10} className="inline ml-1" /></th>
                      <th className="pb-3 px-4 text-right" onClick={() => handleSort('sessions')}>Sessions <ArrowUpDown size={10} className="inline ml-1" /></th>
                      <th className="pb-3 px-4 text-right" onClick={() => handleSort('conversionRate')}>Conv. Rate <ArrowUpDown size={10} className="inline ml-1" /></th>
                      <th className="pb-3 px-4 text-right" onClick={() => handleSort('bounceRate')}>Bounce Rate <ArrowUpDown size={10} className="inline ml-1" /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedCampaigns.map((camp) => (
                      <tr key={camp.name} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-semibold text-slate-800">{camp.name}</td>
                        <td className="py-3 px-4 text-xs font-bold text-slate-500">{camp.source}</td>
                        <td className="py-3 px-4 text-xs text-slate-400">{camp.medium}</td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-800">{camp.sessions?.toLocaleString()}</td>
                        <td className="py-3 px-4 text-right text-emerald-600 font-medium">{camp.conversionRate}%</td>
                        <td className="py-3 px-4 text-right text-slate-500">{camp.bounceRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
