import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { fetchPageDetail, getPageInsight } from '../utils/api';
import AIInsightPanel from '../components/AIInsightPanel';

const COLORS = ['#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 text-white text-xs rounded-xl px-3 py-2 shadow-xl">
      <p className="text-slate-300 mb-1">{label}</p>
      {payload.map((p, i) => <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>)}
    </div>
  );
};

export default function PageDetail() {
  const { '*': rawPath } = useParams();
  const pageUrl = '/' + rawPath;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTimestamp, setAiTimestamp] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchPageDetail(pageUrl, {})
      .then(d => setData(d))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [pageUrl]);

  const handleGetInsight = async () => {
    if (!data) return;
    setAiLoading(true);
    try {
      const res = await getPageInsight({
        page_title: data.page_title,
        page_url: data.page_url,
        views: data.details?.views,
        avg_time_on_page: data.details?.avg_time_on_page,
        avg_scroll_depth: data.details?.avg_scroll_depth,
        bounce_rate: data.details?.bounce_rate,
        exit_rate: data.details?.exit_rate,
        cta_click_rate: data.details?.cta_click_rate,
        conversion_rate: data.details?.conversion_rate,
        sources: data.topSources?.map(s => s.source).join(', '),
        next_pages: data.mostCommonNextPages?.map(p => p.title).join(', '),
      });
      setAiInsight(res.recommendation);
      setAiTimestamp(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="skeleton-loader h-8 rounded w-48" />
        <div className="skeleton-loader h-32 rounded-xl" />
        <div className="skeleton-loader h-64 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-8 text-center">
        <p className="text-red-500 font-semibold">{error}</p>
        <Link to="/pages" className="mt-3 inline-flex items-center gap-1.5 text-sky-500 text-sm hover:underline">
          <ArrowLeft size={14} /> Back to Pages
        </Link>
      </div>
    );
  }

  const scrollColors = ['#EF4444', '#F97316', '#F59E0B', '#10B981'];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link to="/pages" className="mt-1 w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors shrink-0">
          <ArrowLeft size={16} className="text-slate-600" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-slate-900">{data?.page_title}</h1>
          <p className="text-sm text-slate-400 font-mono mt-0.5">{data?.page_url}</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Page Views', value: data?.details?.views?.toLocaleString() },
          { label: 'Avg Time on Page', value: `${data?.details?.avg_time_on_page}s` },
          { label: 'Bounce Rate', value: `${data?.details?.bounce_rate?.toFixed(1)}%` },
          { label: 'Exit Rate', value: `${data?.details?.exit_rate?.toFixed(1)}%` },
        ].map(stat => (
          <div key={stat.label} className="glass-card p-4">
            <p className="text-2xl font-bold text-slate-900">{stat.value ?? '—'}</p>
            <p className="text-xs text-slate-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Traffic Trend */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Traffic Trend (Last 30 Days)</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data?.trafficTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="views" stroke="#0EA5E9" strokeWidth={2.5} dot={false} name="Views" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 3-column row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Page Role Breakdown */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Page Role Breakdown</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={data?.rolesBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                dataKey="value" nameKey="name" paddingAngle={3}>
                {data?.rolesBreakdown?.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Scroll Depth Heatmap */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Scroll Depth Heatmap</h3>
          <div className="space-y-3 mt-2">
            {data?.scrollHeatmap?.map((band, i) => (
              <div key={band.range}>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>{band.range}</span>
                  <span className="font-semibold" style={{ color: scrollColors[i] }}>{band.percentage}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${band.percentage}%`, background: scrollColors[i] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Sources */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Top Traffic Sources</h3>
          <div className="space-y-2.5">
            {data?.topSources?.map((src, i) => (
              <div key={src.source} className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="text-sm text-slate-700 flex-1 font-medium">{src.source}</span>
                <span className="text-xs text-slate-500">{src.count.toLocaleString()}</span>
                <span className="text-xs font-semibold text-slate-600 w-10 text-right">{src.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Most Common Next Pages */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Most Common Next Pages</h3>
        <div className="space-y-2">
          {data?.mostCommonNextPages?.map((p, i) => (
            <div key={p.url} className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400 w-4 shrink-0">{i + 1}</span>
              <span className="text-sm text-slate-700 font-medium flex-1">{p.title}</span>
              <span className="text-xs font-mono text-slate-400">{p.url}</span>
              <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full bg-sky-400" style={{ width: `${p.percentage}%` }} />
              </div>
              <span className="text-xs font-semibold text-slate-600 w-8 text-right">{p.percentage}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* AI Recommendation */}
      <div>
        {!aiInsight && !aiLoading && (
          <button onClick={handleGetInsight}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-sky-500 to-purple-600 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity mb-4">
            <Sparkles size={15} />
            Get AI Recommendation for This Page
          </button>
        )}
        {(aiInsight || aiLoading) && (
          <AIInsightPanel
            content={aiInsight?.content}
            source={aiInsight?.source}
            loading={aiLoading}
            onRegenerate={handleGetInsight}
            timestamp={aiTimestamp}
          />
        )}
      </div>
    </div>
  );
}
