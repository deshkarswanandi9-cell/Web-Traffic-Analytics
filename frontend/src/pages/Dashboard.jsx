import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  Activity, Users, Clock, Layers, TrendingDown, Target,
  Globe, Zap, Upload, ChevronRight
} from 'lucide-react';
import KPICard from '../components/KPICard';
import GlobalFilters from '../components/GlobalFilters';
import { fetchSummary, fetchCharts } from '../utils/api';

const COLORS = ['#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#6366F1', '#EC4899'];
const COUNTRY_FLAGS = { US: '🇺🇸', GB: '🇬🇧', DE: '🇩🇪', CA: '🇨🇦', IN: '🇮🇳', AU: '🇦🇺', FR: '🇫🇷', BR: '🇧🇷' };

function ChartCard({ title, children, className = '' }) {
  return (
    <div className={`glass-card p-5 ${className}`}>
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      {children}
    </div>
  );
}

function SkeletonCard() {
  return <div className="glass-card p-5 animate-pulse"><div className="skeleton-loader h-28 rounded-lg" /></div>;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 text-white text-xs rounded-xl px-3 py-2.5 shadow-xl">
      <p className="font-semibold mb-1 text-slate-300">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value?.toLocaleString()}</strong></p>
      ))}
    </div>
  );
};

export default function Dashboard({ dateRange, onDateRangeChange }) {
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [noData, setNoData] = useState(false);
  const [timeGrouping, setTimeGrouping] = useState('daily');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, chartRes] = await Promise.all([
        fetchSummary(dateRange),
        fetchCharts(dateRange),
      ]);
      if (!sumRes.dataLoaded) { setNoData(true); setLoading(false); return; }
      setNoData(false);
      setKpis(sumRes.kpis);
      setCharts(chartRes);
    } catch {
      setNoData(true);
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => { loadData(); }, [loadData]);

  const KPI_CONFIG = [
    { key: 'totalSessions', title: 'Total Sessions', icon: Activity },
    { key: 'uniqueVisitors', title: 'Unique Visitors', icon: Users },
    { key: 'avgSessionDuration', title: 'Avg Session Duration', icon: Clock },
    { key: 'avgPagesPerSession', title: 'Avg Pages / Session', icon: Layers },
    { key: 'bounceRate', title: 'Bounce Rate', icon: TrendingDown, isNegativeBetter: true },
    { key: 'conversionRate', title: 'Conversion Rate', icon: Target },
    { key: 'topTrafficSource', title: 'Top Traffic Source', icon: Globe },
    { key: 'avgEngagementScore', title: 'Avg Engagement Score', icon: Zap },
  ];

  // Group sessions over time by week
  const groupedTimeData = useCallback(() => {
    if (!charts?.sessionsOverTime) return [];
    if (timeGrouping === 'daily') return charts.sessionsOverTime;
    const weeks = {};
    charts.sessionsOverTime.forEach(d => {
      const date = new Date(d.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const key = weekStart.toISOString().split('T')[0];
      if (!weeks[key]) weeks[key] = { date: key, sessions: 0, pageviews: 0, conversions: 0 };
      weeks[key].sessions += d.sessions;
      weeks[key].pageviews += d.pageviews;
      weeks[key].conversions += d.conversions;
    });
    return Object.values(weeks).sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [charts, timeGrouping]);

  if (noData && !loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-sky-50 flex items-center justify-center">
          <Upload size={32} className="text-sky-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 mb-1">No data loaded yet</h2>
          <p className="text-slate-500 text-sm max-w-xs">Upload a CSV file or load the sample dataset to see your analytics dashboard.</p>
        </div>
        <Link to="/upload"
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors">
          Get Started <ChevronRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your web traffic at a glance</p>
        </div>
        <GlobalFilters filters={dateRange} onFiltersChange={onDateRangeChange} />
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)
          : KPI_CONFIG.map(cfg => (
            <KPICard
              key={cfg.key}
              title={cfg.title}
              value={kpis?.[cfg.key]?.value}
              change={kpis?.[cfg.key]?.change}
              icon={cfg.icon}
              isNegativeBetter={cfg.isNegativeBetter}
            />
          ))
        }
      </div>

      {/* Sessions Over Time */}
      <ChartCard title={
        <div className="flex items-center justify-between">
          <span>Sessions Over Time</span>
          <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
            {['daily', 'weekly'].map(g => (
              <button key={g} onClick={() => setTimeGrouping(g)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${timeGrouping === g ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>
        </div>
      }>
        {loading ? <div className="skeleton-loader h-[280px] rounded-lg" /> : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={groupedTimeData()} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="sessGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="sessions" stroke="#0EA5E9" strokeWidth={2} fill="url(#sessGrad)" name="Sessions" />
              <Area type="monotone" dataKey="conversions" stroke="#10B981" strokeWidth={2} fill="none" name="Conversions" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* Row: Source + Device donuts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Traffic Source Breakdown">
          {loading ? <div className="skeleton-loader h-56 rounded-lg" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={charts?.trafficSourceBreakdown} cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                  dataKey="value" nameKey="name" paddingAngle={3}>
                  {charts?.trafficSourceBreakdown?.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => v.toLocaleString()} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Device Type Split">
          {loading ? <div className="skeleton-loader h-56 rounded-lg" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={charts?.deviceTypeSplit} cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                  dataKey="value" nameKey="name" paddingAngle={3}>
                  {charts?.deviceTypeSplit?.map((_, i) => (
                    <Cell key={i} fill={['#0EA5E9', '#8B5CF6', '#F59E0B'][i % 3]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => v.toLocaleString()} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Top Pages by Views */}
      <ChartCard title="Top 10 Pages by Views">
        {loading ? <div className="skeleton-loader h-72 rounded-lg" /> : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={charts?.topPagesByViews} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} width={130} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="views" fill="#0EA5E9" radius={[0, 6, 6, 0]} name="Views" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* Row: Conversion by source + Bounce Rate by page */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Conversion Rate by Source (%)">
          {loading ? <div className="skeleton-loader h-56 rounded-lg" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={charts?.conversionRateBySource} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="source" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="rate" fill="#10B981" radius={[6, 6, 0, 0]} name="Conv. Rate %" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Bounce Rate by Page (%)">
          {loading ? <div className="skeleton-loader h-56 rounded-lg" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={charts?.bounceRateByPage} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="rate" radius={[6, 6, 0, 0]} name="Bounce Rate %" fill="#EF4444" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Sessions by Country */}
      <ChartCard title="Sessions by Country">
        {loading ? <div className="skeleton-loader h-40 rounded-lg" /> : (
          <div className="space-y-2.5">
            {charts?.sessionsByCountry?.slice(0, 8).map((c, i) => (
              <div key={c.country} className="flex items-center gap-3">
                <span className="text-base w-6 shrink-0">{COUNTRY_FLAGS[c.country] || '🌐'}</span>
                <span className="text-sm text-slate-700 font-medium w-8 shrink-0">{c.country}</span>
                <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{ width: c.percentage, background: COLORS[i % COLORS.length] }} />
                </div>
                <span className="text-xs text-slate-500 w-16 text-right shrink-0">
                  {c.count.toLocaleString()} ({c.percentage})
                </span>
              </div>
            ))}
          </div>
        )}
      </ChartCard>
    </div>
  );
}
