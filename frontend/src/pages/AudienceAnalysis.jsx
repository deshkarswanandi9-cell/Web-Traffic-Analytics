import { useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Users, Monitor, ShieldAlert, Sparkles, Star, Target, LogOut, Heart, Phone, HelpCircle } from 'lucide-react';
import GlobalFilters from '../components/GlobalFilters';
import AIInsightPanel from '../components/AIInsightPanel';
import { fetchSegments, fetchCharts, getSegmentInsight } from '../utils/api';

const COLORS = ['#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#EC4899'];
const SEGMENT_ICONS = {
  'Power Users': Star,
  'Bouncers': LogOut,
  'Converters': Target,
  'Window Shoppers': HelpCircle,
  'Mobile Passers': Phone,
  'Returners': Heart,
};

export default function AudienceAnalysis({ filters, onFiltersChange }) {
  const [segments, setSegments] = useState([]);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active selected segment for AI recommendation exploration
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTimestamp, setAiTimestamp] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [segRes, chartRes] = await Promise.all([
        fetchSegments(filters),
        fetchCharts(filters),
      ]);
      
      if (segRes.dataLoaded) {
        setSegments(segRes.segments || []);
        // Automatically select first segment
        if (segRes.segments && segRes.segments.length > 0) {
          setSelectedSegment(segRes.segments[0]);
          setAiInsight(null); // clear recommendations
        }
      } else {
        setSegments([]);
        setSelectedSegment(null);
      }

      if (chartRes.dataLoaded) {
        setCharts(chartRes);
      } else {
        setCharts(null);
      }
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load audience analysis data.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle getting AI recommendation for selected segment
  const handleGetSegmentInsight = async () => {
    if (!selectedSegment) return;
    setAiLoading(true);
    try {
      const res = await getSegmentInsight(selectedSegment.name, {
        criteria: selectedSegment.criteria,
        size: selectedSegment.count,
        avgEngagement: selectedSegment.avgEngagement,
        cvr: selectedSegment.conversionRate.replace('%', ''),
        sources: selectedSegment.sources
      });
      setAiInsight(res.recommendation);
      setAiTimestamp(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  // Clear recommendation when selected segment changes
  const handleSegmentClick = (seg) => {
    setSelectedSegment(seg);
    setAiInsight(null);
    setAiTimestamp(null);
  };

  const hasData = segments && segments.length > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="text-sky-500" size={20} />
            Audience Demographics & Cohorts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Explore device statistics, geographic spread, and behavioral segment analysis</p>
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
          <Users className="mx-auto text-slate-400 mb-3" size={32} />
          <p className="font-semibold text-slate-800">No audience data available</p>
          <p className="text-xs text-slate-400 mt-1">Please load or upload a dataset in the Upload section.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Row: Device breakdown & Country breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Device breakdown chart */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-1.5">
                <Monitor size={14} className="text-sky-500" />
                Device Category Share
              </h3>
              {charts?.deviceTypeSplit ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={charts.deviceTypeSplit} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                      dataKey="value" nameKey="name" paddingAngle={4}>
                      {charts.deviceTypeSplit.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => v.toLocaleString()} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-400 text-xs text-center py-10">No device data available</div>
              )}
            </div>

            {/* Geographical Spread */}
            <div className="glass-card p-6 flex flex-col justify-between">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Country Session Distribution</h3>
              <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                {charts?.sessionsByCountry?.slice(0, 5).map((c, i) => (
                  <div key={c.country} className="flex items-center gap-3">
                    <span className="text-sm text-slate-700 font-semibold w-10">{c.country}</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500"
                        style={{ width: c.percentage, background: COLORS[i % COLORS.length] }} />
                    </div>
                    <span className="text-xs text-slate-500 w-24 text-right shrink-0">
                      {c.count.toLocaleString()} ({c.percentage})
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Section: Behavioral Cohorts */}
          <div>
            <h2 className="text-base font-bold text-slate-800 mb-4">Behavioral Cohorts & Segments</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Segments Cards Stack */}
              <div className="lg:col-span-1 space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {segments.map((seg) => {
                  const IconComponent = SEGMENT_ICONS[seg.name] || Users;
                  const isSelected = selectedSegment?.name === seg.name;
                  
                  return (
                    <button
                      key={seg.name}
                      onClick={() => handleSegmentClick(seg)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                        isSelected 
                          ? 'border-sky-500 bg-sky-50/20 text-slate-800 shadow-sm' 
                          : 'border-slate-200/80 hover:border-slate-300 text-slate-500 bg-white'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-sky-500 text-white' : 'bg-slate-50 text-slate-400'
                      }`}>
                        <IconComponent size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <p className="font-bold text-slate-800 text-sm">{seg.name}</p>
                          <span className="text-xs font-semibold text-slate-400">{seg.percentage}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{seg.criteria}</p>
                        <p className="text-xs text-slate-600 font-bold mt-2">
                          {seg.count?.toLocaleString()} sessions | {seg.conversionRate} conv.
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Segment Deep Dive Panel & AI Recommendations */}
              <div className="lg:col-span-2 space-y-4">
                {selectedSegment ? (
                  <div className="space-y-4">
                    {/* Segment Summary Card */}
                    <div className="glass-card p-5 bg-gradient-to-r from-sky-500/5 to-purple-500/5">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-base font-bold text-slate-800">{selectedSegment.name}</h3>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedSegment.criteria}</p>
                        </div>
                        <span className="text-xs font-bold text-slate-500 bg-slate-100 rounded px-2.5 py-1">
                          {selectedSegment.count?.toLocaleString()} Sessions
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
                        <div>
                          <p className="text-xs text-slate-400">Share of Audience</p>
                          <p className="text-lg font-extrabold text-slate-700">{selectedSegment.percentage}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Conversion Rate</p>
                          <p className="text-lg font-extrabold text-emerald-600">{selectedSegment.conversionRate}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Avg Engagement</p>
                          <p className="text-lg font-extrabold text-indigo-600">{selectedSegment.avgEngagement}/100</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Top Acquisition</p>
                          <p className="text-lg font-extrabold text-slate-700">{selectedSegment.sources}</p>
                        </div>
                      </div>
                    </div>

                    {/* AI Recommendation Trigger/Panel */}
                    <div>
                      {!aiInsight && !aiLoading && (
                        <button 
                          onClick={handleGetSegmentInsight}
                          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-sky-500 to-purple-600 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity"
                        >
                          <Sparkles size={14} />
                          Generate Segment Optimization Recommendations
                        </button>
                      )}
                      {(aiInsight || aiLoading) && (
                        <AIInsightPanel
                          content={aiInsight?.content}
                          source={aiInsight?.source}
                          loading={aiLoading}
                          onRegenerate={handleGetSegmentInsight}
                          timestamp={aiTimestamp}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="glass-card p-12 text-center text-slate-400">
                    Select a segment to examine details and AI strategies.
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
