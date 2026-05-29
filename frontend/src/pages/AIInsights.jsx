import { useState, useEffect } from 'react';
import { Sparkles, Copy, CheckCircle, RefreshCw, BarChart, FileText } from 'lucide-react';
import { fetchSummary, fetchPages, fetchCharts, fetchFunnel, getGlobalInsights } from '../utils/api';
import AIInsightPanel from '../components/AIInsightPanel';

export default function AIInsights() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [timestamp, setTimestamp] = useState(null);

  const loadInsights = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch all dimensions for comprehensive AI prompt context
      const [sumRes, pagesRes, chartsRes, funnelRes] = await Promise.all([
        fetchSummary({}),
        fetchPages({}),
        fetchCharts({}),
        fetchFunnel({})
      ]);

      if (!sumRes.dataLoaded) {
        setReport(null);
        setLoading(false);
        return;
      }

      const kpis = sumRes.kpis;
      const pages = pagesRes.pages || [];
      const charts = chartsRes || {};
      const funnel = funnelRes.steps || [];

      // Find top exit page by exit rate (with minimum views to avoid skew)
      const validExitPages = [...pages].filter(p => p.views > 5);
      const sortedByExits = validExitPages.length > 0 
        ? validExitPages.sort((a, b) => b.exit_rate - a.exit_rate) 
        : [...pages].sort((a, b) => b.exit_rate - a.exit_rate);
      const topExitPage = sortedByExits[0] ? `${sortedByExits[0].page_title} (${sortedByExits[0].page_url})` : 'N/A';
      const topExitPct = sortedByExits[0] ? sortedByExits[0].exit_rate : 0;

      // Find largest funnel drop-off step
      const validFunnelSteps = [...funnel].filter(s => s.dropoffPct > 0);
      const sortedFunnel = validFunnelSteps.sort((a, b) => b.dropoffPct - a.dropoffPct);
      const topFunnelDrop = sortedFunnel[0] ? sortedFunnel[0].name : 'N/A';
      const topFunnelPct = sortedFunnel[0] ? sortedFunnel[0].dropoffPct : 0;

      // Calculate mobile split ratio
      const mobileInfo = charts.deviceTypeSplit?.find(d => d.name === 'MOBILE');
      const totalDeviceSessions = charts.deviceTypeSplit?.reduce((sum, d) => sum + d.value, 0) || 1;
      const mobilePct = mobileInfo ? Math.round((mobileInfo.value / totalDeviceSessions) * 100) : 35;

      // Get high level acquisition channel share percentage
      const topSource = kpis.topTrafficSource.value;
      const sourceChartInfo = charts.trafficSourceBreakdown?.find(s => s.name === topSource);
      const totalSourceSessions = charts.trafficSourceBreakdown?.reduce((sum, s) => sum + s.value, 0) || 1;
      const sourcePct = sourceChartInfo ? Math.round((sourceChartInfo.value / totalSourceSessions) * 100) : 35;

      // Top pages list
      const topPagesList = pages.slice(0, 5).map(p => p.page_title).join(', ');

      const statsPayload = {
        n: kpis.totalSessions.value,
        x: kpis.bounceRate.value.replace('%', ''),
        duration: kpis.avgSessionDuration.value,
        pages: kpis.avgPagesPerSession.value,
        cvr: kpis.conversionRate.value.replace('%', ''),
        source: topSource,
        source_pct: sourcePct,
        exit_page: topExitPage,
        exit_pct: topExitPct,
        funnel_step: topFunnelDrop,
        drop_pct: topFunnelPct,
        mobile_pct: mobilePct,
        pages_list: topPagesList
      };

      const res = await getGlobalInsights(statsPayload);
      setReport(res.insight);
      setTimestamp(new Date());
    } catch (err) {
      console.error(err);
      setError("Failed to compile metrics or generate AI report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const handleCopy = () => {
    if (!report?.content) return;
    navigator.clipboard.writeText(report.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="text-purple-600" size={20} />
            AI Analytical Recommendations
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Let Claude examine website performance trends and generate a prioritized optimization audit</p>
        </div>
        {report && !loading && (
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:text-slate-800 rounded-lg hover:border-slate-300 transition-all shadow-sm"
            >
              {copied ? (
                <>
                  <CheckCircle size={13} className="text-emerald-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={13} />
                  Copy Audit
                </>
              )}
            </button>
            <button
              onClick={loadInsights}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-all shadow-sm"
            >
              <RefreshCw size={13} />
              Re-run Audit
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="skeleton-loader h-[80px] rounded-xl" />
          <div className="skeleton-loader h-[380px] rounded-xl" />
        </div>
      ) : error ? (
        <div className="glass-card p-8 text-center text-red-500">{error}</div>
      ) : !report ? (
        <div className="glass-card p-12 text-center text-slate-500">
          <FileText className="mx-auto text-slate-400 mb-3" size={32} />
          <p className="font-semibold text-slate-800">No data loaded yet</p>
          <p className="text-xs text-slate-400 mt-1">Please load or upload a dataset in the Upload section to generate AI reports.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quick Recap banner */}
          <div className="glass-card p-5 bg-gradient-to-r from-purple-500/5 to-indigo-500/5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
              <BarChart size={18} className="text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Report Context Scope</p>
              <p className="text-sm text-slate-700 font-semibold mt-0.5">
                Calculated over {report.source} fallback data using active user behavior signals.
              </p>
            </div>
          </div>

          {/* AI Report reader */}
          <AIInsightPanel
            content={report.content}
            source={report.source}
            loading={loading}
            onRegenerate={loadInsights}
            timestamp={timestamp}
          />
        </div>
      )}
    </div>
  );
}
